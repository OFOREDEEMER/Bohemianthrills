"use client";

import { type ReactNode } from "react";

type Padding = "none" | "sm" | "md" | "lg";
const paddingClasses: Record<Padding, string> = {
  none: "p-0",
  sm: "p-2",
  md: "p-4",
  lg: "p-6",
};

export interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: Padding;
  onClick?: () => void;
}

export function Card({
  children,
  className = "",
  padding = "md",
  onClick,
}: CardProps) {
  const base = "rounded-[var(--radius-lg)] bg-[var(--color-surface-overlay)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-sm)]";
  const interactive = onClick ? "cursor-pointer hover:border-[var(--color-border-default)]" : "";
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
      className={`${base} ${paddingClasses[padding]} ${interactive} ${className}`}
    >
      {children}
    </div>
  );
}
