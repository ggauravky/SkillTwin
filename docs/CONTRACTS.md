# Shared Contracts & Pure Domain Engines (`@skilltwin/contracts`)

Path: `packages/contracts/`

---

## 1. Build & Module Setup

- **Package**: `@skilltwin/contracts` (private, `0.1.0`, `"type": "module"`).
- **Entrypoints**: `"main": "./dist/index.js"`, `"types": "./dist/index.d.ts"` (no `"exports"` field).
- **Scripts**: `build` (`tsc`), `dev` (`tsc --watch`), `lint` (`tsc --noEmit`), `typecheck` (`tsc --noEmit`), `test` (`vitest run --passWithNoTests`).
- **Config (`tsconfig.json`)**: `target: "ES2022"`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `strict: true`, `declaration: true`, `outDir: "dist"`, `rootDir: "src"`. Intra-package imports use `.js` extensions.
- **Barrel (`src/index.ts`)**: `export *` across all 19 other source files.
- **Dependencies**: `zod ^3.24.1` (runtime); `typescript ^5.7.2`, `vitest ^2.1.8` (dev).

---

## 2. Schemas, Types & Constants by File

### `common.ts`
- `apiStatusSchema` / `ApiStatus`: `"success" | "error"`
- `errorEnvelopeSchema` / `ErrorEnvelope`: `{ status: "error", message, code?, details? }`
- `baseEntitySchema` / `BaseEntity`: `{ id, createdAt (datetime), updatedAt? (datetime) }`

### `auth.ts`
- `userProfileSchema` / `UserProfile`: `{ headline? (<=160, ""), targetRole? (<=100, "Full Stack Developer"), bio? (<=1000, "") }`
- `safeUserSchema` / `SafeUser`: `{ id, clerkId?, name, username (""), email, emailVerified, emailVerifiedAt?, avatarUrl (""), profile, publicSettings?, createdAt, updatedAt, lastLoginAt? }`
- `updateProfileRequestSchema` / `UpdateProfileRequest`: partial profile + `name? (2..100)`, `username? (/^[a-zA-Z0-9_-]{3,30}$/)`, `avatarUrl?`, `publicSettings?.partial()`

### `public-profile.ts`
- `usernameRegex`: `/^[a-zA-Z0-9_-]{3,30}$/`
- `publicSettingsSchema` / `UserPublicSettings`: `{ username?, isPublic (true), allowRecruiterJdMatch (true), showGithubEvidence (true), showSkillMatrix (true), showProjects (true), contactEmailVisible (false), customPitch (""), linkedinUrl (""), githubUrl (""), portfolioUrl ("") }`
- `claimUsernameRequestSchema`, `updatePublicSettingsRequestSchema`, `checkUsernameResponseSchema`
- `publicVerifiedSkillSchema`, `publicFeaturedProjectSchema`
- `publicTwinProfileSchema` / `PublicTwinProfile`: identity + `customPitch` + `socials` + `verifiedBadges` + `skills` + `featuredProjects` + `stats: { topLanguages, readinessScore? }`
- `recruiterMatchRequestSchema` (`jobDescriptionText` min 10, `roleTitle?`)
- `recruiterMatchResponseSchema`: `{ matchPercentage (0..100), matchingSkills, missingSkills, summary, strengths, matchLevel: "High" | "Strong" | "Moderate" | "Developing" }`

### `skills.ts`
- `standardSkillCategories` (17 strings, includes duplicates such as `"Languages"`/`"Programming Languages"`, `"Database"`/`"Databases"`, `"DevOps"`/`"Cloud"`/`"Cloud/DevOps"`, `"Security"`/`"Cybersecurity"`)
- `skillProficiencySchema`: `"Strong" | "Intermediate" | "Beginner" | "Weak"`
- `skillEvidenceLevelSchema`: `"Demonstrated" | "ClaimedOnly" | "WeakEvidence"`
- `evidenceSourceTypeSchema`: `"skills_section" | "project" | "work_experience" | "education" | "certification" | "github" | "interview"`
- `evidenceItemSchema`, `skillMatrixItemSchema`, `skillMatrixSummarySchema`, `skillMatrixSchema`
- Normalization & scoring: `canonicalSkillDefinitionSchema`, `normalizedSkillMatchSchema` (`matchType: "exact_canonical"|"alias"|"normalized_stem"|"inferred"`), `skillNormalizationResultSchema`, `confidenceFactorsSchema`
- Legacy/compat: `evidenceSourceSchema` (4 values), `skillAssessmentSchema`, `developerTwinSchema`

### `resume.ts`
- `resumeProfileSchema`, `resumeProjectSchema`, `resumeExperienceSchema`, `resumeEducationSchema`, `resumeCertificationSchema`
- `resumeExtractionSchema` / `ResumeExtraction`: `{ id, fileName, fileType ("pdf"|"docx"|"txt"), fileSizeBytes, rawText, profile, skillsClaimed, projects, experience, education, certifications, achievements, parsedAt (datetime) }`
- Legacy/compat: `resumeEvidenceSchema`, `resumeUploadSchema`

### `job.ts`
- `jobImportanceSchema`: `"Required" | "Preferred"`
- `jobSkillRequirementSchema`, `jobExperienceRequirementSchema` (`level: Entry|Junior|Mid|Senior|Lead|Principal|NotSpecified`)
- `jobKeywordsSchema` (contains duplicate optional `cloud?`/`devops?` alongside `cloudDevOps`, and `security?` alongside `cybersecurity`, plus optional `testing?`)
- `jobExtractionSchema` / `JobExtraction`, `jobAnalysisSchema` / `JobAnalysis`
- Legacy/compat: `roleSkillSchema` (no TS type alias exported), `roleProfileSchema`

### `gap.ts`
- `gapCategorySchema`: `"MATCH" | "PARTIAL" | "GAP" | "WEAK_EVIDENCE" | "OPTIONAL_GAP"`
- `gapPriorityLevelSchema`: `"Critical" | "High" | "Medium" | "Low"`
- `priorityFactorBreakdownSchema` (`requirementWeight 0..40`, `proficiencyDeficit 0..30`, `evidenceDeficit 0..15`, `ecosystemSynergy 0..15`, `totalScore 0..100`)
- `comparisonItemSchema`, `scoringModelFactorSchema`, `scoringModelExplanationSchema`, `gapAnalysisSummarySchema` (`alignmentRating: "Strong"|"Moderate"|"Developing"|"Low"`), `gapAnalysisReportSchema`
- Legacy/compat: `gapResultSchema` (no TS type alias), `gapAnalysisSchema`, `roadmapItemSchema` (no TS type alias), `roadmapSchema`

### `optimization.ts`
- `optimizationHighlightTagSchema`: `"MATCHED" | "MISSING" | "WEAK_EVIDENCE" | "RELEVANT" | "RECOMMENDED"`
- `bulletImprovementSchema`, `poorlyRepresentedSkillSchema`, `projectImprovementSchema`, `resumeSectionRecommendationSchema`
- `sectionOrderingRecommendationSchema` (has both `reason` and `rationale`)
- `skillsSectionCategorySchema`, `skillsSectionRecommendationSchema`, `jdAlignmentRecommendationSchema`, `truthfulRecommendationSchema`
- `keywordCoverageItemSchema` (`status: matched|partial|missing|weak_evidence`), `originalResumeSummarySchema`, `resumeOptimizationReportSchema`

### `tailoring.ts`
- `alignmentSummarySchema` (`matchScoreOriginal`, `matchScoreTailored`, counts, `keyStrategicReasons`, `detailedRationale`)
- `tailoredSkillItemSchema` (`core_priority|secondary|de_emphasized`, `decision: accepted|rejected|custom_edited`)
- `tailoredProjectItemSchema` (`prioritized|retained|de_emphasized`)
- `tailoredBulletItemSchema` (`improved|retained|de_emphasized`)
- `deemphasizedContentItemSchema` (`remove|condense|move_to_appendix`)
- `missingEvidenceNoticeSchema`, `jobSpecificTailoredResumeSchema`

### `readiness.ts`
- `careerReadinessRatingSchema`: `"Job Ready" | "Competitive" | "Developing" | "Needs Targeted Prep"`
- `readinessScoreBreakdownSchema`, `readinessSkillCoverageSchema`, `readinessAreaItemSchema`, `evidenceTierSchema`, `evidenceStrengthDistributionSchema`, `topJobGapItemSchema`, `nextBestActionSchema`, `careerReadinessReportSchema`

### `analysis.ts`
- Current: `healthResponseSchema` (`{ status: "ok", service: "skilltwin-api", timestamp }`), `savedCareerAnalysisSchema` (bundles `matrix`, `job`, `gapReport`, `optimization` — omits readiness/tailoring/interview/projects/github)
- Legacy/compat: `interviewQuestionSchema`, `interviewEvaluationSchema` (**0–5 scale**, distinct from v1 0–100!), `interviewSessionSchema`, `evolutionChangeSchema`, `evolutionSnapshotSchema`, `evolutionSchema`, `githubRepositoryEvidenceSchema`, `githubStatusSchema`, `githubSyncSchema`, `analysisResultSchema`, `analysisSummarySchema`

### `interview.ts`
- `simulatorQuestionTypeSchema`: `"technical" | "project" | "behavioral" | "role_specific" | "follow_up"`
- `simulatorQuestionSchema`, `simulatorAnswerEvaluationSchema` (0–100 on `technicalAccuracy`, `depth`, `communication`, `projectUnderstanding`), `simulatorExchangeSchema`, `simulatorDimensionScoreSchema`, `simulatorFinalReportSchema` (`overallRating: Strong Hire|Hire|Leaning Hire|Needs More Evidence`)
- `interviewSessionStateSchema`, `interviewHistoryItemSchema`
- Requests: `startInterviewRequestSchema` (`customQuestionsCount?` int `2..10`), `submitAnswerRequestSchema`, `completeInterviewRequestSchema`

### `project-recommendations.ts`
- `projectDifficultySchema`: `"Intermediate" | "Advanced" | "Production-Grade"`
- `projectArchitectureComponentSchema`, `projectArchitectureSchema`, `projectMilestoneSchema`, `projectEvidenceCategorySchema`, `projectEvidenceItemSchema`, `stackCategoryItemSchema`, `recommendedProjectSchema`
- Blueprint: `codeTemplateSchema`, `apiEndpointSpecSchema`, `databaseTableSpecSchema`, `verificationChecklistItemSchema`, `projectBlueprintSchema`
- `projectRecommendationReportSchema`, `generateBlueprintRequestSchema`

### `github-evidence.ts`
- `repositoryLanguageSchema`, `dependencyCategorySchema`, `repositoryDependencySchema`, `repositoryTestingEvidenceSchema`, `repositoryDockerEvidenceSchema`, `repositoryDeploymentEvidenceSchema`, `analyzedRepositorySchema`
- `evidenceComparisonStatusSchema`: `"VERIFIED" | "PARTIAL_MATCH" | "DISCREPANCY" | "GITHUB_ONLY"` (`"PARTIAL_MATCH"` is never emitted)
- `projectEvidenceStrengthSchema`, `evidenceConfidenceSchema`, `skillEvidenceComparisonSchema`, `githubEvidenceReportSchema`, `githubConnectRequestSchema`

### `latex-resume.ts` (schemas + pure engine combined)
- `latexTemplateIdSchema`: `"jakes-resume" | "minimal-ats" | "executive-standard"`
- `latexFontSchema`: `"computer-modern" | "helvetica" | "times"`
- `latexMarginSchema`: `"compact" | "normal" | "spacious"`
- `latexCompileRequestSchema`, `latexCompileResponseSchema`, `latexGenerateRequestSchema`
- `PageBudgetEstimate` (interface only, no Zod schema)

---

## 3. Pure Domain Engines — Exact Formulas & Rules

### `readiness-engine.ts` (`computeCareerReadiness`, `normalizeReadinessCategory`)
- Zod-validates output (`careerReadinessReportSchema.parse`).
- **Category normalization**: maps `languages`/`programming languages → Programming Languages`, `databases`/`database → Database`, `cloud/devops`/`devops → DevOps`, `cloud → Cloud`, `cybersecurity`/`security → Security`.
- **Coverage credits**: With `gapReport`: `MATCH=1`, `PARTIAL=0.5`, `WEAK_EVIDENCE=0.5`, else `0`. With `job` only: `demonstrated=1`, claimed=`0.5`, missing=`0`. Without job: `demonstrated / total`.
- **Evidence tiers** (single strongest tier per skill): `work_experience` > `project` (incl. `github`) > `education_certification` > `claimed_only`.
- **Score formula**:
  - With job context: `round(clamp(0.4 * alignment + 0.3 * requiredPct + 0.3 * avgConfidence - min(criticalGapsCount * 4, 16)))`.
  - Without job context: `round(clamp(0.6 * avgConfidence + 0.4 * overallCoveragePct))`.
- **Rating thresholds**: `>=80` `"Job Ready"`, `>=65` `"Competitive"`, `>=50` `"Developing"`, else `"Needs Targeted Prep"`.
- **Areas**: excludes `"Soft Skills"`, max 3 strongest (`totalCount > 0 && demonstratedCount > 0 && status !== "WEAK"`), max 3 weakest (prioritizing missing job categories).
- **Top job gaps**: max 5. With `job` only, scores are Required missing `80`, Required weak `60`, Preferred missing `40`, Preferred weak `30`.
- **Next best actions**: max 5 prioritized rules: Testing gap, Docker/Container gap, top 2 weak required, top 1 missing required, claimed-only / single-source strengthening.

### `interview-engine.ts`
- Does **not** Zod-validate outputs. Uses `Math.random()` in question IDs.
- `generateInterviewQuestions`: always builds 5 questions (`role_specific`, `project`, `technical` strong, `technical` gap/scaling, `behavioral`) and slices to `max(2, customCount)` — effectively capped at **5** even though request schema allows `10`.
- `evaluateInterviewAnswer`: word-overlap vs `expectedKeyPoints` + counts 20 depth keywords and 17 project keywords. Short answers (`<8` words) floor at `max(20, wordCount*3)`. (`previousExchanges`, `resume`, `matrix`, `job`, `gapReport` parameters are unused.)
- `generateFinalInterviewReport`: `overallScore = round(tech*0.35 + depth*0.25 + proj*0.20 + comm*0.20)`. Ratings: `>=85` `"Strong Hire"`, `>=75` `"Hire"`, `>=60` `"Leaning Hire"`, else `"Needs More Evidence"`. Dimension ratings: `>=85` `"Excellent"`, `>=70` `"Proficient"`, `>=55` `"Adequate"`, else `"Needs Improvement"`.

### `project-recommendations-engine.ts`
- Zod-validates outputs.
- Always returns 3 flagship templates: `proj-workflow-platform` (`Production-Grade`, `2-3 weeks`), `proj-event-pipeline` (`Advanced`, `2 weeks`), `proj-api-gateway` (`Production-Grade`, `2 weeks`) with dynamic gap filtering/fallback.
- `generateProjectBlueprint`: `systemTopology` branches on workflow vs pipeline vs gateway; `apiEndpoints` branches on workflow vs else; `databaseSchemaDraft`, `securityPractices`, 4 `codeTemplates` (`Dockerfile`, `docker-compose.yml`, `cacheService.ts`, `taskService.test.ts`), `verificationChecklist`, and `resumeBulletPoints` are static workflow-platform content for all projects.

### `github-evidence-engine.ts`
- `isSkillEvidencedInRepo`: exact match on primary/list languages; special handling for Docker, Testing frameworks, AWS, CI/GitHub Actions; bidirectional substring match against `dependencies[].name`, `detectedTechnologies[]`, and `topics[]`.
- `compareGithubEvidence`: `>=2` repos → `Strong/High/VERIFIED`; `1` repo → `Moderate/Moderate/VERIFIED`; `0` repos → `None/Low/DISCREPANCY` with exact message: `"${skillName} is listed on your resume, but current connected evidence does not demonstrate it."`. Unclaimed repo tech emits `GITHUB_ONLY`. `overallEvidenceStrength`: `0` discrepancies → `"Strong"`, `verified >= discrepancies` → `"Moderate"`, else `"Developing"`.

### `latex-resume.ts`
- `calculateResumePageBudget`: US Letter capacities `compact=742`, `normal=720`, `spacious=698` pt. Status: `> 1.05x` `"two-pages-plus"`, `> 0.94x` `"risk-overflow"`, else `"optimal-one-page"`.
- `escapeLatex`: normalizes Unicode dashes/quotes/ellipsis/bullet/NBSP/zero-width chars and escapes LaTeX specials (**bug:** `\` becomes `\textbackslash\{\}` due to regex ordering).
- `generateLatexFromResume`: builds `article` (`letterpaper,11pt`, `glyphtounicode`, `\pdfgentounicode=1`). Default font is `"helvetica"` for `minimal-ats`, else `"computer-modern"`. Categorizes skills by 3 regexes + Other; inserts placeholder skills & `"University of Technology"` if empty. Tailored bullets override `experience[0]`.

---

## 4. Test Suite Summary (`packages/contracts/src/__tests__/`)

6 files, **24 tests**:
- `auth.test.ts` (2): `safeUserSchema` (Clerk ID), `updateProfileRequestSchema` username regex.
- `contracts.test.ts` (6): resume, skill matrix (+ out-of-bounds rejection), job, 5-tier gap, optimizer.
- `github-evidence.test.ts` (4): verified skills, respectful discrepancy message, `GITHUB_ONLY`, Zod check.
- `interview.test.ts` (4): balanced plan, detailed answer, brief answer, final report.
- `latex-resume.test.ts` (6): escaping, empty sections, Jake's template, compile schemas, minimal/executive templates, page budget.
- `project-recommendations.test.ts` (2): targeted recommendations, blueprint schema/templates.
