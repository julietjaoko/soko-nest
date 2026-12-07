import { MasteryStatus, SkillArea } from "./types";

// Pure server-and-client helper (no "use client" directive)
export function buildSwahiliProgressSms(params: {
  childName: string;
  skillArea: SkillArea;
  status: MasteryStatus;
  levelUpSuggested: boolean;
  nextLevel?: string;
}): string {
  const activityLabel =
    params.skillArea === "Counting"
      ? "Soko Count (1-10)"
      : params.skillArea === "Letter Sounds"
      ? "Herufi za Matunda"
      : "Mazungumzo ya Soko";

  if (params.status === "Mastered") {
    const levelNote = params.levelUpSuggested
      ? ` Hongera! Tayari kupanda hadi ${params.nextLevel ?? "Bloom"}!`
      : "";
    return `Soko Nest: ${params.childName} amemaliza ${activityLabel} leo!${levelNote}`;
  }

  if (params.status === "Developing") {
    return `Soko Nest: ${params.childName} anaendelea vizuri katika ${activityLabel} leo na amekula uji wake.`;
  }

  return `Soko Nest: ${params.childName} ameanza kujifunza ${activityLabel} kwa furaha leo. Mtoto yuko salama.`;
}
