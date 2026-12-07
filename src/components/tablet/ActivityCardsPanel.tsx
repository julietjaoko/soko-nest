"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BookOpenCheck,
  Check,
  CheckSquare,
  Clock,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Square,
  WifiOff,
} from "lucide-react";
import { LEVEL_METADATA, OFFLINE_ACTIVITY_CARDS } from "@/lib/activities";
import { playCaregiverCoachingAudio, playTactileTone, SpeechHandle } from "@/lib/audio";
import { Child, ChildLevel, MasteryStatus, Report, Session, SkillArea } from "@/lib/types";

interface ActivityCardsPanelProps {
  selectedLevel: ChildLevel;
  onSelectLevel: (level: ChildLevel) => void;
  childrenList: Child[];
  sessions: Session[];
  reports: Report[];
  onLogMilestone: (
    childId: string,
    sessionId: string,
    skillArea: SkillArea,
    status: MasteryStatus
  ) => Report | null;
  onApproveLevelUp: (childId: string) => void;
}

const LEVELS: ChildLevel[] = ["Seed", "Sprout", "Bloom"];
const MASTERY_STATUSES: MasteryStatus[] = ["Emerging", "Developing", "Mastered"];
const FIFTEEN_MINUTES_SEC = 15 * 60;

export function ActivityCardsPanel({
  selectedLevel,
  onSelectLevel,
  childrenList,
  sessions,
  reports,
  onLogMilestone,
  onApproveLevelUp,
}: ActivityCardsPanelProps) {
  const levelCards = useMemo(
    () => OFFLINE_ACTIVITY_CARDS.filter((c) => c.level === selectedLevel),
    [selectedLevel]
  );

  const [selectedCardId, setSelectedCardId] = useState<string>(levelCards[0]?.id ?? "");
  const [checkedMaterials, setCheckedMaterials] = useState<Record<string, boolean>>({});
  const [audioLang, setAudioLang] = useState<"sw" | "en">("sw");
  const [isCoachingPlaying, setIsCoachingPlaying] = useState(false);
  const [audioProgressPct, setAudioProgressPct] = useState(0);

  // 15-minute activity countdown timer
  const [secondsLeft, setSecondsLeft] = useState(FIFTEEN_MINUTES_SEC);
  const [timerRunning, setTimerRunning] = useState(false);

  // Per-child toast feedback on 1-tap milestone log
  const [savedBanner, setSavedBanner] = useState<{ childId: string; status: MasteryStatus } | null>(
    null
  );

  const speechRef = useRef<SpeechHandle | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeCard = useMemo(
    () => levelCards.find((c) => c.id === selectedCardId) ?? levelCards[0],
    [levelCards, selectedCardId]
  );

  // Sync card selection when level tab changes
  useEffect(() => {
    if (!levelCards.some((c) => c.id === selectedCardId) && levelCards[0]) {
      setSelectedCardId(levelCards[0].id);
    }
    stopCoachingAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLevel]);

  // Countdown tick for 15-min timer
  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playTactileTone("chime");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  const stopCoachingAudio = () => {
    speechRef.current?.stop();
    speechRef.current = null;
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setIsCoachingPlaying(false);
    setAudioProgressPct(0);
  };

  const handleToggleCoachingAudio = () => {
    if (isCoachingPlaying) {
      stopCoachingAudio();
      return;
    }
    if (!activeCard) return;

    const promptText =
      audioLang === "sw" ? activeCard.coachingPromptSw : activeCard.coachingPromptEn;

    setAudioProgressPct(6);
    progressTimerRef.current = setInterval(() => {
      setAudioProgressPct((prev) => (prev < 94 ? prev + 3 : prev));
    }, 800);

    speechRef.current = playCaregiverCoachingAudio(promptText, {
      mp3Url: `/audio/${activeCard.id}-${audioLang}.mp3`,
      lang: audioLang,
      rate: audioLang === "sw" ? 0.9 : 0.96,
      onStart: () => setIsCoachingPlaying(true),
      onEnd: () => {
        if (progressTimerRef.current) {
          clearInterval(progressTimerRef.current);
          progressTimerRef.current = null;
        }
        setIsCoachingPlaying(false);
        setAudioProgressPct(100);
        setTimeout(() => setAudioProgressPct(0), 1200);
      },
    });
  };

  const handleSelectCard = (cardId: string) => {
    stopCoachingAudio();
    setSelectedCardId(cardId);
    setTimerRunning(false);
    setSecondsLeft(FIFTEEN_MINUTES_SEC);
  };

  const toggleMaterial = (key: string) => {
    playTactileTone("tap");
    setCheckedMaterials((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const levelChildren = useMemo(
    () => childrenList.filter((c) => c.level === selectedLevel),
    [childrenList, selectedLevel]
  );

  const today = new Date().toISOString().slice(0, 10);

  const handleLogForChild = (child: Child, status: MasteryStatus) => {
    if (!activeCard) return;
    const session = sessions.find((s) => s.child_id === child.id && s.date === today);
    const report = onLogMilestone(
      child.id,
      session?.id ?? `activity-${today}`,
      activeCard.skillTag,
      status
    );
    if (report) {
      playTactileTone("confirm");
      setSavedBanner({ childId: child.id, status });
      setTimeout(() => setSavedBanner(null), 3500);
    }
  };

  const formattedClock = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  const skillBadgeClass = (skill: SkillArea) => {
    if (skill === "Counting") return "border-[#BBF7D0] bg-[#F0F7F4] text-[#0F5132]";
    if (skill === "Letter Sounds") return "border-[#FED7AA] bg-[#FDF4F0] text-[#C25934]";
    return "border-[#CBD5E1] bg-[#FAF9F6] text-[#1E293B]";
  };

  return (
    <div className="space-y-5">
      {/* Screen-Free Positioning Strip + Level Tabs */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#F0F7F4] px-2.5 py-1 text-xs font-semibold text-[#0F5132]">
                <BookOpenCheck className="h-3.5 w-3.5" />
                100% Screen-Free for Children
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#475569]">
                <WifiOff className="h-3.5 w-3.5" />
                Offline Pre-Bundled Cards
              </span>
            </div>
            <h2 className="mt-2 text-base font-semibold text-[#1E293B]">
              Caregiver Audio-Guided Activity Cards — Teacher in the Caregiver&apos;s Pocket
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {LEVEL_METADATA[selectedLevel].focus}. Children handle real bottle caps, market
              fruits, and chalk—never the tablet screen.
            </p>
          </div>
        </div>

        {/* Developmental Cohort Filter Tabs (>=48px tap height) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {LEVELS.map((lvl) => {
            const count = childrenList.filter((c) => c.level === lvl).length;
            const active = selectedLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`min-h-[52px] flex items-center justify-between rounded-lg border px-4 text-left transition-colors ${
                  active
                    ? "border-[#0F5132] bg-[#0F5132] text-white"
                    : "border-[#E2E8F0] bg-[#FAF9F6] text-[#1E293B] hover:border-[#CBD5E1]"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">
                    {lvl} ({LEVEL_METADATA[lvl].ageRange})
                  </p>
                  <p className={`text-[11px] ${active ? "text-white/80" : "text-[#64748B]"}`}>
                    {count} enrolled in hub
                  </p>
                </div>
                <span
                  className={`font-mono-num rounded-md px-2 py-0.5 text-xs font-semibold ${
                    active ? "bg-white/15 text-white" : "bg-white text-[#475569] border border-[#E2E8F0]"
                  }`}
                >
                  3 cards
                </span>
              </button>
            );
          })}
        </div>

        {/* Activity Selector Row for Current Level */}
        <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
          {levelCards.map((card) => {
            const active = activeCard?.id === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectCard(card.id)}
                className={`min-h-[48px] flex items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#C25934] bg-[#FDF4F0] text-[#C25934]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#1E293B]"
                }`}
              >
                <span>{card.title}</span>
                <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] border border-[#E2E8F0]">
                  {card.skillTag}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Active Physical Activity Card (Left) + 1-Tap Group Milestone Logger (Right) */}
      {activeCard && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Active Caregiver Coaching Card */}
          <article className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
            {/* Title & Skill Tag */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${skillBadgeClass(
                      activeCard.skillTag
                    )}`}
                  >
                    {activeCard.skillTag}
                  </span>
                  <span className="text-xs font-medium text-[#64748B]">
                    {activeCard.level} ({activeCard.ageRange})
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-[#1E293B]">
                  {activeCard.title}
                </h3>
                <p className="mt-0.5 text-sm text-[#475569]">{activeCard.subtitle}</p>
              </div>

              {/* 15-Minute Monospace Activity Timer */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9F6] p-3 min-w-[210px]">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#C25934]" />
                    15-Min Session Timer
                  </span>
                  <span>{timerRunning ? "Running" : secondsLeft === 0 ? "Complete" : "Ready"}</span>
                </div>
                <p
                  className={`font-mono-num mt-1 text-2xl font-bold tracking-wider ${
                    secondsLeft === 0 ? "text-[#0F5132]" : "text-[#1E293B]"
                  }`}
                >
                  {formattedClock}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playTactileTone("tap");
                      if (secondsLeft === 0) setSecondsLeft(FIFTEEN_MINUTES_SEC);
                      setTimerRunning((r) => !r);
                    }}
                    className={`min-h-[48px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white transition-colors ${
                      timerRunning
                        ? "bg-[#C25934] hover:bg-[#A84928]"
                        : "bg-[#0F5132] hover:bg-[#0B3D26]"
                    }`}
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="h-4 w-4" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        <span>Start</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTactileTone("tap");
                      setTimerRunning(false);
                      setSecondsLeft(FIFTEEN_MINUTES_SEC);
                    }}
                    aria-label="Reset 15-minute timer"
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#1E293B]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* 30-Second Audio Coaching Prompt Bar */}
            <div className="rounded-xl border border-[#CBD5E1] bg-[#FAF9F6] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-[#0F5132]" />
                  <span className="text-xs font-semibold text-[#1E293B]">
                    30-Second Audio Coaching Prompt (Caregiver Ear)
                  </span>
                </div>

                <div className="flex items-center rounded-md border border-[#E2E8F0] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      stopCoachingAudio();
                      setAudioLang("sw");
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                      audioLang === "sw"
                        ? "bg-[#0F5132] text-white"
                        : "text-[#475569] hover:text-[#1E293B]"
                    }`}
                  >
                    Kiswahili
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCoachingAudio();
                      setAudioLang("en");
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                      audioLang === "en"
                        ? "bg-[#0F5132] text-white"
                        : "text-[#475569] hover:text-[#1E293B]"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleCoachingAudio}
                  className={`min-h-[48px] inline-flex items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition-colors ${
                    isCoachingPlaying
                      ? "bg-[#C25934] hover:bg-[#A84928]"
                      : "bg-[#0F5132] hover:bg-[#0B3D26]"
                  }`}
                >
                  {isCoachingPlaying ? (
                    <>
                      <Square className="h-4 w-4 fill-current" />
                      <span>Stop Coaching Audio</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>Play 30s Prompt</span>
                    </>
                  )}
                </button>

                <div className="flex-1 min-w-[140px] space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                    <div
                      style={{ width: `${audioProgressPct}%` }}
                      className="h-full rounded-full bg-[#0F5132] transition-all duration-300"
                    />
                  </div>
                  <p className="font-mono-num text-[11px] text-[#64748B]">
                    {isCoachingPlaying
                      ? `Speaking (${audioLang === "sw" ? "Kiswahili" : "English"}) — offline voice`
                      : "00:30 • Tap Play to hear step-by-step facilitation"}
                  </p>
                </div>
              </div>

              <p className="rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs leading-relaxed text-[#475569]">
                &ldquo;
                {audioLang === "sw" ? activeCard.coachingPromptSw : activeCard.coachingPromptEn}
                &rdquo;
              </p>
            </div>

            {/* Side-by-Side Materials & Circle-Time Steps for Landscape Tablet Readability */}
            <div className="grid gap-5 border-t border-[#E2E8F0] pt-4 md:grid-cols-2">
              {/* Low-Cost Physical Materials Checklist */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-[#0F5132]" />
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Low-Cost Physical Props
                  </h4>
                </div>
                <div className="space-y-2">
                  {activeCard.materials.map((item, idx) => {
                    const key = `${activeCard.id}-mat-${idx}`;
                    const checked = Boolean(checkedMaterials[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleMaterial(key)}
                        className={`min-h-[48px] flex w-full items-center gap-3 rounded-lg border px-3 text-left text-xs transition-colors ${
                          checked
                            ? "border-[#0F5132] bg-[#F0F7F4] text-[#0F5132]"
                            : "border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#CBD5E1]"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? "border-[#0F5132] bg-[#0F5132] text-white"
                              : "border-[#CBD5E1] bg-white"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span className={checked ? "line-through opacity-80" : "font-medium"}>
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step-by-Step Guide & Mastery Cue */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Quick Circle-Time Steps
                </h4>
                <ol className="space-y-2 text-xs text-[#475569]">
                  {activeCard.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#FAF9F6] border border-[#E2E8F0] text-[11px] font-semibold text-[#1E293B]">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>

                <div className="mt-2.5 rounded-lg border border-[#BBF7D0] bg-[#F0F7F4] px-3 py-2 text-xs text-[#0F5132]">
                  <strong>Mastery Cue:</strong> {activeCard.masteryCue}
                </div>
              </div>
            </div>
          </article>

          {/* 1-Tap Milestone Logging for Children in This Level Group */}
          <aside className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="border-b border-[#E2E8F0] pb-3">
              <h3 className="text-sm font-semibold text-[#1E293B]">
                1-Tap Milestone Logging — {selectedLevel} Group
              </h3>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Track <strong className="text-[#1E293B]">{activeCard.skillTag}</strong> progress
                for the caregiver&apos;s cohort record. Three consecutive Mastered logs suggest a
                level-up review.
              </p>
            </div>

            {levelChildren.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAF9F6] p-6 text-center text-xs text-[#64748B]">
                No children currently assigned to the {selectedLevel} cohort.
              </div>
            ) : (
              <div className="space-y-4">
                {levelChildren.map((child) => {
                  const latestReport = reports.find((r) => r.child_id === child.id);
                  const session = sessions.find(
                    (s) => s.child_id === child.id && s.date === today
                  );
                  const canPromote =
                    child.consecutive_mastered_count >= 3 && child.level !== "Bloom";
                  const nextLevel = child.level === "Seed" ? "Sprout" : "Bloom";
                  const isJustSaved = savedBanner?.childId === child.id;

                  return (
                    <div
                      key={child.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#FAF9F6] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#1E293B]">{child.name}</p>
                            <span className="text-xs text-[#64748B]">
                              {child.level} • {child.age}y
                            </span>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            {session?.check_in_time
                              ? "Checked in today"
                              : session
                              ? "Booked — awaiting check-in"
                              : "Enrolled in cohort"}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-[10px] uppercase tracking-wide text-[#64748B]">
                            Mastered Streak
                          </p>
                          <p className="font-mono-num text-xs font-bold text-[#0F5132]">
                            {child.consecutive_mastered_count} / 3
                          </p>
                        </div>
                      </div>

                      {/* 3 Large Touch Buttons (>=48px) */}
                      <div className="grid grid-cols-3 gap-2">
                        {MASTERY_STATUSES.map((status) => {
                          const active =
                            latestReport?.status === status &&
                            latestReport?.skill_area === activeCard.skillTag;
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() => handleLogForChild(child, status)}
                              className={`min-h-[48px] flex items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                                status === "Mastered"
                                  ? active
                                    ? "border-[#0F5132] bg-[#0F5132] text-white"
                                    : "border-[#0F5132] bg-white text-[#0F5132] hover:bg-[#0F5132] hover:text-white"
                                  : status === "Developing"
                                  ? active
                                    ? "border-[#C25934] bg-[#C25934] text-white"
                                    : "border-[#FED7AA] bg-white text-[#C25934] hover:bg-[#FDF4F0]"
                                  : active
                                  ? "border-[#1E293B] bg-[#1E293B] text-white"
                                  : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                              }`}
                            >
                              {isJustSaved && savedBanner.status === status && (
                                <Check className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span>{status}</span>
                            </button>
                          );
                        })}
                      </div>

                      {isJustSaved && (
                        <p className="text-[11px] font-semibold text-[#0F5132]">
                          Saved &ldquo;{savedBanner.status}&rdquo; ({activeCard.skillTag}) to hub
                          record.
                        </p>
                      )}

                      {/* 3-Consecutive-Mastered Level-Up Suggestion Banner */}
                      {canPromote && (
                        <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] p-3 space-y-2">
                          <div className="flex items-start gap-2 text-xs text-[#0F5132]">
                            <Award className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>
                              <strong>Level-Up Suggested:</strong> {child.name} logged 3
                              consecutive <em>Mastered</em> taps ({child.level} &rarr;{" "}
                              <strong>{nextLevel}</strong>).
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              playTactileTone("confirm");
                              onApproveLevelUp(child.id);
                            }}
                            className="min-h-[48px] w-full rounded-lg bg-[#0F5132] px-3 text-xs font-semibold text-white hover:bg-[#0B3D26]"
                          >
                            Confirm Promotion ({child.level} &rarr; {nextLevel})
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
