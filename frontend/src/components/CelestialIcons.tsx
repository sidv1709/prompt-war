import { memo } from "react";

interface PolarisStarMarkProps {
  size?: number;
  fill?: string;
  className?: string;
}

export const PolarisStarMark = memo(function PolarisStarMark({
  size = 18,
  fill = "#BCA4F5",
  className,
}: PolarisStarMarkProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
        fill={fill}
      />
    </svg>
  );
});

interface CelestialLoaderProps {
  label: string;
  starSize?: number;
  className?: string;
}

export const CelestialLoader = memo(function CelestialLoader({
  label,
  starSize = 20,
  className = "exp-loader-open stagger-3",
}: CelestialLoaderProps) {
  return (
    <div className={className} aria-live="polite">
      <div className="celestial-loader" aria-hidden="true">
        <span className="celestial-loader-ring-outer" />
        <span className="celestial-loader-ring" />
        <PolarisStarMark size={starSize} className="celestial-loader-star" />
      </div>
      <span>{label}</span>
    </div>
  );
});
