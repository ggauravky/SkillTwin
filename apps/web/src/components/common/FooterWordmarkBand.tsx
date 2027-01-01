import React from "react";

interface FooterWordmarkBandProps {
  label?: string;
}

/**
 * Oversized neutral ghost wordmark anchored at the bottom edge of public footers,
 * masked cleanly into the canvas background without color gradients or visual noise.
 */
export const FooterWordmarkBand: React.FC<FooterWordmarkBandProps> = ({
  label = "SkillTwin",
}) => {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden select-none pointer-events-none pt-5 sm:pt-7"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex justify-center">
        <span
          className="block font-sans font-normal tracking-[-0.035em] leading-[0.86] text-center text-content-primary opacity-[0.25] dark:opacity-[0.09] whitespace-nowrap translate-y-[26%]"
          style={{
            fontSize: "clamp(4.5rem, 17vw, 14rem)",
            maskImage:
              "linear-gradient(to bottom, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.5) 55%, rgba(0, 0, 0, 0.05) 95%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.5) 55%, rgba(0, 0, 0, 0.05) 95%)",
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};
