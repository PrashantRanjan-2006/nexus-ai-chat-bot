"use client";

import React, { useEffect, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, X, Radio } from "lucide-react";

export function VoiceAssistantPanel({
  onTranscript,
  onClose,
}: {
  onTranscript: (text: string) => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "listening" | "muted">("idle");
  const [voiceName, setVoiceName] = useState("Aoede");
  const [supportedVoices, setSupportedVoices] = useState<string[]>(["Aoede", "Charon", "Kore"]);
  const [transportMode, setTransportMode] = useState<string>("checking");
  const [lastTranscript, setLastTranscript] = useState("");
  const [ttsMuted, setTtsMuted] = useState(false);

  useEffect(() => {
    fetch("/api/voice/session", { method: "POST" })
      .then((r) => r.json())
      .then((data) => {
        if (data.supportedVoices) setSupportedVoices(data.supportedVoices);
        setTransportMode(data.transportMode || "browser-speech-fallback");
      })
      .catch(() => setTransportMode("browser-speech-fallback"));
  }, []);

  const startListening = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setLastTranscript("Speech recognition is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition = new (SpeechRec as any)();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.onresult = (event: {
      results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
    }) => {
      const latest = event.results[event.results.length - 1];
      const text = latest?.[0]?.transcript || "";
      setLastTranscript(text);
      if (latest?.isFinal && text.trim()) {
        onTranscript(text.trim());
      }
    };
    recognition.onerror = () => setStatus("idle");
    recognition.onend = () => setStatus("idle");
    setStatus("listening");
    recognition.start();
  };

  return (
    <div className="flex h-full w-full flex-col border-l border-[var(--border-color)] bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-[var(--accent)]" />
          <span className="text-sm font-semibold">Voice Assistant</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          aria-label="Close voice panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
        <div
          className={`flex h-28 w-28 items-center justify-center rounded-full border-2 transition-all ${
            status === "listening"
              ? "border-[var(--accent)] bg-[var(--accent-muted)] scale-105"
              : "border-[var(--border-color)] bg-[var(--bg-elevated)]"
          }`}
        >
          {status === "listening" ? (
            <Mic className="h-10 w-10 text-[var(--accent)] animate-pulse" />
          ) : (
            <MicOff className="h-10 w-10 text-[var(--text-secondary)]" />
          )}
        </div>

        <div>
          <p className="text-sm font-medium">
            {status === "listening" ? "Listening… speak naturally" : "Ready for voice interaction"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Mode: {transportMode === "server-mediated-audio" ? "Gemini Live + Web Speech" : "Browser Speech Fallback"}
          </p>
        </div>

        {lastTranscript && (
          <div className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-3 text-left text-xs">
            <p className="font-semibold text-[var(--text-secondary)]">Transcript</p>
            <p className="mt-1 text-[var(--text-primary)]">{lastTranscript}</p>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={startListening}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <Mic className="h-4 w-4" />
            <span>{status === "listening" ? "Listening..." : "Start Speaking"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!ttsMuted && typeof window !== "undefined") {
                window.speechSynthesis?.cancel();
              }
              setTtsMuted(!ttsMuted);
            }}
            className="rounded-xl border border-[var(--border-color)] p-2.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            title={ttsMuted ? "Unmute TTS" : "Mute TTS"}
          >
            {ttsMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        <div className="w-full max-w-xs">
          <label className="mb-1 block text-xs text-[var(--text-secondary)]">
            Preferred Voice
          </label>
          <select
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs"
          >
            {supportedVoices.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
