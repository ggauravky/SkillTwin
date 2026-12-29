import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  FileCode,
  Play,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  FileText,
  Sliders,
  ShieldCheck,
  Info,
  Code2,
  Wand2,
  Plus,
  Trash2,
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
} from "lucide-react";
import type {
  ResumeExtraction,
  JobExtraction,
  JobSpecificTailoredResume,
  LatexTemplateId,
  LatexFontId,
  LatexMargin,
  PageBudgetEstimate,
} from "@skilltwin/contracts";
import { generateLatexFromResume, calculateResumePageBudget } from "@skilltwin/contracts";
import { compileLatex, rewriteResumeDraft } from "../../api/client.js";
import type { SavedLatexEditorState } from "../../lib/workspaceCache.js";

interface LatexStudioViewProps {
  resume: ResumeExtraction | null;
  tailoredResume?: JobSpecificTailoredResume | null;
  job?: JobExtraction | null;
  editedDraft?: ResumeExtraction | null;
  savedLatexState?: SavedLatexEditorState | null;
  initialTexSource?: string;
  onDraftChange?: (draft: ResumeExtraction) => void;
  onSaveLatexState?: (state: SavedLatexEditorState) => void;
  onNavigate?: (screen: string) => void;
}

type EditorMode = "visual" | "tex";
type VisualSection = "profile" | "summary" | "skills" | "experience" | "projects" | "education";

const DEFAULT_STUDIO_RESUME: ResumeExtraction = {
  id: "studio-default-resume",
  fileName: "ats_resume.pdf",
  fileType: "pdf",
  fileSizeBytes: 105000,
  rawText: "Alex Rivera Full Stack Engineer",
  profile: {
    name: "Alex Rivera",
    email: "alex.rivera@example.com",
    location: "San Francisco, CA",
    githubUrl: "https://github.com/alexrivera",
    linkedinUrl: "https://linkedin.com/in/alexrivera",
    summary: "Senior Full Stack Engineer specializing in TypeScript, React, and distributed systems.",
    yearsOfExperienceEstimate: 5,
  },
  skillsClaimed: ["TypeScript", "JavaScript", "Python", "React", "Node.js", "Docker", "PostgreSQL", "REST APIs", "AWS"],
  experience: [
    {
      company: "Linear Technologies",
      role: "Senior Full Stack Engineer",
      startDate: "2022",
      endDate: "Present",
      current: true,
      location: "San Francisco, CA",
      bullets: [
        "Architected scalable microservices supporting 2M+ active monthly users with 99.99% uptime.",
        "Engineered real-time collaboration pipeline reducing end-to-end latency by 45%.",
        "Mentored 6 junior and mid-level engineers in TypeScript and clean code best practices.",
      ],
      technologies: ["TypeScript", "React", "Node.js", "Docker"],
    },
    {
      company: "Apex Cloud Labs",
      role: "Software Engineer",
      startDate: "2020",
      endDate: "2022",
      current: false,
      location: "San Jose, CA",
      bullets: [
        "Developed responsive dashboard interfaces in React and Tailwind CSS.",
        "Implemented high-throughput PostgreSQL query indexing, improving response times by 35%.",
      ],
      technologies: ["React", "PostgreSQL", "Node.js"],
    },
  ],
  projects: [
    {
      name: "PulseEngine",
      role: "Creator & Lead Architect",
      description: "Distributed analytics monitoring engine with sub-second event ingestion.",
      technologies: ["TypeScript", "Node.js", "PostgreSQL", "Docker"],
      githubUrl: "https://github.com/alexrivera/pulseengine",
      bullets: [
        "Built distributed event streaming pipeline processing 10,000 operations per second.",
        "Engineered automated health-check alerting with zero false positives.",
      ],
    },
  ],
  education: [
    {
      institution: "University of California, Berkeley",
      degree: "B.S. in Computer Science",
      startDate: "2016",
      endDate: "2020",
      fieldOfStudy: "Computer Science",
    },
  ],
  certifications: [],
  achievements: [],
  parsedAt: new Date().toISOString(),
};

function cloneResume(source: ResumeExtraction): ResumeExtraction {
  return JSON.parse(JSON.stringify(source)) as ResumeExtraction;
}

export const LatexStudioView: React.FC<LatexStudioViewProps> = ({
  resume,
  tailoredResume,
  job,
  editedDraft,
  savedLatexState,
  initialTexSource,
  onDraftChange,
  onSaveLatexState,
  onNavigate,
}) => {
  const initialDraft = useMemo(
    () => cloneResume(editedDraft || resume || DEFAULT_STUDIO_RESUME),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [draftResume, setDraftResume] = useState<ResumeExtraction>(initialDraft);
  const [templateId, setTemplateId] = useState<LatexTemplateId>(
    savedLatexState?.templateId || "jakes-resume"
  );
  const [font, setFont] = useState<LatexFontId>(
    savedLatexState?.font || "computer-modern"
  );
  const [margin, setMargin] = useState<LatexMargin>(
    savedLatexState?.margin || "normal"
  );

  // Only layer in automated tailoring bullets when the user hasn't already customized
  // a draft manually, otherwise user edits would get overwritten on mount.
  const initialUseTailored = !editedDraft && Boolean(tailoredResume);
  const [texCode, setTexCode] = useState<string>(() => {
    if (initialTexSource && initialTexSource.trim().length > 0) {
      return initialTexSource;
    }
    if (
      savedLatexState?.texCode &&
      (!resume || savedLatexState.resumeId === (editedDraft || resume).id)
    ) {
      return savedLatexState.texCode;
    }
    return generateLatexFromResume(initialDraft, {
      templateId: savedLatexState?.templateId || "jakes-resume",
      font: savedLatexState?.font || "computer-modern",
      margin: savedLatexState?.margin || "normal",
      tailored: initialUseTailored ? tailoredResume : undefined,
    });
  });

  const [editorMode, setEditorMode] = useState<EditorMode>("visual");
  const [activeSection, setActiveSection] = useState<VisualSection>("profile");
  const [newSkillInput, setNewSkillInput] = useState("");
  const [aiInstruction, setAiInstruction] = useState("");
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewriteNotice, setRewriteNotice] = useState<{
    engineUsed: string;
    changesSummary: string[];
    cached: boolean;
  } | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [engineUsed, setEngineUsed] = useState<string>("latexonline.cc (free engine)");
  const [compileDuration, setCompileDuration] = useState<number | null>(null);
  const [errorLog, setErrorLog] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [editorFontSize, setEditorFontSize] = useState<number>(13);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hasCompiledInitialRef = useRef(false);
  const debounceCompileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveLatexStateRef = useRef(onSaveLatexState);
  onSaveLatexStateRef.current = onSaveLatexState;

  // Sync incoming resume or editedDraft updates from parent workspace
  useEffect(() => {
    const incoming = editedDraft || resume;
    if (!incoming) return;
    if (incoming.id !== draftResume.id || editedDraft) {
      const cloned = cloneResume(incoming);
      setDraftResume(cloned);
      const generated = generateLatexFromResume(cloned, {
        templateId,
        font,
        margin,
        tailored: editedDraft ? undefined : tailoredResume,
      });
      setTexCode(generated);
      setPdfBlobUrl(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume?.id, editedDraft]);

  // Calculate real-time 1-page budget & line density from editable draft
  const pageBudget: PageBudgetEstimate = useMemo(() => {
    return calculateResumePageBudget(draftResume, {
      templateId,
      margin,
      tailored: editedDraft ? undefined : tailoredResume,
    });
  }, [draftResume, templateId, margin, editedDraft, tailoredResume]);

  // Persist editor state across browser refreshes
  useEffect(() => {
    onSaveLatexStateRef.current?.({
      texCode,
      templateId,
      font,
      margin,
      resumeId: draftResume.id,
    });
  }, [texCode, templateId, font, margin, draftResume.id]);

  // Clean up blob URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (
        pdfBlobUrl &&
        typeof URL !== "undefined" &&
        typeof URL.revokeObjectURL === "function" &&
        !pdfBlobUrl.startsWith("data:")
      ) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [pdfBlobUrl]);

  // Auto-compile on initial mount & whenever pdfBlobUrl is reset (template switch, sync, etc.)
  useEffect(() => {
    if (texCode.trim() && !pdfBlobUrl && !isCompiling && !hasCompiledInitialRef.current) {
      hasCompiledInitialRef.current = true;
      void handleCompile(texCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texCode, pdfBlobUrl]);

  // Debounced auto-recompile when editing in Visual mode so live preview stays current
  const scheduleLiveRecompile = (nextTex: string) => {
    if (debounceCompileTimerRef.current) {
      clearTimeout(debounceCompileTimerRef.current);
    }
    debounceCompileTimerRef.current = setTimeout(() => {
      void handleCompile(nextTex);
    }, 950);
  };

  useEffect(() => {
    return () => {
      if (debounceCompileTimerRef.current) {
        clearTimeout(debounceCompileTimerRef.current);
      }
    };
  }, []);

  const handleCompile = async (sourceOverride?: string) => {
    const source = sourceOverride ?? texCode;
    if (!source.trim()) return;

    setIsCompiling(true);
    setErrorLog(null);

    try {
      const result = await compileLatex(source, "pdflatex");
      setPdfBase64(result.pdfBase64);
      setEngineUsed(result.engineUsed);
      setCompileDuration(result.compileDurationMs);

      const byteCharacters = atob(result.pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });

      if (
        pdfBlobUrl &&
        typeof URL !== "undefined" &&
        typeof URL.revokeObjectURL === "function" &&
        !pdfBlobUrl.startsWith("data:")
      ) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
      const url =
        typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(blob)
          : `data:application/pdf;base64,${result.pdfBase64}`;
      setPdfBlobUrl(url);
    } catch (err: any) {
      let rawLog = err.log || err.message || "Compilation failed. Check LaTeX syntax.";
      if (typeof rawLog === "string" && rawLog.includes("<html") && rawLog.includes("414")) {
        rawLog = "Request size exceeded URI limits. Switched to direct POST multipart compilation.";
      } else if (typeof rawLog === "string" && rawLog.startsWith("<") && rawLog.includes("</")) {
        rawLog = rawLog.replace(/<[^>]*>?/gm, " ").replace(/\s+/g, " ").trim();
      }
      setErrorLog(rawLog);
    } finally {
      setIsCompiling(false);
    }
  };

  const applyDraftUpdate = (
    updater: (prev: ResumeExtraction) => ResumeExtraction,
    recompileSoon = true
  ) => {
    setDraftResume((prev) => {
      const next = updater(prev);
      onDraftChange?.(next);
      const freshTex = generateLatexFromResume(next, {
        templateId,
        font,
        margin,
      });
      setTexCode(freshTex);
      if (recompileSoon) {
        scheduleLiveRecompile(freshTex);
      }
      return next;
    });
  };

  const handleTemplateChange = (newTemplateId: LatexTemplateId) => {
    setTemplateId(newTemplateId);
    const newFont: LatexFontId = newTemplateId === "minimal-ats" ? "helvetica" : font;
    setFont(newFont);
    const fresh = generateLatexFromResume(draftResume, {
      templateId: newTemplateId,
      font: newFont,
      margin,
    });
    setTexCode(fresh);
    hasCompiledInitialRef.current = false;
    setPdfBlobUrl(null);
  };

  const handleFontChange = (newFont: LatexFontId) => {
    setFont(newFont);
    const fresh = generateLatexFromResume(draftResume, {
      templateId,
      font: newFont,
      margin,
    });
    setTexCode(fresh);
    hasCompiledInitialRef.current = false;
    setPdfBlobUrl(null);
  };

  const handleMarginChange = (newMargin: LatexMargin) => {
    setMargin(newMargin);
    const fresh = generateLatexFromResume(draftResume, {
      templateId,
      font,
      margin: newMargin,
    });
    setTexCode(fresh);
    hasCompiledInitialRef.current = false;
    setPdfBlobUrl(null);
  };

  const handleAutoFitOnePage = () => {
    setMargin("compact");
    const fresh = generateLatexFromResume(draftResume, {
      templateId,
      font,
      margin: "compact",
    });
    setTexCode(fresh);
    hasCompiledInitialRef.current = false;
    setPdfBlobUrl(null);
  };

  const handleSyncFromProfile = () => {
    if (!resume) {
      if (onNavigate) onNavigate("resume_upload");
      return;
    }
    const resetDraft = cloneResume(resume);
    setDraftResume(resetDraft);
    onDraftChange?.(resetDraft);
    setRewriteNotice(null);
    setRewriteError(null);
    const fresh = generateLatexFromResume(resetDraft, {
      templateId,
      font,
      margin,
      tailored: tailoredResume,
    });
    setTexCode(fresh);
    hasCompiledInitialRef.current = false;
    setPdfBlobUrl(null);
    setErrorLog(null);
  };

  const handleAiRewriteForJob = async () => {
    setIsRewriting(true);
    setRewriteError(null);
    try {
      const result = await rewriteResumeDraft({
        resume: draftResume,
        job: job || null,
        instruction: aiInstruction.trim() || undefined,
      });
      setDraftResume(result.resume);
      onDraftChange?.(result.resume);
      setRewriteNotice({
        engineUsed: result.engineUsed,
        changesSummary: result.changesSummary,
        cached: result.cached,
      });
      const fresh = generateLatexFromResume(result.resume, {
        templateId,
        font,
        margin,
      });
      setTexCode(fresh);
      void handleCompile(fresh);
    } catch (err: any) {
      setRewriteError(err.message || "AI tailoring request failed.");
    } finally {
      setIsRewriting(false);
    }
  };

  const handleDownloadPdf = async () => {
    let currentBlobUrl = pdfBlobUrl;

    if (!currentBlobUrl && texCode.trim()) {
      setIsCompiling(true);
      setErrorLog(null);
      try {
        const result = await compileLatex(texCode, "pdflatex");
        setPdfBase64(result.pdfBase64);
        setEngineUsed(result.engineUsed);
        setCompileDuration(result.compileDurationMs);

        const byteCharacters = atob(result.pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "application/pdf" });
        currentBlobUrl =
          typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
            ? URL.createObjectURL(blob)
            : `data:application/pdf;base64,${result.pdfBase64}`;
        setPdfBlobUrl(currentBlobUrl);
      } catch (err: any) {
        const rawLog = err.log || err.message || "Compilation failed. Check LaTeX syntax.";
        setErrorLog(rawLog);
        setIsCompiling(false);
        return;
      } finally {
        setIsCompiling(false);
      }
    }

    if (currentBlobUrl) {
      const a = document.createElement("a");
      a.href = currentBlobUrl;
      const downloadName = (draftResume.profile.name || "Resume").replace(/\s+/g, "_");
      a.download = `${downloadName}_ATS.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleDownloadTex = () => {
    const blob = new Blob([texCode], { type: "text/x-tex;charset=utf-8" });
    const url =
      typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(blob)
        : `data:text/x-tex;charset=utf-8,${encodeURIComponent(texCode)}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(draftResume.profile.name || "resume").toLowerCase().replace(/\s+/g, "_")}.tex`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (
      typeof URL !== "undefined" &&
      typeof URL.revokeObjectURL === "function" &&
      !url.startsWith("data:")
    ) {
      URL.revokeObjectURL(url);
    }
  };

  const handleCopyTex = () => {
    navigator.clipboard.writeText(texCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;

      const newCode = texCode.substring(0, start) + "  " + texCode.substring(end);
      setTexCode(newCode);

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    }
  };

  const addSkill = () => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    if (draftResume.skillsClaimed.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkillInput("");
      return;
    }
    applyDraftUpdate((prev) => ({
      ...prev,
      skillsClaimed: [...prev.skillsClaimed, trimmed],
    }));
    setNewSkillInput("");
  };

  const lineCount = texCode.split("\n").length;

  const sectionTabs: Array<{ id: VisualSection; label: string; icon: React.ReactNode }> = [
    { id: "profile", label: "Profile", icon: <User size={13} strokeWidth={1.5} /> },
    { id: "summary", label: "Summary", icon: <FileText size={13} strokeWidth={1.5} /> },
    { id: "skills", label: "Skills", icon: <Wrench size={13} strokeWidth={1.5} /> },
    { id: "experience", label: "Experience", icon: <Briefcase size={13} strokeWidth={1.5} /> },
    { id: "projects", label: "Projects", icon: <FolderGit2 size={13} strokeWidth={1.5} /> },
    { id: "education", label: "Education", icon: <GraduationCap size={13} strokeWidth={1.5} /> },
  ];

  return (
    <div className="space-y-4 pb-12" data-testid="latex-studio-view">
      {/* Top Header & Action Bar */}
      <div className="bg-surface-canvas border border-border-subtle rounded-lg p-5 shadow-subtle">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-brand-light text-brand-blue rounded-md border border-border-active-soft shrink-0">
              <FileCode size={22} strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-semibold text-content-primary tracking-tight">
                  LaTeX Resume Studio & Visual Editor
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-sm bg-emerald-500/10 text-status-success border border-emerald-500/20">
                  <CheckCircle2 size={12} strokeWidth={1.5} />
                  100% Free Compiler
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-0.5">
                Edit resume sections visually or switch to raw LaTeX — compiles live into an ATS-compliant PDF without leaving SkillTwin.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncFromProfile}
              className="px-3 py-1.5 bg-surface-muted hover:bg-surface-subtle border border-border-subtle text-content-primary text-xs font-medium rounded-md transition-colors flex items-center gap-1.5"
              title="Reset draft from your uploaded SkillTwin resume"
              data-testid="sync-profile-btn"
            >
              <RefreshCw size={14} strokeWidth={1.5} className="text-brand-blue" />
              <span>Sync from Profile</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTex}
              className="px-3 py-1.5 border border-border-subtle hover:bg-surface-subtle text-content-secondary text-xs font-medium rounded-md transition-colors flex items-center gap-1.5"
              title="Download .tex source code"
              data-testid="download-tex-btn"
            >
              <Code2 size={14} strokeWidth={1.5} />
              <span>Download .tex</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isCompiling || !texCode.trim()}
              className="px-3 py-1.5 border border-border-active-soft bg-brand-light hover:opacity-90 text-brand-blue text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
              title="Download compiled ATS PDF"
              data-testid="download-pdf-btn"
            >
              {isCompiling && !pdfBlobUrl ? (
                <>
                  <RefreshCw size={14} strokeWidth={1.5} className="animate-spin" />
                  <span>Preparing PDF...</span>
                </>
              ) : (
                <>
                  <Download size={14} strokeWidth={1.5} />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCompile()}
              disabled={isCompiling || !texCode.trim()}
              className="px-4 py-1.5 bg-brand-blue hover:bg-brand-dark text-white text-xs font-semibold rounded-md shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50"
              data-testid="compile-latex-btn"
            >
              {isCompiling ? (
                <>
                  <RefreshCw size={14} strokeWidth={1.5} className="animate-spin" />
                  <span>Compiling...</span>
                </>
              ) : (
                <>
                  <Play size={14} strokeWidth={1.5} fill="currentColor" />
                  <span>Compile PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ATS Compliance Highlights Bar */}
        <div className="mt-4 pt-3.5 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-content-secondary">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={14} strokeWidth={1.5} className="text-status-success shrink-0" />
            <span>Single-column ATS format</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={14} strokeWidth={1.5} className="text-status-success shrink-0" />
            <span>glyphtounicode Unicode mapping</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={14} strokeWidth={1.5} className="text-status-success shrink-0" />
            <span>No multi-column parser traps</span>
          </div>
          <div className="flex items-center gap-1.5 text-content-muted">
            <Info size={14} strokeWidth={1.5} className="text-brand-blue shrink-0" />
            <span>Auto-saved across refreshes</span>
          </div>
        </div>
      </div>

      {/* Template Selection, Typography & Smart 1-Page Budgeting Bar */}
      <div className="bg-surface-canvas border border-border-subtle rounded-lg p-4 shadow-subtle space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Template Selector Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-content-primary mr-1 flex items-center gap-1.5">
              <Sliders size={14} strokeWidth={1.5} className="text-brand-blue" />
              <span>ATS Template:</span>
            </span>

            <button
              type="button"
              onClick={() => handleTemplateChange("jakes-resume")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                templateId === "jakes-resume"
                  ? "bg-brand-blue text-white shadow-sm"
                  : "bg-surface-muted hover:bg-surface-subtle border border-border-subtle text-content-secondary"
              }`}
              data-testid="template-jakes-btn"
            >
              <FileText size={14} strokeWidth={1.5} />
              <span>Jake's Resume</span>
            </button>

            <button
              type="button"
              onClick={() => handleTemplateChange("minimal-ats")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                templateId === "minimal-ats"
                  ? "bg-brand-blue text-white shadow-sm"
                  : "bg-surface-muted hover:bg-surface-subtle border border-border-subtle text-content-secondary"
              }`}
              data-testid="template-minimal-btn"
            >
              <FileCode size={14} strokeWidth={1.5} />
              <span>Minimalist Swiss</span>
            </button>

            <button
              type="button"
              onClick={() => handleTemplateChange("executive-standard")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                templateId === "executive-standard"
                  ? "bg-brand-blue text-white shadow-sm"
                  : "bg-surface-muted hover:bg-surface-subtle border border-border-subtle text-content-secondary"
              }`}
              data-testid="template-executive-btn"
            >
              <ShieldCheck size={14} strokeWidth={1.5} />
              <span>Executive Standard</span>
            </button>
          </div>

          {/* Typography & Margins Controls */}
          <div className="flex items-center gap-3 text-xs flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-content-muted">Font:</span>
              <select
                value={font}
                onChange={(e) => handleFontChange(e.target.value as LatexFontId)}
                className="px-2 py-1 bg-surface-subtle border border-border-subtle rounded-md text-xs font-medium text-content-primary"
                data-testid="font-select"
              >
                <option value="computer-modern">Computer Modern</option>
                <option value="helvetica">Helvetica (Sans)</option>
                <option value="times">Times Roman (Serif)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-content-muted">Margin:</span>
              <select
                value={margin}
                onChange={(e) => handleMarginChange(e.target.value as LatexMargin)}
                className="px-2 py-1 bg-surface-subtle border border-border-subtle rounded-md text-xs font-medium text-content-primary"
                data-testid="margin-select"
              >
                <option value="compact">Compact (High Density)</option>
                <option value="normal">Normal (0.5in ATS)</option>
                <option value="spacious">Spacious (Executive)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Smart 1-Page Budgeting Indicator */}
        <div className="pt-2.5 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-content-muted font-medium">Page Budget:</span>
            {pageBudget.status === "optimal-one-page" && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-emerald-500/10 text-status-success border border-emerald-500/20 font-medium text-xs tabular-nums"
                data-testid="budget-status-optimal"
              >
                <CheckCircle2 size={12} strokeWidth={1.5} />
                <span>Optimal 1-Page Fit ({pageBudget.estimatedLines} lines)</span>
              </span>
            )}
            {pageBudget.status === "risk-overflow" && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-amber-500/10 text-amber-600 border border-amber-500/20 font-medium text-xs tabular-nums"
                data-testid="budget-status-risk"
              >
                <AlertTriangle size={12} strokeWidth={1.5} />
                <span>Risk of 2-Page Overflow ({pageBudget.estimatedLines} lines)</span>
              </span>
            )}
            {pageBudget.status === "two-pages-plus" && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-brand-light text-brand-blue border border-border-active-soft font-medium text-xs tabular-nums"
                data-testid="budget-status-twopage"
              >
                <FileText size={12} strokeWidth={1.5} />
                <span>Senior 2-Page Format ({pageBudget.estimatedPages} pages)</span>
              </span>
            )}

            <span className="text-content-muted text-xs hidden sm:inline">
              • {pageBudget.recommendation}
            </span>
          </div>

          {pageBudget.status === "risk-overflow" && margin !== "compact" && (
            <button
              type="button"
              onClick={handleAutoFitOnePage}
              className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 rounded-sm font-medium text-xs transition-colors flex items-center gap-1 self-start sm:self-auto"
              data-testid="autofit-btn"
            >
              <span>Auto-Fit to 1 Page</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split-Screen Builder (Visual Editor / Raw LaTeX Left + Live PDF Preview Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Visual Resume Editor & Synchronized LaTeX Source */}
        <div className="xl:col-span-6 min-w-0 bg-surface-canvas border border-border-subtle rounded-lg flex flex-col shadow-subtle overflow-hidden xl:h-[780px]">
          {/* Mode Bar: Visual Editor vs Raw LaTeX */}
          <div className="px-4 py-2.5 bg-surface-subtle border-b border-border-subtle flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-0.5 bg-surface-muted rounded-md border border-border-subtle">
              <button
                type="button"
                onClick={() => setEditorMode("visual")}
                data-testid="mode-visual-btn"
                className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  editorMode === "visual"
                    ? "bg-surface-canvas text-content-primary shadow-sm"
                    : "text-content-secondary hover:text-content-primary"
                }`}
              >
                <Sliders size={13} strokeWidth={1.5} />
                <span>Visual Editor</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("tex")}
                data-testid="mode-tex-btn"
                className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  editorMode === "tex"
                    ? "bg-surface-canvas text-content-primary shadow-sm"
                    : "text-content-secondary hover:text-content-primary"
                }`}
              >
                <Code2 size={13} strokeWidth={1.5} />
                <span>Raw LaTeX</span>
              </button>
            </div>

            {editorMode === "tex" ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-content-muted font-mono tabular-nums">{lineCount} lines</span>
                <button
                  type="button"
                  onClick={() => setEditorFontSize((prev) => Math.max(11, prev - 1))}
                  className="px-1.5 py-0.5 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary font-mono text-xs"
                  title="Decrease font size"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setEditorFontSize((prev) => Math.min(18, prev + 1))}
                  className="px-1.5 py-0.5 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary font-mono text-xs"
                  title="Increase font size"
                >
                  A+
                </button>
                <button
                  type="button"
                  onClick={handleCopyTex}
                  className="px-2 py-0.5 rounded-sm bg-surface-canvas border border-border-subtle text-content-secondary flex items-center gap-1 text-xs"
                  title="Copy LaTeX source code"
                >
                  {copied ? <Check size={12} className="text-status-success" /> : <Copy size={12} />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            ) : (
              <span className="text-xs text-content-muted">
                Live edits sync straight to ATS PDF
              </span>
            )}
          </div>

          {/* VISUAL EDITOR CONTENT */}
          {editorMode === "visual" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              {/* Gemini AI Tailor Bar */}
              <div className="p-3.5 bg-surface-subtle border-b border-border-subtle space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs">
                    <Wand2 size={14} strokeWidth={1.5} className="text-brand-blue shrink-0" />
                    <span className="font-semibold text-content-primary">
                      {job
                        ? `Target Role: ${job.title}${job.company ? ` (${job.company})` : ""}`
                        : "AI Resume Tailoring (Free Gemini Tier)"}
                    </span>
                  </div>
                  {!job && onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate("jd_upload")}
                      className="text-xs text-brand-blue hover:underline font-medium"
                    >
                      Attach Target JD
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={aiInstruction}
                    onChange={(e) => setAiInstruction(e.target.value)}
                    placeholder={
                      job
                        ? "Optional focus (e.g., Emphasize distributed systems & TypeScript)..."
                        : "Focus instruction (e.g., Backend Engineer with Node.js & Redis)..."
                    }
                    className="flex-1 text-xs px-3 py-1.5 bg-surface-canvas border border-border-subtle rounded-md text-content-primary"
                    data-testid="ai-rewrite-instruction-input"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAiRewriteForJob()}
                    disabled={isRewriting}
                    data-testid="ai-rewrite-btn"
                    className="px-3.5 py-1.5 bg-brand-blue hover:bg-brand-dark text-white text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
                  >
                    {isRewriting ? (
                      <>
                        <RefreshCw size={13} strokeWidth={1.5} className="animate-spin" />
                        <span>Tailoring...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 size={13} strokeWidth={1.5} />
                        <span>AI Rewrite for Target JD</span>
                      </>
                    )}
                  </button>
                </div>

                {rewriteNotice && (
                  <div className="p-2.5 bg-surface-canvas border border-border-subtle rounded-md text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-status-success flex items-center gap-1.5">
                        <CheckCircle2 size={13} strokeWidth={1.5} />
                        Draft tailored via{" "}
                        {rewriteNotice.engineUsed === "gemini-api"
                          ? "Gemini AI"
                          : "Deterministic Engine"}
                      </span>
                      {rewriteNotice.cached && (
                        <span className="text-xs font-mono text-content-muted">Cached</span>
                      )}
                    </div>
                    <ul className="list-disc pl-4 text-content-secondary space-y-0.5">
                      {rewriteNotice.changesSummary.slice(0, 3).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {rewriteError && (
                  <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-md text-xs text-status-error">
                    {rewriteError}
                  </div>
                )}
              </div>

              {/* Section Navigation Tabs */}
              <div className="px-3 py-2 border-b border-border-subtle flex items-center gap-1 overflow-x-auto bg-surface-canvas">
                {sectionTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSection(tab.id)}
                    data-testid={`visual-tab-${tab.id}`}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      activeSection === tab.id
                        ? "bg-brand-light text-brand-blue border border-border-active-soft"
                        : "text-content-secondary hover:bg-surface-subtle hover:text-content-primary border border-transparent"
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Section Form Workspace */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeSection === "profile" && (
                  <div className="space-y-3" data-testid="visual-section-profile">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1 text-xs">
                        <span className="font-medium text-content-secondary">Full Name</span>
                        <input
                          type="text"
                          value={draftResume.profile.name || ""}
                          onChange={(e) =>
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, name: e.target.value },
                            }))
                          }
                          data-testid="input-profile-name"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs">
                        <span className="font-medium text-content-secondary">Email</span>
                        <input
                          type="email"
                          value={draftResume.profile.email || ""}
                          onChange={(e) =>
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, email: e.target.value },
                            }))
                          }
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs">
                        <span className="font-medium text-content-secondary">Location</span>
                        <input
                          type="text"
                          value={draftResume.profile.location || ""}
                          onChange={(e) =>
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, location: e.target.value },
                            }))
                          }
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs">
                        <span className="font-medium text-content-secondary">GitHub URL</span>
                        <input
                          type="url"
                          value={draftResume.profile.githubUrl || ""}
                          onChange={(e) =>
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, githubUrl: e.target.value },
                            }))
                          }
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                        <span className="font-medium text-content-secondary">LinkedIn URL</span>
                        <input
                          type="url"
                          value={draftResume.profile.linkedinUrl || ""}
                          onChange={(e) =>
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, linkedinUrl: e.target.value },
                            }))
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}

                {activeSection === "summary" && (
                  <div className="space-y-2" data-testid="visual-section-summary">
                    <label className="flex flex-col gap-1.5 text-xs">
                      <span className="font-medium text-content-secondary">
                        Professional Summary
                      </span>
                      <textarea
                        rows={5}
                        value={draftResume.profile.summary || ""}
                        onChange={(e) =>
                          applyDraftUpdate((prev) => ({
                            ...prev,
                            profile: { ...prev.profile, summary: e.target.value },
                          }))
                        }
                        placeholder="Concise summary tailored to the target role..."
                        data-testid="input-profile-summary"
                      />
                    </label>
                    <p className="text-xs text-content-muted">
                      Keep summaries under 3 lines for single-page ATS readability.
                    </p>
                  </div>
                )}

                {activeSection === "skills" && (
                  <div className="space-y-3" data-testid="visual-section-skills">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSkillInput}
                        onChange={(e) => setNewSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Add skill (e.g., Kubernetes, GraphQL)..."
                        className="flex-1 text-xs"
                        data-testid="input-new-skill"
                      />
                      <button
                        type="button"
                        onClick={addSkill}
                        className="px-3 py-1.5 bg-brand-blue hover:bg-brand-dark text-white text-xs font-medium rounded-md flex items-center gap-1"
                        data-testid="add-skill-btn"
                      >
                        <Plus size={13} strokeWidth={1.5} />
                        <span>Add</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {draftResume.skillsClaimed.map((skill, idx) => (
                        <span
                          key={`${skill}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface-subtle border border-border-subtle rounded-sm text-xs text-content-primary"
                        >
                          <span>{skill}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${skill}`}
                            onClick={() =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                skillsClaimed: prev.skillsClaimed.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-content-muted hover:text-status-error"
                          >
                            <Trash2 size={11} strokeWidth={1.5} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {activeSection === "experience" && (
                  <div className="space-y-4" data-testid="visual-section-experience">
                    {draftResume.experience.map((exp, expIdx) => (
                      <div
                        key={expIdx}
                        className="p-3.5 bg-surface-subtle border border-border-subtle rounded-md space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-content-primary">
                            Role #{expIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                experience: prev.experience.filter((_, i) => i !== expIdx),
                              }))
                            }
                            className="text-xs text-status-error hover:underline flex items-center gap-1"
                          >
                            <Trash2 size={12} strokeWidth={1.5} />
                            <span>Remove Role</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={exp.role}
                            placeholder="Job Title"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item, i) =>
                                  i === expIdx ? { ...item, role: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={exp.company}
                            placeholder="Company"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item, i) =>
                                  i === expIdx ? { ...item, company: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={exp.startDate || ""}
                            placeholder="Start Date (e.g., 2022)"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item, i) =>
                                  i === expIdx ? { ...item, startDate: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={exp.endDate || ""}
                            placeholder="End Date (e.g., Present)"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item, i) =>
                                  i === expIdx ? { ...item, endDate: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-content-secondary">
                              Impact Bullets
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                applyDraftUpdate((prev) => ({
                                  ...prev,
                                  experience: prev.experience.map((item, i) =>
                                    i === expIdx
                                      ? {
                                          ...item,
                                          bullets: [
                                            ...(item.bullets || []),
                                            "Delivered measurable engineering outcome...",
                                          ],
                                        }
                                      : item
                                  ),
                                }))
                              }
                              className="text-xs text-brand-blue hover:underline flex items-center gap-1"
                            >
                              <Plus size={12} strokeWidth={1.5} />
                              <span>Add Bullet</span>
                            </button>
                          </div>

                          {(exp.bullets || []).map((bullet, bIdx) => (
                            <div key={bIdx} className="flex gap-2 items-start">
                              <textarea
                                rows={2}
                                value={bullet}
                                className="flex-1 text-xs"
                                onChange={(e) =>
                                  applyDraftUpdate((prev) => ({
                                    ...prev,
                                    experience: prev.experience.map((item, i) =>
                                      i === expIdx
                                        ? {
                                            ...item,
                                            bullets: item.bullets.map((b, bi) =>
                                              bi === bIdx ? e.target.value : b
                                            ),
                                          }
                                        : item
                                    ),
                                  }))
                                }
                              />
                              <button
                                type="button"
                                aria-label="Remove bullet"
                                onClick={() =>
                                  applyDraftUpdate((prev) => ({
                                    ...prev,
                                    experience: prev.experience.map((item, i) =>
                                      i === expIdx
                                        ? {
                                            ...item,
                                            bullets: item.bullets.filter((_, bi) => bi !== bIdx),
                                          }
                                        : item
                                    ),
                                  }))
                                }
                                className="p-1.5 text-content-muted hover:text-status-error"
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        applyDraftUpdate((prev) => ({
                          ...prev,
                          experience: [
                            ...prev.experience,
                            {
                              company: "New Company",
                              role: "Software Engineer",
                              startDate: "2024",
                              endDate: "Present",
                              current: true,
                              location: "Remote",
                              bullets: ["Engineered scalable full-stack features."],
                              technologies: [],
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 border border-dashed border-border-strong rounded-md text-xs font-medium text-brand-blue hover:bg-surface-subtle flex items-center justify-center gap-1.5"
                    >
                      <Plus size={14} strokeWidth={1.5} />
                      <span>Add Experience Entry</span>
                    </button>
                  </div>
                )}

                {activeSection === "projects" && (
                  <div className="space-y-4" data-testid="visual-section-projects">
                    {draftResume.projects.map((proj, pIdx) => (
                      <div
                        key={pIdx}
                        className="p-3.5 bg-surface-subtle border border-border-subtle rounded-md space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-content-primary">
                            Project #{pIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                projects: prev.projects.filter((_, i) => i !== pIdx),
                              }))
                            }
                            className="text-xs text-status-error hover:underline flex items-center gap-1"
                          >
                            <Trash2 size={12} strokeWidth={1.5} />
                            <span>Remove</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={proj.name}
                            placeholder="Project Name"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                projects: prev.projects.map((item, i) =>
                                  i === pIdx ? { ...item, name: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={(proj.technologies || []).join(", ")}
                            placeholder="Tech Stack (comma separated)"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                projects: prev.projects.map((item, i) =>
                                  i === pIdx
                                    ? {
                                        ...item,
                                        technologies: e.target.value
                                          .split(",")
                                          .map((t) => t.trim())
                                          .filter(Boolean),
                                      }
                                    : item
                                ),
                              }))
                            }
                          />
                        </div>

                        <input
                          type="url"
                          value={proj.githubUrl || ""}
                          placeholder="Repository URL (optional)"
                          className="w-full"
                          onChange={(e) =>
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              projects: prev.projects.map((item, i) =>
                                i === pIdx ? { ...item, githubUrl: e.target.value } : item
                              ),
                            }))
                          }
                        />

                        <textarea
                          rows={2}
                          value={(proj.bullets && proj.bullets.length > 0 ? proj.bullets : [proj.description || ""]).join("\n")}
                          placeholder="One bullet per line..."
                          className="w-full text-xs"
                          onChange={(e) => {
                            const lines = e.target.value
                              .split("\n")
                              .map((l) => l.trim())
                              .filter(Boolean);
                            applyDraftUpdate((prev) => ({
                              ...prev,
                              projects: prev.projects.map((item, i) =>
                                i === pIdx
                                  ? {
                                      ...item,
                                      description: lines[0] || item.description,
                                      bullets: lines,
                                    }
                                  : item
                              ),
                            }));
                          }}
                        />
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        applyDraftUpdate((prev) => ({
                          ...prev,
                          projects: [
                            ...prev.projects,
                            {
                              name: "New Project",
                              role: "Creator",
                              description: "Built full-stack web application.",
                              technologies: ["TypeScript", "React"],
                              bullets: ["Built and deployed end-to-end production system."],
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 border border-dashed border-border-strong rounded-md text-xs font-medium text-brand-blue hover:bg-surface-subtle flex items-center justify-center gap-1.5"
                    >
                      <Plus size={14} strokeWidth={1.5} />
                      <span>Add Project</span>
                    </button>
                  </div>
                )}

                {activeSection === "education" && (
                  <div className="space-y-4" data-testid="visual-section-education">
                    {draftResume.education.map((edu, eduIdx) => (
                      <div
                        key={eduIdx}
                        className="p-3.5 bg-surface-subtle border border-border-subtle rounded-md space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-content-primary">
                            Education #{eduIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                education: prev.education.filter((_, i) => i !== eduIdx),
                              }))
                            }
                            className="text-xs text-status-error hover:underline flex items-center gap-1"
                          >
                            <Trash2 size={12} strokeWidth={1.5} />
                            <span>Remove</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={edu.institution}
                            placeholder="University / Institution"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                education: prev.education.map((item, i) =>
                                  i === eduIdx ? { ...item, institution: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={edu.degree}
                            placeholder="Degree (e.g., B.S. Computer Science)"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                education: prev.education.map((item, i) =>
                                  i === eduIdx ? { ...item, degree: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={edu.startDate || ""}
                            placeholder="Start Year"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                education: prev.education.map((item, i) =>
                                  i === eduIdx ? { ...item, startDate: e.target.value } : item
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={edu.endDate || ""}
                            placeholder="End Year"
                            onChange={(e) =>
                              applyDraftUpdate((prev) => ({
                                ...prev,
                                education: prev.education.map((item, i) =>
                                  i === eduIdx ? { ...item, endDate: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        applyDraftUpdate((prev) => ({
                          ...prev,
                          education: [
                            ...prev.education,
                            {
                              institution: "University Name",
                              degree: "B.S. in Computer Science",
                              startDate: "2020",
                              endDate: "2024",
                              fieldOfStudy: "Computer Science",
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 border border-dashed border-border-strong rounded-md text-xs font-medium text-brand-blue hover:bg-surface-subtle flex items-center justify-center gap-1.5"
                    >
                      <Plus size={14} strokeWidth={1.5} />
                      <span>Add Education</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* RAW LATEX SOURCE EDITOR (Kept mounted for instant synchronization & testability) */}
          <div className={editorMode === "tex" ? "flex-1 flex flex-col min-h-0" : "hidden"}>
            <div className="flex-1 relative bg-slate-950 flex font-mono min-h-[420px]">
              <textarea
                ref={textareaRef}
                value={texCode}
                onChange={(e) => setTexCode(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                style={{ fontSize: `${editorFontSize}px`, lineHeight: "1.55" }}
                className="flex-1 p-4 bg-transparent text-slate-100 font-mono resize-none focus:outline-none focus:ring-0 border-0 leading-relaxed selection:bg-blue-600/40"
                placeholder="% Type or paste your LaTeX resume code here..."
                data-testid="latex-editor-textarea"
              />
            </div>

            <div className="px-3 py-1.5 bg-slate-900 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <span>Engine: pdflatex | UTF-8</span>
              <span>Tab = 2 spaces</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live PDF Preview & Compilation Feedback */}
        <div className="xl:col-span-6 min-w-0 bg-surface-canvas border border-border-subtle rounded-lg flex flex-col shadow-subtle overflow-hidden h-[600px] xl:h-[780px]">
          {/* Preview Header */}
          <div className="px-4 py-2.5 bg-surface-subtle border-b border-border-subtle flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-medium text-content-primary">
              <FileText size={15} strokeWidth={1.5} className="text-brand-blue" />
              <span>Compiled PDF Document</span>
              {compileDuration && (
                <span className="text-xs text-content-muted tabular-nums">
                  ({(compileDuration / 1000).toFixed(2)}s)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(60, z - 10))}
                className="px-2 py-0.5 bg-surface-canvas border border-border-subtle rounded-sm hover:bg-surface-muted text-content-secondary text-xs"
                title="Zoom Out"
              >
                -
              </button>
              <span className="text-xs font-mono text-content-secondary min-w-[36px] text-center tabular-nums">
                {zoomLevel}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(160, z + 10))}
                className="px-2 py-0.5 bg-surface-canvas border border-border-subtle rounded-sm hover:bg-surface-muted text-content-secondary text-xs"
                title="Zoom In"
              >
                +
              </button>

              {pdfBlobUrl && (
                <a
                  href={pdfBlobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 text-content-secondary hover:text-brand-blue rounded-sm hover:bg-surface-canvas"
                  title="Open PDF in new window"
                >
                  <ExternalLink size={14} strokeWidth={1.5} />
                </a>
              )}
            </div>
          </div>

          {/* Preview Content Area */}
          <div className="flex-1 bg-surface-muted relative overflow-auto flex flex-col items-center p-3">
            {isCompiling && (
              <div className="absolute inset-0 bg-surface-canvas/85 z-20 flex flex-col items-center justify-center gap-2">
                <RefreshCw size={28} strokeWidth={1.5} className="animate-spin text-brand-blue" />
                <span className="text-xs font-semibold text-content-primary">
                  Compiling LaTeX document...
                </span>
                <span className="text-xs text-content-muted">
                  Building machine-readable ATS PDF via free engine
                </span>
              </div>
            )}

            {errorLog ? (
              <div className="w-full p-4 bg-red-500/10 border border-red-500/30 rounded-md text-xs space-y-2 my-auto">
                <div className="flex items-center gap-2 text-status-error font-semibold">
                  <AlertTriangle size={16} strokeWidth={1.5} />
                  <span>LaTeX Compilation Error</span>
                </div>
                <p className="text-content-secondary">
                  The TeX engine encountered a syntax error while processing your code:
                </p>
                <pre className="p-3 bg-slate-950 text-red-200 rounded-sm text-xs font-mono overflow-x-auto max-h-64 whitespace-pre-wrap">
                  {errorLog}
                </pre>
                <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-content-muted text-xs">
                    Tip: Special characters (%, $, &, _) must be escaped with a backslash in raw TeX.
                  </span>
                  <button
                    type="button"
                    onClick={handleSyncFromProfile}
                    className="px-3 py-1 bg-status-error text-white rounded-sm text-xs font-medium hover:opacity-90"
                  >
                    Reset to Valid Template
                  </button>
                </div>
              </div>
            ) : pdfBlobUrl ? (
              <div
                style={{
                  width: `${zoomLevel}%`,
                  height: "100%",
                  transition: "width 150ms ease-out",
                }}
                className="h-full flex flex-col items-center shadow-md bg-white rounded-sm overflow-hidden"
              >
                <iframe
                  src={
                    pdfBlobUrl.startsWith("data:")
                      ? pdfBlobUrl
                      : `${pdfBlobUrl}#view=FitH&toolbar=0`
                  }
                  title="PDF Preview"
                  className="w-full h-full border-0 min-h-[540px]"
                  data-testid="pdf-preview-iframe"
                />
              </div>
            ) : (
              <div className="my-auto text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-md bg-brand-light text-brand-blue mx-auto flex items-center justify-center">
                  <FileCode size={24} strokeWidth={1.5} />
                </div>
                <h3 className="font-semibold text-sm text-content-primary">
                  Ready to Compile ATS Resume
                </h3>
                <p className="text-xs text-content-secondary max-w-sm mx-auto">
                  Click Compile PDF to generate your ATS-friendly single-column resume preview.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCompile()}
                  className="px-4 py-2 bg-brand-blue hover:bg-brand-dark text-white text-xs font-medium rounded-md shadow-sm"
                >
                  Compile Now
                </button>
              </div>
            )}
          </div>

          {/* Preview Footer Engine Indicator */}
          <div className="px-3 py-1.5 bg-surface-subtle border-t border-border-subtle text-xs text-content-muted flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span className="truncate">Compiled with: {engineUsed}</span>
            </span>
            <span className="shrink-0">100% Free Open-Source TeX Service</span>
          </div>
        </div>
      </div>
    </div>
  );
};
