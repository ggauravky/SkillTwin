import React, { useState, useEffect } from "react";
import {
  User,
  Mail,
  Briefcase,
  Target,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  Save,
  X,
  FileText,
  BarChart2,
  RefreshCw,
  ExternalLink,
  Globe,
  Copy,
  Check,
  Eye,
  Lock,
  Share2,
  Code2,
  KeyRound,
} from "lucide-react";
import { Show, UserButton } from "@clerk/react";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";
import type { SafeUser, UpdateProfileRequest } from "@skilltwin/contracts";
import {
  updateUserProfile,
  checkUsernameAvailability,
} from "../../api/client.js";

interface ProfileViewProps {
  currentUser: SafeUser | null;
  onUpdateUser: (user: SafeUser) => void;
  onNavigate: (screen: string) => void;
  onOpenClerkAccount?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  onUpdateUser,
  onNavigate,
  onOpenClerkAccount,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name || "");
  const [targetRole, setTargetRole] = useState(currentUser?.profile?.targetRole || "Full Stack Developer");
  const [headline, setHeadline] = useState(currentUser?.profile?.headline || "");
  const [bio, setBio] = useState(currentUser?.profile?.bio || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Public Digital Twin Handle & Privacy Settings
  const [twinUsername, setTwinUsername] = useState(currentUser?.username || "");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [usernameMsg, setUsernameMsg] = useState<string>("");

  const [isPublic, setIsPublic] = useState<boolean>(currentUser?.publicSettings?.isPublic ?? true);
  const [allowRecruiterJdMatch, setAllowRecruiterJdMatch] = useState<boolean>(currentUser?.publicSettings?.allowRecruiterJdMatch ?? true);
  const [showGithubEvidence, setShowGithubEvidence] = useState<boolean>(currentUser?.publicSettings?.showGithubEvidence ?? true);
  const [showSkillMatrix, setShowSkillMatrix] = useState<boolean>(currentUser?.publicSettings?.showSkillMatrix ?? true);
  const [showProjects, setShowProjects] = useState<boolean>(currentUser?.publicSettings?.showProjects ?? true);
  const [contactEmailVisible, setContactEmailVisible] = useState<boolean>(currentUser?.publicSettings?.contactEmailVisible ?? false);
  const [customPitch, setCustomPitch] = useState<string>(currentUser?.publicSettings?.customPitch ?? "");
  const [savingTwinSettings, setSavingTwinSettings] = useState(false);
  const [twinSaveMessage, setTwinSaveMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setTargetRole(currentUser.profile?.targetRole || "Full Stack Developer");
      setHeadline(currentUser.profile?.headline || "");
      setBio(currentUser.profile?.bio || "");
      setTwinUsername(currentUser.username || "");
      setIsPublic(currentUser.publicSettings?.isPublic ?? true);
      setAllowRecruiterJdMatch(currentUser.publicSettings?.allowRecruiterJdMatch ?? true);
      setShowGithubEvidence(currentUser.publicSettings?.showGithubEvidence ?? true);
      setShowSkillMatrix(currentUser.publicSettings?.showSkillMatrix ?? true);
      setShowProjects(currentUser.publicSettings?.showProjects ?? true);
      setContactEmailVisible(currentUser.publicSettings?.contactEmailVisible ?? false);
      setCustomPitch(currentUser.publicSettings?.customPitch ?? "");
    }
  }, [currentUser]);

  // Username availability check with debounce
  useEffect(() => {
    const clean = twinUsername.trim().toLowerCase().replace(/^@+/, "");
    if (!clean) {
      setUsernameStatus("invalid");
      setUsernameMsg("Username cannot be empty.");
      return;
    }

    if (clean === (currentUser?.username || "").toLowerCase()) {
      setUsernameStatus("available");
      setUsernameMsg("Current username");
      return;
    }

    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(clean)) {
      setUsernameStatus("invalid");
      setUsernameMsg("Must be 3-30 letters, numbers, underscores or hyphens.");
      return;
    }

    setUsernameStatus("checking");
    setUsernameMsg("Checking availability...");

    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(clean);
        if (res.available) {
          setUsernameStatus("available");
          setUsernameMsg("Handle is available!");
        } else {
          setUsernameStatus("taken");
          setUsernameMsg(res.message || "Username is already taken.");
        }
      } catch (err: any) {
        setUsernameStatus("taken");
        setUsernameMsg(err.message || "Could not verify username.");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [twinUsername, currentUser?.username]);

  // Keep local state in sync when currentUser changes

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const updates: UpdateProfileRequest = {
        name: name.trim(),
        targetRole: targetRole.trim(),
        headline: headline.trim(),
        bio: bio.trim(),
      };
      const updated = await updateUserProfile(updates);
      onUpdateUser(updated);
      setIsEditing(false);
      setMessage({ text: "Profile updated successfully.", type: "success" });
    } catch (err: any) {
      setMessage({ text: err.message || "Failed to update profile.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (currentUser) {
      setName(currentUser.name);
      setTargetRole(currentUser.profile?.targetRole || "Full Stack Developer");
      setHeadline(currentUser.profile?.headline || "");
      setBio(currentUser.profile?.bio || "");
    }
    setIsEditing(false);
    setMessage(null);
  };

  const handleSaveTwinSettings = async () => {
    setSavingTwinSettings(true);
    setTwinSaveMessage(null);
    try {
      const cleanUsername = twinUsername.trim().toLowerCase().replace(/^@+/, "");
      if (!cleanUsername) {
        throw new Error("Public username cannot be empty.");
      }
      const updates: UpdateProfileRequest = {
        username: cleanUsername,
        publicSettings: {
          isPublic,
          allowRecruiterJdMatch,
          showGithubEvidence,
          showSkillMatrix,
          showProjects,
          contactEmailVisible,
          customPitch: customPitch.trim(),
        },
      };
      const updated = await updateUserProfile(updates);
      onUpdateUser(updated);
      setTwinSaveMessage({ text: "Public Twin dossier settings updated successfully!", type: "success" });
    } catch (err: any) {
      setTwinSaveMessage({ text: err.message || "Failed to update Public Twin settings.", type: "error" });
    } finally {
      setSavingTwinSettings(false);
    }
  };

  const handleCopyDossierLink = () => {
    if (typeof window !== "undefined") {
      const handle = (twinUsername || currentUser?.username || "profile").trim().toLowerCase().replace(/^@+/, "");
      const fullUrl = `${window.location.origin}/@${handle}`;
      navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handlePreviewDossier = () => {
    const handle = (twinUsername || currentUser?.username || "").trim().toLowerCase().replace(/^@+/, "");
    if (typeof window !== "undefined") {
      try {
        window.history.pushState(null, "", `/@${handle}`);
      } catch {
        // Ignore in restricted environments
      }
    }
    onNavigate("public_twin");
  };

  const handleShareLinkedIn = () => {
    if (typeof window !== "undefined") {
      const handle = (twinUsername || currentUser?.username || "profile").trim().toLowerCase().replace(/^@+/, "");
      const fullUrl = encodeURIComponent(`${window.location.origin}/@${handle}`);
      const title = encodeURIComponent(
        `Check out my Verified Digital Twin Dossier on SkillTwin — with verifiable code proof and instant recruiter JD fit matching!`
      );
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${fullUrl}&title=${title}`, "_blank");
    }
  };

  const initials = (name || currentUser?.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 animate-fade-in" data-testid="profile-page">
      {/* Top Banner Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-5">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-brand-blue font-bold text-2xl shadow-inner shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight" data-testid="profile-name">
                  {name || "Developer Profile"}
                </h1>
                {currentUser?.emailVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200" data-testid="verified-badge">
                    <CheckCircle2 size={15} />
                    <span>Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertTriangle size={15} />
                    <span>Unverified</span>
                  </span>
                )}
              </div>
              <p className="text-base font-semibold text-slate-700 mt-1" data-testid="profile-target-role">
                {targetRole}
              </p>
              <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5" data-testid="profile-email">
                <Mail size={15} className="text-slate-400" />
                <span>{currentUser?.email || "user@example.com"}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-2"
                data-testid="edit-profile-btn"
              >
                <Edit3 size={15} />
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCancel}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <X size={15} />
                  <span>Cancel</span>
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-5 py-2.5 bg-brand-blue hover:bg-brand-blue-hover text-white text-sm font-bold rounded-lg shadow-sm transition-colors flex items-center gap-2"
                  data-testid="save-profile-btn"
                >
                  {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
                  <span>Save Changes</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Feedback Alert */}
        {message && (
          <div
            className={`mt-4 p-3 rounded-lg text-sm font-medium ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Profile Details Form / Display */}
        <div className="mt-6 space-y-5">
          {isEditing ? (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-name-input" className="block text-sm font-bold text-slate-800 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="profile-name-input"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 text-base border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    data-testid="profile-edit-name-input"
                  />
                </div>
                <div>
                  <label htmlFor="profile-role-input" className="block text-sm font-bold text-slate-800 mb-1.5">
                    Target Engineering Role
                  </label>
                  <input
                    id="profile-role-input"
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Full Stack Engineer"
                    className="w-full px-4 py-2.5 text-base border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    data-testid="profile-edit-role-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-headline-input" className="block text-sm font-bold text-slate-800 mb-1.5">
                  Professional Headline
                </label>
                <input
                  id="profile-headline-input"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Full Stack Developer | React & Node.js"
                  className="w-full px-4 py-2.5 text-base border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  data-testid="profile-edit-headline-input"
                />
              </div>

              <div>
                <label htmlFor="profile-bio-input" className="block text-sm font-bold text-slate-800 mb-1.5">
                  Biography
                </label>
                <textarea
                  id="profile-bio-input"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a concise overview of your technical background, core focus areas, and career goals."
                  className="w-full px-4 py-2.5 text-base border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none leading-relaxed"
                  data-testid="profile-edit-bio-input"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  Professional Headline
                </div>
                <p className="text-base text-slate-900 font-semibold" data-testid="profile-headline-display">
                  {headline || "No headline provided yet."}
                </p>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  Bio
                </div>
                <p className="text-sm text-slate-700 leading-relaxed max-w-2xl" data-testid="profile-bio-display">
                  {bio || "Add a short bio describing your core competencies, systems background, and engineering interests."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Public Verified Twin Dossier & Handle (Feature 1) */}
      <div
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm"
        data-testid="public-twin-settings-card"
      >
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 flex items-center gap-2.5">
                <Globe size={20} className="text-brand-blue" />
                <span>Public "Verified Twin" Recruiter Dossier</span>
              </h2>
              {isPublic ? (
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full"
                  data-testid="twin-status-public"
                >
                  <Eye size={13} />
                  <span>Publicly Discoverable</span>
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full"
                  data-testid="twin-status-private"
                >
                  <Lock size={13} />
                  <span>Private Dossier</span>
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              Your public proof-of-work dossier turns your verified GitHub commits, projects, and skills into a shareable portfolio with an interactive recruiter job matching engine.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleCopyDossierLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg shadow-2xs transition-colors"
              data-testid="copy-twin-link-btn"
            >
              {copiedLink ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copiedLink ? "Copied" : "Copy Link"}</span>
            </button>

            <button
              type="button"
              onClick={handlePreviewDossier}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100/80 text-brand-blue text-sm font-semibold rounded-lg border border-blue-200 transition-colors"
              data-testid="preview-twin-btn"
            >
              <ExternalLink size={14} />
              <span>Preview Dossier</span>
            </button>

            <button
              type="button"
              onClick={handleShareLinkedIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] text-sm font-semibold rounded-lg border border-[#0A66C2]/30 transition-colors"
              title="Share Public Dossier on LinkedIn"
              data-testid="share-linkedin-twin-btn"
            >
              <Share2 size={14} />
              <span>LinkedIn</span>
            </button>
          </div>
        </div>

        {/* Feedback Alert for Public Twin */}
        {twinSaveMessage && (
          <div
            className={`mt-4 p-3.5 rounded-lg text-sm font-medium ${
              twinSaveMessage.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
            data-testid="twin-save-alert"
          >
            {twinSaveMessage.text}
          </div>
        )}

        {/* Configuration Body */}
        <div className="mt-6 space-y-6">
          {/* Username Handle Config */}
          <div>
            <label htmlFor="twin-username-input" className="block text-sm font-bold text-slate-800 mb-1.5">
              Public Handle & Personalized URL
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 flex items-center rounded-lg border border-slate-200 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20 bg-white">
                <span className="px-4 py-2.5 text-sm font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 select-none rounded-l-lg">
                  skilltwin.dev/@
                </span>
                <input
                  id="twin-username-input"
                  type="text"
                  value={twinUsername}
                  onChange={(e) => setTwinUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                  placeholder="your-unique-handle"
                  className="flex-1 px-4 py-2.5 text-base text-slate-900 focus:outline-none rounded-r-lg font-mono"
                  data-testid="twin-username-input"
                />
                <div className="pr-3.5 flex items-center gap-1.5 text-xs font-semibold">
                  {usernameStatus === "checking" && (
                    <span className="text-slate-400 flex items-center gap-1 text-xs">
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Checking...</span>
                    </span>
                  )}
                  {usernameStatus === "available" && (
                    <span className="text-emerald-600 flex items-center gap-1 text-xs" data-testid="username-available-badge">
                      <CheckCircle2 size={14} />
                      <span>{usernameMsg}</span>
                    </span>
                  )}
                  {usernameStatus === "taken" && (
                    <span className="text-rose-600 flex items-center gap-1 text-xs" data-testid="username-taken-badge">
                      <AlertTriangle size={14} />
                      <span>{usernameMsg}</span>
                    </span>
                  )}
                  {usernameStatus === "invalid" && (
                    <span className="text-amber-600 flex items-center gap-1 text-xs">
                      <AlertTriangle size={14} />
                      <span>{usernameMsg}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Unique handle containing 3 to 30 characters (letters, numbers, hyphens, and underscores).
            </p>
          </div>

          {/* Privacy & Feature Toggles Grid */}
          <div>
            <div className="text-xs font-medium text-slate-500 mb-3">
              Dossier Privacy & Recruiter Tools
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Toggle: Public Visibility */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                <div className="pr-2">
                  <div className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <Globe size={16} className="text-brand-blue" />
                    <span>Public Visibility</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Allow anyone with your link to view your verified portfolio. If disabled, profile shows a private notice.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPublic}
                  onClick={() => setIsPublic(!isPublic)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    isPublic ? "bg-brand-blue" : "bg-slate-300"
                  }`}
                  data-testid="toggle-public-visibility"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      isPublic ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Toggle: Recruiter JD Matcher */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                <div className="pr-2">
                  <div className="text-sm font-semibold text-slate-950 flex items-center gap-2">
                    <Target size={16} strokeWidth={1.5} className="text-brand-blue" />
                    <span>Recruiter JD Match Simulator</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Allow hiring managers to paste their open Job Description and instantly match requirements against your verified skills.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={allowRecruiterJdMatch}
                  onClick={() => setAllowRecruiterJdMatch(!allowRecruiterJdMatch)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-blue ${
                    allowRecruiterJdMatch ? "bg-brand-blue" : "bg-slate-300"
                  }`}
                  data-testid="toggle-recruiter-matcher"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      allowRecruiterJdMatch ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Toggle: GitHub Evidence */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                <div className="pr-2">
                  <div className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <Code2 size={16} className="text-slate-800" />
                    <span>Verified GitHub Citations</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Show verified commit counts, PR citations, repository breakdown, and proof-of-work badges.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showGithubEvidence}
                  onClick={() => setShowGithubEvidence(!showGithubEvidence)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    showGithubEvidence ? "bg-brand-blue" : "bg-slate-300"
                  }`}
                  data-testid="toggle-github-evidence"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      showGithubEvidence ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Toggle: Skill Matrix */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                <div className="pr-2">
                  <div className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <BarChart2 size={16} className="text-emerald-600" />
                    <span>Skill Matrix & Competencies</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Show categorized skill proficiencies (Frontend, Backend, Cloud, DB) with verified proof badges.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showSkillMatrix}
                  onClick={() => setShowSkillMatrix(!showSkillMatrix)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                    showSkillMatrix ? "bg-emerald-600" : "bg-slate-300"
                  }`}
                  data-testid="toggle-skill-matrix"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      showSkillMatrix ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Toggle: Star Projects */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                <div className="pr-2">
                  <div className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <FileText size={16} className="text-amber-600" />
                    <span>Projects Showcase</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Showcase key software projects with repository stats, tech stack tags, and live code proofs.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showProjects}
                  onClick={() => setShowProjects(!showProjects)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-600 ${
                    showProjects ? "bg-amber-600" : "bg-slate-300"
                  }`}
                  data-testid="toggle-projects"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      showProjects ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Toggle: Contact Email Visibility */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                <div className="pr-2">
                  <div className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <Mail size={16} className="text-blue-600" />
                    <span>Display Contact Email to Recruiters</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Show your verified contact address directly on your public dossier header for hiring managers.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={contactEmailVisible}
                  onClick={() => setContactEmailVisible(!contactEmailVisible)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    contactEmailVisible ? "bg-brand-blue" : "bg-slate-300"
                  }`}
                  data-testid="toggle-contact-email"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      contactEmailVisible ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Recruiter Custom Pitch */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="twin-custom-pitch" className="block text-sm font-bold text-slate-800">
                Recruiter Pitch & Current Availability Notice
              </label>
              <span className="text-xs text-slate-500 font-mono">
                {customPitch.length}/500
              </span>
            </div>
            <textarea
              id="twin-custom-pitch"
              rows={3}
              maxLength={500}
              value={customPitch}
              onChange={(e) => setCustomPitch(e.target.value)}
              placeholder="e.g. Open to Senior Full Stack & Distributed Systems roles. 5+ years building high-throughput TypeScript, Node.js and React systems. Preferred locations: NYC or Remote."
              className="w-full px-4 py-3 text-base border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none leading-relaxed"
              data-testid="twin-custom-pitch-input"
            />
            <p className="text-xs text-slate-500 mt-1.5">
              This custom elevator pitch is rendered prominently at the top of your public dossier for hiring managers.
            </p>
          </div>

          {/* Save Button */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleSaveTwinSettings}
              disabled={savingTwinSettings || usernameStatus === "taken" || usernameStatus === "invalid"}
              className="px-6 py-3 bg-brand-blue hover:bg-brand-blue-hover text-white text-sm font-bold rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="save-twin-settings-btn"
            >
              {savingTwinSettings ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  <span>Saving Settings...</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>Save Twin Settings</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Clerk Account, Security & Connected Logins */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm" data-testid="clerk-account-card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2.5">
              <KeyRound size={20} strokeWidth={1.5} className="text-brand-blue" />
              <span>Clerk Account &amp; Connected Logins</span>
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Manage your Google, GitHub, and LinkedIn logins, password, two-factor authentication, and active sessions in Clerk.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <ClerkProfileAvatarButton />
            {onOpenClerkAccount && (
              <button
                type="button"
                onClick={onOpenClerkAccount}
                className="shrink-0 inline-flex items-center gap-2 text-sm font-medium text-slate-800 hover:text-slate-950 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-4 py-2.5 rounded-lg transition-colors"
                data-testid="manage-clerk-account-btn"
              >
                <ShieldCheck size={16} strokeWidth={1.5} className="text-brand-blue" />
                <span>Manage Clerk Account</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Account Security & Fast Workspace Jumps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Security Overview Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3.5 text-slate-900 font-semibold text-base">
            <ShieldCheck size={20} strokeWidth={1.5} className="text-brand-blue" />
            <span>Account Security &amp; Verification</span>
          </div>
          <div className="space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span>Email Verification</span>
              <span className="font-semibold text-emerald-700">
                {currentUser?.emailVerified ? "Verified (Active)" : "Pending Verification"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span>Identity Provider</span>
              <span className="font-semibold text-slate-800">
                Clerk Auth &amp; OAuth 2.0
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span>Session Verification</span>
              <span className="font-semibold text-slate-800">Clerk Signed JWT</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Account Isolation</span>
              <span className="font-semibold text-slate-800">Private User Workspace</span>
            </div>
          </div>
        </div>

        {/* Quick Workspace Navigation */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="text-slate-900 font-bold text-base mb-3.5">
            Quick Actions
          </div>
          <div className="space-y-2.5">
            <button
              onClick={() => onNavigate("resume_upload")}
              className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-sm font-semibold text-slate-800 transition-colors flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <FileText size={16} className="text-brand-blue" />
                <span>Upload / Update Master Resume</span>
              </span>
              <span className="text-slate-400 font-bold">→</span>
            </button>

            <button
              onClick={() => onNavigate("skill_matrix")}
              className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-sm font-semibold text-slate-800 transition-colors flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <BarChart2 size={16} className="text-emerald-600" />
                <span>View Verified Skill Matrix</span>
              </span>
              <span className="text-slate-400 font-bold">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ClerkProfileAvatarButton: React.FC = () => {
  const { publishableKey } = useClerkRuntime();
  if (!publishableKey) return null;

  return (
    <Show when="signed-in">
      <div className="inline-flex items-center justify-center shrink-0" data-testid="profile-clerk-user-button">
        <UserButton
          appearance={{
            elements: {
              avatarBox: "w-9 h-9 rounded-full ring-1 ring-border-subtle",
            },
          }}
        />
      </div>
    </Show>
  );
};
