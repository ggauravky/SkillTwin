import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { jobService } from "./job.service.js";
import { DocumentProcessingError } from "../document/document.service.js";
import { optionalAuth, requireAuth } from "../auth/auth.middleware.js";
import { cacheService } from "../cache/redis-cache.service.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

export const jobRouter = Router();

jobRouter.use(optionalAuth);

/**
 * GET /api/v1/jobs
 * List all job descriptions for the authenticated user
 */
jobRouter.get("/", (req: Request, res: Response): void => {
  const userId = req.userId || "default-user";
  const jobs = jobService.listJobs(userId);
  res.json({
    status: "success",
    data: jobs,
  });
});

/**
 * POST /api/v1/jobs/upload
 * Multipart file upload for Job Description (PDF or TXT)
 */
jobRouter.post(
  "/upload",
  upload.single("job"),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.file) {
      res.status(400).json({
        status: "error",
        message: "No file was uploaded. Please provide a PDF or TXT job description file under field 'job'.",
      });
      return;
    }

    const fallbackTitle = typeof req.body?.title === "string" ? req.body.title : undefined;
    const fallbackCompany = typeof req.body?.company === "string" ? req.body.company : undefined;
    const userId = req.userId || "default-user";

    try {
      const result = await jobService.processJobFile(
        req.file.originalname,
        req.file.buffer,
        req.file.mimetype,
        fallbackTitle,
        fallbackCompany,
        userId
      );

      await cacheService.delByPrefix(`workspace:${userId}:job`);
      await cacheService.delByPrefix(`workspace:${userId}:gap`);

      res.status(201).json({
        status: "success",
        data: result,
      });
    } catch (err: any) {
      if (err instanceof DocumentProcessingError) {
        res.status(400).json({
          status: "error",
          code: err.code,
          message: err.message,
        });
        return;
      }
      next(err);
    }
  }
);

/**
 * POST /api/v1/jobs/text
 * Direct plain text job description payload
 */
jobRouter.post(
  "/text",
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const text = typeof req.body?.text === "string" ? req.body.text : "";
    const title = typeof req.body?.title === "string" ? req.body.title : "Target Role";
    const company = typeof req.body?.company === "string" ? req.body.company : "";
    const userId = req.userId || "default-user";

    if (!text.trim()) {
      res.status(400).json({
        status: "error",
        message: "Request body field 'text' is required.",
      });
      return;
    }

    try {
      const result = await jobService.processJobText(title, company, text, userId);
      await cacheService.delByPrefix(`workspace:${userId}:job`);
      await cacheService.delByPrefix(`workspace:${userId}:gap`);
      res.status(201).json({
        status: "success",
        data: result,
      });
    } catch (err: any) {
      if (err instanceof DocumentProcessingError) {
        res.status(400).json({
          status: "error",
          code: err.code,
          message: err.message,
        });
        return;
      }
      next(err);
    }
  }
);

/**
 * GET /api/v1/jobs/latest
 */
jobRouter.get("/latest", async (req: Request, res: Response): Promise<void> => {
  const userScope = req.userId || "default-user";
  const cacheKey = `workspace:${userScope}:job:latest`;
  const cached = await cacheService.getJson<any>(cacheKey);
  if (cached) {
    res.setHeader("X-Cache", "HIT");
    res.json({ status: "success", data: cached });
    return;
  }

  const latest = jobService.getLatestJob(req.userId);
  if (!latest) {
    res.status(404).json({ status: "error", message: "No job description has been analyzed yet." });
    return;
  }
  const analysis = jobService.getAnalysis(latest.id, req.userId);
  const payload = { job: latest, analysis };
  await cacheService.setJson(cacheKey, payload, 300);
  res.setHeader("X-Cache", "MISS");
  res.json({ status: "success", data: payload });
});

/**
 * GET /api/v1/jobs/:id
 * Strictly checks user ownership
 */
jobRouter.get("/:id", (req: Request, res: Response): void => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const job = jobService.getJob(String(id), req.userId);
  if (!job) {
    res.status(404).json({ status: "error", message: "Job description not found." });
    return;
  }
  res.json({ status: "success", data: job });
});

/**
 * DELETE /api/v1/jobs/:id
 */
jobRouter.delete("/:id", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const deleted = jobService.deleteJob(String(id), req.userId!);
  if (!deleted) {
    res.status(404).json({ status: "error", message: "Job description not found or not authorized to delete." });
    return;
  }
  await cacheService.delByPrefix(`workspace:${req.userId}:job`);
  await cacheService.delByPrefix(`workspace:${req.userId}:gap`);
  res.json({ status: "success", message: "Job description deleted successfully." });
});

/**
 * GET /api/v1/jobs/:id/analysis
 */
jobRouter.get("/:id/analysis", (req: Request, res: Response): void => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const analysis = jobService.getAnalysis(String(id), req.userId);
  if (!analysis) {
    res.status(404).json({ status: "error", message: "Job analysis not found." });
    return;
  }
  res.json({ status: "success", data: analysis });
});
