"use client";

import React, { useEffect, useId, useState } from "react";
import DOMPurify from "isomorphic-dompurify";
import { AlertCircle, Copy, Check } from "lucide-react";
import { useTheme } from "@/components/shared/theme-provider";

export function MermaidDiagram({ code }: { code: string }) {
  const id = useId().replace(/:/g, "");
  const { resolvedTheme } = useTheme();
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: resolvedTheme === "dark" ? "dark" : "neutral",
          securityLevel: "strict",
        });

        await mermaid.parse(code);
        const { svg: rawSvg } = await mermaid.render(`mermaid-${id}`, code);
        const cleanSvg = DOMPurify.sanitize(rawSvg, {
          USE_PROFILES: { svg: true, svgFilters: true },
        });
        if (!cancelled) {
          setSvg(cleanSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Invalid Mermaid diagram syntax");
        }
      }
    }
    render();
    return () => {
      cancelled = true;
    };
  }, [code, id, resolvedTheme]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (error) {
    return (
      <div className="my-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
        <div className="flex items-center gap-2 font-medium text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-4 w-4" />
          <span>Diagram syntax could not be rendered</span>
        </div>
        <pre className="mt-2 overflow-x-auto text-[var(--text-secondary)]">{code}</pre>
      </div>
    );
  }

  return (
    <div className="my-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span className="font-medium">Mermaid Diagram</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "Copied" : "Copy source"}</span>
        </button>
      </div>
      <div
        className="flex justify-center overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  );
}
