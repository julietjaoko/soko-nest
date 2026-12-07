"use client";

import React, { useEffect, useRef, useState } from "react";
import { Award, PhoneCall, Square, Volume2 } from "lucide-react";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import { Child, Report } from "@/lib/types";

interface VoiceReportPlayerProps {
  child: Child;
  latestReport: Report | undefined;
  onPlayed?: (reportId: string) => void;
}

export function VoiceReportPlayer({ child, latestReport, onPlayed }: VoiceReportPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const speechRef = useRef<SpeechHandle | null>(null);

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
    };
  }, []);

  const handleTogglePlay = () => {
    if (playing) {
      speechRef.current?.stop();
      speechRef.current = null;
      setPlaying(false);
      return;
    }

    if (!latestReport) return;
    playTactileTone("ring");
    onPlayed?.(latestReport.id);

    setTimeout(() => {
      speechRef.current = playKiswahiliVoice(latestReport.swahili_transcript, {
        onStart: () => setPlaying(true),
        onEnd: () => setPlaying(false),
      });
    }, 300);
  };

  const statusBadgeClass =
    latestReport?.status === "Mastered"
      ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#0F5132]"
      : latestReport?.status === "Developing"
      ? "border-[#FED7AA] bg-[#FDF4F0] text-[#C25934]"
      : "border-[#E2E8F0] bg-[#FAF9F6] text-[#475569]";

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <PhoneCall className="h-4 w-4 text-[#0F5132]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Kiswahili Voice Report — Mama Sees Without Reading
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Updates live when the hub caregiver taps Emerging, Developing, or Mastered on{" "}
            <span className="font-mono-num">/tablet</span>.
          </p>
        </div>

        {latestReport && (
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass}`}
          >
            {latestReport.status}
          </span>
        )}
      </div>

      {latestReport ? (
        <div className="mt-4 space-y-3">
          {latestReport.level_up_suggested && (
            <div className="flex items-center gap-2.5 rounded-lg border border-[#BBF7D0] bg-[#F0F7F4] px-3.5 py-2.5 text-xs text-[#0F5132]">
              <Award className="h-4 w-4 shrink-0" />
              <span>
                <strong>Milestone Level-Up Triggered:</strong> {child.name} logged 3 consecutive{" "}
                <em>Mastered</em> days and is recommended for promotion to{" "}
                <strong>{child.level === "Seed" ? "Sprout" : "Bloom"}</strong>.
              </span>
            </div>
          )}

          <div className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors ${
                  playing
                    ? "bg-[#C25934] hover:bg-[#A84928]"
                    : "bg-[#0F5132] hover:bg-[#0B3D26]"
                }`}
              >
                {playing ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    <span>Stop Callback Audio</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    <span>Play Kiswahili Voice Note</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5" aria-hidden="true">
                {[14, 24, 18, 28, 16, 22, 12, 20].map((height, idx) => (
                  <span
                    key={idx}
                    style={{ height: playing ? `${height}px` : "8px" }}
                    className={`w-1 rounded-full transition-all duration-300 ${
                      playing ? "bg-[#0F5132]" : "bg-[#CBD5E1]"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3.5 space-y-2 border-t border-[#E2E8F0] pt-3">
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span>Skill Area: {latestReport.skill_area}</span>
                <button
                  type="button"
                  onClick={() => setShowEnglish((v) => !v)}
                  className="font-medium text-[#0F5132] hover:underline"
                >
                  {showEnglish ? "Hide English translation" : "Show English translation"}
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[#1E293B]">
                &ldquo;{latestReport.swahili_transcript}&rdquo;
              </p>
              {showEnglish && (
                <p className="rounded-md border border-[#E2E8F0] bg-white p-2.5 text-xs leading-relaxed text-[#475569]">
                  {latestReport.english_translation}
                </p>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[#64748B]">
            Telecom margin guardrail: In production, automated Kiswahili voice callbacks trigger on
            milestone level-ups and Friday weekly summaries (~KES 1,280/hub/month).
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-[#64748B]">
          No learning report recorded for {child.name} yet.
        </p>
      )}
    </section>
  );
}
