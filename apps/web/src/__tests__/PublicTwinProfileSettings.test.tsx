import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProfileView } from "../components/profile/ProfileView.js";
import type { SafeUser } from "@skilltwin/contracts";
import * as clientModule from "../api/client.js";

describe("Phase 4: Public Verified Twin Profile Settings in ProfileView", () => {
  const mockUser: SafeUser = {
    id: "usr-candidate-1",
    username: "alexdev",
    email: "alex@example.com",
    name: "Alex Developer",
    emailVerified: true,
    avatarUrl: "",
    profile: {
      headline: "Senior Cloud & Distributed Systems Engineer",
      targetRole: "Senior Backend Engineer",
      bio: "Building high throughput microservices.",
    },
    publicSettings: {
      username: "alexdev",
      isPublic: true,
      allowRecruiterJdMatch: true,
      showGithubEvidence: true,
      showSkillMatrix: true,
      showProjects: true,
      contactEmailVisible: false,
      customPitch: "Currently open to Senior Distributed Systems roles in NYC or Remote.",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Public Twin Settings card with initial handle, status, and feature toggles", () => {
    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={vi.fn()}
        onNavigate={vi.fn()}
      />
    );

    // Verify card exists
    expect(screen.getByTestId("public-twin-settings-card")).toBeDefined();
    expect(screen.getByText(/Public "Verified Twin" Recruiter Dossier/i)).toBeDefined();

    // Verify status badge
    expect(screen.getByTestId("twin-status-public")).toBeDefined();
    expect(screen.getByText(/Publicly Discoverable/i)).toBeDefined();

    // Verify read-only public handle display + Edit Handle button (no inline input on page)
    expect(screen.getByTestId("twin-url-display").textContent).toContain("alexdev");
    expect(screen.getByTestId("edit-handle-btn")).toBeDefined();
    expect(screen.queryByTestId("twin-username-input")).toBeNull();

    // Verify all 6 auto-saving feature toggles are rendered (no Save Twin Settings button or pitch)
    expect(screen.getByTestId("toggle-public-visibility")).toBeDefined();
    expect(screen.getByTestId("toggle-recruiter-matcher")).toBeDefined();
    expect(screen.getByTestId("toggle-github-evidence")).toBeDefined();
    expect(screen.getByTestId("toggle-skill-matrix")).toBeDefined();
    expect(screen.getByTestId("toggle-projects")).toBeDefined();
    expect(screen.getByTestId("toggle-contact-email")).toBeDefined();
    expect(screen.queryByTestId("twin-custom-pitch-input")).toBeNull();
    expect(screen.queryByTestId("save-twin-settings-btn")).toBeNull();

    // Verify Action buttons
    expect(screen.getByTestId("copy-twin-link-btn")).toBeDefined();
    expect(screen.getByTestId("preview-twin-btn")).toBeDefined();
    expect(screen.getByTestId("share-twin-btn")).toBeDefined();
  });

  it("auto-saves visibility toggle directly to API on click", async () => {
    const updateSpy = vi
      .spyOn(clientModule, "updateUserProfile")
      .mockResolvedValue({
        ...mockUser,
        publicSettings: {
          ...mockUser.publicSettings!,
          isPublic: false,
        },
      });
    const onUpdateUserMock = vi.fn();

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={onUpdateUserMock}
        onNavigate={vi.fn()}
      />
    );

    const publicToggle = screen.getByTestId("toggle-public-visibility");
    expect(publicToggle.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(publicToggle);
    expect(publicToggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByTestId("twin-status-private")).toBeDefined();

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          publicSettings: expect.objectContaining({
            isPublic: false,
          }),
        })
      );
      expect(onUpdateUserMock).toHaveBeenCalled();
    });
  });

  it("opens Share modal with X, LinkedIn, and Copy Link options", async () => {
    const writeTextMock = vi.fn();
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={vi.fn()}
        onNavigate={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId("share-twin-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("share-twin-modal")).toBeDefined();
    });

    expect(screen.getByTestId("share-x-btn")).toBeDefined();
    expect(screen.getByTestId("share-linkedin-twin-btn")).toBeDefined();

    fireEvent.click(screen.getByTestId("share-modal-copy-btn"));
    expect(writeTextMock).toHaveBeenCalledWith(expect.stringContaining("/@alexdev"));
  });

  it("opens Edit Public Handle modal, checks availability, and saves via API", async () => {
    const checkUsernameSpy = vi
      .spyOn(clientModule, "checkUsernameAvailability")
      .mockResolvedValue({ available: true, message: "Handle is available!" });

    const updateUserProfileSpy = vi
      .spyOn(clientModule, "updateUserProfile")
      .mockResolvedValue({
        ...mockUser,
        username: "alex-systems",
        publicSettings: {
          ...mockUser.publicSettings!,
          username: "alex-systems",
        },
      });

    const onUpdateUserMock = vi.fn();

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={onUpdateUserMock}
        onNavigate={vi.fn()}
      />
    );

    // Open handle edit modal
    fireEvent.click(screen.getByTestId("edit-handle-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("edit-handle-modal")).toBeDefined();
    });

    const usernameInput = screen.getByTestId("twin-username-input");
    fireEvent.change(usernameInput, { target: { value: "alex-systems" } });

    await waitFor(() => {
      expect(checkUsernameSpy).toHaveBeenCalledWith("alex-systems");
      expect(screen.getByTestId("username-available-badge")).toBeDefined();
    });

    // Save handle via modal API call
    fireEvent.click(screen.getByTestId("save-handle-btn"));

    await waitFor(() => {
      expect(updateUserProfileSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "alex-systems",
          publicSettings: expect.objectContaining({
            username: "alex-systems",
          }),
        })
      );
    });

    expect(onUpdateUserMock).toHaveBeenCalled();
  });

  it("handles copy dossier link and opens preview dossier in a new tab", () => {
    const onNavigateMock = vi.fn();
    const writeTextMock = vi.fn();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={vi.fn()}
        onNavigate={onNavigateMock}
      />
    );

    // Click Copy Link
    const copyBtn = screen.getByTestId("copy-twin-link-btn");
    fireEvent.click(copyBtn);
    expect(writeTextMock).toHaveBeenCalledWith(expect.stringContaining("/@alexdev"));
    expect(writeTextMock).not.toHaveBeenCalledWith(expect.stringContaining("#/"));

    // Click Preview Dossier -> opens new tab instead of navigating same page
    const previewBtn = screen.getByTestId("preview-twin-btn");
    fireEvent.click(previewBtn);
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining("/@alexdev"),
      "_blank",
      "noopener,noreferrer"
    );
    expect(onNavigateMock).not.toHaveBeenCalledWith("public_twin");
  });

  it("removes verified badge next to name and opens Edit Profile modal fetching fresh data", async () => {
    const getUserProfileSpy = vi
      .spyOn(clientModule, "getUserProfile")
      .mockResolvedValue({
        ...mockUser,
        name: "Alex Updated DB",
      });
    const updateUserProfileSpy = vi
      .spyOn(clientModule, "updateUserProfile")
      .mockResolvedValue({
        ...mockUser,
        name: "Alex Saved",
        profile: { ...mockUser.profile, targetRole: "Staff Engineer" },
      });
    const onUpdateUserMock = vi.fn();

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={onUpdateUserMock}
        onNavigate={vi.fn()}
      />
    );

    expect(screen.queryByTestId("verified-badge")).toBeNull();

    fireEvent.click(screen.getByTestId("edit-profile-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("edit-profile-modal")).toBeDefined();
      expect(getUserProfileSpy).toHaveBeenCalled();
    });

    fireEvent.change(screen.getByTestId("profile-edit-name-input"), {
      target: { value: "Alex Saved" },
    });
    fireEvent.change(screen.getByTestId("profile-edit-role-input"), {
      target: { value: "Staff Engineer" },
    });
    fireEvent.click(screen.getByTestId("save-profile-btn"));

    await waitFor(() => {
      expect(updateUserProfileSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Alex Saved",
          targetRole: "Staff Engineer",
        })
      );
      expect(onUpdateUserMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Alex Saved" })
      );
    });
  });

  it("uploads a profile avatar through the Cloudinary upload API helper", async () => {
    const uploadSpy = vi
      .spyOn(clientModule, "uploadProfileAvatar")
      .mockResolvedValue({
        ...mockUser,
        avatarUrl: "https://res.cloudinary.com/demo/image/upload/v1/avatar.png",
      });
    const onUpdateUserMock = vi.fn();

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={onUpdateUserMock}
        onNavigate={vi.fn()}
      />
    );

    const fileInput = screen.getByTestId("avatar-file-input") as HTMLInputElement;
    const file = new File(["img"], "avatar.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(file);
      expect(onUpdateUserMock).toHaveBeenCalledWith(
        expect.objectContaining({
          avatarUrl: "https://res.cloudinary.com/demo/image/upload/v1/avatar.png",
        })
      );
    });
  });

  it("allows editing bio and live portfolio website, and adding a real project with live URL", async () => {
    vi.spyOn(clientModule, "getUserProfile").mockResolvedValue(mockUser);
    const updateUserProfileSpy = vi
      .spyOn(clientModule, "updateUserProfile")
      .mockImplementation(async (updates: any) => ({
        ...mockUser,
        profile: {
          ...mockUser.profile,
          bio: updates.bio ?? mockUser.profile?.bio,
        },
        publicSettings: {
          ...mockUser.publicSettings,
          ...(updates.publicSettings || {}),
        },
      }));
    const onUpdateUserMock = vi.fn();

    render(
      <ProfileView
        currentUser={mockUser}
        onUpdateUser={onUpdateUserMock}
        onNavigate={vi.fn()}
      />
    );

    // 1. Edit bio + portfolio URL via modal
    fireEvent.click(screen.getByTestId("edit-profile-btn"));
    await waitFor(() => expect(screen.getByTestId("edit-profile-modal")).toBeDefined());

    fireEvent.change(screen.getByTestId("profile-edit-bio-input"), {
      target: { value: "Systems engineer focused on Redis, TypeScript, and resilient APIs." },
    });
    fireEvent.change(screen.getByTestId("profile-edit-portfolio-input"), {
      target: { value: "alexdev.vercel.app" },
    });
    fireEvent.click(screen.getByTestId("save-profile-btn"));

    await waitFor(() => {
      expect(updateUserProfileSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          bio: "Systems engineer focused on Redis, TypeScript, and resilient APIs.",
          publicSettings: expect.objectContaining({
            portfolioUrl: "https://alexdev.vercel.app",
          }),
        })
      );
    });

    // 2. Add real project with live URL
    fireEvent.click(screen.getByTestId("add-project-btn"));
    await waitFor(() => expect(screen.getByTestId("project-modal")).toBeDefined());

    fireEvent.change(screen.getByTestId("project-name-input"), {
      target: { value: "PulseMetrics" },
    });
    fireEvent.change(screen.getByTestId("project-live-url-input"), {
      target: { value: "pulsemetrics.dev" },
    });
    fireEvent.change(screen.getByTestId("project-repo-url-input"), {
      target: { value: "https://github.com/alexdev/pulsemetrics" },
    });
    fireEvent.change(screen.getByTestId("project-tech-input"), {
      target: { value: "TypeScript, React, Redis" },
    });
    fireEvent.change(screen.getByTestId("project-desc-input"), {
      target: { value: "Real-time latency telemetry dashboard." },
    });
    fireEvent.click(screen.getByTestId("save-project-btn"));

    await waitFor(() => {
      expect(updateUserProfileSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          publicSettings: expect.objectContaining({
            customProjects: expect.arrayContaining([
              expect.objectContaining({
                name: "PulseMetrics",
                liveUrl: "https://pulsemetrics.dev",
                repoUrl: "https://github.com/alexdev/pulsemetrics",
                technologies: ["TypeScript", "React", "Redis"],
              }),
            ]),
          }),
        })
      );
      expect(screen.getByTestId("profile-project-card-0")).toBeDefined();
      expect(screen.getByTestId("profile-project-live-0").getAttribute("href")).toBe(
        "https://pulsemetrics.dev"
      );
    });
  });
});
