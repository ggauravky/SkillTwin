import { describe, expect, it, beforeEach } from "vitest";
import { DatabaseService } from "../database.service.js";

describe("Database Service & Collection Semantics", () => {
  let db: DatabaseService;

  beforeEach(async () => {
    db = new DatabaseService();
  });

  it("inserts and finds a user by email or clerkId", async () => {
    const user = {
      _id: "usr-1",
      clerkId: "user_clerk_1",
      name: "Test User",
      email: "test@example.com",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      avatarUrl: "",
      profile: {
        headline: "Developer",
        targetRole: "Full Stack",
        bio: "Testing bio",
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };

    await db.users.insertOne(user);
    const foundByEmail = await db.users.findOne({ email: "test@example.com" });
    expect(foundByEmail).not.toBeNull();
    expect(foundByEmail?.name).toBe("Test User");

    const foundByClerk = await db.users.findOne({ clerkId: "user_clerk_1" });
    expect(foundByClerk?._id).toBe("usr-1");
  });

  it("enforces unique email and clerkId constraints in collection", async () => {
    const user1 = {
      _id: "usr-1",
      clerkId: "user_clerk_1",
      name: "User One",
      email: "duplicate@example.com",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      avatarUrl: "",
      profile: { headline: "", targetRole: "", bio: "" },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };

    const user2 = {
      _id: "usr-2",
      clerkId: "user_clerk_2",
      name: "User Two",
      email: "duplicate@example.com",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      avatarUrl: "",
      profile: { headline: "", targetRole: "", bio: "" },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };

    await db.users.insertOne(user1);
    await expect(db.users.insertOne(user2)).rejects.toThrow(/duplicate key/i);
  });

  it("updates and deletes records properly", async () => {
    const user = {
      _id: "usr-3",
      clerkId: "user_clerk_3",
      name: "User Three",
      email: "three@example.com",
      emailVerified: false,
      emailVerifiedAt: null,
      avatarUrl: "",
      profile: { headline: "", targetRole: "", bio: "" },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };

    await db.users.insertOne(user);
    const updated = await db.users.updateOne({ _id: "usr-3" }, { emailVerified: true });
    expect(updated).toBe(true);

    const found = await db.users.findOne({ _id: "usr-3" });
    expect(found?.emailVerified).toBe(true);

    const deleted = await db.users.deleteOne({ _id: "usr-3" });
    expect(deleted).toBe(true);
    expect(await db.users.findOne({ _id: "usr-3" })).toBeNull();
  });
});
