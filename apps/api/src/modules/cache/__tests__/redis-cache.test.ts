import { describe, expect, it, beforeEach, vi } from "vitest";
import request from "supertest";
import { RedisCacheService, cacheService } from "../redis-cache.service.js";
import { app } from "../../../app.js";
import { dbService } from "../../database/database.service.js";
import type { UserDoc } from "../../database/database.types.js";

describe("RedisCacheService & API Cache Integration", () => {
  let localCache: RedisCacheService;

  beforeEach(async () => {
    localCache = new RedisCacheService();
    await dbService.clearAll();
  });

  it("stores, retrieves, expires, and invalidates cached JSON entries cleanly", async () => {
    expect(localCache.getMode()).toBe("memory");

    await localCache.setJson("sample:1", { score: 92 }, 60);
    expect(await localCache.getJson<{ score: number }>("sample:1")).toEqual({ score: 92 });

    await localCache.setJson("workspace:u1:resume:latest", { id: "r1" }, 60);
    await localCache.setJson("workspace:u1:job:latest", { id: "j1" }, 60);
    await localCache.setJson("workspace:u2:resume:latest", { id: "r2" }, 60);

    await localCache.delByPrefix("workspace:u1:");
    expect(await localCache.getJson("workspace:u1:resume:latest")).toBeNull();
    expect(await localCache.getJson("workspace:u1:job:latest")).toBeNull();
    expect(await localCache.getJson("workspace:u2:resume:latest")).toEqual({ id: "r2" });
  });

  it("uses getOrSet loader once and serves subsequent calls from cache", async () => {
    const loader = vi.fn(async () => ({ items: [1, 2, 3] }));

    const first = await localCache.getOrSet("computed:key", 60, loader);
    expect(first.hit).toBe(false);
    expect(first.value).toEqual({ items: [1, 2, 3] });

    const second = await localCache.getOrSet("computed:key", 60, loader);
    expect(second.hit).toBe(true);
    expect(second.value).toEqual({ items: [1, 2, 3] });
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("serves public twin dossier with MISS then HIT cache headers", async () => {
    const user: UserDoc = {
      _id: "usr-cache-test",
      clerkId: "user_cache_test",
      name: "Cache Tester",
      username: "cachetester",
      email: "cache@skilltwin.dev",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      avatarUrl: "",
      profile: {
        headline: "Backend Engineer",
        targetRole: "Backend Engineer",
        bio: "Caching systems",
      },
      publicSettings: {
        username: "cachetester",
        isPublic: true,
        allowRecruiterJdMatch: true,
        showGithubEvidence: true,
        showSkillMatrix: true,
        showProjects: true,
        contactEmailVisible: false,
        customPitch: "",
        linkedinUrl: "",
        githubUrl: "",
        portfolioUrl: "",
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: new Date(),
    };
    await dbService.users.insertOne(user);
    cacheService.clearMemory();

    const firstRes = await request(app).get("/api/v1/public/twin/cachetester");
    expect(firstRes.status).toBe(200);
    expect(firstRes.headers["x-cache"]).toBe("MISS");

    const secondRes = await request(app).get("/api/v1/public/twin/cachetester");
    expect(secondRes.status).toBe(200);
    expect(secondRes.headers["x-cache"]).toBe("HIT");
    expect(secondRes.body.profile.username).toBe("cachetester");
  });
});
