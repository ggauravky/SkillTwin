import { Router, type Request, type Response } from "express";
import multer from "multer";
import { verifyWebhook } from "@clerk/express/webhooks";
import { config } from "../../config.js";
import { authService } from "./auth.service.js";
import { requireAuth } from "./auth.middleware.js";
import {
  CloudinaryConfigError,
  uploadAvatarToCloudinary,
} from "./cloudinary.service.js";
import { updateProfileRequestSchema } from "@skilltwin/contracts";

export const authRouter = Router();
export const profileRouter = Router();

const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_AVATAR_TYPES.has(file.mimetype)) {
      cb(new Error("Only JPEG, PNG, WebP, or GIF images are allowed."));
      return;
    }
    cb(null, true);
  },
});

// ==========================================
// 1. PUBLIC CLERK CLIENT CONFIG (GET /api/v1/auth/config)
// Publishable keys are safe public identifiers (never expose CLERK_SECRET_KEY).
// ==========================================
authRouter.get("/config", (_req: Request, res: Response) => {
  const pk = config.CLERK_PUBLISHABLE_KEY.trim();
  const mode = pk.startsWith("pk_live_")
    ? "production"
    : pk.startsWith("pk_test_")
    ? "development"
    : "unconfigured";

  res.status(200).json({
    configured: Boolean(pk),
    publishableKey: pk || null,
    mode,
    apiConfigured: Boolean(config.CLERK_SECRET_KEY.trim()),
  });
});

// ==========================================
// 2. CURRENT AUTHENTICATED USER (GET /api/v1/auth/me)
// ==========================================
authRouter.get("/me", requireAuth, (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

// ==========================================
// 2. USER PROFILE (GET & PATCH /api/v1/profile)
// ==========================================
profileRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  const user = await authService.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ success: false, message: "Profile not found." });
    return;
  }
  res.status(200).json({ success: true, user });
});

profileRouter.get("/check-username/:username", requireAuth, async (req: Request, res: Response) => {
  const username = String(req.params.username || "");
  const result = await authService.checkUsernameAvailability(username, req.userId);
  res.status(200).json(result);
});

profileRouter.patch("/", requireAuth, async (req: Request, res: Response) => {
  const parseResult = updateProfileRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    const errorMsg = parseResult.error.errors[0]?.message || "Invalid profile data";
    res.status(400).json({ success: false, message: errorMsg });
    return;
  }

  try {
    const updatedUser = await authService.updateProfile(req.userId!, parseResult.data);
    if (!updatedUser) {
      res.status(404).json({ success: false, message: "User not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      message: err?.message || "Failed to update profile.",
    });
  }
});

// Upload profile avatar via Cloudinary and persist secure_url to MongoDB
profileRouter.post("/avatar", requireAuth, (req: Request, res: Response) => {
  avatarUpload.single("avatar")(req, res, async (uploadErr: any) => {
    if (uploadErr) {
      const status = uploadErr?.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      const message =
        uploadErr?.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : uploadErr?.message || "Invalid image upload.";
      res.status(status).json({ success: false, message });
      return;
    }

    if (!req.file) {
      res.status(400).json({ success: false, message: "Please select an image file to upload." });
      return;
    }

    try {
      const uploaded = await uploadAvatarToCloudinary(
        req.file.buffer,
        req.file.mimetype,
        req.userId!
      );

      const updatedUser = await authService.updateProfile(req.userId!, {
        avatarUrl: uploaded.secureUrl,
      });

      if (!updatedUser) {
        res.status(404).json({ success: false, message: "User not found." });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Profile image updated.",
        avatarUrl: uploaded.secureUrl,
        user: updatedUser,
      });
    } catch (err: any) {
      if (err instanceof CloudinaryConfigError) {
        res.status(err.status).json({
          success: false,
          code: err.code,
          message: err.message,
        });
        return;
      }
      res.status(502).json({
        success: false,
        message: err?.message || "Failed to upload avatar image.",
      });
    }
  });
});

// ==========================================
// 3. CLERK WEBHOOKS (POST /api/webhooks/clerk)
// Must be mounted with express.raw({ type: "application/json" }) before express.json()
// ==========================================
export async function clerkWebhookHandler(req: Request, res: Response): Promise<void> {
  let evt: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    evt = await verifyWebhook(req, {
      signingSecret: config.CLERK_WEBHOOK_SIGNING_SECRET || undefined,
    });
  } catch (err) {
    console.error("[ClerkWebhook] Signature verification failed:", err);
    res.status(400).json({ success: false, message: "Webhook verification failed." });
    return;
  }

  try {
    if (evt.type === "user.created" || evt.type === "user.updated") {
      const {
        id,
        email_addresses,
        primary_email_address_id,
        first_name,
        last_name,
        username,
        image_url,
        external_accounts,
      } = evt.data;

      const primaryEmail =
        email_addresses.find((e) => e.id === primary_email_address_id) || email_addresses[0];
      const email = primaryEmail?.email_address || "";
      const emailVerified = primaryEmail?.verification?.status === "verified";
      const fullName = [first_name, last_name].filter(Boolean).join(" ").trim() || username || "";
      const githubExt = (external_accounts || []).find(
        (acc) => acc.provider === "oauth_github" || acc.provider === "github"
      );

      await authService.syncClerkUser({
        clerkId: id,
        email,
        name: fullName,
        preferredUsername: username,
        emailVerified,
        avatarUrl: image_url || "",
        githubUsername: githubExt?.username || null,
      });
    } else if (evt.type === "user.deleted") {
      if (evt.data.id) {
        await authService.deleteUserByClerkId(evt.data.id);
      }
    }

    res.status(200).json({ received: true });
  } catch (err: any) {
    console.error("[ClerkWebhook] Event processing error:", err);
    res.status(500).json({ success: false, message: "Failed to process webhook event." });
  }
}
