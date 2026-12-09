import React from "react";
import { cn } from "@/lib/utils";

export function NexusLogo({
  className,
  showText = true,
  size = "md",
}: {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg" ? "h-16 w-16" : size === "sm" ? "h-8 w-8" : "h-9 w-9";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-full ring-1 ring-[var(--border-color)] shadow-sm",
          dim
        )}
      >
        <img
          src="/nexus-logo.jpg"
          alt="Nexus AI Logo"
          className="h-full w-full object-cover"
        />
      </div>
      {showText && (
        <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
          Nexus AI
        </span>
      )}
    </div>
  );
}
