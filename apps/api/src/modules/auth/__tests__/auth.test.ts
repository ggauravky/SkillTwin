import { describe, expect, it, beforeEach, vi } from "vitest";
import request from "supertest";

const clerkMocks = vi.hoisted(() => ({
  activeClerkUserId: null as string | null,
  mockClerkUsers: new Map<string, any>(),
  webhookEvent: null as any,
}));

vi.mock("@clerk/express", () => ({
  clerkMiddleware: () => (_req: any, _res: any, next: any) => next(),
  getAuth: () => ({ userId: clerkMocks.activeClerkUserId }),
  clerkClient: {
    users: {
      getUser: vi.fn(async (id: string) => {
        const found = clerkMocks.mockClerkUsers.get(id);
        if (!found) {
          throw new Error(`Mock Clerk user ${id} not found`);
        }
        return found;
      }),
    },
  },
}));

vi.mock("@clerk/express/webhooks", () => ({
  verifyWebhook: vi.fn(async () => {
    if (!clerkMocks.webhookEvent) {
      throw new Error("Invalid webhook signature");
    }
    return clerkMocks.webhookEvent;
  }),
}));

import { app } from "../../../app.js";
import { dbService } from "../../database/database.service.js";
import { authService } from "../auth.service.js";

describe("Clerk Authentication, Auto-Link Sync & Profile API", () => {
  beforeEach(async () => {
    await dbService.clearAll();
    clerkMocks.activeClerkUserId = null;
    clerkMocks.mockClerkUsers.clear();
    clerkMocks.webhookEvent = null;
  });

  it("exposes non-sensitive public Clerk config via GET /api/v1/auth/config", async () => {
    const configRes = await request(app).get("/api/v1/auth/config");
    expect(configRes.status).toBe(200);
    expect(typeof configRes.body.configured).toBe("boolean");
    expect(typeof configRes.body.apiConfigured).toBe("boolean");
    expect(JSON.stringify(configRes.body)).not.toContain("sk_");
  });

  it("rejects unauthenticated requests to /api/v1/auth/me and /api/v1/profile with 401", async () => {
    const meRes = await request(app).get("/api/v1/auth/me");
    expect(meRes.status).toBe(401);
    expect(meRes.body.success).toBe(false);

    const profileRes = await request(app).get("/api/v1/profile");
    expect(profileRes.status).toBe(401);
    expect(profileRes.body.success).toBe(false);
  });

  it("syncs a first-time Clerk user on /api/v1/auth/me and persists a public handle", async () => {
    clerkMocks.activeClerkUserId = "user_clerk_new_1";
    clerkMocks.mockClerkUsers.set("user_clerk_new_1", {
      id: "user_clerk_new_1",
      firstName: "Nikhil",
      lastName: "Agrahari",
      fullName: "Nikhil Agrahari",
      username: "nikhildev",
      imageUrl: "https://img.clerk.com/avatar.png",
      primaryEmailAddressId: "email_1",
      emailAddresses: [
        {
          id: "email_1",
          emailAddress: "nikhil@skilltwin.dev",
          verification: { status: "verified" },
        },
      ],
      externalAccounts: [
        {
          provider: "oauth_github",
          username: "nikhilxagr",
        },
      ],
    });

    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.clerkId).toBe("user_clerk_new_1");
    expect(res.body.user.email).toBe("nikhil@skilltwin.dev");
    expect(res.body.user.username).toBe("nikhildev");
    expect(res.body.user.emailVerified).toBe(true);

    const stored = await dbService.users.findOne({ clerkId: "user_clerk_new_1" });
    expect(stored).not.toBeNull();
    expect(stored?.githubUsername).toBe("nikhilxagr");
  });

  it("auto-links an existing MongoDB user on first Clerk sign-in by verified email without changing internal _id", async () => {
    const existingId = "usr-legacy-mongo-999";
    await dbService.users.insertOne({
      _id: existingId,
      name: "Existing Developer",
      username: "existingdev",
      email: "existing@skilltwin.dev",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      avatarUrl: "",
      profile: {
        headline: "Staff Systems Engineer",
        targetRole: "Staff Backend Engineer",
        bio: "Pre-Clerk bio",
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    });

    clerkMocks.activeClerkUserId = "user_clerk_migrated_999";
    clerkMocks.mockClerkUsers.set("user_clerk_migrated_999", {
      id: "user_clerk_migrated_999",
      fullName: "Existing Developer",
      username: null,
      imageUrl: "https://img.clerk.com/linked.png",
      primaryEmailAddressId: "email_999",
      emailAddresses: [
        {
          id: "email_999",
          emailAddress: "EXISTING@skilltwin.dev",
          verification: { status: "verified" },
        },
      ],
      externalAccounts: [],
    });

    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(existingId);
    expect(res.body.user.clerkId).toBe("user_clerk_migrated_999");
    expect(res.body.user.username).toBe("existingdev");
    expect(res.body.user.profile.targetRole).toBe("Staff Backend Engineer");

    const allUsers = await dbService.users.find();
    expect(allUsers).toHaveLength(1);
  });

  it("updates SkillTwin profile fields and checks username availability", async () => {
    const synced = await authService.syncClerkUser({
      clerkId: "user_clerk_profile_1",
      email: "profile@skilltwin.dev",
      name: "Profile Tester",
      emailVerified: true,
    });

    clerkMocks.activeClerkUserId = "user_clerk_profile_1";

    const availRes = await request(app).get("/api/v1/profile/check-username/clean-handle");
    expect(availRes.status).toBe(200);
    expect(availRes.body.available).toBe(true);

    const patchRes = await request(app)
      .patch("/api/v1/profile")
      .send({
        username: "clean-handle",
        targetRole: "Principal Engineer",
        headline: "Distributed Systems",
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.user.id).toBe(synced._id);
    expect(patchRes.body.user.username).toBe("clean-handle");
    expect(patchRes.body.user.profile.targetRole).toBe("Principal Engineer");
  });

  it("processes verified Clerk webhooks for user.created and user.deleted", async () => {
    clerkMocks.webhookEvent = {
      type: "user.created",
      data: {
        id: "user_clerk_wh_1",
        first_name: "Webhook",
        last_name: "User",
        username: "whuser",
        image_url: "https://img.clerk.com/wh.png",
        primary_email_address_id: "em_1",
        email_addresses: [
          {
            id: "em_1",
            email_address: "webhook@skilltwin.dev",
            verification: { status: "verified" },
          },
        ],
        external_accounts: [],
      },
    };

    const createRes = await request(app)
      .post("/api/webhooks/clerk")
      .set("Content-Type", "application/json")
      .send(JSON.stringify(clerkMocks.webhookEvent));

    expect(createRes.status).toBe(200);
    expect(createRes.body.received).toBe(true);

    const created = await dbService.users.findOne({ clerkId: "user_clerk_wh_1" });
    expect(created?.email).toBe("webhook@skilltwin.dev");

    clerkMocks.webhookEvent = {
      type: "user.deleted",
      data: { id: "user_clerk_wh_1" },
    };

    const delRes = await request(app)
      .post("/api/webhooks/clerk")
      .set("Content-Type", "application/json")
      .send(JSON.stringify(clerkMocks.webhookEvent));

    expect(delRes.status).toBe(200);
    const afterDelete = await dbService.users.findOne({ clerkId: "user_clerk_wh_1" });
    expect(afterDelete).toBeNull();
  });

  it("rejects unverified Clerk webhook requests with 400", async () => {
    clerkMocks.webhookEvent = null;

    const res = await request(app)
      .post("/api/webhooks/clerk")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ type: "user.created" }));

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
