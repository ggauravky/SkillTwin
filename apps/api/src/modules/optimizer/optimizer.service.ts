import crypto from "node:crypto";
import { z } from "zod";
import type {
  ResumeExtraction,
  SkillMatrix,
  JobExtraction,
  GapAnalysisReport,
  ResumeOptimizationReport,
  JobSpecificTailoredResume,
} from "@skilltwin/contracts";
import { ResumeOptimizerEngine, resumeOptimizerEngine } from "./optimizer.engine.js";
import { JobTailoringEngine, jobTailoringEngine } from "./tailoring.engine.js";
import { OptimizerRepository, optimizerRepository } from "./optimizer.repository.js";
import { resumeRepository, ResumeRepository } from "../resume/resume.repository.js";
import { jobRepository, JobRepository } from "../job/job.repository.js";
import { gapRepository, GapRepository } from "../gap/gap.repository.js";
import { gapEngine, GapEngine } from "../gap/gap.engine.js";
import { geminiService } from "../../services/ai/gemini.js";
import { cacheService } from "../cache/redis-cache.service.js";

const geminiDraftRewriteSchema = z.object({
  summary: z.string(),
  skillsOrder: z.array(z.string()).default([]),
  experience: z
    .array(
      z.object({
        bullets: z.array(z.string()).default([]),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        description: z.string().optional(),
        bullets: z.array(z.string()).default([]),
      })
    )
    .default([]),
  changesSummary: z.array(z.string()).default([]),
});

export interface RewriteResumeDraftOptions {
  resume?: ResumeExtraction;
  resumeId?: string;
  job?: JobExtraction | null;
  jobId?: string;
  instruction?: string;
}

export interface RewriteResumeDraftResult {
  resume: ResumeExtraction;
  engineUsed: "gemini-api" | "deterministic-fallback";
  changesSummary: string[];
  cached: boolean;
}

export interface OptimizeOptions {
  resume?: ResumeExtraction;
  matrix?: SkillMatrix;
  job?: JobExtraction;
  gapReport?: GapAnalysisReport;
  resumeId?: string;
  jobId?: string;
}

export class OptimizerService {
  constructor(
    private readonly engine: ResumeOptimizerEngine = resumeOptimizerEngine,
    private readonly tailoringEngine: JobTailoringEngine = jobTailoringEngine,
    private readonly repository: OptimizerRepository = optimizerRepository,
    private readonly resumes: ResumeRepository = resumeRepository,
    private readonly jobs: JobRepository = jobRepository,
    private readonly gaps: GapRepository = gapRepository,
    private readonly gapEng: GapEngine = gapEngine,
  ) {}

  async optimize(options: OptimizeOptions, userId?: string): Promise<ResumeOptimizationReport> {
    let resume = options.resume;
    let matrix = options.matrix;
    let job = options.job;
    let gapReport = options.gapReport;

    // 1. Resolve resume & matrix
    if (!resume && options.resumeId) {
      resume = this.resumes.getResume(options.resumeId, userId);
      if (!resume) {
        throw new Error(`Resume with ID '${options.resumeId}' not found.`);
      }
    }
    if (!matrix && options.resumeId) {
      matrix = this.resumes.getMatrix(options.resumeId, userId);
      if (!matrix) {
        throw new Error(`Skill matrix for resume '${options.resumeId}' not found.`);
      }
    }

    // 2. Resolve job
    if (!job && options.jobId) {
      job = this.jobs.getJob(options.jobId, userId);
      if (!job) {
        throw new Error(`Job description with ID '${options.jobId}' not found.`);
      }
    }

    // Fallbacks if not provided directly
    if (!resume) {
      resume = this.resumes.getLatestResume(userId);
    }
    if (!job) {
      job = this.jobs.getLatestJob(userId);
    }

    if (!resume) {
      throw new Error("A valid resume or resumeId is required for resume optimization.");
    }
    if (!job) {
      throw new Error("A valid job description or jobId is required for resume optimization.");
    }

    if (!matrix) {
      matrix = this.resumes.getMatrix(resume.id, userId);
      if (!matrix) {
        throw new Error(`Skill matrix for resume '${resume.id}' not found.`);
      }
    }

    // 3. Resolve gap report
    if (!gapReport) {
      gapReport = this.gaps.getReportByResumeAndJob(resume.id, job.id);
      if (!gapReport) {
        // Compute gap report deterministically on the fly
        gapReport = this.gapEng.compare(matrix, job);
        this.gaps.saveReport(gapReport);
      }
    }

    // 4. Generate optimization report
    const report = this.engine.optimize({
      resume,
      matrix,
      job,
      gapReport,
    });

    // 5. Save report
    this.repository.saveReport(report);

    return report;
  }

  getReport(id: string): ResumeOptimizationReport | undefined {
    return this.repository.getReport(id);
  }

  getLatestReport(): ResumeOptimizationReport | undefined {
    return this.repository.getLatestReport();
  }

  getReportByResumeAndJob(resumeId: string, jobId: string): ResumeOptimizationReport | undefined {
    return this.repository.getReportByResumeAndJob(resumeId, jobId);
  }

  async tailor(options: OptimizeOptions, userId?: string): Promise<JobSpecificTailoredResume> {
    let resume = options.resume;
    let matrix = options.matrix;
    let job = options.job;
    let gapReport = options.gapReport;

    // 1. Resolve resume & matrix
    if (!resume && options.resumeId) {
      resume = this.resumes.getResume(options.resumeId, userId);
      if (!resume) {
        throw new Error(`Resume with ID '${options.resumeId}' not found.`);
      }
    }
    if (!matrix && options.resumeId) {
      matrix = this.resumes.getMatrix(options.resumeId, userId);
      if (!matrix) {
        throw new Error(`Skill matrix for resume '${options.resumeId}' not found.`);
      }
    }

    // 2. Resolve job
    if (!job && options.jobId) {
      job = this.jobs.getJob(options.jobId, userId);
      if (!job) {
        throw new Error(`Job description with ID '${options.jobId}' not found.`);
      }
    }

    // Fallbacks if not provided directly
    if (!resume) {
      resume = this.resumes.getLatestResume(userId);
    }
    if (!job) {
      job = this.jobs.getLatestJob(userId);
    }

    if (!resume) {
      throw new Error("A valid master resume or resumeId is required for tailoring.");
    }
    if (!job) {
      throw new Error("A valid target job description or jobId is required for tailoring.");
    }

    if (!matrix) {
      matrix = this.resumes.getMatrix(resume.id, userId);
      if (!matrix) {
        throw new Error(`Skill matrix for resume '${resume.id}' not found.`);
      }
    }

    // 3. Resolve gap report
    if (!gapReport) {
      gapReport = this.gaps.getReportByResumeAndJob(resume.id, job.id);
      if (!gapReport) {
        gapReport = this.gapEng.compare(matrix, job);
        this.gaps.saveReport(gapReport);
      }
    }

    // 4. Generate job-specific tailored resume
    const tailored = this.tailoringEngine.tailor({
      resume,
      matrix,
      job,
      gapReport,
    });

    // 5. Save tailored resume
    this.repository.saveTailoredResume(tailored);

    return tailored;
  }

  getTailoredResume(id: string): JobSpecificTailoredResume | undefined {
    return this.repository.getTailoredResume(id);
  }

  getLatestTailoredResume(): JobSpecificTailoredResume | undefined {
    return this.repository.getLatestTailoredResume();
  }

  getTailoredResumeByResumeAndJob(resumeId: string, jobId: string): JobSpecificTailoredResume | undefined {
    return this.repository.getTailoredResumeByResumeAndJob(resumeId, jobId);
  }

  /**
   * Rewrites/tailors an editable ResumeExtraction draft in-place against an optional target JobDescription
   * using the free Gemini API tier (with Redis caching and zero-fabrication deterministic fallback).
   */
  async rewriteResumeDraftForJob(
    options: RewriteResumeDraftOptions,
    userId?: string
  ): Promise<RewriteResumeDraftResult> {
    let resume = options.resume;
    if (!resume && options.resumeId) {
      resume = this.resumes.getResume(options.resumeId, userId);
    }
    if (!resume) {
      resume = this.resumes.getLatestResume(userId);
    }
    if (!resume) {
      throw new Error("A valid resume draft is required to tailor.");
    }

    let job = options.job ?? undefined;
    if (!job && options.jobId) {
      job = this.jobs.getJob(options.jobId, userId);
    }
    if (!job) {
      job = this.jobs.getLatestJob(userId);
    }

    const extractJobSkillName = (s: string | { canonicalName: string }): string =>
      typeof s === "string" ? s : s.canonicalName || "";

    const instruction = (options.instruction || "").trim();
    const cacheHash = crypto
      .createHash("sha256")
      .update(
        JSON.stringify({
          resume: {
            profile: resume.profile,
            skillsClaimed: resume.skillsClaimed,
            experience: resume.experience,
            projects: resume.projects,
          },
          job: job
            ? {
                title: job.title,
                company: job.company,
                requiredSkills: (job.requiredSkills || []).map(extractJobSkillName),
                preferredSkills: (job.preferredSkills || []).map(extractJobSkillName),
                responsibilities: job.responsibilities,
              }
            : null,
          instruction,
        })
      )
      .digest("hex");

    const cacheKey = `optimizer:rewrite:${cacheHash}`;
    const cached = await cacheService.getJson<RewriteResumeDraftResult>(cacheKey);
    if (cached && cached.resume) {
      return { ...cached, cached: true };
    }

    if (geminiService.isConfigured()) {
      try {
        const systemPrompt = [
          "You are an expert ATS Technical Resume Editor.",
          "Your strict rule is ZERO FABRICATION: never invent companies, roles, dates, metrics, or skills that are not present in the input resume.",
          "Your goal is to:",
          "1) Rewrite the summary to align with the target job description (or general engineering impact if no job is provided).",
          "2) Reorder existing skillsClaimed so job-relevant skills appear first (keep every skill truthful; do NOT invent new skills).",
          "3) Refine existing experience bullets and project bullets/descriptions for impact, ATS keywords, and clarity while keeping exact facts truthful.",
          "Return JSON matching the exact schema requested.",
        ].join(" ");

        const userPrompt = JSON.stringify({
          targetJob: job
            ? {
                title: job.title,
                company: job.company,
                requiredSkills: (job.requiredSkills || []).map(extractJobSkillName),
                preferredSkills: (job.preferredSkills || []).map(extractJobSkillName),
                responsibilities: job.responsibilities?.slice(0, 8),
              }
            : null,
          customInstruction: instruction || "Optimize for ATS clarity, strong action verbs, and target role alignment.",
          resumeDraft: {
            summary: resume.profile.summary || "",
            skillsClaimed: resume.skillsClaimed,
            experience: resume.experience.map((exp) => ({
              role: exp.role,
              company: exp.company,
              bullets: exp.bullets || [],
            })),
            projects: resume.projects.map((proj) => ({
              name: proj.name,
              description: proj.description || "",
              bullets: proj.bullets || [],
            })),
          },
        });

        const rewritten = await geminiService.generateStructuredContent({
          systemPrompt,
          userPrompt,
          schema: geminiDraftRewriteSchema,
          temperature: 0.2,
          timeoutMs: 25000,
        });

        const existingSkillSet = new Map(
          (resume.skillsClaimed || []).map((s) => [s.toLowerCase(), s])
        );
        const prioritizedSkills: string[] = [];
        for (const s of rewritten.skillsOrder) {
          const canonical = existingSkillSet.get(s.toLowerCase());
          if (canonical && !prioritizedSkills.includes(canonical)) {
            prioritizedSkills.push(canonical);
          }
        }
        for (const s of resume.skillsClaimed || []) {
          if (!prioritizedSkills.includes(s)) {
            prioritizedSkills.push(s);
          }
        }

        const updatedResume: ResumeExtraction = {
          ...resume,
          profile: {
            ...resume.profile,
            summary: rewritten.summary.trim() || resume.profile.summary,
          },
          skillsClaimed: prioritizedSkills,
          experience: resume.experience.map((exp, idx) => {
            const candidateBullets = rewritten.experience[idx]?.bullets;
            return {
              ...exp,
              bullets:
                candidateBullets && candidateBullets.length > 0
                  ? candidateBullets.map((b) => b.trim()).filter(Boolean)
                  : exp.bullets,
            };
          }),
          projects: resume.projects.map((proj, idx) => {
            const candidate = rewritten.projects[idx];
            return {
              ...proj,
              description: candidate?.description?.trim() || proj.description,
              bullets:
                candidate?.bullets && candidate.bullets.length > 0
                  ? candidate.bullets.map((b) => b.trim()).filter(Boolean)
                  : proj.bullets,
            };
          }),
        };

        const result: RewriteResumeDraftResult = {
          resume: updatedResume,
          engineUsed: "gemini-api",
          changesSummary:
            rewritten.changesSummary.length > 0
              ? rewritten.changesSummary
              : ["Tailored summary, prioritized skills, and refined bullets for target JD using Gemini AI."],
          cached: false,
        };

        await cacheService.setJson(cacheKey, result, 3600);
        return result;
      } catch (err: any) {
        console.warn("[OptimizerService] Gemini rewrite failed, using deterministic fallback:", err.message);
      }
    }

    // Deterministic zero-cost fallback: prioritize Required (0), Preferred (1), then Other (2)
    const requiredKeywords = new Set<string>(
      (job?.requiredSkills || [])
        .map(extractJobSkillName)
        .filter(Boolean)
        .map((s) => s.toLowerCase())
    );
    const preferredKeywords = new Set<string>(
      (job?.preferredSkills || [])
        .map(extractJobSkillName)
        .filter(Boolean)
        .map((s) => s.toLowerCase())
    );
    const skillPriority = (skill: string): number => {
      const lower = skill.toLowerCase();
      if (requiredKeywords.has(lower)) return 0;
      if (preferredKeywords.has(lower)) return 1;
      return 2;
    };

    const orderedSkills = [...(resume.skillsClaimed || [])].sort(
      (a, b) => skillPriority(a) - skillPriority(b)
    );

    const topMatched = orderedSkills.filter((s) => skillPriority(s) < 2).slice(0, 5);
    const baseSummary = resume.profile.summary?.trim() || "";
    const rolePhrase = job?.title
      ? `Targeted for ${job.title}${job.company ? ` at ${job.company}` : ""}`
      : "Software Engineering Professional";
    const fallbackSummary =
      topMatched.length > 0
        ? `${rolePhrase} with verified experience in ${topMatched.join(", ")}. ${baseSummary}`.trim()
        : baseSummary || `${rolePhrase} focused on reliable, production-grade delivery.`;

    const cleanBulletVerb = (bullet: string): string => {
      const trimmed = bullet.trim();
      if (!trimmed) return trimmed;
      if (/^(responsible for|worked on|helped with|assisted in)\s+/i.test(trimmed)) {
        const rest = trimmed.replace(/^(responsible for|worked on|helped with|assisted in)\s+/i, "");
        return `Engineered ${rest.charAt(0).toLowerCase()}${rest.slice(1)}`;
      }
      return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    };

    const fallbackResume: ResumeExtraction = {
      ...resume,
      profile: {
        ...resume.profile,
        summary: fallbackSummary,
      },
      skillsClaimed: orderedSkills,
      experience: resume.experience.map((exp) => ({
        ...exp,
        bullets: (exp.bullets || []).map(cleanBulletVerb),
      })),
      projects: resume.projects.map((proj) => ({
        ...proj,
        bullets: (proj.bullets || []).map(cleanBulletVerb),
      })),
    };

    const fallbackResult: RewriteResumeDraftResult = {
      resume: fallbackResume,
      engineUsed: "deterministic-fallback",
      changesSummary: [
        topMatched.length > 0
          ? `Prioritized ${topMatched.length} JD-matched skills (${topMatched.join(", ")}) at the top of Technical Skills.`
          : "Refined action verbs and ATS structure across experience and project bullets.",
        "Applied zero-fabrication deterministic tailoring without external API dependency.",
      ],
      cached: false,
    };

    await cacheService.setJson(cacheKey, fallbackResult, 1800);
    return fallbackResult;
  }
}

export const optimizerService = new OptimizerService();
