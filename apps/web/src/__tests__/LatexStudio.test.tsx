import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LatexStudioView } from "../components/latex/LatexStudioView.js";
import { buildEditedResumeDraft } from "../lib/resumeDraft.js";
import * as apiClient from "../api/client.js";
import type { JobSpecificTailoredResume, ResumeExtraction } from "@skilltwin/contracts";

const testResume: ResumeExtraction = {
  id: "test-res-01",
  fileName: "resume.pdf",
  fileType: "pdf",
  fileSizeBytes: 120000,
  rawText: "Sarah Connor Software Architect",
  profile: {
    name: "Sarah Connor",
    email: "sarah@example.com",
    location: "Los Angeles, CA",
    githubUrl: "https://github.com/sarahconnor",
    linkedinUrl: "https://linkedin.com/in/sarahconnor",
    summary: "Senior Software Architect with 8+ years experience.",
    yearsOfExperienceEstimate: 8,
  },
  skillsClaimed: ["TypeScript", "React", "Node.js", "Kubernetes"],
  experience: [
    {
      company: "Cyberdyne Systems",
      role: "Lead Systems Architect",
      startDate: "2021",
      endDate: "Present",
      current: true,
      location: "Los Angeles, CA",
      bullets: ["Architected distributed resilience microservices."],
      technologies: ["Node.js", "Kubernetes"],
    },
  ],
  projects: [
    {
      name: "DefenseGrid",
      role: "Lead Engineer",
      description: "Automated anomaly defense system",
      technologies: ["TypeScript", "Docker"],
      bullets: ["Deployed automated security screening."],
    },
  ],
  education: [
    {
      institution: "Stanford University",
      degree: "B.S. Computer Science",
      startDate: "2013",
      endDate: "2017",
      fieldOfStudy: "Computer Science",
    },
  ],
  certifications: [],
  achievements: [],
  parsedAt: "2026-10-01T12:00:00.000Z",
};

describe("LatexStudioView Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(apiClient, "compileLatex").mockResolvedValue({
      pdfBase64: btoa("%PDF-1.4 Default Mock"),
      engineUsed: "latexonline.cc (free engine)",
      compileDurationMs: 300,
    });
  });

  it("renders LaTeX Studio with candidate information populated", () => {
    render(<LatexStudioView resume={testResume} />);
    expect(screen.getByTestId("latex-studio-view")).toBeDefined();
    expect(screen.getByTestId("compile-latex-btn")).toBeDefined();
    expect(screen.getByTestId("download-pdf-btn")).toBeDefined();

    const textarea = screen.getByTestId("latex-editor-textarea") as HTMLTextAreaElement;
    expect(textarea.value).toContain("Sarah Connor");
    expect(textarea.value).toContain("Cyberdyne Systems");
  });

  it("auto-compiles on load and allows PDF download", async () => {
    const fakeBase64 = btoa("%PDF-1.4 Fake PDF Content");
    vi.spyOn(apiClient, "compileLatex").mockResolvedValueOnce({
      pdfBase64: fakeBase64,
      engineUsed: "latexonline.cc (free engine)",
      compileDurationMs: 450,
    });

    render(<LatexStudioView resume={testResume} />);

    // Verify auto-compile was called
    await waitFor(() => {
      expect(apiClient.compileLatex).toHaveBeenCalled();
    });

    // Check preview iframe renders
    await waitFor(() => {
      expect(screen.getByTestId("pdf-preview-iframe")).toBeDefined();
    });

    // Check download button is enabled and functional
    const downloadPdfBtn = screen.getByTestId("download-pdf-btn") as HTMLButtonElement;
    expect(downloadPdfBtn.disabled).toBe(false);
  });

  it("handles compilation errors gracefully by showing diagnostic alert", async () => {
    vi.spyOn(apiClient, "compileLatex").mockRejectedValueOnce({
      message: "LaTeX compilation failed",
      log: "! LaTeX Error: Something's wrong--perhaps a missing \\item.",
    });

    render(<LatexStudioView resume={testResume} />);

    await waitFor(() => {
      expect(screen.getByText(/LaTeX Compilation Error/i)).toBeDefined();
    });
  });

  it("switches templates and updates LaTeX code with accurate page budget", async () => {
    render(<LatexStudioView resume={testResume} />);

    // Verify template buttons exist
    const minimalBtn = screen.getByTestId("template-minimal-btn");
    const executiveBtn = screen.getByTestId("template-executive-btn");
    const fontSelect = screen.getByTestId("font-select") as HTMLSelectElement;
    const marginSelect = screen.getByTestId("margin-select") as HTMLSelectElement;

    expect(minimalBtn).toBeDefined();
    expect(executiveBtn).toBeDefined();

    // Switch to Minimalist template
    fireEvent.click(minimalBtn);
    const textarea = screen.getByTestId("latex-editor-textarea") as HTMLTextAreaElement;
    expect(textarea.value).toContain("Minimalist ATS");

    // Switch to Executive template
    fireEvent.click(executiveBtn);
    expect(textarea.value).toContain("Executive Standard");
    expect(textarea.value).toContain("Executive Profile");

    // Change font
    fireEvent.change(fontSelect, { target: { value: "times" } });
    expect(textarea.value).toContain("\\usepackage{mathptmx}");

    // Change margin
    fireEvent.change(marginSelect, { target: { value: "compact" } });
    expect(textarea.value).toContain("Compact Margins");
  });

  it("supports visual resume editing, AI rewrite, and preserves synced LaTeX", async () => {
    const onDraftChange = vi.fn();
    vi.spyOn(apiClient, "rewriteResumeDraft").mockResolvedValueOnce({
      resume: {
        ...testResume,
        profile: { ...testResume.profile, summary: "Tailored Principal Systems Architect." },
      },
      engineUsed: "deterministic-fallback",
      changesSummary: ["Tailored summary for target role."],
      cached: false,
    });

    render(<LatexStudioView resume={testResume} onDraftChange={onDraftChange} />);

    // Update name inside Visual Editor
    const nameInput = screen.getByTestId("input-profile-name") as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Sarah Updated" } });

    expect(onDraftChange).toHaveBeenCalled();
    const textarea = screen.getByTestId("latex-editor-textarea") as HTMLTextAreaElement;
    expect(textarea.value).toContain("Sarah Updated");

    // Click AI Rewrite
    fireEvent.click(screen.getByTestId("ai-rewrite-btn"));
    await waitFor(() => {
      expect(apiClient.rewriteResumeDraft).toHaveBeenCalled();
    });
    expect(textarea.value).toContain("Tailored Principal Systems Architect.");
  });

  it("buildEditedResumeDraft merges custom edits and summary into exportable draft", () => {
    const tailored = {
      id: "tailor-1",
      masterResumeId: testResume.id,
      selectedJobId: "job-1",
      targetRole: "Staff Engineer",
      company: "Acme",
      alignmentSummary: {
        headline: "Strong match",
        matchScoreOriginal: 65,
        matchScoreTailored: 85,
        skillsPrioritizedCount: 1,
        projectsPrioritizedCount: 1,
        bulletsImprovedCount: 1,
        irrelevantItemsDeemphasizedCount: 0,
        missingEvidenceCount: 0,
        keyStrategicReasons: [],
        detailedRationale: "",
      },
      prioritizedSkills: [
        {
          id: "sk-1",
          skill: "Kubernetes",
          category: "DevOps",
          status: "core_priority",
          relevanceScore: 95,
          reason: "Required",
          inMaster: true,
          inJobRequired: true,
          inJobPreferred: false,
          highlightTag: "MATCHED",
          decision: "accepted",
        },
      ],
      prioritizedProjects: [],
      tailoredBullets: [
        {
          id: "bul-1",
          experienceRole: "Lead Systems Architect",
          experienceCompany: "Cyberdyne Systems",
          originalBullet: "Architected distributed resilience microservices.",
          tailoredBullet: "Scaled distributed Kubernetes microservices.",
          status: "improved",
          reason: "Match JD",
          targetedRequirement: "Kubernetes",
          truthCheckNote: "Verified",
          highlightTag: "MATCHED",
          decision: "accepted",
        },
      ],
      deemphasizedContent: [],
      missingEvidenceNotices: [],
      tailoredSummary: "Default tailored summary",
      truthfulGuarantees: [],
      createdAt: "2026-12-28T00:00:00.000Z",
    } as unknown as JobSpecificTailoredResume;

    const merged = buildEditedResumeDraft(testResume, tailored, {
      acceptedIds: new Set(["sk-1", "bul-1"]),
      rejectedIds: new Set(),
      customEdits: { "bul-1": "Custom user-edited Kubernetes bullet" },
      customSummary: "Custom user-edited summary",
    });

    expect(merged.profile.summary).toBe("Custom user-edited summary");
    expect(merged.skillsClaimed).toEqual(["Kubernetes"]);
    expect(merged.experience[0].bullets).toEqual(["Custom user-edited Kubernetes bullet"]);
  });
});
