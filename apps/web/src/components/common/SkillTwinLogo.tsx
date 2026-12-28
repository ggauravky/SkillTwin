import React, { useId } from "react";

export interface SkillTwinLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 24, text: "text-[15px]", gap: "gap-2" },
  md: { icon: 28, text: "text-[17px]", gap: "gap-2.5" },
  lg: { icon: 34, text: "text-xl", gap: "gap-2.5" },
} as const;

export const SkillTwinLogo: React.FC<SkillTwinLogoProps> = ({
  size = "md",
  showWordmark = true,
  className = "",
}) => {
  const maskId = useId().replace(/:/g, "");
  const dim = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center ${dim.gap} shrink-0 select-none ${className}`}>
      <svg
        width={dim.icon}
        height={dim.icon}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <mask id={`st-gap-${maskId}`}>
            <rect width="32" height="32" fill="#FFFFFF" />
            <rect x="11.25" y="11.25" width="15.5" height="15.5" rx="4.5" fill="#000000" />
          </mask>
        </defs>
        <rect width="32" height="32" rx="8" className="fill-brand-blue" />
        <rect
          x="6.75"
          y="6.75"
          width="12.5"
          height="12.5"
          rx="3.25"
          stroke="#FFFFFF"
          strokeOpacity="0.92"
          strokeWidth="2.4"
          mask={`url(#st-gap-${maskId})`}
        />
        <rect x="13" y="13" width="12.5" height="12.5" rx="3.25" fill="#FFFFFF" />
      </svg>

      {showWordmark && (
        <span className={`${dim.text} font-semibold tracking-[-0.025em] leading-none text-content-primary`}>
          Skill<span className="text-brand-blue">Twin</span>
        </span>
      )}
    </span>
  );
};
