"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, HeartHandshake, Mic, ShieldCheck, Square, UserPlus, Volume2 } from "lucide-react";
import { playKiswahiliVoice, playTactileTone, SpeechHandle } from "@/lib/audio";
import { CaregiverApplication, Child, Parent } from "@/lib/types";

interface SautiYaMamaPanelProps {
  parent: Parent;
  child: Child;
  applications: CaregiverApplication[];
  onSaveVoice: (audioDataUrl: string | null, label: string, consentGranted: boolean) => void;
  onToggleConsent: (granted: boolean) => void;
  onSubmitCaregiver: (input: {
    name: string;
    phone: string;
    market_zone: string;
    experience_note: string;
  }) => void;
}

export function SautiYaMamaPanel({
  parent,
  child,
  applications,
  onSaveVoice,
  onToggleConsent,
  onSubmitCaregiver,
}: SautiYaMamaPanelProps) {
  const [tab, setTab] = useState<"sauti" | "caregiver">("sauti");
  const [recording, setRecording] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [playingSample, setPlayingSample] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRef = useRef<SpeechHandle | null>(null);

  const [cgName, setCgName] = useState("");
  const [cgPhone, setCgPhone] = useState("");
  const [cgZone, setCgZone] = useState("Wakulima Market — Annex");
  const [cgExp, setCgExp] = useState("");
  const [cgSubmitted, setCgSubmitted] = useState(false);

  const handleStartRecording = async () => {
    setRecError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setRecError("Microphone unavailable in this browser. You can use the Kiswahili lullaby sample.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === "string" ? reader.result : null;
          onSaveVoice(
            dataUrl,
            `Recorded by ${parent.name.split(" ")[0]} (${new Date().toLocaleTimeString("en-KE", {
              hour: "2-digit",
              minute: "2-digit",
            })})`,
            true
          );
          playTactileTone("confirm");
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((track) => track.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setRecError("Microphone permission declined. Sample Kiswahili soothing voice remains active.");
    }
  };

  const handleStopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleTestPlayback = () => {
    if (playingSample) {
      speechRef.current?.stop();
      setPlayingSample(false);
      return;
    }
    const soothingLine = `Lala salama ${child.name}, mtoto wangu mpendwa. Mama yuko sokoni karibu nawe, tutaonana jioni.`;
    speechRef.current = playKiswahiliVoice(soothingLine, {
      audioUrl: parent.sauti_ya_mama_url,
      rate: 0.85,
      onStart: () => setPlayingSample(true),
      onEnd: () => setPlayingSample(false),
    });
  };

  const handleCaregiverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cgName.trim() || !cgPhone.trim()) return;
    onSubmitCaregiver({
      name: cgName.trim(),
      phone: cgPhone.trim(),
      market_zone: cgZone.trim(),
      experience_note: cgExp.trim() || "Experienced market mother & community caregiver",
    });
    playTactileTone("confirm");
    setCgName("");
    setCgPhone("");
    setCgExp("");
    setCgSubmitted(true);
    setTimeout(() => setCgSubmitted(false), 4000);
  };

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white">
      <div className="flex items-center gap-1 border-b border-[#E2E8F0] px-4 pt-3">
        <button
          type="button"
          onClick={() => setTab("sauti")}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
            tab === "sauti"
              ? "border-[#0F5132] text-[#0F5132]"
              : "border-transparent text-[#64748B] hover:text-[#1E293B]"
          }`}
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          <span>Sauti ya Mama &amp; Consent</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("caregiver")}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
            tab === "caregiver"
              ? "border-[#0F5132] text-[#0F5132]"
              : "border-transparent text-[#64748B] hover:text-[#1E293B]"
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Caregiver Sign-Up</span>
          {applications.length > 0 && (
            <span className="font-mono-num rounded bg-[#F0F7F4] px-1.5 py-0.5 text-[10px] text-[#0F5132]">
              {applications.length}
            </span>
          )}
        </button>
      </div>

      {tab === "sauti" ? (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">
                Sauti ya Mama (Rest-Time Comfort Clip)
              </h3>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Played softly on the hub tablet during {child.name}&apos;s rest period so she hears
                her mother&apos;s voice while Mercy sells at the stall.
              </p>
            </div>
            <span className="rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#475569]">
              {parent.sauti_ya_mama_label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!recording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C25934] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A84928]"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Record Mother&apos;s Voice (5–10s)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex items-center gap-2 rounded-lg bg-[#B91C1C] px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop &amp; Save Clip</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleTestPlayback}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#1E293B] hover:border-[#0F5132] hover:text-[#0F5132]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{playingSample ? "Stop Preview" : "Preview Rest-Time Audio"}</span>
            </button>
          </div>

          {recError && <p className="text-xs text-[#C25934]">{recError}</p>}

          {/* Zero-PII Digital Consent Notice */}
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] p-3.5">
            <input
              type="checkbox"
              checked={parent.consent_granted}
              onChange={(e) => onToggleConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0F5132]"
            />
            <div className="text-xs leading-relaxed text-[#475569]">
              <div className="flex items-center gap-1.5 font-semibold text-[#1E293B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F5132]" />
                <span>Digital Consent Registry (Zero-PII Child Safety Policy)</span>
              </div>
              <p className="mt-0.5">
                I consent to OTP check-in/out tracking, automated Kiswahili voice progress notes,
                and rest-time playback. Soko Nest stores only synthetic aliases—never child photos,
                biometrics, or minor IDs.
              </p>
            </div>
          </label>
        </div>
      ) : (
        <form onSubmit={handleCaregiverSubmit} className="p-5 space-y-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#1E293B]">
              Become a Certified Soko Nest Caregiver
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Core market caregivers earn KES 23,000/month with paid ECD training and statutory
              benefits.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#475569]">Full Name</label>
              <input
                type="text"
                required
                value={cgName}
                onChange={(e) => setCgName(e.target.value)}
                placeholder="e.g. Beatrice O."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#475569]">Phone Number</label>
              <input
                type="tel"
                required
                value={cgPhone}
                onChange={(e) => setCgPhone(e.target.value)}
                placeholder="+254 7XX XXX XXX"
                className="font-mono-num w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#475569]">
                Preferred Market Nest
              </label>
              <input
                type="text"
                value={cgZone}
                onChange={(e) => setCgZone(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#475569]">
                Childcare Experience
              </label>
              <input
                type="text"
                value={cgExp}
                onChange={(e) => setCgExp(e.target.value)}
                placeholder="e.g. Sunday school / ECD cert"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F5132] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Register Caregiver Interest</span>
            </button>

            {cgSubmitted && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F5132]">
                <CheckCircle2 className="h-4 w-4" />
                Application logged for Wakulima Nest screening.
              </span>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
