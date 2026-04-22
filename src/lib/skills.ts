import { daysBetween, getTodayKey } from "@/lib/date";
import type { DailyLog, MarketingSkill } from "@/lib/types";

export const legacySkillIdMap: Record<string, string> = {
  "customer-insight": "desire-decoding",
  "emotional-mechanism": "desire-decoding",
  "voice-of-customer": "voice-of-market",
  positioning: "angle-design",
  "offer-clarity": "value-proposition",
  copywriting: "hook-writing",
  "hook-writing": "hook-writing",
  "cta-writing": "cta-design",
  storytelling: "script-sequencing",
  "ad-scripting": "script-sequencing",
  "scene-selection": "scene-selection",
  "creative-strategy": "ad-concepting",
  "product-selection": "product-selection",
  "creative-diagnosis": "feedback-diagnosis",
  "visual-judgment": "scene-selection",
  "brand-instinct": "angle-design",
  "sales-instinct": "objection-reversal",
  "objection-handling": "objection-reversal",
  "promise-calibration": "proof-mechanism",
  distribution: "native-packaging",
  "platform-patterns": "native-packaging",
  "feedback-analysis": "feedback-diagnosis",
  taste: "ad-concepting",
};

export const legacySkillNameMap: Record<string, string> = {
  "customer insight": "desire-decoding",
  "emotional mechanism": "desire-decoding",
  "voice of customer": "voice-of-market",
  positioning: "angle-design",
  "offer clarity": "value-proposition",
  copywriting: "hook-writing",
  "hook writing": "hook-writing",
  "call to action": "cta-design",
  storytelling: "script-sequencing",
  "ad scripting": "script-sequencing",
  "scene selection": "scene-selection",
  "creative strategy": "ad-concepting",
  "product selection": "product-selection",
  "creative diagnosis": "feedback-diagnosis",
  "visual judgment": "scene-selection",
  "brand instinct": "angle-design",
  "sales instinct": "objection-reversal",
  "objection handling": "objection-reversal",
  "promise calibration": "proof-mechanism",
  distribution: "native-packaging",
  "platform patterns": "native-packaging",
  "feedback analysis": "feedback-diagnosis",
  taste: "ad-concepting",
};

export function canonicalSkillId(skillId?: string): string | undefined {
  if (!skillId) {
    return undefined;
  }

  return legacySkillIdMap[skillId] ?? skillId;
}

export function canonicalSkillIdFromName(label?: string): string | undefined {
  const normalized = label?.trim().toLowerCase();

  if (!normalized) {
    return undefined;
  }

  return legacySkillNameMap[normalized];
}

export function skillLabel(skills: MarketingSkill[], skillId: string | undefined): string {
  return skills.find((skill) => skill.id === skillId)?.name ?? "General marketing";
}

export function rootSkillId(skills: MarketingSkill[], skillId: string): string {
  let current = skills.find((entry) => entry.id === skillId);

  while (current?.parentSkillId) {
    current = skills.find((entry) => entry.id === current?.parentSkillId);
  }

  return current?.id ?? canonicalSkillId(skillId) ?? skillId;
}

export type SkillStatus = "Locked" | "Ready" | "Building" | "Stable" | "Compounding" | "Review due";

export interface SkillNodeSummary {
  skill: MarketingSkill;
  parent?: MarketingSkill;
  count: number;
  lastDate?: string;
  prerequisites: MarketingSkill[];
  prerequisitesMet: boolean;
  status: SkillStatus;
  dueReview: boolean;
  progress: number;
  prerequisiteCompletion: number;
}

export function buildSkillProgressMaps(skills: MarketingSkill[], logs: DailyLog[]) {
  const directCounts = new Map<string, number>();
  const directLastTrained = new Map<string, string>();
  const rootCounts = new Map<string, number>();
  const rootLastTrained = new Map<string, string>();

  for (const log of logs) {
    directCounts.set(log.primarySkillId, (directCounts.get(log.primarySkillId) ?? 0) + 1);
    if (!directLastTrained.has(log.primarySkillId)) {
      directLastTrained.set(log.primarySkillId, log.date);
    }

    const rootId = rootSkillId(skills, log.primarySkillId);
    rootCounts.set(rootId, (rootCounts.get(rootId) ?? 0) + 1);
    if (!rootLastTrained.has(rootId)) {
      rootLastTrained.set(rootId, log.date);
    }
  }

  return { directCounts, directLastTrained, rootCounts, rootLastTrained };
}

function progressValue(count: number, target: number): number {
  if (target <= 0) {
    return 100;
  }

  return Math.max(0, Math.min(100, Math.round((count / target) * 100)));
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function summarizeSkillNodes(skills: MarketingSkill[], logs: DailyLog[], dateKey = getTodayKey()): SkillNodeSummary[] {
  const { directCounts, directLastTrained } = buildSkillProgressMaps(skills, logs);
  const skillsById = new Map(skills.map((skill) => [skill.id, skill]));
  const subskills = skills.filter((skill) => skill.kind === "subskill" && skill.active).sort((left, right) => left.order - right.order);

  return subskills.map((skill) => {
    const count = directCounts.get(skill.id) ?? 0;
    const lastDate = directLastTrained.get(skill.id);
    const prerequisites = skill.unlockPrerequisiteIds
      .map((skillId) => skillsById.get(skillId))
      .filter((entry): entry is MarketingSkill => Boolean(entry));
    const prerequisitesMet = prerequisites.every((entry) => (directCounts.get(entry.id) ?? 0) >= entry.unlockAtReps);
    const dueReview = lastDate ? count >= skill.unlockAtReps && daysBetween(lastDate, dateKey) > skill.reviewEveryDays : false;

    let status: SkillStatus;
    if (!prerequisitesMet) {
      status = "Locked";
    } else if (count === 0) {
      status = "Ready";
    } else if (count < skill.unlockAtReps) {
      status = "Building";
    } else if (dueReview) {
      status = "Review due";
    } else if (count >= skill.masteryReps) {
      status = "Compounding";
    } else {
      status = "Stable";
    }

    return {
      skill,
      parent: skillsById.get(skill.parentSkillId ?? ""),
      count,
      lastDate,
      prerequisites,
      prerequisitesMet,
      status,
      dueReview,
      progress: progressValue(count, skill.masteryReps),
      prerequisiteCompletion: average(
        prerequisites.map((entry) => Math.min(1, (directCounts.get(entry.id) ?? 0) / Math.max(entry.unlockAtReps, 1))),
      ),
    };
  });
}
