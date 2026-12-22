import React from "react";

interface CloudTransitionProps {
  className?: string;
  tone?: "sakura" | "sunset" | "dreamy" | "parchment" | "sky";
}

export const CloudTransition: React.FC<CloudTransitionProps> = ({
  className = "",
  tone = "dreamy",
}) => {
  // Delicate pastel tint adjustments to blend seamlessly into each section
  const toneFilters = {
    sakura: "hue-rotate-[-10deg] saturate-105",
    sunset: "hue-rotate-[12deg] saturate-115 brightness-102",
    dreamy: "hue-rotate-[240deg] saturate-105",
    parchment: "sepia-[0.15] saturate-105",
    sky: "hue-rotate-[175deg] saturate-110",
  };

  const filterClass = toneFilters[tone] || "";

  return (
    <div
      className={`relative w-full z-25 -my-8 sm:-my-12 lg:-my-16 pointer-events-none select-none h-20 sm:h-28 lg:h-36 overflow-hidden flex items-end ${className}`}
      aria-hidden="true"
    >
      {/* Straight Horizontal Cloud Strip (Directly From User Reference Photo) */}
      <div
        className={`w-full h-full ${filterClass}`}
        style={{
          backgroundImage: `url('/brand/cloud-strip-straight.png')`,
          backgroundRepeat: "repeat-x",
          backgroundPosition: "bottom center",
          backgroundSize: "auto 100%",
        }}
      />
    </div>
  );
};
