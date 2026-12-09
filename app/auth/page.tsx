"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, Lock, User, Sparkles } from "lucide-react";
import { NexusLogo } from "@/components/shared/nexus-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { useChatStore } from "@/stores/useChatStore";

export default function AuthPage() {
  const router = useRouter();
  const { setUser } = useChatStore();
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase credentials are not configured in .env.local. You can continue using Guest Mode."
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === "reset") {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (resetErr) throw resetErr;
        setMessage("Password reset link sent to your email.");
      } else if (mode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });
        if (signUpErr) throw signUpErr;
        if (data.user) {
          setMessage("Account created! Please check your email to verify your address.");
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        if (data.user) {
          setUser({
            id: data.user.id,
            email: data.user.email || "",
            fullName:
              (data.user.user_metadata?.full_name as string) ||
              data.user.email?.split("@")[0] ||
              "User",
            role: "user",
            preferredTier: "balanced",
            preferredLanguage: "English",
            memoryEnabled: true,
            theme: "system",
          });
          router.push("/chat");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase OAuth requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/chat`,
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <NexusLogo />
          <Link
            href="/chat"
            className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Chat</span>
          </Link>
        </div>

        <h1 className="text-xl font-semibold">
          {mode === "signin"
            ? "Sign in to Nexus AI"
            : mode === "signup"
            ? "Create your Nexus AI account"
            : "Reset your password"}
        </h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {supabaseReady
            ? "Sync conversations, memories, and custom assistants across devices."
            : "Supabase Auth is not configured yet—use Guest Mode below or add Supabase keys in .env.local."}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === "signup" && (
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
              <Input
                type="text"
                placeholder="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="pl-9"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="pl-9"
            />
          </div>

          {mode !== "reset" && (
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="pl-9"
              />
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading
              ? "Please wait…"
              : mode === "signin"
              ? "Sign In"
              : mode === "signup"
              ? "Create Account"
              : "Send Reset Link"}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <div className="h-px flex-1 bg-[var(--border-color)]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[var(--border-color)]" />
        </div>

        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleGoogleSignIn}
          >
            Continue with Google
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => router.push("/chat")}
          >
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <span>Continue in Guest Mode</span>
          </Button>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-[var(--text-secondary)]">
          {mode === "signin" ? (
            <>
              <button type="button" onClick={() => setMode("signup")} className="hover:underline">
                Create account
              </button>
              <button type="button" onClick={() => setMode("reset")} className="hover:underline">
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode("signin")} className="hover:underline">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
