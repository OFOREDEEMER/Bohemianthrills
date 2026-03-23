"use client";

import Image from "next/image";

type Size = "xs" | "sm" | "md" | "lg" | "xl";
const sizeClasses: Record<Size, string> = {
  xs: "w-6 h-6 text-xs",
  sm: "w-8 h-8 text-sm",
  md: "w-10 h-10 text-base",
  lg: "w-12 h-12 text-lg",
  xl: "w-16 h-16 text-xl",
};

export interface AvatarProps {
  src: string | null | undefined;
  alt: string;
  size?: Size;
  fallback?: string;
}

export function Avatar({ src, alt, size = "md", fallback }: AvatarProps) {
  const sizeClass = sizeClasses[size];
  if (src) {
    return (
      <span className={`relative inline-block overflow-hidden rounded-[var(--radius-full)] ${sizeClass}`}>
        <Image
          src={src}
          alt={alt}
          width={size === "xs" ? 24 : size === "sm" ? 32 : size === "md" ? 40 : size === "lg" ? 48 : 64}
          height={size === "xs" ? 24 : size === "sm" ? 32 : size === "md" ? 40 : size === "lg" ? 48 : 64}
          className="object-cover"
          unoptimized
        />
      </span>
    );
  }
  const initials = fallback ?? alt.slice(0, 2).toUpperCase() ?? "?";
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-surface-raised)] text-[var(--color-text-tertiary)] font-medium ${sizeClass}`}
    >
      {initials}
    </span>
  );
}
