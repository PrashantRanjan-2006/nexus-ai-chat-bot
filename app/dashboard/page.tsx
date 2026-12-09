"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Activity, Cpu, Database, MessageSquare, Shield } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useChatStore } from "@/stores/useChatStore";
import { Badge } from "@/components/ui/badge";

interface HealthStatus {
  status: string;
  services: {
    gemini: boolean;
    supabase: boolean;
    redis: boolean;
  };
  warnings: string[];
}

export default function DashboardPage() {
  const { conversations, messagesByConversation } = useChatStore();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [usage, setUsage] = useState<{ totalTokens: number; totalRequests: number }>({
    totalTokens: 0,
    totalRequests: 0,
  });

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => {});
    fetch("/api/usage")
      .then((r) => r.json())
      .then((d) =>
        setUsage({
          totalTokens: d.totalTokens || 0,
          totalRequests: d.totalRequests || 0,
        })
      )
      .catch(() => {});
  }, []);

  const totalMessages = Object.values(messagesByConversation).reduce(
    (sum, list) => sum + list.length,
    0
  );

  const modelBreakdown = [
    { name: "Fast", count: conversations.filter((c) => c.modelTier === "fast").length },
    { name: "Balanced", count: conversations.filter((c) => c.modelTier === "balanced").length },
    { name: "Advanced", count: conversations.filter((c) => c.modelTier === "advanced").length },
    { name: "Image", count: conversations.filter((c) => c.modelTier === "image").length },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/chat"
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Back to chat"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-semibold">Usage & System Dashboard</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Real-time service health, token telemetry, and model distribution.
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-elevated)]"
          >
            <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Admin Controls</span>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Conversations</span>
              <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{conversations.length}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Total Messages</span>
              <Activity className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{totalMessages}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>API Tokens Logged</span>
              <Cpu className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{usage.totalTokens.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>API Requests</span>
              <Database className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{usage.totalRequests}</p>
          </div>
        </div>

        {/* Service Health */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6">
          <h2 className="mb-4 text-sm font-semibold">Backend Service Health</h2>
          <div className="flex flex-wrap gap-3">
            <Badge variant={health?.services.gemini ? "success" : "warning"}>
              Gemini API: {health?.services.gemini ? "Configured" : "Missing GEMINI_API_KEY"}
            </Badge>
            <Badge variant={health?.services.supabase ? "success" : "default"}>
              Supabase DB & Auth: {health?.services.supabase ? "Connected" : "Local Guest Mode"}
            </Badge>
            <Badge variant={health?.services.redis ? "success" : "default"}>
              Redis Rate Limiter: {health?.services.redis ? "Connected" : "In-Memory Fallback"}
            </Badge>
          </div>
        </div>

        {/* Model Distribution Chart */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6">
          <h2 className="mb-4 text-sm font-semibold">Model Tier Usage</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--accent)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
