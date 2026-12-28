import type { Request, Response, NextFunction } from "express";
import { clerkMiddleware, getAuth, clerkClient } from "@clerk/express";
import { config } from "../../config.js";
import { cacheService } from "../cache/redis-cache.service.js";
import { authService, toSafeUser, type SyncClerkUserInput } from "./auth.service.js";
import type { SafeUser } from "@skilltwin/contracts";

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
      userId?: string;
      clerkUserId?: string;
    }
  }
}

const activeClerkMiddleware = config.CLERK_SECRET_KEY
  ? clerkMiddleware({
      secretKey: config.CLERK_SECRET_KEY,
      ...(config.CLERK_PUBLISHABLE_KEY ? { publishableKey: config.CLERK_PUBLISHABLE_KEY } : {}),
    })
  : null;

/**
 * Registers Clerk's Express middleware when CLERK_SECRET_KEY is configured.
 * Leaves unconfigured test/local-demo environments running cleanly without crashing.
 */
export function clerkAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!activeClerkMiddleware) {
    next();
    return;
  }
  activeClerkMiddleware(req, res, next);
}

/**
 * Safely reads the Clerk user ID attached by `clerkMiddleware` (or test mocks).
 */
export function getClerkUserId(req: Request): string | null {
  try {
    const auth = getAuth(req);
    return auth?.userId ?? null;
  } catch {
    return null;
  }
}

/**
 * Resolves a Clerk user ID to an internal SkillTwin `UserDoc`,
 * fetching Clerk user details only on first sync or when not yet persisted in MongoDB.
 */
export async function resolveSkillTwinUserFromClerk(clerkUserId: string): Promise<SafeUser | null> {
  const cacheKey = `user:clerk:${clerkUserId}`;
  const cachedUser = await cacheService.getJson<SafeUser>(cacheKey);
  if (cachedUser) {
    return cachedUser;
  }

  const existing = await authService.getUserDocByClerkId(clerkUserId);
  if (existing) {
    const safe = toSafeUser(existing);
    await cacheService.setJson(cacheKey, safe, 300);
    return safe;
  }

  // First-time sign-in (or existing user auto-link): pull profile from Clerk Backend API
  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  const primaryEmail =
    clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
    clerkUser.emailAddresses[0];
  const email = primaryEmail?.emailAddress || "";
  const emailVerified = primaryEmail?.verification?.status === "verified";
  const githubExternal = clerkUser.externalAccounts?.find(
    (acc) => acc.provider === "oauth_github" || acc.provider === "github"
  );

  const fullName =
    clerkUser.fullName ||
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
    clerkUser.username ||
    undefined;

  const syncPayload: SyncClerkUserInput = {
    clerkId: clerkUser.id,
    email,
    name: fullName,
    preferredUsername: clerkUser.username,
    emailVerified,
    avatarUrl: clerkUser.imageUrl || "",
    githubUsername: githubExternal?.username || null,
  };

  const synced = await authService.syncClerkUser(syncPayload);
  const safe = toSafeUser(synced);
  await cacheService.setJson(cacheKey, safe, 300);
  return safe;
}

/**
 * Middleware: Strictly requires an authenticated Clerk session.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const clerkUserId = getClerkUserId(req);

  if (!clerkUserId) {
    res.status(401).json({
      success: false,
      message: "Authentication required. Please sign in.",
    });
    return;
  }

  try {
    const safeUser = await resolveSkillTwinUserFromClerk(clerkUserId);
    if (!safeUser) {
      res.status(401).json({
        success: false,
        message: "Unable to resolve authenticated user account.",
      });
      return;
    }

    req.clerkUserId = clerkUserId;
    req.user = safeUser;
    req.userId = safeUser.id;
    next();
  } catch (error) {
    console.error("[requireAuth] Failed to resolve Clerk user:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authentication.",
    });
  }
}

/**
 * Middleware: Optional authentication (attaches SkillTwin user if Clerk session is present).
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const clerkUserId = getClerkUserId(req);
  if (!clerkUserId) {
    next();
    return;
  }

  try {
    const safeUser = await resolveSkillTwinUserFromClerk(clerkUserId);
    if (safeUser) {
      req.clerkUserId = clerkUserId;
      req.user = safeUser;
      req.userId = safeUser.id;
    }
  } catch {
    // Ignore errors in optional auth so public endpoints keep working
  }

  next();
}
