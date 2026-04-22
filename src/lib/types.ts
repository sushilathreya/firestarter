export type ProductState = "active" | "archived";
export type RepDifficulty = "Easy" | "Medium" | "Hard";
export type ScreenId = "dashboard" | "skills" | "ads" | "products" | "reps" | "history";
export type SkillKind = "core" | "subskill";
export type StaminaFit = "Low" | "Medium" | "High";
export type AdProductionMode = "homemade" | "ai-video" | "mixed";
export type AdStatus = "idea" | "draft" | "producing" | "posted";
export type SkillStage = "observe" | "shape" | "write" | "produce" | "scale";

export interface Product {
  id: string;
  category: string;
  productName: string;
  brand: string;
  whyPeopleWantIt: string;
  emotionalAngle: string;
  storyHook?: string;
  tags: string[];
  favorite: boolean;
  priority: boolean;
  state: ProductState;
  loveScore: 1 | 2 | 3 | 4 | 5;
  ownedAndUsed: boolean;
  adPotential: 1 | 2 | 3 | 4 | 5;
  visualPotential: 1 | 2 | 3 | 4 | 5;
  emotionalRichness: 1 | 2 | 3 | 4 | 5;
  createdAt: string;
  updatedAt: string;
}

export interface Rep {
  id: string;
  name: string;
  description: string;
  primarySkillId: string;
  secondarySkillIds: string[];
  difficulty: RepDifficulty;
  estimatedDuration: number;
  staminaFit: StaminaFit;
  supportsHomemadeAds: boolean;
  whenToUse: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  active: boolean;
  order: number;
}

export interface MarketingSkill {
  id: string;
  name: string;
  description: string;
  kind: SkillKind;
  parentSkillId?: string;
  stage: SkillStage;
  tier: 0 | 1 | 2 | 3 | 4 | 5;
  order: number;
  masteryReps: number;
  unlockAtReps: number;
  unlockPrerequisiteIds: string[];
  reviewEveryDays: number;
  focusPrompt: string;
  active: boolean;
}

export interface Warmup {
  id: string;
  prompt: string;
  description: string;
  skillFocusId: string;
  duration: number;
  active: boolean;
}

export interface HomemadeAd {
  id: string;
  title: string;
  productId?: string;
  productLabel?: string;
  emotionalAngle: string;
  coreInsight: string;
  hook: string;
  concept: string;
  script: string;
  productionMode: AdProductionMode;
  status: AdStatus;
  postedInstagramUrl?: string;
  postedTwitterUrl?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyLog {
  id: string;
  date: string;
  workedOn: string;
  adProgress?: string;
  productId?: string;
  productLabel?: string;
  repId?: string;
  repName: string;
  primarySkillId: string;
  secondarySkillIds: string[];
  focusRating: 1 | 2 | 3 | 4 | 5;
  insight: string;
  notes: string;
  shipped: boolean;
  completedChecklistIds: string[];
  warmupId?: string;
  homemadeAdId?: string;
  homemadeAdTitle?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyState {
  date: string;
  intention: string;
  shortlistIds: string[];
  pickedProductId?: string;
  selectedRepId?: string;
  customRepName: string;
  selectedWarmupId?: string;
  warmupCompleted: boolean;
  selectedHomemadeAdId?: string;
  checklistStatus: Record<string, boolean>;
  completed: boolean;
  logId?: string;
  lastShortlistGeneratedAt: string;
}

export interface AppState {
  version: number;
  products: Product[];
  reps: Rep[];
  checklist: ChecklistItem[];
  logs: DailyLog[];
  dailyStates: Record<string, DailyState>;
  skills: MarketingSkill[];
  warmups: Warmup[];
  homemadeAds: HomemadeAd[];
}

export interface WeeklySummary {
  completedDays: number;
  shippedDays: number;
  averageFocus: number;
}
