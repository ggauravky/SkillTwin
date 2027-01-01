import crypto from "node:crypto";
import { dbService } from "../database/database.service.js";
import { cacheService } from "../cache/redis-cache.service.js";
import type { UserDoc } from "../database/database.types.js";
import type {
  UpdateProfileRequest,
  SafeUser,
  UserPublicSettings,
} from "@skilltwin/contracts";

export interface SyncClerkUserInput {
  clerkId: string;
  email: string;
  name?: string;
  preferredUsername?: string | null;
  emailVerified?: boolean;
  avatarUrl?: string;
  githubUsername?: string | null;
}

/**
 * Create a sanitized username slug from name or email
 */
export function slugifyUsername(name: string, email: string): string {
  const cleanName = (name || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (cleanName.length >= 3) {
    return cleanName.slice(0, 20);
  }
  const cleanEmail = (email || "").split("@")[0].toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (cleanEmail.length >= 3) {
    return cleanEmail.slice(0, 20);
  }
  return `dev${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * Convert UserDoc to SafeUser DTO
 */
export function toSafeUser(user: UserDoc): SafeUser {
  const defaultUsername = user.username || "";
  const publicSettings = user.publicSettings || createDefaultPublicSettings(defaultUsername);

  return {
    id: user._id,
    clerkId: user.clerkId,
    name: user.name,
    username: defaultUsername,
    email: user.email,
    emailVerified: user.emailVerified,
    emailVerifiedAt: user.emailVerifiedAt
      ? user.emailVerifiedAt instanceof Date
        ? user.emailVerifiedAt.toISOString()
        : String(user.emailVerifiedAt)
      : null,
    avatarUrl: user.avatarUrl || "",
    githubUsername: user.githubUsername || "",
    profile: {
      headline: user.profile?.headline || "",
      targetRole: user.profile?.targetRole || "Full Stack Developer",
      bio: user.profile?.bio || "",
    },
    publicSettings,
    createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt),
    updatedAt: user.updatedAt instanceof Date ? user.updatedAt.toISOString() : String(user.updatedAt),
    lastLoginAt: user.lastLoginAt
      ? user.lastLoginAt instanceof Date
        ? user.lastLoginAt.toISOString()
        : String(user.lastLoginAt)
      : null,
  };
}

export async function generateAvailableUsername(
  name: string,
  email: string,
  preferred?: string | null
): Promise<string> {
  const preferredClean = (preferred || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const baseSlug = preferredClean.length >= 3 ? preferredClean.slice(0, 24) : slugifyUsername(name, email);

  const existing = await dbService.users.findOne({ username: baseSlug });
  if (!existing) return baseSlug;

  for (let i = 0; i < 5; i++) {
    const candidateWithSuffix = `${baseSlug}${Math.floor(100 + Math.random() * 900)}`;
    const check = await dbService.users.findOne({ username: candidateWithSuffix });
    if (!check) return candidateWithSuffix;
  }
  return `${baseSlug}${Date.now().toString().slice(-4)}`;
}

export function createDefaultPublicSettings(username: string): UserPublicSettings {
  return {
    username,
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
  };
}

export class AuthService {
  /**
   * Synchronizes a Clerk user into SkillTwin's MongoDB users collection.
   *
   * 1. Looks up existing user by `clerkId`.
   * 2. If not linked yet and email is verified, auto-links any existing MongoDB user
   *    with the same normalized email so all resumes, skill matrices, and public twin
   *    URLs stay attached to the original internal `_id`.
   * 3. Otherwise provisions a new SkillTwin UserDoc with a unique public handle.
   */
  async syncClerkUser(input: SyncClerkUserInput): Promise<UserDoc> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const displayName =
      (input.name || "").trim() ||
      (input.preferredUsername || "").trim() ||
      normalizedEmail.split("@")[0] ||
      "Developer";
    const now = new Date();
    const verified = input.emailVerified !== false;

    // 1. Match by Clerk user ID
    const existingByClerk = await dbService.users.findOne({ clerkId: input.clerkId });
    if (existingByClerk) {
      const updates: Partial<UserDoc> = {
        lastLoginAt: now,
        updatedAt: now,
      };
      if (normalizedEmail && existingByClerk.email !== normalizedEmail) {
        const emailOwner = await dbService.users.findOne({ email: normalizedEmail });
        if (!emailOwner || emailOwner._id === existingByClerk._id) {
          updates.email = normalizedEmail;
        }
      }
      if (verified && !existingByClerk.emailVerified) {
        updates.emailVerified = true;
        updates.emailVerifiedAt = existingByClerk.emailVerifiedAt || now;
      }
      if (input.avatarUrl && !existingByClerk.avatarUrl) {
        updates.avatarUrl = input.avatarUrl;
      }
      if (input.githubUsername && !existingByClerk.githubUsername) {
        updates.githubUsername = input.githubUsername;
      }

      await dbService.users.updateOne({ _id: existingByClerk._id }, updates);
      const refreshed = await dbService.users.findOne({ _id: existingByClerk._id });
      const result = refreshed || existingByClerk;
      await cacheService.del(`user:clerk:${input.clerkId}`);
      if (result.username) {
        await cacheService.del(`public:twin:${result.username.toLowerCase()}`);
      }
      return result;
    }

    // 2. Auto-link existing MongoDB user by verified email
    if (normalizedEmail && verified) {
      const existingByEmail = await dbService.users.findOne({ email: normalizedEmail });
      if (existingByEmail) {
        const updates: Partial<UserDoc> = {
          clerkId: input.clerkId,
          emailVerified: true,
          emailVerifiedAt: existingByEmail.emailVerifiedAt || now,
          avatarUrl: existingByEmail.avatarUrl || input.avatarUrl || "",
          githubUsername: existingByEmail.githubUsername || input.githubUsername || undefined,
          lastLoginAt: now,
          updatedAt: now,
        };
        if (!existingByEmail.name && displayName) {
          updates.name = displayName;
        }
        await dbService.users.updateOne({ _id: existingByEmail._id }, updates);
        const linked = await dbService.users.findOne({ _id: existingByEmail._id });
        const result = linked || { ...existingByEmail, ...updates };
        await cacheService.del(`user:clerk:${input.clerkId}`);
        if (result.username) {
          await cacheService.del(`public:twin:${result.username.toLowerCase()}`);
        }
        return result;
      }
    }

    // 3. Provision a new SkillTwin user record
    const username = await generateAvailableUsername(displayName, normalizedEmail, input.preferredUsername);
    const newUser: UserDoc = {
      _id: `usr-${crypto.randomUUID()}`,
      clerkId: input.clerkId,
      name: displayName,
      username,
      email: normalizedEmail || `${input.clerkId}@users.clerk.local`,
      emailVerified: verified,
      emailVerifiedAt: verified ? now : null,
      avatarUrl: input.avatarUrl || "",
      githubUsername: input.githubUsername || undefined,
      profile: {
        headline: "",
        targetRole: "Full Stack Developer",
        bio: "",
      },
      publicSettings: {
        ...createDefaultPublicSettings(username),
        githubUrl: input.githubUsername ? `https://github.com/${input.githubUsername}` : "",
      },
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    try {
      await dbService.users.insertOne(newUser);
      return newUser;
    } catch (err: any) {
      // Handle race condition if another concurrent request just synced this clerkId
      const raceUser = await dbService.users.findOne({ clerkId: input.clerkId });
      if (raceUser) return raceUser;
      throw err;
    }
  }

  /**
   * Remove a user synced from Clerk (used on `user.deleted` webhook).
   */
  async deleteUserByClerkId(clerkId: string): Promise<boolean> {
    if (!clerkId) return false;
    const existing = await dbService.users.findOne({ clerkId });
    await cacheService.del(`user:clerk:${clerkId}`);
    if (existing?.username) {
      await cacheService.del(`public:twin:${existing.username.toLowerCase()}`);
    }
    return dbService.users.deleteOne({ clerkId });
  }

  /**
   * Get user by internal MongoDB ID
   */
  async getUserById(userId: string): Promise<SafeUser | null> {
    const user = await dbService.users.findOne({ _id: userId });
    return user ? toSafeUser(user) : null;
  }

  /**
   * Get UserDoc by Clerk user ID
   */
  async getUserDocByClerkId(clerkId: string): Promise<UserDoc | null> {
    return dbService.users.findOne({ clerkId });
  }

  /**
   * Update SkillTwin-specific profile and Public Twin fields
   */
  async updateProfile(userId: string, data: UpdateProfileRequest): Promise<SafeUser | null> {
    const user = await dbService.users.findOne({ _id: userId });
    if (!user) return null;

    const updates: Partial<UserDoc> = {
      updatedAt: new Date(),
    };

    if (data.name !== undefined) {
      updates.name = data.name.trim();
    }
    if (data.avatarUrl !== undefined) {
      updates.avatarUrl = data.avatarUrl;
    }

    if (data.githubUsername !== undefined) {
      const cleanGh = data.githubUsername
        .trim()
        .replace(/^https?:\/\/(?:www\.)?github\.com\//i, "")
        .replace(/^@+/, "")
        .split(/[/?#]/)[0]
        .trim();
      updates.githubUsername = cleanGh || undefined;
    }

    if (data.username !== undefined) {
      const cleanUsername = data.username.trim().toLowerCase();
      const existingWithUsername = await dbService.users.findOne({ username: cleanUsername });
      if (existingWithUsername && existingWithUsername._id !== userId) {
        throw new Error("This username is already taken. Please choose another.");
      }
      updates.username = cleanUsername;
      updates.publicSettings = {
        ...(user.publicSettings || createDefaultPublicSettings(cleanUsername)),
        username: cleanUsername,
      };
    }

    if (data.publicSettings !== undefined) {
      updates.publicSettings = {
        ...(user.publicSettings || createDefaultPublicSettings(user.username || "")),
        ...data.publicSettings,
      };
      if (data.publicSettings.githubUrl !== undefined) {
        const extractedGh = data.publicSettings.githubUrl
          .trim()
          .replace(/^https?:\/\/(?:www\.)?github\.com\//i, "")
          .replace(/^@+/, "")
          .split(/[/?#]/)[0]
          .trim();
        if (extractedGh) {
          updates.githubUsername = extractedGh;
        }
      }
      if (data.publicSettings.username) {
        const cleanUsername = data.publicSettings.username.trim().toLowerCase();
        const existingWithUsername = await dbService.users.findOne({ username: cleanUsername });
        if (existingWithUsername && existingWithUsername._id !== userId) {
          throw new Error("This username is already taken. Please choose another.");
        }
        updates.username = cleanUsername;
        updates.publicSettings.username = cleanUsername;
      }
    }

    if (data.headline !== undefined || data.targetRole !== undefined || data.bio !== undefined) {
      updates.profile = {
        ...user.profile,
        ...(data.headline !== undefined ? { headline: data.headline.trim() } : {}),
        ...(data.targetRole !== undefined ? { targetRole: data.targetRole.trim() } : {}),
        ...(data.bio !== undefined ? { bio: data.bio.trim() } : {}),
      };
    }

    await dbService.users.updateOne({ _id: userId }, updates);

    const updated = await dbService.users.findOne({ _id: userId });
    if (user.clerkId) {
      await cacheService.del(`user:clerk:${user.clerkId}`);
    }
    if (user.username) {
      await cacheService.del(`public:twin:${user.username.toLowerCase()}`);
    }
    if (updated?.username) {
      await cacheService.del(`public:twin:${updated.username.toLowerCase()}`);
    }
    return updated ? toSafeUser(updated) : null;
  }

  /**
   * Check if a candidate's desired public username is available
   */
  async checkUsernameAvailability(
    username: string,
    currentUserId?: string
  ): Promise<{ available: boolean; message: string }> {
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(cleanUsername)) {
      return {
        available: false,
        message: "Username must be 3-30 characters and contain only letters, numbers, underscores, or hyphens.",
      };
    }
    const existing = await dbService.users.findOne({ username: cleanUsername });
    if (existing && existing._id !== currentUserId) {
      return { available: false, message: "Username is already taken." };
    }
    return { available: true, message: "Username is available!" };
  }
}

export const authService = new AuthService();
