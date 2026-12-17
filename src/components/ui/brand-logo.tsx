import { useId } from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
}

/** Unified vector brand mark for AutoCare DMS (matches src/app/icon.svg). */
export function BrandLogo({ className }: BrandLogoProps) {
  const gradientId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("rounded-xl", className)}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M17 31L21.5 19.5C22.4 17.3 24.5 16 26.9 16H37.1C39.5 16 41.6 17.3 42.5 19.5L47 31H50C51.7 31 53 32.3 53 34V43C53 44.1 52.1 45 51 45H49V47.5C49 48.9 47.9 50 46.5 50H44.5C43.1 50 42 48.9 42 47.5V45H22V47.5C22 48.9 20.9 50 19.5 50H17.5C16.1 50 15 48.9 15 47.5V45H13C11.9 45 11 44.1 11 43V34C11 32.3 12.3 31 14 31H17ZM24.2 21.2L21.4 29H42.6L39.8 21.2C39.4 20.2 38.4 19.5 37.3 19.5H26.7C25.6 19.5 24.6 20.2 24.2 21.2ZM19 39.5C20.7 39.5 22 38.2 22 36.5C22 34.8 20.7 33.5 19 33.5C17.3 33.5 16 34.8 16 36.5C16 38.2 17.3 39.5 19 39.5ZM45 39.5C46.7 39.5 48 38.2 48 36.5C48 34.8 46.7 33.5 45 33.5C43.3 33.5 42 34.8 42 36.5C42 38.2 43.3 39.5 45 39.5Z"
        fill="#FFFFFF"
      />
      <rect x="26" y="34.5" width="12" height="4" rx="2" fill="#93C5FD" />
    </svg>
  );
}
