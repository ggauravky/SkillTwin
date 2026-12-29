import { Redis } from "ioredis";
import { config } from "../../config.js";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

// Keeps cache keys deterministic across restarts while bounding local memory usage
// when running without Redis in dev/CI.
const MAX_MEMORY_ENTRIES = 500;

export class RedisCacheService {
  private client: Redis | null = null;
  private redisReady = false;
  private memoryStore = new Map<string, MemoryEntry>();
  private keyPrefix = "skilltwin:";

  /**
   * Connects to Redis when REDIS_URL is configured.
   * Gracefully falls back to bounded in-memory TTL caching if REDIS_URL is absent or unreachable.
   */
  async initialize(redisUrl = config.REDIS_URL): Promise<void> {
    const cleanUrl = (redisUrl || "").trim();
    if (!cleanUrl || config.NODE_ENV === "test") {
      return;
    }

    try {
      const useTls = cleanUrl.startsWith("rediss://");
      const client = new Redis(cleanUrl, {
        lazyConnect: true,
        connectTimeout: 3000,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        ...(useTls ? { tls: { rejectUnauthorized: false } } : {}),
        retryStrategy: (times: number) => (times > 3 ? null : Math.min(times * 300, 1500)),
      });

      client.on("ready", () => {
        this.redisReady = true;
      });
      client.on("close", () => {
        this.redisReady = false;
      });
      client.on("error", (err: Error) => {
        this.redisReady = false;
        console.warn(`[RedisCache] Redis notice (${err.message}); using memory fallback.`);
      });

      await client.connect();
      this.client = client;
      this.redisReady = true;
      console.log("[RedisCache] Connected to Redis cache");
    } catch (err: any) {
      this.redisReady = false;
      console.warn(`[RedisCache] Unable to connect to Redis (${err?.message || err}); using memory fallback.`);
    }
  }

  isRedisConnected(): boolean {
    return this.redisReady && this.client !== null;
  }

  getMode(): "redis" | "memory" {
    return this.isRedisConnected() ? "redis" : "memory";
  }

  private fullKey(key: string): string {
    return `${this.keyPrefix}${key}`;
  }

  private setMemory(key: string, serialized: string, ttlSeconds: number): void {
    if (this.memoryStore.size >= MAX_MEMORY_ENTRIES) {
      const oldestKey = this.memoryStore.keys().next().value;
      if (oldestKey) this.memoryStore.delete(oldestKey);
    }
    this.memoryStore.set(key, {
      value: serialized,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  private getMemory(key: string): string | null {
    const entry = this.memoryStore.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryStore.delete(key);
      return null;
    }
    return entry.value;
  }

  async getJson<T>(key: string): Promise<T | null> {
    const prefixed = this.fullKey(key);

    if (this.isRedisConnected() && this.client) {
      try {
        const raw = await this.client.get(prefixed);
        if (raw !== null) {
          return JSON.parse(raw) as T;
        }
        return null;
      } catch {
        // Fallback to memory cache on transient error
      }
    }

    const memRaw = this.getMemory(prefixed);
    if (memRaw === null) return null;
    try {
      return JSON.parse(memRaw) as T;
    } catch {
      this.memoryStore.delete(prefixed);
      return null;
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    const prefixed = this.fullKey(key);
    const serialized = JSON.stringify(value);
    const safeTtl = Math.max(1, Math.floor(ttlSeconds));

    this.setMemory(prefixed, serialized, safeTtl);

    if (this.isRedisConnected() && this.client) {
      try {
        await this.client.set(prefixed, serialized, "EX", safeTtl);
      } catch {
        // Keep memory cache valid even if Redis write fails
      }
    }
  }

  async del(key: string): Promise<void> {
    const prefixed = this.fullKey(key);
    this.memoryStore.delete(prefixed);

    if (this.isRedisConnected() && this.client) {
      try {
        await this.client.del(prefixed);
      } catch {
        // Ignore transient Redis delete failure
      }
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    const fullPrefix = this.fullKey(prefix);
    for (const k of Array.from(this.memoryStore.keys())) {
      if (k.startsWith(fullPrefix)) {
        this.memoryStore.delete(k);
      }
    }

    if (this.isRedisConnected() && this.client) {
      try {
        let cursor = "0";
        do {
          const [nextCursor, keys] = await this.client.scan(
            cursor,
            "MATCH",
            `${fullPrefix}*`,
            "COUNT",
            100
          );
          cursor = nextCursor;
          if (keys.length > 0) {
            await this.client.del(...keys);
          }
        } while (cursor !== "0");
      } catch {
        // Ignore scan error
      }
    }
  }

  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>
  ): Promise<{ value: T; hit: boolean }> {
    const cached = await this.getJson<T>(key);
    if (cached !== null) {
      return { value: cached, hit: true };
    }
    const fresh = await loader();
    await this.setJson(key, fresh, ttlSeconds);
    return { value: fresh, hit: false };
  }

  clearMemory(): void {
    this.memoryStore.clear();
  }

  async close(): Promise<void> {
    this.redisReady = false;
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
      this.client = null;
    }
  }
}

export const cacheService = new RedisCacheService();
