import type {
  JobSpecificTailoredResume,
  ResumeExtraction,
} from "@skilltwin/contracts";

export interface TailoringDraftDecisions {
  acceptedIds: Set<string>;
  rejectedIds: Set<string>;
  customEdits: Record<string, string>;
  customSummary: string | null;
}

/**
 * Merges user decisions (accept / reject / custom inline edits / reordered projects & skills)
 * from the Job-Specific Resume workflow into a complete, standalone ResumeExtraction draft
 * ready for the Visual Resume Editor and LaTeX -> PDF compilation.
 */
export function buildEditedResumeDraft(
  masterResume: ResumeExtraction,
  tailoredResume: JobSpecificTailoredResume | null | undefined,
  decisions: TailoringDraftDecisions
): ResumeExtraction {
  if (!tailoredResume) {
    return structuredCloneSafe(masterResume);
  }

  const { acceptedIds, rejectedIds, customEdits, customSummary } = decisions;

  // Default undecided items to "accepted" so exported drafts reflect tailored order/rewrites
  // unless the user explicitly rejects or custom-edits an entry.
  const getDecision = (id: string): "accepted" | "rejected" | "custom_edited" => {
    if (customEdits[id] !== undefined) return "custom_edited";
    if (rejectedIds.has(id)) return "rejected";
    if (acceptedIds.has(id)) return "accepted";
    return "accepted";
  };

  // 1. Summary
  const effectiveSummary =
    customSummary !== null
      ? customSummary
      : tailoredResume.customSummary ||
        tailoredResume.tailoredSummary ||
        masterResume.profile.summary;

  // 2. Prioritized Skills (preserving core -> secondary priority order)
  const activeSkillItems = [...tailoredResume.prioritizedSkills]
    .filter((s) => getDecision(s.id) !== "rejected" && s.status !== "de_emphasized")
    .sort((a, b) => {
      if (a.status === b.status) return b.relevanceScore - a.relevanceScore;
      return a.status === "core_priority" ? -1 : 1;
    });

  const mergedSkills =
    activeSkillItems.length > 0
      ? activeSkillItems.map((s) => (customEdits[s.id] || s.customSkillName || s.skill).trim()).filter(Boolean)
      : [...(masterResume.skillsClaimed || [])];

  // 3. Experience Bullets merged per role/company
  const mergedExperience = (masterResume.experience || []).map((exp) => {
    const matchingTailored = tailoredResume.tailoredBullets.filter(
      (b) =>
        b.experienceCompany.trim().toLowerCase() === (exp.company || "").trim().toLowerCase() &&
        b.experienceRole.trim().toLowerCase() === (exp.role || "").trim().toLowerCase()
    );

    if (matchingTailored.length === 0) {
      return { ...exp, bullets: [...(exp.bullets || [])] };
    }

    const updatedBullets: string[] = [];
    for (const b of matchingTailored) {
      const dec = getDecision(b.id);
      if (b.status === "de_emphasized" && dec === "accepted") {
        continue;
      }
      if (dec === "rejected") {
        updatedBullets.push(b.originalBullet);
      } else {
        const text = (customEdits[b.id] || b.customBullet || b.tailoredBullet || b.originalBullet).trim();
        if (text) updatedBullets.push(text);
      }
    }

    return {
      ...exp,
      bullets: updatedBullets.length > 0 ? updatedBullets : [...(exp.bullets || [])],
    };
  });

  // Fallback: if masterResume has experience[0] and tailored bullets didn't match company/role strings exactly
  if (
    mergedExperience.length > 0 &&
    tailoredResume.tailoredBullets.length > 0 &&
    tailoredResume.tailoredBullets.every(
      (b) =>
        !masterResume.experience.some(
          (exp) =>
            exp.company.trim().toLowerCase() === b.experienceCompany.trim().toLowerCase() &&
            exp.role.trim().toLowerCase() === b.experienceRole.trim().toLowerCase()
        )
    )
  ) {
    const fallbackBullets: string[] = [];
    for (const b of tailoredResume.tailoredBullets) {
      const dec = getDecision(b.id);
      if (b.status === "de_emphasized" && dec === "accepted") continue;
      fallbackBullets.push(
        dec === "rejected"
          ? b.originalBullet
          : (customEdits[b.id] || b.customBullet || b.tailoredBullet).trim()
      );
    }
    if (fallbackBullets.length > 0) {
      mergedExperience[0] = {
        ...mergedExperience[0],
        bullets: fallbackBullets,
      };
    }
  }

  // 4. Projects reordered by tailoredRank & updated with custom descriptions/bullets
  const masterProjectsMap = new Map(
    (masterResume.projects || []).map((p) => [p.name.trim().toLowerCase(), p])
  );

  const activeProjects = [...tailoredResume.prioritizedProjects]
    .filter((p) => getDecision(p.id) !== "rejected" && p.status !== "de_emphasized")
    .sort((a, b) => a.tailoredRank - b.tailoredRank);

  const mergedProjects =
    activeProjects.length > 0
      ? activeProjects.map((tp) => {
          const masterMatch = masterProjectsMap.get(tp.projectName.trim().toLowerCase());
          const desc = (customEdits[tp.id] || tp.customDescription || tp.tailoredDescription || "").trim();
          const bullets =
            tp.customBullets && tp.customBullets.length > 0
              ? tp.customBullets
              : tp.tailoredBullets && tp.tailoredBullets.length > 0
              ? tp.tailoredBullets
              : masterMatch?.bullets || (desc ? [desc] : []);

          return {
            name: tp.projectName,
            role: masterMatch?.role,
            description: desc || masterMatch?.description || "",
            technologies:
              masterMatch?.technologies && masterMatch.technologies.length > 0
                ? masterMatch.technologies
                : tp.targetedJobSkills || [],
            githubUrl: masterMatch?.githubUrl,
            bullets,
          };
        })
      : [...(masterResume.projects || [])];

  return {
    ...masterResume,
    profile: {
      ...masterResume.profile,
      summary: effectiveSummary,
    },
    skillsClaimed: mergedSkills,
    experience: mergedExperience,
    projects: mergedProjects,
  };
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
