"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

export default function AdminPage() {
  const [flags, setFlags] = useState({
    webSearchGrounding: true,
    imageGeneration: true,
    voiceAssistant: true,
    guestMode: true,
    strictRateLimiting: true,
  });

  const [dailyTokenLimit, setDailyTokenLimit] = useState(500000);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold">Admin Control Center</h1>
                <Badge variant="accent" className="gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  <span>RBAC Protected</span>
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Manage platform feature flags, usage quotas, and privacy-preserving telemetry.
              </p>
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-4">
          <h2 className="text-sm font-semibold">Feature Flags</h2>
          {(
            [
              ["webSearchGrounding", "Real-Time Google Search Grounding"],
              ["imageGeneration", "Gemini Image Generation Mode"],
              ["voiceAssistant", "Voice Assistant & Live Audio"],
              ["guestMode", "Restricted Guest Mode"],
              ["strictRateLimiting", "Redis Sliding-Window Rate Limiting"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between py-1">
              <span className="text-sm">{label}</span>
              <Switch
                checked={flags[key]}
                onCheckedChange={(v) => setFlags((prev) => ({ ...prev, [key]: v }))}
              />
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-3">
          <h2 className="text-sm font-semibold">Default Daily Token Quota per User</h2>
          <div className="flex items-center gap-3">
            <input
              type="number"
              value={dailyTokenLimit}
              onChange={(e) => setDailyTokenLimit(Number(e.target.value))}
              className="h-9 w-44 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 text-sm"
            />
            <span className="text-xs text-[var(--text-secondary)]">tokens / 24h</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Private user conversations are never exposed in the admin dashboard by default.
          </p>
        </section>
      </div>
    </div>
  );
}
