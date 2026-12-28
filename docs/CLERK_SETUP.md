# SkillTwin Clerk Authentication Setup Guide

SkillTwin uses **Clerk** (`@clerk/react` on the frontend and `@clerk/express` on the backend) for sign-up, sign-in, social logins (Google, GitHub, LinkedIn), email verification, password management, and session tokens.

---

## 1. Environment Variables

Configure these keys in your root `.env` (for local development) and in Vercel / Render for deployment:

### Frontend (`apps/web` / Vercel)
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_URL=http://localhost:4000
```

### Backend (`apps/api` / Render)
```env
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
# Optional: enable POST /api/webhooks/clerk sync verification
CLERK_WEBHOOK_SIGNING_SECRET=whsec_...
```

> Never commit `.env` or expose `CLERK_SECRET_KEY` / `CLERK_WEBHOOK_SIGNING_SECRET` in frontend code or `VITE_*` variables.

---

## 2. Social Providers (Google, GitHub, LinkedIn)

1. Open your application in the **Clerk Dashboard** (`User & authentication` -> `SSO connections`).
2. Enable **Google**, **GitHub**, and **LinkedIn** (or any other providers you want on `<SignIn />` and `<SignUp />`).
3. Keep GitHub repository analysis (`/evidence`) separate from login: Clerk handles identity authentication while the Evidence view uses the GitHub username/token explicitly entered for code analysis.

---

## 3. MongoDB Sync & Existing Account Continuity

- Every authenticated request carries a Clerk Bearer token attached via `useAuth().getToken()` in `apps/web/src/api/client.ts`.
- On the backend (`apps/api/src/modules/auth/auth.middleware.ts`), `clerkAuthMiddleware` verifies the session JWT and `resolveSkillTwinUserFromClerk` syncs the user into MongoDB (`users` collection):
  - Existing MongoDB accounts with a matching **verified email** are automatically linked to their `clerkId` on first sign-in while keeping their internal `_id`, resumes, skill matrices, and `@username` public twin dossier intact.
  - New users receive a SkillTwin `UserDoc` and default public twin settings automatically.

---

## 4. Optional Webhook Sync (`/api/webhooks/clerk`)

If you want real-time synchronization when users update or delete their profile directly inside Clerk:

1. In the **Clerk Dashboard** -> **Webhooks** -> **Add Endpoint**, point to:
   - `https://<your-api-domain>/api/webhooks/clerk`
2. Subscribe to `user.created`, `user.updated`, and `user.deleted`.
3. Copy the signing secret (`whsec_...`) into `CLERK_WEBHOOK_SIGNING_SECRET` on Render / `.env`.
