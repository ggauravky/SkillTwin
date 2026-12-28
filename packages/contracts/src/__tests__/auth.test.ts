import { describe, expect, it } from "vitest";
import {
  safeUserSchema,
  updateProfileRequestSchema,
} from "../auth.js";

describe("Auth Contracts & Schemas", () => {
  it("validates safe user schema structure with Clerk identity", () => {
    const safeUser = {
      id: "usr-12345",
      clerkId: "user_2abc123",
      name: "Alex Rivera",
      username: "alexrivera",
      email: "alex@example.com",
      emailVerified: true,
      emailVerifiedAt: new Date().toISOString(),
      avatarUrl: "https://example.com/avatar.png",
      profile: {
        headline: "Full Stack Engineer",
        targetRole: "Senior React Developer",
        bio: "Passionate about high-performance apps",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    const parsed = safeUserSchema.parse(safeUser);
    expect(parsed.id).toBe("usr-12345");
    expect(parsed.clerkId).toBe("user_2abc123");
    expect(parsed.profile.targetRole).toBe("Senior React Developer");
  });

  it("validates profile update payloads including username rules", () => {
    const valid = updateProfileRequestSchema.parse({
      name: "Alex Rivera",
      username: "alex-dev_01",
      targetRole: "Staff Engineer",
    });
    expect(valid.username).toBe("alex-dev_01");

    expect(() =>
      updateProfileRequestSchema.parse({
        username: "bad handle!",
      })
    ).toThrow();
  });
});
