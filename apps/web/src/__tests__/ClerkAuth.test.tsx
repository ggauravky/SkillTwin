import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("@clerk/react", () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  ClerkLoading: () => null,
  ClerkFailed: () => null,
  ClerkLoaded: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SignIn: () => <div data-testid="clerk-signin-widget">Clerk SignIn</div>,
  SignUp: () => <div data-testid="clerk-signup-widget">Clerk SignUp</div>,
  UserButton: Object.assign(
    ({ children }: { children?: React.ReactNode }) => (
      <div data-testid="clerk-user-button">{children}</div>
    ),
    {
      MenuItems: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
      Action: ({ label }: { label: string }) => <span>{label}</span>,
    }
  ),
  Show: ({ when, children }: { when: string; children: React.ReactNode }) =>
    when === "signed-in" ? <>{children}</> : null,
}));

import { Header } from "../components/layout/Header.js";
import { ProfileView } from "../components/profile/ProfileView.js";
import { ClerkAuthPanel } from "../components/auth/ClerkAuthPanel.js";
import { decodeClerkFapiHost, getClerkKeyMode } from "../context/ClerkRuntimeContext.js";
import type { SafeUser } from "@skilltwin/contracts";

describe("Clerk Authentication & Account Management UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Header with fallback user dropdown when Clerk key is unset in test env", () => {
    const user: SafeUser = {
      id: "usr-clerk-1",
      clerkId: "user_2abc",
      username: "alexdev",
      email: "alex@example.com",
      name: "Alex Developer",
      emailVerified: true,
      avatarUrl: "",
      profile: {
        headline: "Cloud Engineer",
        targetRole: "Senior Cloud Engineer",
        bio: "Distributed systems",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const onNavigate = vi.fn();
    const onLogout = vi.fn();

    render(
      <Header
        activeRole="Senior Cloud Engineer"
        hasResume={false}
        hasJob={false}
        currentUser={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
    );

    const userMenuBtn = screen.getByTestId("user-menu-btn");
    fireEvent.click(userMenuBtn);

    expect(screen.getByTestId("user-dropdown-menu")).toBeDefined();
    fireEvent.click(screen.getByTestId("menu-profile-btn"));
    expect(onNavigate).toHaveBeenCalledWith("profile");

    fireEvent.click(userMenuBtn);
    fireEvent.click(screen.getByTestId("menu-logout-btn"));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it("renders Clerk Account & Connected Logins card in ProfileView without legacy OAuth rows", () => {
    const user: SafeUser = {
      id: "usr-clerk-2",
      clerkId: "user_2xyz",
      username: "alexdev",
      email: "alex@example.com",
      name: "Alex Developer",
      emailVerified: true,
      avatarUrl: "",
      profile: {
        headline: "Full Stack Engineer",
        targetRole: "Full Stack Engineer",
        bio: "",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const onOpenClerkAccount = vi.fn();

    render(
      <ProfileView
        currentUser={user}
        onUpdateUser={vi.fn()}
        onNavigate={vi.fn()}
        onOpenClerkAccount={onOpenClerkAccount}
      />
    );

    expect(screen.getByTestId("clerk-account-card")).toBeDefined();
    expect(screen.queryByTestId("connected-accounts-card")).toBeNull();
    expect(screen.getByText(/Clerk Auth & OAuth 2\.0/i)).toBeDefined();

    fireEvent.click(screen.getByTestId("manage-clerk-account-btn"));
    expect(onOpenClerkAccount).toHaveBeenCalledTimes(1);
  });

  it("renders detailed diagnostics in ClerkAuthPanel when publishable key is unconfigured", () => {
    render(<ClerkAuthPanel mode="sign-in" />);

    expect(screen.getByTestId("clerk-config-error")).toBeDefined();
    expect(screen.getByText(/Clerk publishable key not configured/i)).toBeDefined();
    expect(screen.getByTestId("retry-clerk-config-btn")).toBeDefined();
  });

  it("decodes Clerk FAPI host and key mode cleanly", () => {
    const samplePk = `pk_live_${Buffer.from("clerk.example.com$").toString("base64")}`;
    expect(getClerkKeyMode(samplePk)).toBe("production");
    expect(decodeClerkFapiHost(samplePk)).toBe("clerk.example.com");
    expect(getClerkKeyMode("pk_test_abc")).toBe("development");
    expect(getClerkKeyMode("")).toBe("missing");
  });
});
