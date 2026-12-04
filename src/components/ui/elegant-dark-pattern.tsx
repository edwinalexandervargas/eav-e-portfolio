import type React from "react";
import { cn } from "@/lib/utils";

interface DarkGradientBgProps {
  children?: React.ReactNode;
  className?: string;
}

// Masks for the five skewed, fading accent streaks.
const STREAK_MASKS = [
  "linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgb(0, 0, 0) 20%, rgba(0, 0, 0, 0) 36%, rgb(0, 0, 0) 55%, rgba(0, 0, 0, 0.13) 67%, rgb(0, 0, 0) 78%, rgba(0, 0, 0, 0) 97%)",
  "linear-gradient(90deg, rgba(0, 0, 0, 0) 11%, rgb(0, 0, 0) 25%, rgba(0, 0, 0, 0.55) 41%, rgba(0, 0, 0, 0.13) 67%, rgb(0, 0, 0) 78%, rgba(0, 0, 0, 0) 97%)",
  "linear-gradient(90deg, rgba(0, 0, 0, 0) 9%, rgb(0, 0, 0) 20%, rgba(0, 0, 0, 0.55) 28%, rgba(0, 0, 0, 0.424) 40%, rgb(0, 0, 0) 48%, rgba(0, 0, 0, 0.267) 54%, rgba(0, 0, 0, 0.13) 78%, rgb(0, 0, 0) 88%, rgba(0, 0, 0, 0) 97%)",
  "linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgb(0, 0, 0) 17%, rgba(0, 0, 0, 0.55) 26%, rgb(0, 0, 0) 35%, rgba(0, 0, 0, 0) 47%, rgba(0, 0, 0, 0.13) 69%, rgb(0, 0, 0) 79%, rgba(0, 0, 0, 0) 97%)",
  "linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgb(0, 0, 0) 20%, rgba(0, 0, 0, 0.55) 27%, rgb(0, 0, 0) 42%, rgba(0, 0, 0, 0) 48%, rgba(0, 0, 0, 0.13) 67%, rgb(0, 0, 0) 74%, rgb(0, 0, 0) 82%, rgba(0, 0, 0, 0.47) 88%, rgba(0, 0, 0, 0) 97%)",
];

// Fine grain texture as an inline SVG, so there's no request to an outside CDN.
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/**
 * Corner gradient with skewed, fading accent streaks. Anchored top-left;
 * rotate it 180deg to mirror it into the bottom-right corner.
 */
export function AccentStreaks({ className }: { className?: string }) {
  return (
    <div
      className={cn("absolute inset-0", className)}
      style={{
        background:
          "radial-gradient(100% 100% at 0% 0%, color-mix(in srgb, var(--c-fg) 12%, var(--c-bg)) 0%, var(--c-bg) 100%)",
        mask: "radial-gradient(125% 100% at 0% 0%, rgb(0, 0, 0) 0%, rgba(0, 0, 0, 0.224) 88.2883%, rgba(0, 0, 0, 0) 100%)",
      }}
    >
      {STREAK_MASKS.map((mask, i) => (
        <div
          key={i}
          className="absolute inset-0 opacity-20 [[data-theme=light]_&]:opacity-10"
          style={{
            background: "linear-gradient(var(--c-accent) 0%, transparent 100%)",
            mask,
            transform: "skewX(45deg)",
          }}
        />
      ))}
    </div>
  );
}

/**
 * Grain plus a 20px dot grid. Two layers that start at the same top-left
 * corner line up exactly, so the hero and the page backdrop read as one surface.
 */
export function PatternTexture() {
  return (
    <>
      <div className="absolute inset-0 opacity-5" style={{ backgroundImage: NOISE, backgroundSize: "150px" }} />
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--c-fg) 50%, transparent) 1px, transparent 0)",
          backgroundSize: "20px 20px",
        }}
      />
    </>
  );
}

/**
 * Gradient background with skewed accent streaks, grain and a dot grid.
 * Colours come from the site's theme tokens, so it follows the dark/light toggle.
 * Purely decorative and static: render it from Astro without a client: directive.
 */
export function DarkGradientBg({ children, className }: DarkGradientBgProps) {
  return (
    <div className={cn("relative min-h-screen w-full overflow-hidden bg-bg", className)}>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <AccentStreaks />
        <PatternTexture />
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
