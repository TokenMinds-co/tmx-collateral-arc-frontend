import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * TMX wordmark: "TMX" with the brand-gradient stroke on the X, followed by the
 * product name. Drawn as vector shapes so it stays sharp at any size and does
 * not depend on a font being loaded.
 *
 * `tone="dark"` is for dark backgrounds (white letters, same gradient stroke).
 */
export function TmxLogo({
  product = "Collateral",
  height = 18,
  tone = "light",
  className,
}: {
  product?: string;
  height?: number;
  tone?: "light" | "dark";
  className?: string;
}) {
  const gradientId = `tmx-x-${useId().replace(/:/g, "")}`;
  const ink = tone === "dark" ? "#FFFFFF" : "#260A47";

  return (
    <span
      role="img"
      aria-label={`TMX ${product}`}
      className={cn("inline-flex items-center select-none", className)}
      style={{ gap: height * 0.42 }}
    >
      <svg
        viewBox="0 0 76 24"
        height={height}
        width={(height * 76) / 24}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#6B21D6" />
            <stop offset="1" stopColor="#D02BF5" />
          </linearGradient>
        </defs>
        {/* T */}
        <path d="M0 0h20v6h-7v18H7V6H0z" fill={ink} />
        {/* M */}
        <path d="M24 24V0h7l6 12 6-12h7v24h-6V10.5L39 20h-4l-5-9.5V24z" fill={ink} />
        {/* X: dark stroke, then the gradient stroke on top */}
        <path d="M54 0h7.5L76 24h-7.5z" fill={ink} />
        <path d="M68.5 0H76L61.5 24H54z" fill={`url(#${gradientId})`} />
      </svg>
      <span
        aria-hidden="true"
        className="font-display"
        style={{
          fontSize: height * 1.4,
          lineHeight: 1,
          fontWeight: 500,
          letterSpacing: "-0.015em",
          color: ink,
          position: "relative",
          top: "0.03em",
        }}
      >
        {product}
      </span>
    </span>
  );
}
