"use client";

import { type ReactNode } from "react";

type Variant = "default" | "success" | "warning" | "danger" | "info";
type Size = "sm" | "md";

const variantClasses: Record<Variant, string> = {
  default: "bg-[var(--color-surface-overlay)] text-[var(--color-text-secondary)] border border-[var(--color-border-default)]",
  success: "bg-green-900/30 text-green-300 border border-green-700",
  warning: "bg-amber-900/30 text-amber-300 border border-amber-700",
  danger: "bg-red-900/30 text-red-300 border border-red-700",
  info: "bg-blue-900/30 text-blue-300 border border-blue-700",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-1.5 py-0.5 text-xs",
  md: "px-2 py-1 text-sm",
};

export interface BadgeProps {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
}

export function Badge({
  children,
  variant = "default",
  size = "md",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-sm)] font-medium ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {children}
    </span>
  );
}
