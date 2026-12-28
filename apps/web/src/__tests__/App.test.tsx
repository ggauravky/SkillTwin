import { describe, expect, it, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";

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
    when === "signed-out" ? <>{children}</> : null,
  useAuth: () => ({
    isLoaded: true,
    isSignedIn: false,
    getToken: vi.fn().mockResolvedValue(null),
  }),
  useUser: () => ({ user: null }),
  useClerk: () => ({
    signOut: vi.fn().mockResolvedValue(undefined),
    openUserProfile: vi.fn(),
  }),
}));

import { App } from "../App.js";
import { SignupView } from "../components/auth/SignupView.js";
import { LoginView } from "../components/auth/LoginView.js";
import { ProfileView } from "../components/profile/ProfileView.js";
import { DashboardView } from "../components/dashboard/DashboardView.js";
import { ResumeUploadView } from "../components/resume/ResumeUploadView.js";
import { JobUploadView } from "../components/job/JobUploadView.js";
import { SkillMatrixView } from "../components/matrix/SkillMatrixView.js";
import { GapAnalysisView } from "../components/gap/GapAnalysisView.js";
import { ResumeOptimizerView } from "../components/optimizer/ResumeOptimizerView.js";
import { LatexStudioView } from "../components/latex/LatexStudioView.js";
import { EvidencePageView } from "../components/evidence/EvidencePageView.js";
import { ProjectRecommendationsView } from "../components/projects/ProjectRecommendationsView.js";
import type { SafeUser } from "@skilltwin/contracts";

describe("SkillTwin Clean Production Shell & UI Views", () => {
  beforeEach(() => {
    window.scrollTo = () => {};
    window.history.replaceState(null, "", "/");
    window.location.hash = "";
  });

  it("renders the Landing Page with core value proposition and authentication CTA", () => {
    render(<App />);

    expect(screen.getAllByText(/Developer Career Intelligence/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Understand your skills/i)).toBeDefined();
    expect(screen.getByText(/Quantify your actual skills with evidence/i)).toBeDefined();
    expect(screen.getAllByRole("button", { name: /Sign In/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Get Started/i }).length).toBeGreaterThan(0);
    expect(screen.getByTestId("landing-footer")).toBeDefined();
    expect(screen.getByTestId("footer-privacy-link")).toBeDefined();
    expect(screen.getByTestId("footer-terms-link")).toBeDefined();
    expect(screen.getByTestId("footer-cookies-link")).toBeDefined();
    expect(screen.getByTestId("footer-ai-policy-link")).toBeDefined();
  });

  it("navigates to Privacy Policy and Terms of Service from the Landing Page footer", async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("footer-privacy-link"));
    await waitFor(() => {
      expect(screen.getByTestId("policy-page-privacy")).toBeDefined();
      expect(screen.getByRole("heading", { name: /Privacy Policy/i })).toBeDefined();
    });

    fireEvent.click(screen.getByRole("button", { name: /Terms of Service/i }));
    await waitFor(() => {
      expect(screen.getByTestId("policy-page-terms")).toBeDefined();
      expect(screen.getByRole("heading", { name: /Terms of Service/i })).toBeDefined();
    });

    fireEvent.click(screen.getByTestId("policy-back-home-btn"));
    await waitFor(() => {
      expect(screen.getByText(/Understand your skills/i)).toBeDefined();
    });
  });

  it("navigates to Login page when Sign In button is clicked on Landing Page", async () => {
    render(<App />);

    const signInBtn = screen.getAllByRole("button", { name: /Sign In/i })[0];
    fireEvent.click(signInBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Sign in to SkillTwin/i })).toBeDefined();
      expect(screen.getByTestId("clerk-login-view")).toBeDefined();
    });
  });

  it("navigates to Signup page when user chooses to create account from login", async () => {
    render(<App />);

    const getStartedBtns = screen.getAllByRole("button", { name: /Get Started/i });
    fireEvent.click(getStartedBtns[0]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Sign in to SkillTwin/i })).toBeDefined();
    });

    const switchToSignupBtn = screen.getByTestId("switch-to-signup-btn");
    fireEvent.click(switchToSignupBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Create your developer profile/i })).toBeDefined();
      expect(screen.getByTestId("clerk-signup-view")).toBeDefined();
    });
  });

  it("renders LoginView and allows navigating to Signup", () => {
    const onNavigate = vi.fn();

    render(<LoginView onNavigate={onNavigate} />);

    expect(screen.getByRole("heading", { name: /Sign in to SkillTwin/i })).toBeDefined();
    fireEvent.click(screen.getByTestId("switch-to-signup-btn"));
    expect(onNavigate).toHaveBeenCalledWith("signup");
  });

  it("renders SignupView and allows navigating back to Login", () => {
    const onNavigate = vi.fn();

    render(<SignupView onNavigate={onNavigate} />);

    expect(screen.getByRole("heading", { name: /Create your developer profile/i })).toBeDefined();
    fireEvent.click(screen.getByTestId("switch-to-login-btn"));
    expect(onNavigate).toHaveBeenCalledWith("login");
  });

  it("renders ProfileView with user account information and Clerk account trigger", () => {
    const mockUser: SafeUser = {
      id: "u-123",
      clerkId: "user_clerk_u123",
      username: "nikhilagr",
      email: "nikhil@skilltwin.dev",
      name: "Nikhil Agrahari",
      emailVerified: true,
      avatarUrl: "",
      profile: {
        headline: "Senior Software Engineer",
        targetRole: "Full Stack Engineer",
        bio: "Senior engineer focusing on scalable systems.",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const onOpenClerkAccount = vi.fn();

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={vi.fn()}
        onNavigate={vi.fn()}
        onOpenClerkAccount={onOpenClerkAccount}
      />
    );

    expect(screen.getByText(/Nikhil Agrahari/i)).toBeDefined();
    expect(screen.getByText(/nikhil@skilltwin.dev/i)).toBeDefined();
    expect(screen.getByText(/Full Stack Engineer/i)).toBeDefined();
    expect(screen.getByTestId("verified-badge")).toBeDefined();
    expect(screen.getByTestId("clerk-account-card")).toBeDefined();

    fireEvent.click(screen.getByTestId("manage-clerk-account-btn"));
    expect(onOpenClerkAccount).toHaveBeenCalledTimes(1);
  });

  it("renders clean EmptyState on Dashboard when no matrix has been ingested", () => {
    const onNavigate = vi.fn();

    render(
      <DashboardView
        currentUser={null}
        resume={null}
        matrix={null}
        job={null}
        gapReport={null}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/Your developer profile is ready to build/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Upload Resume/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Upload Resume/i }));
    expect(onNavigate).toHaveBeenCalledWith("resume_upload");
  });

  it("renders ResumeUploadView with zero sample data prompts", () => {
    const onNavigate = vi.fn();
    const onUploadFile = vi.fn();
    const onUploadText = vi.fn();

    render(
      <ResumeUploadView
        currentResume={null}
        onUploadFile={onUploadFile}
        onUploadText={onUploadText}
        onNavigate={onNavigate}
        loading={false}
      />
    );

    expect(screen.getByText(/Resume Evidence Ingestion/i)).toBeDefined();
    expect(screen.getByText(/File Upload \(PDF \/ Text\)/i)).toBeDefined();
    expect(screen.getByText(/Direct Text Paste/i)).toBeDefined();
    expect(screen.queryByText(/Load Verified Sample Resume/i)).toBeNull();
  });

  it("renders progressive smooth pipeline indicator starting low with live checking stage when loading", () => {
    render(
      <ResumeUploadView
        currentResume={null}
        onUploadFile={vi.fn()}
        onUploadText={vi.fn()}
        onNavigate={vi.fn()}
        loading={true}
      />
    );

    expect(screen.getByTestId("pipeline-progress-banner")).toBeDefined();
    const bar = screen.getByRole("progressbar");
    expect(Number(bar.getAttribute("aria-valuenow"))).toBeLessThan(20);
    expect(screen.getByTestId("pipeline-progress-stage").textContent).toMatch(/Reading document structure/i);
  });

  it("renders JobUploadView with empty title/company and zero sample presets", () => {
    const onNavigate = vi.fn();
    const onUploadFile = vi.fn();
    const onUploadJob = vi.fn();

    render(
      <JobUploadView
        currentJob={null}
        onUploadFile={onUploadFile}
        onUploadJob={onUploadJob}
        onNavigate={onNavigate}
        loading={false}
      />
    );

    expect(screen.getByText(/Target Job Description Ingestion/i)).toBeDefined();
    expect(screen.queryByText(/Load Verified Senior JD/i)).toBeNull();
    expect(screen.queryByText(/Quick Presets/i)).toBeNull();
  });

  it("renders SkillMatrixView with clean empty state when no matrix is loaded", () => {
    const onNavigate = vi.fn();

    render(
      <SkillMatrixView
        matrix={null}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/Skill Matrix Not Generated/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Upload Resume/i })).toBeDefined();
    expect(screen.queryByText(/Load Sample Profile/i)).toBeNull();
  });

  it("renders GapAnalysisView with clean empty state when no report is available", () => {
    const onNavigate = vi.fn();

    render(
      <GapAnalysisView
        report={null}
        onNavigate={onNavigate}
        onRecomputeGap={vi.fn()}
        onRunOptimization={vi.fn()}
      />
    );

    expect(screen.getByText(/Gap Analysis Not Available/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Compute Gap Analysis Now/i })).toBeDefined();
    expect(screen.queryByText(/Load Sample Profile/i)).toBeNull();
  });

  it("renders ResumeOptimizerView with clean empty state when no report is available", () => {
    const onNavigate = vi.fn();

    render(
      <ResumeOptimizerView
        optimization={null}
        resume={null}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/Optimization Report Not Generated/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Compare with Job/i })).toBeDefined();
    expect(screen.queryByText(/Load Sample Profile/i)).toBeNull();
  });

  it("renders ProjectRecommendationsView with clean empty state", () => {
    const onNavigate = vi.fn();

    render(
      <ProjectRecommendationsView
        report={null}
        blueprint={null}
        job={null}
        matrix={null}
        gapReport={null}
        onGenerateBlueprint={vi.fn()}
        onRefreshRecommendations={vi.fn()}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/No Project Recommendations Available/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Upload Job Description/i })).toBeDefined();
    expect(screen.queryByText(/Load Sample Profile/i)).toBeNull();
  });

  it("renders EvidencePageView with GitHub connect card and zero demo buttons", () => {
    const onNavigate = vi.fn();
    const onConnect = vi.fn();

    render(
      <EvidencePageView
        report={null}
        repositories={[]}
        resume={null}
        matrix={null}
        username=""
        token=""
        onConnect={onConnect}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/Evidence Verification & GitHub Integration/i)).toBeDefined();
    expect(screen.getByPlaceholderText(/Enter GitHub username\.\.\./i)).toBeDefined();
    expect(screen.queryByRole("button", { name: /Demo Profile/i })).toBeNull();
  });

  it("renders LatexStudioView without sample code pre-loaded", () => {
    const onNavigate = vi.fn();

    render(
      <LatexStudioView
        resume={null}
        tailoredResume={null}
        initialTexSource=""
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/LaTeX Resume Studio/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /Sync From Profile/i })).toBeDefined();
  });
});
