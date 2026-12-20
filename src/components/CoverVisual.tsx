import React from "react";
import { cn } from "@/lib/utils";
import type { CategoryKey } from "@/lib/i18n/types";

const MESH_GRADIENTS: Record<CategoryKey, { bg: string; stroke: string }> = {
  TRIP: {
    bg: "radial-gradient(circle at 15% 20%, rgba(251,146,60,0.48), transparent 55%), radial-gradient(circle at 85% 90%, rgba(252,211,77,0.34), transparent 52%), radial-gradient(circle at 55% 45%, rgba(125,211,252,0.22), transparent 60%), linear-gradient(135deg, #1c1917 0%, #1e293b 55%, #451a03 100%)",
    stroke: "rgba(254,243,199,0.24)",
  },
  SPORTS: {
    bg: "radial-gradient(circle at 18% 22%, rgba(249,115,22,0.42), transparent 54%), radial-gradient(circle at 85% 88%, rgba(52,211,153,0.26), transparent 52%), linear-gradient(135deg, #0f172a 0%, #27272a 55%, #431407 100%)",
    stroke: "rgba(255,255,255,0.2)",
  },
  TOURING: {
    bg: "radial-gradient(circle at 15% 20%, rgba(52,211,153,0.38), transparent 55%), radial-gradient(circle at 88% 85%, rgba(252,211,77,0.3), transparent 52%), linear-gradient(135deg, #022c22 0%, #0f172a 55%, #1c1917 100%)",
    stroke: "rgba(209,250,229,0.2)",
  },
  CREATIVE: {
    bg: "radial-gradient(circle at 16% 20%, rgba(251,113,133,0.36), transparent 55%), radial-gradient(circle at 85% 88%, rgba(252,211,77,0.34), transparent 52%), radial-gradient(circle at 52% 45%, rgba(165,180,252,0.22), transparent 60%), linear-gradient(135deg, #18181b 0%, #292524 55%, #431407 100%)",
    stroke: "rgba(255,237,213,0.22)",
  },
  MEETUP: {
    bg: "radial-gradient(circle at 18% 22%, rgba(251,191,36,0.42), transparent 55%), radial-gradient(circle at 85% 85%, rgba(253,186,116,0.3), transparent 55%), linear-gradient(135deg, #292524 0%, #451a03 55%, #0f172a 100%)",
    stroke: "rgba(254,243,199,0.2)",
  },
  OTHER: {
    bg: "radial-gradient(circle at 18% 22%, rgba(129,140,248,0.36), transparent 55%), radial-gradient(circle at 85% 85%, rgba(253,186,116,0.26), transparent 55%), linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #18181b 100%)",
    stroke: "rgba(241,245,249,0.2)",
  },
};

export function CoverVisual({
  category,
  className,
}: {
  category: CategoryKey;
  className?: string;
}) {
  const cfg = MESH_GRADIENTS[category] ?? MESH_GRADIENTS.OTHER;

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden", className)}
      style={{ backgroundImage: cfg.bg }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 250"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-75"
      >
        <path
          d="M-20 190 C 90 120, 180 230, 290 140 C 350 90, 390 110, 420 95"
          stroke={cfg.stroke}
          strokeWidth="1.2"
        />
        <path
          d="M-20 218 C 100 155, 195 250, 310 170 C 360 135, 395 145, 425 135"
          stroke={cfg.stroke}
          strokeWidth="1"
        />
        <circle cx="320" cy="70" r="44" stroke={cfg.stroke} strokeWidth="1" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10" />
    </div>
  );
}
