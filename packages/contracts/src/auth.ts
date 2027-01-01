import { z } from "zod";
import { publicSettingsSchema } from "./public-profile.js";

// User profile and sanitized session models shared between API responses and React state.
// Intentionally excludes internal provider secrets/tokens (`SafeUser` is safe to cache client-side).

export const userProfileSchema = z.object({
  headline: z.string().max(160).optional().default(""),
  targetRole: z.string().max(100).optional().default("Full Stack Developer"),
  bio: z.string().max(1000).optional().default(""),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export const safeUserSchema = z.object({
  id: z.string(),
  clerkId: z.string().optional(),
  name: z.string(),
  username: z.string().optional().default(""),
  email: z.string().email(),
  emailVerified: z.boolean(),
  emailVerifiedAt: z.string().nullable().optional(),
  avatarUrl: z.string().optional().default(""),
  githubUsername: z.string().optional(),
  profile: userProfileSchema,
  publicSettings: publicSettingsSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastLoginAt: z.string().nullable().optional(),
});

export type SafeUser = z.infer<typeof safeUserSchema>;

export const updateProfileRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100)
    .optional(),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username cannot exceed 30 characters")
    .regex(/^[a-zA-Z0-9_-]{3,30}$/, "Username can only contain alphanumeric characters, underscores, and hyphens")
    .optional(),
  headline: z.string().max(160).optional(),
  targetRole: z.string().max(100).optional(),
  bio: z.string().max(1000).optional(),
  avatarUrl: z.string().optional(),
  githubUsername: z.string().max(60).optional(),
  publicSettings: publicSettingsSchema.partial().optional(),
});

export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
