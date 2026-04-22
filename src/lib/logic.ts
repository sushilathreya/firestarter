import { daysBetween, getTodayKey } from "@/lib/date";
import { createSeedState, generatedSeedProductIds, identityLines, starterChecklist, starterHomemadeAds, starterSkills, starterWarmups } from "@/lib/seed";
import { canonicalSkillId, canonicalSkillIdFromName } from "@/lib/skills";
import type { AppState, DailyLog, DailyState, HomemadeAd, MarketingSkill, Product, Rep, Warmup, WeeklySummary } from "@/lib/types";
import { summarizeSkillNodes } from "@/lib/skills";

function seededValue(seed: string, salt = ""): number {
  const input = `${seed}:${salt}`;
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash >>> 0) / 4294967295;
}

function clampRating(value: unknown, fallback: 1 | 2 | 3 | 4 | 5): 1 | 2 | 3 | 4 | 5 {
  const numeric = Number(value);

  if (numeric <= 1) return 1;
  if (numeric === 2) return 2;
  if (numeric === 3) return 3;
  if (numeric === 4) return 4;
  if (numeric >= 5) return 5;

  return fallback;
}

function findSkillIdByName(label: string | undefined): string {
  const normalized = label?.trim().toLowerCase();
  const skill = starterSkills.find((entry) => entry.name.toLowerCase() === normalized);
  return canonicalSkillIdFromName(label) ?? skill?.id ?? "desire-decoding";
}

function defaultStamina(duration: number) {
  if (duration <= 20) {
    return "Low" as const;
  }
  if (duration <= 30) {
    return "Medium" as const;
  }
  return "High" as const;
}

function normalizeProduct(rawProduct: Record<string, unknown>): Product {
  return {
    id: String(rawProduct.id),
    category: String(rawProduct.category ?? ""),
    productName: String(rawProduct.productName ?? ""),
    brand: String(rawProduct.brand ?? ""),
    whyPeopleWantIt: String(rawProduct.whyPeopleWantIt ?? ""),
    emotionalAngle: String(rawProduct.emotionalAngle ?? ""),
    storyHook: rawProduct.storyHook ? String(rawProduct.storyHook) : undefined,
    tags: Array.isArray(rawProduct.tags) ? rawProduct.tags.map((tag) => String(tag)).filter(Boolean) : [],
    favorite: Boolean(rawProduct.favorite),
    priority: Boolean(rawProduct.priority),
    state: rawProduct.state === "archived" ? "archived" : "active",
    loveScore: clampRating(rawProduct.loveScore, rawProduct.favorite ? 4 : 3),
    ownedAndUsed: Boolean(rawProduct.ownedAndUsed),
    adPotential: clampRating(rawProduct.adPotential, rawProduct.priority ? 4 : 3),
    visualPotential: clampRating(rawProduct.visualPotential, 3),
    emotionalRichness: clampRating(rawProduct.emotionalRichness, rawProduct.storyHook ? 4 : 3),
    createdAt: String(rawProduct.createdAt ?? new Date().toISOString()),
    updatedAt: String(rawProduct.updatedAt ?? new Date().toISOString()),
  };
}

function normalizeRep(rawRep: Record<string, unknown>): Rep {
  const legacySkill = canonicalSkillId(rawRep.primarySkillId ? String(rawRep.primarySkillId) : findSkillIdByName(String(rawRep.skillTrained ?? ""))) ?? "desire-decoding";
  const duration = Number(rawRep.estimatedDuration ?? 20) || 20;

  return {
    id: String(rawRep.id),
    name: String(rawRep.name ?? ""),
    description: String(rawRep.description ?? ""),
    primarySkillId: legacySkill,
    secondarySkillIds: Array.isArray(rawRep.secondarySkillIds)
      ? rawRep.secondarySkillIds.map((skill) => canonicalSkillId(String(skill)) ?? String(skill))
      : [],
    difficulty: rawRep.difficulty === "Hard" || rawRep.difficulty === "Medium" ? rawRep.difficulty : "Easy",
    estimatedDuration: duration,
    staminaFit: rawRep.staminaFit === "Low" || rawRep.staminaFit === "Medium" || rawRep.staminaFit === "High" ? rawRep.staminaFit : defaultStamina(duration),
    supportsHomemadeAds: rawRep.supportsHomemadeAds === undefined ? true : Boolean(rawRep.supportsHomemadeAds),
    whenToUse: String(rawRep.whenToUse ?? "Use when you want one clean rep that can survive a real day."),
    active: rawRep.active === undefined ? true : Boolean(rawRep.active),
    createdAt: String(rawRep.createdAt ?? new Date().toISOString()),
    updatedAt: String(rawRep.updatedAt ?? new Date().toISOString()),
  };
}

function normalizeWarmup(rawWarmup: Record<string, unknown>, fallbacks: Warmup[]): Warmup {
  return {
    id: String(rawWarmup.id),
    prompt: String(rawWarmup.prompt ?? ""),
    description: String(rawWarmup.description ?? ""),
    skillFocusId: canonicalSkillId(String(rawWarmup.skillFocusId ?? fallbacks[0]?.skillFocusId ?? "desire-decoding")) ?? "desire-decoding",
    duration: Number(rawWarmup.duration ?? 3) || 3,
    active: rawWarmup.active === undefined ? true : Boolean(rawWarmup.active),
  };
}

function normalizeSkill(rawSkill: Record<string, unknown>): MarketingSkill {
  const stage =
    rawSkill.stage === "shape" || rawSkill.stage === "write" || rawSkill.stage === "produce" || rawSkill.stage === "scale"
      ? rawSkill.stage
      : "observe";
  const tier = Number(rawSkill.tier);

  return {
    id: String(rawSkill.id),
    name: String(rawSkill.name ?? ""),
    description: String(rawSkill.description ?? ""),
    kind: rawSkill.kind === "core" ? "core" : "subskill",
    parentSkillId: rawSkill.parentSkillId ? canonicalSkillId(String(rawSkill.parentSkillId)) : undefined,
    stage,
    tier: tier >= 0 && tier <= 5 ? (tier as 0 | 1 | 2 | 3 | 4 | 5) : 1,
    order: Number(rawSkill.order ?? 0) || 0,
    masteryReps: Number(rawSkill.masteryReps ?? 4) || 4,
    unlockAtReps: Number(rawSkill.unlockAtReps ?? 2) || 2,
    unlockPrerequisiteIds: Array.isArray(rawSkill.unlockPrerequisiteIds)
      ? rawSkill.unlockPrerequisiteIds.map((skillId) => canonicalSkillId(String(skillId)) ?? String(skillId))
      : [],
    reviewEveryDays: Number(rawSkill.reviewEveryDays ?? 7) || 7,
    focusPrompt: String(rawSkill.focusPrompt ?? ""),
    active: rawSkill.active === undefined ? true : Boolean(rawSkill.active),
  };
}

function normalizeAd(rawAd: Record<string, unknown>): HomemadeAd {
  return {
    id: String(rawAd.id),
    title: String(rawAd.title ?? ""),
    productId: rawAd.productId ? String(rawAd.productId) : undefined,
    productLabel: rawAd.productLabel ? String(rawAd.productLabel) : undefined,
    emotionalAngle: String(rawAd.emotionalAngle ?? ""),
    coreInsight: String(rawAd.coreInsight ?? ""),
    hook: String(rawAd.hook ?? ""),
    concept: String(rawAd.concept ?? ""),
    script: String(rawAd.script ?? ""),
    productionMode: rawAd.productionMode === "ai-video" || rawAd.productionMode === "mixed" ? rawAd.productionMode : "homemade",
    status: rawAd.status === "draft" || rawAd.status === "producing" || rawAd.status === "posted" ? rawAd.status : "idea",
    postedInstagramUrl: rawAd.postedInstagramUrl ? String(rawAd.postedInstagramUrl) : undefined,
    postedTwitterUrl: rawAd.postedTwitterUrl ? String(rawAd.postedTwitterUrl) : undefined,
    notes: String(rawAd.notes ?? ""),
    createdAt: String(rawAd.createdAt ?? new Date().toISOString()),
    updatedAt: String(rawAd.updatedAt ?? new Date().toISOString()),
  };
}

function normalizeLog(rawLog: Record<string, unknown>): DailyLog {
  return {
    id: String(rawLog.id),
    date: String(rawLog.date),
    workedOn: String(rawLog.workedOn ?? ""),
    adProgress: rawLog.adProgress ? String(rawLog.adProgress) : undefined,
    productId: rawLog.productId ? String(rawLog.productId) : undefined,
    productLabel: rawLog.productLabel ? String(rawLog.productLabel) : undefined,
    repId: rawLog.repId ? String(rawLog.repId) : undefined,
    repName: String(rawLog.repName ?? ""),
    primarySkillId: canonicalSkillId(rawLog.primarySkillId ? String(rawLog.primarySkillId) : findSkillIdByName(String(rawLog.skillTrained ?? ""))) ?? "desire-decoding",
    secondarySkillIds: Array.isArray(rawLog.secondarySkillIds)
      ? rawLog.secondarySkillIds.map((skill) => canonicalSkillId(String(skill)) ?? String(skill))
      : [],
    focusRating: clampRating(rawLog.focusRating, 3),
    insight: String(rawLog.insight ?? rawLog.notes ?? ""),
    notes: String(rawLog.notes ?? ""),
    shipped: Boolean(rawLog.shipped),
    completedChecklistIds: Array.isArray(rawLog.completedChecklistIds) ? rawLog.completedChecklistIds.map((item) => String(item)) : [],
    warmupId: rawLog.warmupId ? String(rawLog.warmupId) : undefined,
    homemadeAdId: rawLog.homemadeAdId ? String(rawLog.homemadeAdId) : undefined,
    homemadeAdTitle: rawLog.homemadeAdTitle ? String(rawLog.homemadeAdTitle) : undefined,
    createdAt: String(rawLog.createdAt ?? new Date().toISOString()),
    updatedAt: String(rawLog.updatedAt ?? new Date().toISOString()),
  };
}

export function pickIdentityLine(dateKey: string): string {
  const index = Math.floor(seededValue(dateKey, "identity") * identityLines.length) % identityLines.length;
  return identityLines[index] ?? identityLines[0];
}

export function pickDailyWarmup(
  warmups: Warmup[],
  skills: MarketingSkill[],
  logs: DailyLog[],
  dateKey: string,
  preferredSkillId?: string,
): string | undefined {
  const activeWarmups = warmups.filter((warmup) => warmup.active);

  if (activeWarmups.length === 0) {
    return undefined;
  }

  const skillNodes = summarizeSkillNodes(skills, logs, dateKey);
  const unlockedSkillIds = new Set(skillNodes.filter((node) => node.status !== "Locked").map((node) => node.skill.id));
  const frontierSkillId = skillNodes
    .filter((node) => node.status === "Ready" || node.status === "Building")
    .sort((left, right) => left.skill.tier - right.skill.tier || left.count - right.count)[0]?.skill.id;

  const preferredWarmups = activeWarmups.filter((warmup) => warmup.skillFocusId === preferredSkillId && unlockedSkillIds.has(warmup.skillFocusId));
  if (preferredWarmups.length > 0) {
    const index = Math.floor(seededValue(dateKey, "warmup-preferred") * preferredWarmups.length) % preferredWarmups.length;
    return preferredWarmups[index]?.id;
  }

  const frontierWarmups = activeWarmups.filter((warmup) => warmup.skillFocusId === frontierSkillId && unlockedSkillIds.has(warmup.skillFocusId));
  if (frontierWarmups.length > 0) {
    const index = Math.floor(seededValue(dateKey, "warmup-frontier") * frontierWarmups.length) % frontierWarmups.length;
    return frontierWarmups[index]?.id;
  }

  const unlockedWarmups = activeWarmups.filter((warmup) => unlockedSkillIds.has(warmup.skillFocusId));
  const pool = unlockedWarmups.length > 0 ? unlockedWarmups : activeWarmups;
  const index = Math.floor(seededValue(dateKey, "warmup") * pool.length) % pool.length;
  return pool[index]?.id;
}

export function pickDailyRepId(
  reps: Rep[],
  skills: MarketingSkill[],
  logs: DailyLog[],
  dateKey: string,
  selectedRepId?: string,
): string | undefined {
  const activeReps = reps.filter((rep) => rep.active);

  if (activeReps.length === 0) {
    return undefined;
  }

  const unlockedSkillIds = new Set(summarizeSkillNodes(skills, logs, dateKey).filter((node) => node.status !== "Locked").map((node) => node.skill.id));
  const selectedRep = activeReps.find((rep) => rep.id === selectedRepId);

  if (selectedRep && unlockedSkillIds.has(selectedRep.primarySkillId)) {
    return selectedRep.id;
  }

  const readyRep = activeReps.find((rep) => unlockedSkillIds.has(rep.primarySkillId));
  return readyRep?.id ?? activeReps[0]?.id;
}

export function findBestAdForProduct(homemadeAds: HomemadeAd[], productId?: string): string | undefined {
  const productAds = homemadeAds
    .filter((ad) => ad.productId === productId)
    .sort((left, right) => left.updatedAt.localeCompare(right.updatedAt) * -1);

  return productAds[0]?.id ?? homemadeAds.find((ad) => ad.status !== "posted")?.id;
}

export function generateShortlist(products: Product[], seed: string, size = 4): string[] {
  const activeProducts = products.filter((product) => product.state === "active");
  const rankedProducts = activeProducts
    .map((product) => {
      const weight =
        (product.favorite ? 2.5 : 0) +
        (product.priority ? 2 : 0) +
        product.loveScore * 0.7 +
        product.adPotential * 0.8 +
        product.emotionalRichness * 0.8 +
        product.visualPotential * 0.4 +
        (product.ownedAndUsed ? 1.5 : 0);
      const randomness = seededValue(seed, product.id);

      return {
        product,
        score: weight + randomness,
      };
    })
    .sort((left, right) => right.score - left.score);

  const shortlist: Product[] = [];
  const seenCategories = new Set<string>();

  for (const entry of rankedProducts) {
    if (shortlist.length >= size) {
      break;
    }

    if (!seenCategories.has(entry.product.category)) {
      shortlist.push(entry.product);
      seenCategories.add(entry.product.category);
    }
  }

  for (const entry of rankedProducts) {
    if (shortlist.length >= size) {
      break;
    }

    if (!shortlist.some((product) => product.id === entry.product.id)) {
      shortlist.push(entry.product);
    }
  }

  return shortlist.slice(0, Math.max(3, Math.min(size, 5))).map((product) => product.id);
}

function buildChecklistStatus(state: AppState): Record<string, boolean> {
  return state.checklist.reduce<Record<string, boolean>>((accumulator, item) => {
    if (item.active) {
      accumulator[item.id] = false;
    }

    return accumulator;
  }, {});
}

function migrateProducts(sourceVersion: number | undefined, products: Product[]): Product[] {
  if ((sourceVersion ?? 0) >= 4) {
    return products;
  }

  const generatedIds = new Set(generatedSeedProductIds);
  return products.filter((product) => !generatedIds.has(product.id));
}

function normalizeState(source?: AppState | null): AppState {
  const seeded = createSeedState();

  if (!source) {
    return seeded;
  }

  const normalizedProducts = Array.isArray(source.products) && source.products.length > 0 ? source.products.map((product) => normalizeProduct(product as unknown as Record<string, unknown>)) : seeded.products;
  const products = migrateProducts(source.version, normalizedProducts);
  const reps = Array.isArray(source.reps) && source.reps.length > 0 ? source.reps.map((rep) => normalizeRep(rep as unknown as Record<string, unknown>)) : seeded.reps;
  const checklist = Array.isArray(source.checklist) && source.checklist.length > 0
    ? source.checklist.map((item, index) => ({
        id: String(item.id),
        label: String(item.label ?? ""),
        active: item.active === undefined ? true : Boolean(item.active),
        order: typeof item.order === "number" ? item.order : index,
      }))
    : starterChecklist;
  const skills =
    source.version >= 3 && Array.isArray((source as AppState).skills) && (source as AppState).skills.length > 0
      ? (source as AppState).skills.map((skill) => normalizeSkill(skill as unknown as Record<string, unknown>))
      : starterSkills;
  const warmups = source.version >= 4 && Array.isArray((source as AppState).warmups) && (source as AppState).warmups.length > 0
    ? (source as AppState).warmups.map((warmup) => normalizeWarmup(warmup as unknown as Record<string, unknown>, starterWarmups))
    : starterWarmups;
  const homemadeAds = Array.isArray((source as AppState).homemadeAds) && (source as AppState).homemadeAds.length > 0
    ? (source as AppState).homemadeAds.map((ad) => normalizeAd(ad as unknown as Record<string, unknown>))
    : starterHomemadeAds;
  const logs = Array.isArray(source.logs) ? source.logs.map((log) => normalizeLog(log as unknown as Record<string, unknown>)) : [];
  const dailyStates = Object.fromEntries(
    Object.entries(source.dailyStates ?? {}).map(([dateKey, rawState]) => {
      const shortlistIds = Array.isArray(rawState.shortlistIds) ? rawState.shortlistIds.map((id) => String(id)) : generateShortlist(products, `${dateKey}:shortlist`);
      const pickedProductId = rawState.pickedProductId ? String(rawState.pickedProductId) : shortlistIds[0];
      const preferredRepSkillId = rawState.selectedRepId
        ? reps.find((rep) => rep.id === String(rawState.selectedRepId))?.primarySkillId
        : undefined;
      const selectedWarmupId =
        rawState.selectedWarmupId && warmups.some((warmup) => warmup.id === rawState.selectedWarmupId && warmup.active)
          ? rawState.selectedWarmupId
          : pickDailyWarmup(warmups, skills, logs, dateKey, preferredRepSkillId);

      return [
        dateKey,
        {
          date: dateKey,
          intention: String(rawState.intention ?? ""),
          shortlistIds,
          pickedProductId,
          selectedRepId: rawState.selectedRepId ? String(rawState.selectedRepId) : reps.find((rep) => rep.active)?.id,
          customRepName: String(rawState.customRepName ?? ""),
          selectedWarmupId,
          warmupCompleted: Boolean(rawState.warmupCompleted),
          selectedHomemadeAdId:
            rawState.selectedHomemadeAdId && homemadeAds.some((ad) => ad.id === rawState.selectedHomemadeAdId)
              ? rawState.selectedHomemadeAdId
              : findBestAdForProduct(homemadeAds, pickedProductId),
          checklistStatus: typeof rawState.checklistStatus === "object" && rawState.checklistStatus ? rawState.checklistStatus : buildChecklistStatus(seeded),
          completed: Boolean(rawState.completed),
          logId: rawState.logId ? String(rawState.logId) : undefined,
          lastShortlistGeneratedAt: String(rawState.lastShortlistGeneratedAt ?? new Date().toISOString()),
        } satisfies DailyState,
      ];
    }),
  );

  return {
    version: 4,
    products,
    reps,
    checklist,
    logs,
    dailyStates,
    skills,
    warmups,
    homemadeAds,
  };
}

export function ensureTodayState(state: AppState, dateKey = getTodayKey()): AppState {
  const existing = state.dailyStates[dateKey];

  if (existing) {
    const mergedStatus = { ...buildChecklistStatus(state), ...existing.checklistStatus };
    const sanitizedShortlist = existing.shortlistIds.filter((productId) =>
      state.products.some((product) => product.id === productId && product.state === "active"),
    );
    const replenishedShortlist =
      sanitizedShortlist.length >= 3
        ? sanitizedShortlist
        : generateShortlist(state.products, `${dateKey}:shortlist-refresh`, 4);
    const nextSelectedRepId = pickDailyRepId(state.reps, state.skills, state.logs, dateKey, existing.selectedRepId);
    const nextPickedProductId =
      existing.pickedProductId && state.products.some((product) => product.id === existing.pickedProductId && product.state === "active")
        ? existing.pickedProductId
        : replenishedShortlist.find((productId) => state.products.some((product) => product.id === productId && product.state === "active"));
    const existingWarmupStillFits =
      existing.selectedWarmupId &&
      state.warmups.some((warmup) => warmup.id === existing.selectedWarmupId && warmup.active) &&
      (() => {
        const currentWarmup = state.warmups.find((warmup) => warmup.id === existing.selectedWarmupId);
        const unlockedSkillIds = new Set(summarizeSkillNodes(state.skills, state.logs, dateKey).filter((node) => node.status !== "Locked").map((node) => node.skill.id));
        return currentWarmup ? unlockedSkillIds.has(currentWarmup.skillFocusId) : false;
      })();
    const nextSelectedWarmupId =
      existingWarmupStillFits
        ? existing.selectedWarmupId
        : pickDailyWarmup(
            state.warmups,
            state.skills,
            state.logs,
            dateKey,
            state.reps.find((rep) => rep.id === nextSelectedRepId)?.primarySkillId,
          );
    const nextSelectedHomemadeAdId =
      existing.selectedHomemadeAdId && state.homemadeAds.some((ad) => ad.id === existing.selectedHomemadeAdId)
        ? existing.selectedHomemadeAdId
        : findBestAdForProduct(state.homemadeAds, nextPickedProductId);

    const needsUpdate =
      JSON.stringify(mergedStatus) !== JSON.stringify(existing.checklistStatus) ||
      JSON.stringify(replenishedShortlist) !== JSON.stringify(existing.shortlistIds) ||
      nextSelectedRepId !== existing.selectedRepId ||
      nextPickedProductId !== existing.pickedProductId ||
      nextSelectedWarmupId !== existing.selectedWarmupId ||
      nextSelectedHomemadeAdId !== existing.selectedHomemadeAdId;

    if (!needsUpdate) {
      return state;
    }

    return {
      ...state,
      dailyStates: {
        ...state.dailyStates,
        [dateKey]: {
          ...existing,
          checklistStatus: mergedStatus,
          shortlistIds: replenishedShortlist,
          selectedRepId: nextSelectedRepId,
          pickedProductId: nextPickedProductId,
          selectedWarmupId: nextSelectedWarmupId,
          selectedHomemadeAdId: nextSelectedHomemadeAdId,
        },
      },
    };
  }

  const shortlistIds = generateShortlist(state.products, `${dateKey}:shortlist`);
  const pickedProductId = shortlistIds[0];
  const selectedRepId = pickDailyRepId(state.reps, state.skills, state.logs, dateKey);
  const nextDailyState: DailyState = {
    date: dateKey,
    intention: "",
    shortlistIds,
    pickedProductId,
    selectedRepId,
    customRepName: "",
    selectedWarmupId: pickDailyWarmup(
      state.warmups,
      state.skills,
      state.logs,
      dateKey,
      state.reps.find((rep) => rep.id === selectedRepId)?.primarySkillId,
    ),
    warmupCompleted: false,
    selectedHomemadeAdId: findBestAdForProduct(state.homemadeAds, pickedProductId),
    checklistStatus: buildChecklistStatus(state),
    completed: false,
    lastShortlistGeneratedAt: new Date().toISOString(),
  };

  return {
    ...state,
    dailyStates: {
      ...state.dailyStates,
      [dateKey]: nextDailyState,
    },
  };
}

export function initializeState(source?: AppState | null): AppState {
  const normalized = normalizeState(source);
  return ensureTodayState(normalized);
}

export function getCurrentStreak(logs: DailyLog[], todayKey = getTodayKey()): number {
  const completedDates = Array.from(new Set(logs.map((log) => log.date))).sort((left, right) => right.localeCompare(left));

  if (completedDates.length === 0) {
    return 0;
  }

  let streak = 0;
  let cursor = todayKey;

  while (completedDates.includes(cursor)) {
    streak += 1;
    const nextDate = new Date(`${cursor}T12:00:00`);
    nextDate.setDate(nextDate.getDate() - 1);
    cursor = getTodayKey(nextDate);
  }

  return streak;
}

export function getWeeklySummary(logs: DailyLog[], todayKey = getTodayKey()): WeeklySummary {
  const recentLogs = logs.filter((log) => daysBetween(log.date, todayKey) >= 0 && daysBetween(log.date, todayKey) < 7);
  const completedDays = new Set(recentLogs.map((log) => log.date)).size;
  const shippedDays = recentLogs.filter((log) => log.shipped).length;
  const averageFocus =
    recentLogs.length > 0 ? recentLogs.reduce((sum, log) => sum + log.focusRating, 0) / recentLogs.length : 0;

  return {
    completedDays,
    shippedDays,
    averageFocus,
  };
}

export function upsertDailyLog(logs: DailyLog[], nextLog: DailyLog): DailyLog[] {
  const existingIndex = logs.findIndex((log) => log.id === nextLog.id || log.date === nextLog.date);

  if (existingIndex === -1) {
    return [nextLog, ...logs].sort((left, right) => right.date.localeCompare(left.date));
  }

  const copy = [...logs];
  copy[existingIndex] = nextLog;
  return copy.sort((left, right) => right.date.localeCompare(left.date));
}
