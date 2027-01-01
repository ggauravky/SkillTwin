import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Mail,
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
  Lock,
  Share2,
  Code2,
  KeyRound,
  Camera,
  AtSign,
  Plus,
  Trash2,
  FolderGit2,
} from "lucide-react";
import { Show, UserButton } from "@clerk/react";
import { useClerkRuntime } from "../../context/ClerkRuntimeContext.js";
import { ToastViewport, type ToastItem } from "../common/Toast.js";
import type {
  CustomProfileProject,
  SafeUser,
  UpdateProfileRequest,
  UserPublicSettings,
} from "@skilltwin/contracts";
import {
  getUserProfile,
  updateUserProfile,
  uploadProfileAvatar,
  checkUsernameAvailability,
} from "../../api/client.js";

interface ProfileViewProps {
  currentUser: SafeUser | null;
  onUpdateUser: (user: SafeUser) => void;
  onNavigate: (screen: string) => void;
  onOpenClerkAccount?: () => void;
}

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  testId: string;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  title,
  description,
  checked,
  disabled = false,
  onToggle,
  testId,
}) => (
  <div className="p-3.5 rounded-xl border border-border-subtle bg-surface-subtle/60 hover:bg-surface-subtle transition-colors flex items-start justify-between gap-3">
    <div className="min-w-0">
      <div className="text-[13px] font-semibold text-content-primary flex items-center gap-2">
        <span className="text-brand-blue shrink-0">{icon}</span>
        <span className="truncate">{title}</span>
      </div>
      <p className="text-xs text-content-muted mt-1 leading-relaxed">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      data-testid={testId}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/35 disabled:opacity-60 disabled:cursor-wait ${
        checked ? "bg-brand-blue" : "bg-border-strong"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

type ToggleFieldKey =
  | "isPublic"
  | "allowRecruiterJdMatch"
  | "showGithubEvidence"
  | "showSkillMatrix"
  | "showProjects"
  | "contactEmailVisible";

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  onUpdateUser,
  onNavigate,
  onOpenClerkAccount,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handleEditedRef = useRef(false);
  const profileEditedRef = useRef(false);
  const settingsRef = useRef<Record<ToggleFieldKey, boolean>>({
    isPublic: currentUser?.publicSettings?.isPublic ?? true,
    allowRecruiterJdMatch: currentUser?.publicSettings?.allowRecruiterJdMatch ?? true,
    showGithubEvidence: currentUser?.publicSettings?.showGithubEvidence ?? true,
    showSkillMatrix: currentUser?.publicSettings?.showSkillMatrix ?? true,
    showProjects: currentUser?.publicSettings?.showProjects ?? true,
    contactEmailVisible: currentUser?.publicSettings?.contactEmailVisible ?? false,
  });

  // Edit Profile Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [loadingModalProfile, setLoadingModalProfile] = useState(false);
  const [name, setName] = useState(currentUser?.name || "");
  const [targetRole, setTargetRole] = useState(currentUser?.profile?.targetRole || "Full Stack Developer");
  const [headline, setHeadline] = useState(currentUser?.profile?.headline || "");
  const [bio, setBio] = useState(currentUser?.profile?.bio || "");
  const [githubUrl, setGithubUrl] = useState(
    currentUser?.publicSettings?.githubUrl ||
      (currentUser?.githubUsername ? `https://github.com/${currentUser.githubUsername}` : "")
  );
  const [linkedinUrl, setLinkedinUrl] = useState(currentUser?.publicSettings?.linkedinUrl || "");
  const [portfolioUrl, setPortfolioUrl] = useState(currentUser?.publicSettings?.portfolioUrl || "");
  const [customPitch, setCustomPitch] = useState(currentUser?.publicSettings?.customPitch || "");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Toast notifications (replaces inline "Setting saved." banners)
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = (id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (message: string, type: "success" | "error", testId?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type, testId }]);
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    toastTimersRef.current.set(id, timer);
  };

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Avatar Upload (Cloudinary — inside Edit Profile modal only)
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Edit Public Handle Modal state
  const [handleModalOpen, setHandleModalOpen] = useState(false);
  const [loadingHandleModal, setLoadingHandleModal] = useState(false);
  const [draftHandle, setDraftHandle] = useState(currentUser?.username || "");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [usernameMsg, setUsernameMsg] = useState<string>("");
  const [savingHandle, setSavingHandle] = useState(false);
  const [handleError, setHandleError] = useState<string | null>(null);

  // Share Modal state
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Real Projects & Live Links Showcase state
  const [customProjects, setCustomProjects] = useState<CustomProfileProject[]>(
    () => currentUser?.publicSettings?.customProjects || []
  );
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);
  const [projName, setProjName] = useState("");
  const [projLiveUrl, setProjLiveUrl] = useState("");
  const [projRepoUrl, setProjRepoUrl] = useState("");
  const [projTechInput, setProjTechInput] = useState("");
  const [projDescription, setProjDescription] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  // Public Digital Twin Visibility Settings (auto-save directly to MongoDB on toggle)
  const [twinUsername, setTwinUsername] = useState(currentUser?.username || "");
  const [isPublic, setIsPublic] = useState<boolean>(currentUser?.publicSettings?.isPublic ?? true);
  const [allowRecruiterJdMatch, setAllowRecruiterJdMatch] = useState<boolean>(currentUser?.publicSettings?.allowRecruiterJdMatch ?? true);
  const [showGithubEvidence, setShowGithubEvidence] = useState<boolean>(currentUser?.publicSettings?.showGithubEvidence ?? true);
  const [showSkillMatrix, setShowSkillMatrix] = useState<boolean>(currentUser?.publicSettings?.showSkillMatrix ?? true);
  const [showProjects, setShowProjects] = useState<boolean>(currentUser?.publicSettings?.showProjects ?? true);
  const [contactEmailVisible, setContactEmailVisible] = useState<boolean>(currentUser?.publicSettings?.contactEmailVisible ?? false);
  const [savingToggleKey, setSavingToggleKey] = useState<ToggleFieldKey | null>(null);

  const syncFormFromUser = (user: SafeUser) => {
    setName(user.name || "");
    setTargetRole(user.profile?.targetRole || "Full Stack Developer");
    setHeadline(user.profile?.headline || "");
    setBio(user.profile?.bio || "");
    setGithubUrl(
      user.publicSettings?.githubUrl ||
        (user.githubUsername ? `https://github.com/${user.githubUsername}` : "")
    );
    setLinkedinUrl(user.publicSettings?.linkedinUrl || "");
    setPortfolioUrl(user.publicSettings?.portfolioUrl || "");
    setCustomPitch(user.publicSettings?.customPitch || "");
    setCustomProjects(user.publicSettings?.customProjects || []);
    setTwinUsername(user.username || "");
    setDraftHandle(user.username || "");
    const nextFlags: Record<ToggleFieldKey, boolean> = {
      isPublic: user.publicSettings?.isPublic ?? true,
      allowRecruiterJdMatch: user.publicSettings?.allowRecruiterJdMatch ?? true,
      showGithubEvidence: user.publicSettings?.showGithubEvidence ?? true,
      showSkillMatrix: user.publicSettings?.showSkillMatrix ?? true,
      showProjects: user.publicSettings?.showProjects ?? true,
      contactEmailVisible: user.publicSettings?.contactEmailVisible ?? false,
    };
    settingsRef.current = nextFlags;
    setIsPublic(nextFlags.isPublic);
    setAllowRecruiterJdMatch(nextFlags.allowRecruiterJdMatch);
    setShowGithubEvidence(nextFlags.showGithubEvidence);
    setShowSkillMatrix(nextFlags.showSkillMatrix);
    setShowProjects(nextFlags.showProjects);
    setContactEmailVisible(nextFlags.contactEmailVisible);
  };

  useEffect(() => {
    if (currentUser) {
      syncFormFromUser(currentUser);
    }
  }, [currentUser]);

  // Pull fresh profile data from MongoDB on mount so refreshes always reflect saved DB truth
  useEffect(() => {
    let active = true;
    const hydrateFromDb = async () => {
      try {
        const fresh = await getUserProfile();
        if (active && fresh) {
          onUpdateUser(fresh);
        }
      } catch {
        // Keep current cached/prop user if offline or in isolated unit tests
      }
    };
    if (currentUser?.id && typeof window !== "undefined") {
      void hydrateFromDb();
    }
    return () => {
      active = false;
    };
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lock background page scroll (both <html> and <body>) & close active modal on Escape
  useEffect(() => {
    const anyModalOpen = editModalOpen || handleModalOpen || shareModalOpen || projectModalOpen;
    if (!anyModalOpen || typeof window === "undefined") return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editModalOpen && !saving) {
          setEditModalOpen(false);
          setModalError(null);
          setAvatarFeedback(null);
        }
        if (handleModalOpen && !savingHandle) {
          setHandleModalOpen(false);
          setHandleError(null);
        }
        if (shareModalOpen) {
          setShareModalOpen(false);
        }
        if (projectModalOpen && !savingProject) {
          setProjectModalOpen(false);
          setProjectError(null);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [editModalOpen, handleModalOpen, shareModalOpen, projectModalOpen, saving, savingHandle, savingProject]);

  // Debounced availability check ONLY while the Edit Public Handle modal is open
  useEffect(() => {
    if (!handleModalOpen) return;
    const clean = draftHandle.trim().toLowerCase().replace(/^@+/, "");
    if (!clean) {
      setUsernameStatus("invalid");
      setUsernameMsg("Handle cannot be empty.");
      return;
    }

    if (clean === (currentUser?.username || "").toLowerCase()) {
      setUsernameStatus("available");
      setUsernameMsg("Current handle");
      return;
    }

    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(clean)) {
      setUsernameStatus("invalid");
      setUsernameMsg("Use 3–30 letters, numbers, _ or -");
      return;
    }

    setUsernameStatus("checking");
    setUsernameMsg("Checking availability...");

    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(clean);
        if (res.available) {
          setUsernameStatus("available");
          setUsernameMsg(res.message || "Handle is available!");
        } else {
          setUsernameStatus("taken");
          setUsernameMsg(res.message || "Username is already taken.");
        }
      } catch (err: any) {
        setUsernameStatus("taken");
        setUsernameMsg(err.message || "Could not verify handle.");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [draftHandle, handleModalOpen, currentUser?.username]);

  const handleOpenEditModal = async () => {
    profileEditedRef.current = false;
    setModalError(null);
    setAvatarFeedback(null);
    setEditModalOpen(true);
    setLoadingModalProfile(true);
    try {
      const fresh = await getUserProfile();
      if (fresh) {
        if (!profileEditedRef.current) {
          setName(fresh.name || "");
          setTargetRole(fresh.profile?.targetRole || "Full Stack Developer");
          setHeadline(fresh.profile?.headline || "");
          setBio(fresh.profile?.bio || "");
          setGithubUrl(
            fresh.publicSettings?.githubUrl ||
              (fresh.githubUsername ? `https://github.com/${fresh.githubUsername}` : "")
          );
          setLinkedinUrl(fresh.publicSettings?.linkedinUrl || "");
          setPortfolioUrl(fresh.publicSettings?.portfolioUrl || "");
          setCustomPitch(fresh.publicSettings?.customPitch || "");
        }
        onUpdateUser(fresh);
      }
    } catch {
      if (currentUser && !profileEditedRef.current) {
        setName(currentUser.name || "");
        setTargetRole(currentUser.profile?.targetRole || "Full Stack Developer");
        setHeadline(currentUser.profile?.headline || "");
        setBio(currentUser.profile?.bio || "");
        setGithubUrl(
          currentUser.publicSettings?.githubUrl ||
            (currentUser.githubUsername ? `https://github.com/${currentUser.githubUsername}` : "")
        );
        setLinkedinUrl(currentUser.publicSettings?.linkedinUrl || "");
        setPortfolioUrl(currentUser.publicSettings?.portfolioUrl || "");
        setCustomPitch(currentUser.publicSettings?.customPitch || "");
      }
    } finally {
      setLoadingModalProfile(false);
    }
  };

  const handleCloseEditModal = () => {
    if (saving) return;
    if (currentUser) {
      setName(currentUser.name || "");
      setTargetRole(currentUser.profile?.targetRole || "Full Stack Developer");
      setHeadline(currentUser.profile?.headline || "");
      setBio(currentUser.profile?.bio || "");
    }
    setModalError(null);
    setAvatarFeedback(null);
    setEditModalOpen(false);
  };

  const normalizeUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setModalError(null);
    try {
      const cleanGhInput = githubUrl.trim();
      const extractedGhHandle = cleanGhInput
        .replace(/^https?:\/\/(?:www\.)?github\.com\//i, "")
        .replace(/^@+/, "")
        .split(/[/?#]/)[0]
        .trim();
      const normalizedGhUrl = cleanGhInput
        ? /^https?:\/\//i.test(cleanGhInput)
          ? cleanGhInput
          : `https://github.com/${extractedGhHandle}`
        : "";

      const updates: UpdateProfileRequest = {
        name: name.trim(),
        targetRole: targetRole.trim(),
        headline: headline.trim(),
        bio: bio.trim(),
        githubUsername: extractedGhHandle || undefined,
        publicSettings: {
          ...(currentUser?.publicSettings || {}),
          githubUrl: normalizedGhUrl,
          linkedinUrl: normalizeUrl(linkedinUrl),
          portfolioUrl: normalizeUrl(portfolioUrl),
          customPitch: customPitch.trim(),
        },
      };
      const updated = await updateUserProfile(updates);
      onUpdateUser(updated);
      setEditModalOpen(false);
      pushToast("Profile updated", "success");
    } catch (err: any) {
      setModalError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const openAddProjectModal = (index: number | null = null) => {
    setProjectError(null);
    setEditingProjectIndex(index);
    if (index !== null && customProjects[index]) {
      const target = customProjects[index];
      setProjName(target.name || "");
      setProjLiveUrl(target.liveUrl || "");
      setProjRepoUrl(target.repoUrl || "");
      setProjTechInput((target.technologies || []).join(", "));
      setProjDescription(target.description || "");
    } else {
      setProjName("");
      setProjLiveUrl("");
      setProjRepoUrl("");
      setProjTechInput("");
      setProjDescription("");
    }
    setProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = projName.trim();
    if (!cleanName) {
      setProjectError("Project name is required.");
      return;
    }

    const nextProject: CustomProfileProject = {
      id:
        editingProjectIndex !== null && customProjects[editingProjectIndex]?.id
          ? customProjects[editingProjectIndex].id
          : `proj-${Date.now()}`,
      name: cleanName,
      liveUrl: normalizeUrl(projLiveUrl),
      repoUrl: normalizeUrl(projRepoUrl),
      description: projDescription.trim(),
      technologies: projTechInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 12),
    };

    const nextList =
      editingProjectIndex !== null
        ? customProjects.map((p, idx) => (idx === editingProjectIndex ? nextProject : p))
        : [nextProject, ...customProjects].slice(0, 6);

    setSavingProject(true);
    setProjectError(null);
    try {
      const updated = await updateUserProfile({
        publicSettings: {
          ...(currentUser?.publicSettings || {}),
          customProjects: nextList,
        },
      });
      setCustomProjects(nextList);
      onUpdateUser(updated);
      setProjectModalOpen(false);
      pushToast(editingProjectIndex !== null ? "Project updated" : "Project added", "success");
    } catch (err: any) {
      setProjectError(err.message || "Failed to save project.");
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (index: number) => {
    const nextList = customProjects.filter((_, idx) => idx !== index);
    setSavingProject(true);
    try {
      const updated = await updateUserProfile({
        publicSettings: {
          ...(currentUser?.publicSettings || {}),
          customProjects: nextList,
        },
      });
      setCustomProjects(nextList);
      onUpdateUser(updated);
      pushToast("Project removed", "success");
    } catch (err: any) {
      pushToast(err.message || "Could not remove project", "error");
    } finally {
      setSavingProject(false);
    }
  };

  const handleAvatarFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarFeedback({ text: "Please choose a valid image file (PNG, JPG, WebP, or GIF).", type: "error" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarFeedback({ text: "Image must be 5 MB or smaller.", type: "error" });
      return;
    }

    setUploadingAvatar(true);
    setAvatarFeedback(null);
    try {
      const updated = await uploadProfileAvatar(file);
      onUpdateUser(updated);
      pushToast("Profile photo updated", "success");
    } catch (err: any) {
      setAvatarFeedback({
        text: err.message || "Could not upload profile photo.",
        type: "error",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleOpenHandleModal = async () => {
    handleEditedRef.current = false;
    setHandleError(null);
    setDraftHandle(twinUsername || currentUser?.username || "");
    setHandleModalOpen(true);
    setLoadingHandleModal(true);
    try {
      const fresh = await getUserProfile();
      if (fresh) {
        if (!handleEditedRef.current) {
          setDraftHandle(fresh.username || "");
        }
        setTwinUsername(fresh.username || "");
        onUpdateUser(fresh);
      }
    } catch {
      if (!handleEditedRef.current) {
        setDraftHandle(twinUsername || currentUser?.username || "");
      }
    } finally {
      setLoadingHandleModal(false);
    }
  };

  const handleCloseHandleModal = () => {
    if (savingHandle) return;
    setDraftHandle(twinUsername || currentUser?.username || "");
    setHandleError(null);
    setHandleModalOpen(false);
  };

  const handleSaveHandle = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanUsername = draftHandle.trim().toLowerCase().replace(/^@+/, "");
    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(cleanUsername)) {
      setHandleError("Handle must be 3–30 letters, numbers, underscores, or hyphens.");
      return;
    }

    setSavingHandle(true);
    setHandleError(null);
    try {
      const updates: UpdateProfileRequest = {
        username: cleanUsername,
        publicSettings: {
          ...(currentUser?.publicSettings || {}),
          username: cleanUsername,
        },
      };
      const updated = await updateUserProfile(updates);
      onUpdateUser(updated);
      setTwinUsername(updated.username || cleanUsername);
      setHandleModalOpen(false);
      pushToast("Public handle updated", "success", "twin-save-alert");
    } catch (err: any) {
      setHandleError(err.message || "Failed to update public handle.");
    } finally {
      setSavingHandle(false);
    }
  };

  // Auto-save visibility toggles directly to MongoDB on click (with rollback on error)
  const handleToggleSetting = async (field: ToggleFieldKey, nextValue: boolean) => {
    const setters: Record<ToggleFieldKey, React.Dispatch<React.SetStateAction<boolean>>> = {
      isPublic: setIsPublic,
      allowRecruiterJdMatch: setAllowRecruiterJdMatch,
      showGithubEvidence: setShowGithubEvidence,
      showSkillMatrix: setShowSkillMatrix,
      showProjects: setShowProjects,
      contactEmailVisible: setContactEmailVisible,
    };
    const prevValue = settingsRef.current[field];
    const cleanUsername = (twinUsername || currentUser?.username || "").trim().toLowerCase().replace(/^@+/, "");

    settingsRef.current = {
      ...settingsRef.current,
      [field]: nextValue,
    };

    const nextSettings: Partial<UserPublicSettings> = {
      ...(cleanUsername ? { username: cleanUsername } : {}),
      ...settingsRef.current,
    };

    setters[field](nextValue);
    setSavingToggleKey(field);

    try {
      const updated = await updateUserProfile({ publicSettings: nextSettings });
      onUpdateUser(updated);
      pushToast("Saved", "success", "twin-save-alert");
    } catch (err: any) {
      settingsRef.current = {
        ...settingsRef.current,
        [field]: prevValue,
      };
      setters[field](prevValue);
      pushToast(err?.message || "Could not save setting", "error", "twin-save-alert");
    } finally {
      setSavingToggleKey(null);
    }
  };

  const originPrefix =
    typeof window !== "undefined" && window.location?.host
      ? `${window.location.host}/@`
      : "skilltwin.dev/@";

  const activeHandle = (twinUsername || currentUser?.username || "profile").trim().toLowerCase().replace(/^@+/, "");
  const fullDossierUrl =
    typeof window !== "undefined" ? `${window.location.origin}/@${activeHandle}` : `https://skilltwin.dev/@${activeHandle}`;

  const handleCopyDossierLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText?.(fullDossierUrl);
      setCopiedLink(true);
      pushToast("Link copied", "success");
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handlePreviewDossier = () => {
    if (typeof window !== "undefined") {
      window.open(fullDossierUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleShareLinkedIn = () => {
    if (typeof window !== "undefined") {
      const encodedUrl = encodeURIComponent(fullDossierUrl);
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, "_blank", "noopener,noreferrer");
    }
  };

  const handleShareX = () => {
    if (typeof window !== "undefined") {
      const text = encodeURIComponent("Check out my SkillTwin Verified Developer Dossier:");
      const encodedUrl = encodeURIComponent(fullDossierUrl);
      window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodedUrl}`, "_blank", "noopener,noreferrer");
    }
  };

  const initials = (currentUser?.name || name || "U")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const modals =
    typeof document !== "undefined"
      ? createPortal(
          <>
            {/* Edit Profile Pop-up Modal */}
            <AnimatePresence>
              {editModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                  onClick={handleCloseEditModal}
                  className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overscroll-contain"
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="edit-profile-modal-title"
                    data-testid="edit-profile-modal"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.25, 1, 0.5, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border border-border-subtle bg-surface-canvas shadow-[0_24px_64px_-16px_rgba(0,0,0,0.35)]"
                  >
                    <div className="sticky top-0 z-10 px-5 py-4 border-b border-border-subtle bg-surface-canvas flex items-center justify-between">
                      <div>
                        <h2 id="edit-profile-modal-title" className="text-base font-semibold text-content-primary">
                          Edit Profile
                        </h2>
                        <p className="text-xs text-content-muted mt-0.5">
                          {loadingModalProfile
                            ? "Loading latest details from your account..."
                            : "Changes save directly to your SkillTwin profile."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCloseEditModal}
                        aria-label="Close edit profile modal"
                        className="h-8 w-8 rounded-full inline-flex items-center justify-center text-content-muted hover:text-content-primary hover:bg-surface-subtle transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
                      {modalError && (
                        <div className="px-3 py-2 rounded-xl text-xs font-medium bg-[var(--color-gap-bg)] text-[var(--color-gap-text)] border border-[var(--color-gap-border)]">
                          {modalError}
                        </div>
                      )}

                      {avatarFeedback && (
                        <div
                          data-testid="avatar-upload-feedback"
                          className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                            avatarFeedback.type === "success"
                              ? "bg-[var(--color-match-bg)] text-[var(--color-match-text)] border-[var(--color-match-border)]"
                              : "bg-[var(--color-gap-bg)] text-[var(--color-gap-text)] border-[var(--color-gap-border)]"
                          }`}
                        >
                          {avatarFeedback.text}
                        </div>
                      )}

                      <div className="flex items-center gap-3 p-3 rounded-xl border border-border-subtle bg-surface-subtle/60">
                        <div className="w-12 h-12 rounded-xl bg-surface-muted border border-border-subtle overflow-hidden flex items-center justify-center text-content-primary font-semibold text-sm shrink-0">
                          {currentUser?.avatarUrl ? (
                            <img src={currentUser.avatarUrl} alt="Avatar preview" className="w-full h-full object-cover" />
                          ) : (
                            initials
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-content-primary">Profile Photo</div>
                          <div className="text-[11px] text-content-muted">PNG, JPG, WebP or GIF up to 5 MB.</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingAvatar}
                          data-testid="modal-upload-avatar-btn"
                          className="h-8 px-3 rounded-full border border-border-subtle bg-surface-canvas hover:border-border-strong text-xs font-medium text-content-primary inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                        >
                          {uploadingAvatar ? <RefreshCw size={12} className="animate-spin" /> : <Camera size={12} />}
                          <span>{uploadingAvatar ? "Uploading" : "Change"}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="profile-name-input" className="block text-xs font-semibold text-content-primary mb-1">
                            Full Name
                          </label>
                          <input
                            id="profile-name-input"
                            type="text"
                            required
                            minLength={2}
                            value={name}
                            onChange={(e) => {
                              profileEditedRef.current = true;
                              setName(e.target.value);
                            }}
                            data-testid="profile-edit-name-input"
                            className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                          />
                        </div>
                        <div>
                          <label htmlFor="profile-role-input" className="block text-xs font-semibold text-content-primary mb-1">
                            Target Role
                          </label>
                          <input
                            id="profile-role-input"
                            type="text"
                            value={targetRole}
                            onChange={(e) => {
                              profileEditedRef.current = true;
                              setTargetRole(e.target.value);
                            }}
                            placeholder="e.g. Full Stack Engineer"
                            data-testid="profile-edit-role-input"
                            className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="profile-headline-input" className="block text-xs font-semibold text-content-primary mb-1">
                          Professional Headline
                        </label>
                        <input
                          id="profile-headline-input"
                          type="text"
                          value={headline}
                          onChange={(e) => {
                            profileEditedRef.current = true;
                            setHeadline(e.target.value);
                          }}
                          placeholder="e.g. Full Stack Developer | React & Node.js"
                          data-testid="profile-edit-headline-input"
                          className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="profile-bio-input" className="block text-xs font-semibold text-content-primary">
                            Biography
                          </label>
                          <span className="text-[11px] font-mono tabular-nums text-content-muted">
                            {bio.length} / 1000
                          </span>
                        </div>
                        <textarea
                          id="profile-bio-input"
                          rows={4}
                          maxLength={1000}
                          value={bio}
                          onChange={(e) => {
                            profileEditedRef.current = true;
                            setBio(e.target.value);
                          }}
                          placeholder="Summarize your stack, systems you built, and target engineering roles."
                          data-testid="profile-edit-bio-input"
                          className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 resize-none leading-relaxed"
                        />
                      </div>

                      <div className="pt-2 border-t border-border-hairline space-y-3.5">
                        <div className="text-xs font-medium text-content-muted">
                          Links &amp; Live Portfolio
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label htmlFor="profile-portfolio-input" className="block text-xs font-semibold text-content-primary mb-1">
                              Live Portfolio Website
                            </label>
                            <input
                              id="profile-portfolio-input"
                              type="text"
                              value={portfolioUrl}
                              onChange={(e) => {
                                profileEditedRef.current = true;
                                setPortfolioUrl(e.target.value);
                              }}
                              placeholder="https://yoursite.dev"
                              data-testid="profile-edit-portfolio-input"
                              className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                            />
                          </div>
                          <div>
                            <label htmlFor="profile-pitch-input" className="block text-xs font-semibold text-content-primary mb-1">
                              Recruiter Pitch
                            </label>
                            <input
                              id="profile-pitch-input"
                              type="text"
                              value={customPitch}
                              onChange={(e) => {
                                profileEditedRef.current = true;
                                setCustomPitch(e.target.value);
                              }}
                              placeholder="Open to Full Stack / Backend roles"
                              data-testid="profile-edit-pitch-input"
                              className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label htmlFor="profile-github-input" className="block text-xs font-semibold text-content-primary mb-1">
                              GitHub Username or URL
                            </label>
                            <input
                              id="profile-github-input"
                              type="text"
                              value={githubUrl}
                              onChange={(e) => {
                                profileEditedRef.current = true;
                                setGithubUrl(e.target.value);
                              }}
                              placeholder="nikhilxagr or https://github.com/..."
                              data-testid="profile-edit-github-input"
                              className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                            />
                          </div>
                          <div>
                            <label htmlFor="profile-linkedin-input" className="block text-xs font-semibold text-content-primary mb-1">
                              LinkedIn URL
                            </label>
                            <input
                              id="profile-linkedin-input"
                              type="text"
                              value={linkedinUrl}
                              onChange={(e) => {
                                profileEditedRef.current = true;
                                setLinkedinUrl(e.target.value);
                              }}
                              placeholder="https://linkedin.com/in/..."
                              data-testid="profile-edit-linkedin-input"
                              className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleCloseEditModal}
                          disabled={saving}
                          className="h-9 px-4 rounded-full border border-border-subtle bg-surface-canvas hover:bg-surface-subtle text-xs font-medium text-content-secondary transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={saving || loadingModalProfile}
                          data-testid="save-profile-btn"
                          className="h-9 px-5 rounded-full bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-semibold shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-btn-primary-hover)] inline-flex items-center gap-1.5 transition-[background-color,box-shadow] duration-200 disabled:opacity-50"
                        >
                          {saving ? <RefreshCw size={13} className="animate-spin" /> : <Save size={13} />}
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Edit Public Handle & URL Pop-up Modal */}
            <AnimatePresence>
              {handleModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                  onClick={handleCloseHandleModal}
                  className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overscroll-contain"
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="edit-handle-modal-title"
                    data-testid="edit-handle-modal"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.25, 1, 0.5, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border border-border-subtle bg-surface-canvas shadow-[0_24px_64px_-16px_rgba(0,0,0,0.35)]"
                  >
                    <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
                      <div>
                        <h2 id="edit-handle-modal-title" className="text-base font-semibold text-content-primary flex items-center gap-2">
                          <AtSign size={16} className="text-brand-blue" />
                          <span>Edit Public Handle</span>
                        </h2>
                        <p className="text-xs text-content-muted mt-0.5">
                          {loadingHandleModal
                            ? "Fetching your current handle..."
                            : "Customize the personalized URL for your public dossier."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCloseHandleModal}
                        aria-label="Close edit handle modal"
                        className="h-8 w-8 rounded-full inline-flex items-center justify-center text-content-muted hover:text-content-primary hover:bg-surface-subtle transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <form onSubmit={handleSaveHandle} className="p-5 space-y-4">
                      {handleError && (
                        <div className="px-3 py-2 rounded-xl text-xs font-medium bg-[var(--color-gap-bg)] text-[var(--color-gap-text)] border border-[var(--color-gap-border)]">
                          {handleError}
                        </div>
                      )}

                      <div>
                        <label htmlFor="twin-username-input" className="block text-xs font-semibold text-content-primary mb-1.5">
                          Personalized URL Handle
                        </label>
                        <div className="flex items-center rounded-xl border border-border-subtle bg-surface-canvas focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/15 overflow-hidden">
                          <span className="px-3 py-2.5 text-xs font-mono text-content-muted bg-surface-subtle border-r border-border-subtle select-none whitespace-nowrap">
                            {originPrefix}
                          </span>
                          <input
                            id="twin-username-input"
                            type="text"
                            autoFocus
                            value={draftHandle}
                            onChange={(e) => {
                              handleEditedRef.current = true;
                              setDraftHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                            }}
                            placeholder="your-handle"
                            className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono bg-transparent text-content-primary focus:outline-none"
                            data-testid="twin-username-input"
                          />
                        </div>

                        <div className="mt-2 min-h-[18px] text-xs font-medium flex items-center gap-1.5">
                          {usernameStatus === "checking" && (
                            <span className="text-content-muted inline-flex items-center gap-1">
                              <RefreshCw size={12} className="animate-spin" />
                              <span>{usernameMsg}</span>
                            </span>
                          )}
                          {usernameStatus === "available" && (
                            <span className="text-[var(--color-match-text)] inline-flex items-center gap-1" data-testid="username-available-badge">
                              <CheckCircle2 size={13} />
                              <span>{usernameMsg}</span>
                            </span>
                          )}
                          {usernameStatus === "taken" && (
                            <span className="text-[var(--color-gap-text)] inline-flex items-center gap-1" data-testid="username-taken-badge">
                              <AlertTriangle size={13} />
                              <span>{usernameMsg}</span>
                            </span>
                          )}
                          {usernameStatus === "invalid" && (
                            <span className="text-[var(--color-partial-text)] inline-flex items-center gap-1">
                              <AlertTriangle size={13} />
                              <span>{usernameMsg}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl border border-border-subtle bg-surface-subtle/60">
                        <div className="text-xs font-medium text-content-muted mb-1">
                          Preview URL
                        </div>
                        <div className="text-xs font-mono text-content-primary break-all">
                          {typeof window !== "undefined" ? `${window.location.origin}/@` : "https://skilltwin.dev/@"}
                          {draftHandle || "your-handle"}
                        </div>
                      </div>

                      <div className="pt-1 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleCloseHandleModal}
                          disabled={savingHandle}
                          className="h-9 px-4 rounded-full border border-border-subtle bg-surface-canvas hover:bg-surface-subtle text-xs font-medium text-content-secondary transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={
                            savingHandle ||
                            loadingHandleModal ||
                            usernameStatus === "taken" ||
                            usernameStatus === "invalid" ||
                            usernameStatus === "checking"
                          }
                          data-testid="save-handle-btn"
                          className="h-9 px-5 rounded-full bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-semibold shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-btn-primary-hover)] inline-flex items-center gap-1.5 transition-[background-color,box-shadow] duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {savingHandle ? <RefreshCw size={13} className="animate-spin" /> : <Save size={13} />}
                          <span>Save Handle</span>
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Share Dossier Pop-up Modal (X, LinkedIn, Copy Link) */}
            <AnimatePresence>
              {shareModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                  onClick={() => setShareModalOpen(false)}
                  className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overscroll-contain"
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="share-twin-modal-title"
                    data-testid="share-twin-modal"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.25, 1, 0.5, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-sm overscroll-contain rounded-2xl border border-border-subtle bg-surface-canvas shadow-[0_24px_64px_-16px_rgba(0,0,0,0.35)] overflow-hidden"
                  >
                    <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
                      <div>
                        <h2 id="share-twin-modal-title" className="text-base font-semibold text-content-primary flex items-center gap-2">
                          <Share2 size={15} className="text-brand-blue" />
                          <span>Share Public Dossier</span>
                        </h2>
                        <p className="text-xs text-content-muted mt-0.5 font-mono truncate">
                          @{activeHandle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShareModalOpen(false)}
                        aria-label="Close share modal"
                        className="h-8 w-8 rounded-full inline-flex items-center justify-center text-content-muted hover:text-content-primary hover:bg-surface-subtle transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="p-4 space-y-2">
                      <button
                        type="button"
                        onClick={handleShareX}
                        data-testid="share-x-btn"
                        className="w-full h-11 px-4 rounded-xl border border-border-subtle bg-surface-subtle/60 hover:bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] flex items-center justify-between text-sm font-medium text-content-primary transition-[background-color,border-color,box-shadow] duration-200"
                      >
                        <span className="inline-flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full bg-content-primary text-surface-canvas inline-flex items-center justify-center shrink-0">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                            </svg>
                          </span>
                          <span>Share on X</span>
                        </span>
                        <ExternalLink size={14} className="text-content-muted" />
                      </button>

                      <button
                        type="button"
                        onClick={handleShareLinkedIn}
                        data-testid="share-linkedin-twin-btn"
                        className="w-full h-11 px-4 rounded-xl border border-border-subtle bg-surface-subtle/60 hover:bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] flex items-center justify-between text-sm font-medium text-content-primary transition-[background-color,border-color,box-shadow] duration-200"
                      >
                        <span className="inline-flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full bg-[#0A66C2] text-white inline-flex items-center justify-center shrink-0">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                            </svg>
                          </span>
                          <span>Share on LinkedIn</span>
                        </span>
                        <ExternalLink size={14} className="text-content-muted" />
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyDossierLink}
                        data-testid="share-modal-copy-btn"
                        className="w-full h-11 px-4 rounded-xl border border-border-subtle bg-surface-subtle/60 hover:bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] flex items-center justify-between text-sm font-medium text-content-primary transition-[background-color,border-color,box-shadow] duration-200"
                      >
                        <span className="inline-flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full bg-brand-light text-brand-blue inline-flex items-center justify-center">
                            {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                          </span>
                          <span>{copiedLink ? "Link Copied!" : "Copy Link"}</span>
                        </span>
                        <span className="text-[11px] font-mono text-content-muted truncate max-w-[120px]">
                          /@{activeHandle}
                        </span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Add / Edit Real Project Modal */}
            <AnimatePresence>
              {projectModalOpen && (
                <motion.div
                  key="project-modal-backdrop"
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
                  data-testid="project-modal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                  onMouseDown={(e) => {
                    if (e.target === e.currentTarget && !savingProject) {
                      setProjectModalOpen(false);
                    }
                  }}
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="project-modal-title"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.25, 1, 0.5, 1] }}
                    className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain bg-surface-canvas border border-border-subtle rounded-2xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.35)] p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 id="project-modal-title" className="text-base font-semibold text-content-primary">
                          {editingProjectIndex !== null ? "Edit Project" : "Add Live Project"}
                        </h3>
                        <p className="text-xs text-content-muted mt-0.5">
                          Attach your deployed URL and repository so visitors can launch your live work.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => !savingProject && setProjectModalOpen(false)}
                        className="h-8 w-8 rounded-full inline-flex items-center justify-center text-content-muted hover:text-content-primary hover:bg-surface-subtle transition-colors"
                        aria-label="Close modal"
                      >
                        <X size={16} strokeWidth={1.5} />
                      </button>
                    </div>

                    {projectError && (
                      <div className="rounded-xl px-3.5 py-2.5 text-xs border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                        {projectError}
                      </div>
                    )}

                    <form onSubmit={handleSaveProject} className="space-y-3.5">
                      <div>
                        <label htmlFor="project-name-input" className="block text-xs font-semibold text-content-primary mb-1">
                          Project Name
                        </label>
                        <input
                          id="project-name-input"
                          type="text"
                          required
                          maxLength={80}
                          value={projName}
                          onChange={(e) => setProjName(e.target.value)}
                          placeholder="SkillTwin ATS Engine"
                          data-testid="project-name-input"
                          className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="project-live-url-input" className="block text-xs font-semibold text-content-primary mb-1">
                            Live Demo / Website URL
                          </label>
                          <input
                            id="project-live-url-input"
                            type="text"
                            value={projLiveUrl}
                            onChange={(e) => setProjLiveUrl(e.target.value)}
                            placeholder="https://myproject.vercel.app"
                            data-testid="project-live-url-input"
                            className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                          />
                        </div>
                        <div>
                          <label htmlFor="project-repo-url-input" className="block text-xs font-semibold text-content-primary mb-1">
                            GitHub Repository URL
                          </label>
                          <input
                            id="project-repo-url-input"
                            type="text"
                            value={projRepoUrl}
                            onChange={(e) => setProjRepoUrl(e.target.value)}
                            placeholder="https://github.com/user/repo"
                            data-testid="project-repo-url-input"
                            className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="project-tech-input" className="block text-xs font-semibold text-content-primary mb-1">
                          Technologies Used (comma-separated)
                        </label>
                        <input
                          id="project-tech-input"
                          type="text"
                          value={projTechInput}
                          onChange={(e) => setProjTechInput(e.target.value)}
                          placeholder="React, TypeScript, Node.js, Redis"
                          data-testid="project-tech-input"
                          className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="project-desc-input" className="block text-xs font-semibold text-content-primary">
                            Description
                          </label>
                          <span className="text-[11px] font-mono tabular-nums text-content-muted">
                            {projDescription.length} / 400
                          </span>
                        </div>
                        <textarea
                          id="project-desc-input"
                          rows={3}
                          maxLength={400}
                          value={projDescription}
                          onChange={(e) => setProjDescription(e.target.value)}
                          placeholder="Briefly describe what this project does and the architecture behind it."
                          data-testid="project-desc-input"
                          className="w-full px-3 py-2 text-sm border border-border-subtle rounded-xl bg-surface-canvas text-content-primary focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 resize-none leading-relaxed"
                        />
                      </div>

                      <div className="pt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setProjectModalOpen(false)}
                          disabled={savingProject}
                          className="px-4 py-2 rounded-xl border border-border-subtle bg-surface-canvas hover:bg-surface-muted text-xs font-medium text-content-primary transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingProject}
                          data-testid="save-project-btn"
                          className="px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue/90 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                        >
                          {savingProject ? (
                            <>
                              <RefreshCw size={13} strokeWidth={1.5} className="animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Save size={13} strokeWidth={1.5} />
                              <span>{editingProjectIndex !== null ? "Update Project" : "Add Project"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body
        )
      : null;

  return (
    <>
      <div className="space-y-4 w-full animate-stage-enter" data-testid="profile-page">
        {/* Hidden file input (triggered exclusively from Edit Profile modal) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleAvatarFileChange}
          data-testid="avatar-file-input"
        />

        {/* Profile Identity Card */}
        <section className="bg-surface-canvas border border-border-subtle rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-sm)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-20 h-20 rounded-2xl bg-surface-muted border border-border-subtle overflow-hidden flex items-center justify-center text-content-primary font-semibold text-2xl shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] shrink-0">
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name || "Profile"}
                    className="w-full h-full object-cover"
                    data-testid="profile-avatar-img"
                  />
                ) : (
                  initials
                )}
              </div>

              <div className="min-w-0">
                <h1
                  className="text-xl sm:text-2xl font-semibold text-content-primary tracking-[-0.02em] truncate"
                  data-testid="profile-name"
                >
                  {currentUser?.name || name || "Developer Profile"}
                </h1>
                <p className="text-sm font-medium text-content-secondary mt-0.5 truncate" data-testid="profile-target-role">
                  {currentUser?.profile?.targetRole || targetRole}
                </p>
                <p className="text-xs text-content-muted mt-1 flex items-center gap-1.5 truncate" data-testid="profile-email">
                  <Mail size={13} strokeWidth={1.6} className="shrink-0" />
                  <span className="truncate">{currentUser?.email || "user@example.com"}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenEditModal}
              data-testid="edit-profile-btn"
              className="self-start sm:self-auto inline-flex h-9 items-center gap-2 px-4 rounded-full border border-border-subtle bg-surface-canvas hover:bg-surface-subtle hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] text-[13px] font-medium text-content-primary transition-[background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.98] shrink-0"
            >
              <Edit3 size={14} strokeWidth={1.7} />
              <span>Edit Profile</span>
            </button>
          </div>

          <div className="mt-5 pt-5 border-t border-border-hairline grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <div className="text-xs font-medium text-content-muted mb-1">
                Professional Headline
              </div>
              <p className="text-sm font-medium text-content-primary" data-testid="profile-headline-display">
                {currentUser?.profile?.headline || headline || "No headline added yet."}
              </p>
            </div>
            <div>
              <div className="text-xs font-medium text-content-muted mb-1">
                Bio
              </div>
              <p className="text-sm text-content-secondary leading-relaxed" data-testid="profile-bio-display">
                {currentUser?.profile?.bio ||
                  bio ||
                  "Add a short overview of your engineering background and goals."}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-border-hairline flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {portfolioUrl ? (
                <a
                  href={normalizeUrl(portfolioUrl)}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="profile-portfolio-link-display"
                  className="inline-flex h-8 items-center gap-1.5 px-3 rounded-lg border border-border-active-soft bg-brand-light text-brand-blue text-xs font-medium hover:bg-brand-blue hover:text-white transition-colors"
                >
                  <Globe size={14} strokeWidth={1.5} />
                  <span>Live Portfolio</span>
                  <ExternalLink size={12} strokeWidth={1.5} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenEditModal}
                  className="inline-flex h-8 items-center gap-1.5 px-3 rounded-lg border border-dashed border-border-subtle text-xs text-content-muted hover:text-content-primary hover:border-border-strong transition-colors"
                >
                  <Globe size={14} strokeWidth={1.5} />
                  <span>Add live portfolio website</span>
                </button>
              )}

              {githubUrl && (
                <a
                  href={normalizeUrl(githubUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 px-3 rounded-lg border border-border-subtle bg-surface-subtle text-xs font-medium text-content-primary hover:border-border-strong transition-colors"
                >
                  <Code2 size={14} strokeWidth={1.5} className="text-content-secondary" />
                  <span>GitHub</span>
                  <ExternalLink size={12} strokeWidth={1.5} className="text-content-muted" />
                </a>
              )}

              {linkedinUrl && (
                <a
                  href={normalizeUrl(linkedinUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 px-3 rounded-lg border border-border-subtle bg-surface-subtle text-xs font-medium text-content-primary hover:border-border-strong transition-colors"
                >
                  <span>LinkedIn</span>
                  <ExternalLink size={12} strokeWidth={1.5} className="text-content-muted" />
                </a>
              )}

              {customPitch && (
                <span className="text-xs text-content-secondary px-2.5 py-1 rounded-lg bg-surface-subtle border border-border-hairline max-w-md truncate">
                  {customPitch}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpenEditModal}
              className="text-xs font-medium text-brand-blue hover:underline shrink-0"
            >
              Edit bio &amp; links
            </button>
          </div>
        </section>

        {/* Real Projects & Live Links */}
        <section
          className="bg-surface-canvas border border-border-subtle rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-sm)]"
          data-testid="profile-projects-card"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-hairline">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-content-primary flex items-center gap-2">
                <FolderGit2 size={18} strokeWidth={1.5} className="text-brand-blue shrink-0" />
                <span>Real Projects &amp; Live Links</span>
              </h2>
              <p className="text-xs sm:text-sm text-content-muted mt-1 leading-relaxed">
                Add deployed projects and live URLs to showcase alongside your GitHub repositories on your public dossier.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddProjectModal(null)}
              data-testid="add-project-btn"
              className="self-start sm:self-auto inline-flex h-9 items-center gap-1.5 px-3.5 rounded-xl bg-brand-blue hover:bg-brand-blue/90 text-white text-xs font-medium transition-colors shrink-0"
            >
              <Plus size={15} strokeWidth={1.5} />
              <span>Add Project</span>
            </button>
          </div>

          {customProjects.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border-subtle bg-surface-subtle/40 px-4 py-6 text-center">
              <p className="text-xs sm:text-sm text-content-secondary">
                No custom live projects added yet. Add a project with a live link so recruiters can launch your deployed work.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {customProjects.map((project, idx) => (
                <div
                  key={project.id || `${project.name}-${idx}`}
                  data-testid={`profile-project-card-${idx}`}
                  className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4 flex flex-col justify-between gap-3 hover:border-border-strong transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-content-primary">
                        {project.name}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAddProjectModal(idx)}
                          aria-label={`Edit ${project.name}`}
                          data-testid={`edit-project-btn-${idx}`}
                          className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-canvas transition-colors"
                        >
                          <Edit3 size={14} strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProject(idx)}
                          disabled={savingProject}
                          aria-label={`Delete ${project.name}`}
                          data-testid={`delete-project-btn-${idx}`}
                          className="p-1.5 rounded-lg text-content-muted hover:text-status-danger hover:bg-surface-canvas transition-colors disabled:opacity-50"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    {project.description && (
                      <p className="text-xs text-content-secondary leading-relaxed mt-1.5">
                        {project.description}
                      </p>
                    )}

                    {project.technologies && project.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {project.technologies.map((tech, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-canvas border border-border-subtle text-content-secondary"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {(project.liveUrl || project.repoUrl) && (
                    <div className="pt-2.5 border-t border-border-hairline flex flex-wrap items-center gap-3">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          data-testid={`profile-project-live-${idx}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                        >
                          <Globe size={13} strokeWidth={1.5} />
                          <span>Live Site</span>
                          <ExternalLink size={11} strokeWidth={1.5} />
                        </a>
                      )}
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          data-testid={`profile-project-repo-${idx}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-content-secondary hover:text-content-primary hover:underline"
                        >
                          <Code2 size={13} strokeWidth={1.5} />
                          <span>GitHub</span>
                          <ExternalLink size={11} strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Public Verified Twin Dossier */}
        <section
          className="bg-surface-canvas border border-border-subtle rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-sm)]"
          data-testid="public-twin-settings-card"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border-hairline">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-semibold text-content-primary flex items-center gap-2">
                  <Globe size={18} strokeWidth={1.6} className="text-brand-blue shrink-0" />
                  <span>Public &quot;Verified Twin&quot; Recruiter Dossier</span>
                </h2>
                {isPublic ? (
                  <span
                    className="inline-flex h-6 items-center gap-2 text-[11.5px] font-medium text-content-primary bg-surface-subtle border border-border-subtle px-2.5 rounded-full shadow-[var(--shadow-sm)]"
                    data-testid="twin-status-public"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-brand-blue ring-[3px] ring-brand-blue/15 shrink-0"
                    />
                    <span>Publicly Discoverable</span>
                  </span>
                ) : (
                  <span
                    className="inline-flex h-6 items-center gap-1.5 text-[11.5px] font-medium text-content-muted bg-surface-subtle border border-border-subtle px-2.5 rounded-full"
                    data-testid="twin-status-private"
                  >
                    <Lock size={11} strokeWidth={1.8} className="shrink-0" />
                    <span>Private Dossier</span>
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-content-muted mt-1 leading-relaxed max-w-2xl">
                Control your shareable developer URL and what recruiters can inspect. Changes save automatically.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-subtle p-1 shrink-0 self-start lg:self-auto">
              <button
                type="button"
                onClick={handleCopyDossierLink}
                data-testid="copy-twin-link-btn"
                className="h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-content-primary hover:bg-surface-canvas hover:shadow-[var(--shadow-sm)] transition-[background-color,color,box-shadow] duration-200"
              >
                {copiedLink ? <Check size={13} className="text-status-success" /> : <Copy size={13} />}
                <span>{copiedLink ? "Copied" : "Copy Link"}</span>
              </button>

              <button
                type="button"
                onClick={handlePreviewDossier}
                data-testid="preview-twin-btn"
                className="h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:bg-surface-canvas hover:shadow-[var(--shadow-sm)] transition-[background-color,box-shadow] duration-200"
              >
                <ExternalLink size={13} />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                data-testid="share-twin-btn"
                className="h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-content-primary hover:bg-surface-canvas hover:shadow-[var(--shadow-sm)] transition-[background-color,color,box-shadow] duration-200"
              >
                <Share2 size={13} />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Compact Centered Public Handle & Personalized URL Section */}
          <div className="py-5 flex flex-col items-center text-center">
            <div className="text-xs font-medium text-content-muted mb-2.5">
              Public Handle &amp; Personalized URL
            </div>
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 px-2.5 py-2 pl-4 rounded-full border border-border-subtle bg-surface-subtle/75 shadow-[var(--shadow-sm)] max-w-full">
              <span className="inline-flex items-center gap-1.5 text-sm font-mono text-content-primary min-w-0 truncate" data-testid="twin-url-display">
                <AtSign size={14} className="text-brand-blue shrink-0" />
                <span className="text-content-muted truncate">{originPrefix}</span>
                <span className="font-semibold">{activeHandle}</span>
              </span>
              <button
                type="button"
                onClick={handleOpenHandleModal}
                data-testid="edit-handle-btn"
                className="h-8 px-3.5 rounded-full border border-border-subtle bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] text-xs font-medium text-content-primary inline-flex items-center gap-1.5 transition-[background-color,border-color,box-shadow] duration-200 shrink-0"
              >
                <Edit3 size={12.5} strokeWidth={1.7} />
                <span>Edit Handle</span>
              </button>
            </div>
          </div>

          {/* Horizontal divider separating Public Handle from Visibility Toggles */}
          <div className="border-t border-border-hairline pt-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-medium text-content-muted">
                Visibility &amp; Recruiter Access
              </div>
              {savingToggleKey && (
                <span className="text-[11px] font-medium text-content-muted inline-flex items-center gap-1.5">
                  <RefreshCw size={11} className="animate-spin" />
                  <span>Saving...</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <ToggleRow
                icon={<Globe size={15} strokeWidth={1.6} />}
                title="Public Visibility"
                description="Allow anyone with your link to view your public portfolio."
                checked={isPublic}
                disabled={savingToggleKey === "isPublic"}
                onToggle={() => void handleToggleSetting("isPublic", !isPublic)}
                testId="toggle-public-visibility"
              />
              <ToggleRow
                icon={<Target size={15} strokeWidth={1.6} />}
                title="Recruiter JD Matcher"
                description="Let recruiters paste a job description to compare against your skills."
                checked={allowRecruiterJdMatch}
                disabled={savingToggleKey === "allowRecruiterJdMatch"}
                onToggle={() => void handleToggleSetting("allowRecruiterJdMatch", !allowRecruiterJdMatch)}
                testId="toggle-recruiter-matcher"
              />
              <ToggleRow
                icon={<Code2 size={15} strokeWidth={1.6} />}
                title="GitHub Citations"
                description="Show repositories, commits, and proof-of-work signals."
                checked={showGithubEvidence}
                disabled={savingToggleKey === "showGithubEvidence"}
                onToggle={() => void handleToggleSetting("showGithubEvidence", !showGithubEvidence)}
                testId="toggle-github-evidence"
              />
              <ToggleRow
                icon={<BarChart2 size={15} strokeWidth={1.6} />}
                title="Skill Matrix"
                description="Display categorized skills and verification tiers."
                checked={showSkillMatrix}
                disabled={savingToggleKey === "showSkillMatrix"}
                onToggle={() => void handleToggleSetting("showSkillMatrix", !showSkillMatrix)}
                testId="toggle-skill-matrix"
              />
              <ToggleRow
                icon={<FileText size={15} strokeWidth={1.6} />}
                title="Projects Showcase"
                description="Feature key projects with tech stack tags and links."
                checked={showProjects}
                disabled={savingToggleKey === "showProjects"}
                onToggle={() => void handleToggleSetting("showProjects", !showProjects)}
                testId="toggle-projects"
              />
              <ToggleRow
                icon={<Mail size={15} strokeWidth={1.6} />}
                title="Show Contact Email"
                description="Display your email directly on your public dossier header."
                checked={contactEmailVisible}
                disabled={savingToggleKey === "contactEmailVisible"}
                onToggle={() => void handleToggleSetting("contactEmailVisible", !contactEmailVisible)}
                testId="toggle-contact-email"
              />
            </div>
          </div>
        </section>

        {/* Minimal Full-Width Account & Connected Logins Bar */}
        <section
          className="bg-surface-canvas border border-border-subtle rounded-2xl px-5 py-4 shadow-[var(--shadow-sm)] w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          data-testid="clerk-account-card"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-brand-light text-brand-blue inline-flex items-center justify-center shrink-0">
              <KeyRound size={17} strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-content-primary leading-tight">
                Account &amp; Security
              </h2>
              <p className="text-xs text-content-muted mt-0.5 truncate">
                Clerk Auth &amp; OAuth 2.0
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ClerkProfileAvatarButton />
            {onOpenClerkAccount && (
              <button
                type="button"
                onClick={onOpenClerkAccount}
                data-testid="manage-clerk-account-btn"
                className="inline-flex h-9 items-center gap-2 px-4 rounded-full border border-border-subtle bg-surface-subtle hover:bg-surface-canvas hover:border-border-strong hover:shadow-[var(--shadow-btn-hover)] text-[13px] font-medium text-content-primary transition-[background-color,border-color,box-shadow] duration-200"
              >
                <ShieldCheck size={14} strokeWidth={1.6} className="text-brand-blue" />
                <span>Manage Account</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {modals}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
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
