import React, { useEffect, useState } from "react";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Lock,
  ExternalLink,
  FileCode,
  Eye,
} from "lucide-react";
import { Button } from "../common/Button.js";
import { Card } from "../common/Card.js";
import { Badge } from "../common/Badge.js";
import { PipelineProgressBanner, type PipelineStage } from "../common/PipelineProgressBanner.js";
import type { ResumeExtraction } from "@skilltwin/contracts";
import type { ActiveScreen } from "../../types/navigation.js";

const RESUME_PIPELINE_STAGES: PipelineStage[] = [
  { upTo: 20, label: "Reading document structure & normalizing text..." },
  { upTo: 45, label: "Checking contact profile, experience & project entries..." },
  { upTo: 70, label: "Extracting canonical skills & mapping aliases..." },
  { upTo: 88, label: "Weighting work vs. project evidence & validating schema..." },
  { upTo: 100, label: "Building skill matrix & saving workspace snapshot..." },
];

interface ResumeUploadViewProps {
  currentResume: ResumeExtraction | null;
  onUploadFile?: (file: File) => void;
  onUploadText: (fileName: string, text: string) => void;
  onNavigate: (screen: ActiveScreen) => void;
  loading: boolean;
  errorMessage?: string | null;
  onClearError?: () => void;
}

export const ResumeUploadView: React.FC<ResumeUploadViewProps> = ({
  currentResume,
  onUploadFile,
  onUploadText,
  onNavigate,
  loading,
  errorMessage,
  onClearError,
}) => {
  const [activeTab, setActiveTab] = useState<"upload" | "paste">("upload");
  const [pastedText, setPastedText] = useState("");
  const [fileName, setFileName] = useState("Pasted_Resume.txt");
  const [dragActive, setDragActive] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState<string | null>(null);
  const [uploadedPdfMeta, setUploadedPdfMeta] = useState<{ name: string; sizeBytes: number } | null>(null);
  const [liveProgress, setLiveProgress] = useState(0);

  // Free temporary object URLs created for in-browser PDF previews so repeated file picks don't leak memory.
  useEffect(() => {
    return () => {
      if (
        uploadedPdfUrl &&
        typeof URL !== "undefined" &&
        typeof URL.revokeObjectURL === "function" &&
        !uploadedPdfUrl.startsWith("data:")
      ) {
        URL.revokeObjectURL(uploadedPdfUrl);
      }
    };
  }, [uploadedPdfUrl]);

  const currentStep: number = loading ? (liveProgress >= 65 ? 3 : 2) : currentResume ? 3 : 1;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      handleFileSelected(file);
    }
  };

  const handleFileSelected = (file: File) => {
    if (onClearError) onClearError();
    setSelectedFileName(file.name);

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (isPdf && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      if (uploadedPdfUrl && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(uploadedPdfUrl);
      }
      setUploadedPdfUrl(URL.createObjectURL(file));
      setUploadedPdfMeta({ name: file.name, sizeBytes: file.size });
    } else {
      if (uploadedPdfUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(uploadedPdfUrl);
      }
      setUploadedPdfUrl(null);
      setUploadedPdfMeta(null);
    }

    if (onUploadFile) {
      onUploadFile(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        onUploadText(file.name, content || "Resume content uploaded");
      };
      reader.readAsText(file);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Error Banner */}
      {errorMessage && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            background: "rgba(239, 68, 68, 0.12)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "#f87171",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "13px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
          {onClearError && (
            <button
              onClick={onClearError}
              style={{
                background: "transparent",
                border: "none",
                color: "#f87171",
                cursor: "pointer",
                fontSize: "12px",
                textDecoration: "underline",
              }}
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Header Info */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h2 style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "-0.03em" }}>
            Resume Evidence Ingestion
          </h2>
          <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginTop: "4px" }}>
            Upload your technical resume in PDF, DOCX, or text format. SkillTwin extracts claimed skills,
            projects, and work evidence for canonical taxonomy mapping.
          </p>
        </div>
      </div>

      {/* 4-Step Resume Workflow Stepper */}
      <div className="bg-surface-canvas border border-border-subtle rounded-lg p-3.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className={`w-5 h-5 rounded-full flex items-center justify-center font-semibold text-xs ${
            currentStep >= 1 ? "bg-brand-blue text-white" : "bg-surface-subtle text-content-secondary border border-border-subtle"
          }`}>
            1
          </span>
          <span className={`font-semibold ${currentStep === 1 ? "text-content-primary" : "text-content-secondary"}`}>
            Upload
          </span>
        </div>

        <div className="flex-1 mx-3 border-t border-border-subtle" />

        <div className="flex items-center gap-2">
          <span className={`w-5 h-5 rounded-full flex items-center justify-center font-semibold text-xs ${
            currentStep >= 2 ? "bg-brand-blue text-white" : "bg-surface-subtle text-content-secondary border border-border-subtle"
          }`}>
            2
          </span>
          <span className={`font-semibold ${currentStep === 2 ? "text-content-primary" : "text-content-secondary"}`}>
            Processing
          </span>
        </div>

        <div className="flex-1 mx-3 border-t border-border-subtle" />

        <div className="flex items-center gap-2">
          <span className={`w-5 h-5 rounded-full flex items-center justify-center font-semibold text-xs ${
            currentStep >= 3 ? "bg-brand-blue text-white" : "bg-surface-subtle text-content-secondary border border-border-subtle"
          }`}>
            3
          </span>
          <span className={`font-semibold ${currentStep === 3 ? "text-content-primary" : "text-content-secondary"}`}>
            Analysis
          </span>
        </div>

        <div className="flex-1 mx-3 border-t border-border-subtle" />

        <div className="flex items-center gap-2">
          <span className={`w-5 h-5 rounded-full flex items-center justify-center font-semibold text-xs ${
            currentStep >= 4 ? "bg-status-success text-white" : "bg-surface-subtle text-content-secondary border border-border-subtle"
          }`}>
            4
          </span>
          <span className={`font-semibold ${currentStep === 4 ? "text-content-primary" : "text-content-secondary"}`}>
            Results
          </span>
        </div>
      </div>

      {/* Progressive Pipeline Loading Banner */}
      <PipelineProgressBanner
        active={loading}
        title="Resume Intelligence Pipeline Active"
        targetLabel={selectedFileName ? `Ingesting ${selectedFileName}` : "Analyzing resume content"}
        stages={RESUME_PIPELINE_STAGES}
        rightCaption="Strict Non-Hallucination Active"
        onProgressChange={setLiveProgress}
      />

      {/* Upload Panel */}
      <div className={`grid grid-cols-1 ${currentResume ? "lg:grid-cols-12" : ""} gap-5`}>
        <div className={currentResume ? "lg:col-span-7" : "w-full"}>
          <Card
            title={
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <button
                  className={`tab-btn ${activeTab === "upload" ? "active" : ""}`}
                  onClick={() => setActiveTab("upload")}
                >
                  File Upload (PDF / Text)
                </button>
                <button
                  className={`tab-btn ${activeTab === "paste" ? "active" : ""}`}
                  onClick={() => setActiveTab("paste")}
                >
                  Direct Text Paste
                </button>
              </div>
            }
          >
          {activeTab === "upload" ? (
            <div>
              <div
                className={`dropzone ${dragActive ? "active" : ""}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => document.getElementById("resume-file-input")?.click()}
              >
                <input
                  id="resume-file-input"
                  type="file"
                  accept=".pdf,.docx,.txt"
                  style={{ display: "none" }}
                  onChange={(e) => e.target.files?.[0] && handleFileSelected(e.target.files[0])}
                />
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    background: "var(--bg-elevated)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                    color: "var(--text-accent)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <UploadCloud size={24} />
                </div>
                <h4 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "6px" }}>
                  Drag & drop your resume file here
                </h4>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
                  Supports PDF, DOCX, and TXT files (Max 5MB)
                </p>
                <Button variant="secondary" size="sm" loading={loading}>
                  Choose File from Computer
                </Button>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "16px",
                  fontSize: "12px",
                  color: "var(--text-muted)",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <CheckCircle2 size={14} strokeWidth={1.5} style={{ color: "var(--color-match)" }} />
                  <span>Client-side sanitized text pipeline</span>
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <Lock size={14} strokeWidth={1.5} />
                  <span>Never stored or shared publicly</span>
                </span>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: "12px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>
                  Document Name
                </label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    background: "var(--bg-canvas)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "13px",
                    fontFamily: "var(--font-mono)",
                  }}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>
                  Paste Resume Plain Text
                </label>
                <textarea
                  rows={10}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste the full text of your resume here (Contact, Skills, Projects, Experience, Education)..."
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    background: "var(--bg-canvas)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    fontSize: "12.5px",
                    fontFamily: "var(--font-mono)",
                    lineHeight: "1.5",
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <Button
                  variant="primary"
                  disabled={!pastedText.trim()}
                  loading={loading}
                  onClick={() => onUploadText(fileName, pastedText)}
                >
                  Analyze Pasted Resume
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Ingestion Status Summary (when active) */}
      {currentResume && (
        <div className="lg:col-span-5">
          <Card
            title="Active Ingestion Summary"
            action={<Badge variant="match">Extracted</Badge>}
            description={currentResume.fileName}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 bg-surface-subtle rounded-lg border border-border-subtle">
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 500 }}>
                    Candidate
                  </span>
                  <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", marginTop: "2px" }}>
                    {currentResume.profile.name || "Unknown"}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 500 }}>
                    Claimed Skills
                  </span>
                  <div className="tabular-nums" style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-accent)", marginTop: "2px" }}>
                    {currentResume.skillsClaimed.length} Skills
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 500 }}>
                    Projects Detected
                  </span>
                  <div className="tabular-nums" style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", marginTop: "2px" }}>
                    {currentResume.projects.length} Projects
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 500 }}>
                    Experience Roles
                  </span>
                  <div className="tabular-nums" style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", marginTop: "2px" }}>
                    {currentResume.experience.length} Roles
                  </div>
                </div>
              </div>

              <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", lineHeight: "1.6", display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <CheckCircle2 size={14} strokeWidth={1.5} style={{ color: "var(--color-match)", flexShrink: 0 }} />
                  <span className="tabular-nums">Clean text extraction complete ({currentResume.rawText.length} characters parsed).</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <CheckCircle2 size={14} strokeWidth={1.5} style={{ color: "var(--color-match)", flexShrink: 0 }} />
                  <span>Claimed skills indexed for canonical taxonomy normalization.</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "8px", flexWrap: "wrap" }}>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<ArrowRight size={13} />}
                  onClick={() => onNavigate("skill_matrix")}
                >
                  Generate Skill Matrix
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<FileText size={13} />}
                  onClick={() => onNavigate("resume_view")}
                >
                  Inspect Structured Data
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
      </div>

      {/* Live Uploaded Resume Preview Panel */}
      {(uploadedPdfUrl || currentResume) && (
        <Card
          title="Uploaded Resume Preview"
          description={
            uploadedPdfUrl && uploadedPdfMeta
              ? `${uploadedPdfMeta.name} (${(uploadedPdfMeta.sizeBytes / 1024).toFixed(1)} KB) — Original PDF Preview`
              : currentResume
              ? `${currentResume.fileName} — Parsed Resume Document Preview`
              : undefined
          }
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {uploadedPdfUrl && (
                <a
                  href={uploadedPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border-subtle bg-surface-subtle hover:bg-surface-muted text-xs font-medium text-content-primary transition-colors"
                >
                  <ExternalLink size={13} strokeWidth={1.5} />
                  <span>Open PDF</span>
                </a>
              )}
              <Button
                variant="outline"
                size="sm"
                icon={<FileCode size={13} />}
                onClick={() => onNavigate("latex_studio")}
              >
                Edit &amp; Configure in Studio
              </Button>
            </div>
          }
        >
          <div data-testid="uploaded-resume-preview">
            {uploadedPdfUrl ? (
              <div className="rounded-md border border-border-subtle overflow-hidden bg-surface-muted">
                <iframe
                  src={`${uploadedPdfUrl}#view=FitH&toolbar=0`}
                  title="Uploaded Resume PDF Preview"
                  className="w-full h-[640px] border-0 bg-white"
                  data-testid="uploaded-pdf-preview-iframe"
                />
              </div>
            ) : currentResume ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-content-secondary bg-surface-subtle px-3 py-2 rounded-md border border-border-subtle">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye size={14} strokeWidth={1.5} className="text-brand-blue" />
                    <span>Showing extracted resume content from workspace session. Re-upload the PDF above to preview original formatting, or open Visual Studio to view compiled PDF.</span>
                  </span>
                </div>
                <pre
                  className="p-4 rounded-md border border-border-subtle bg-surface-subtle text-xs font-mono text-content-primary whitespace-pre-wrap leading-relaxed max-h-[420px] overflow-y-auto"
                  data-testid="uploaded-text-preview"
                >
                  {currentResume.rawText}
                </pre>
              </div>
            ) : null}
          </div>
        </Card>
      )}
    </div>
  );
};
