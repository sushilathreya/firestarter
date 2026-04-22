"use client";

import { useState } from "react";
import { Flame, Swords, Target } from "lucide-react";
import { formatDisplayDate } from "@/lib/date";
import { summarizeSkillNodes } from "@/lib/skills";
import type { ChecklistItem, DailyLog, DailyState, HomemadeAd, MarketingSkill, Product, Rep, Warmup } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface LogDraft {
  repId?: string;
  repName?: string;
  workedOn: string;
  adProgress?: string;
  primarySkillId: string;
  secondarySkillIds?: string[];
  focusRating: 1 | 2 | 3 | 4 | 5;
  insight: string;
  notes: string;
  shipped: boolean;
  homemadeAdId?: string;
}

interface DashboardScreenProps {
  dateKey: string;
  identityLine: string;
  checklist: ChecklistItem[];
  reps: Rep[];
  skills: MarketingSkill[];
  warmups: Warmup[];
  homemadeAds: HomemadeAd[];
  todayState: DailyState;
  logs: DailyLog[];
  todayLog?: DailyLog;
  shortlistProducts: Product[];
  selectedRep?: Rep;
  selectedWarmup?: Warmup;
  selectedHomemadeAd?: HomemadeAd;
  focusMode: boolean;
  onToggleChecklistItem: (itemId: string) => void;
  onChecklistLabelChange: (itemId: string, label: string) => void;
  onAddChecklistItem: () => void;
  onRemoveChecklistItem: (itemId: string) => void;
  onIntentionChange: (value: string) => void;
  onPickProduct: (productId: string) => void;
  onRefreshShortlist: () => void;
  onSelectRep: (repId: string) => void;
  onCustomRepNameChange: (value: string) => void;
  onSelectWarmup: (warmupId: string) => void;
  onToggleWarmup: () => void;
  onSelectHomemadeAd: (adId: string) => void;
  onUpdateHomemadeAdStatus: (status: HomemadeAd["status"]) => void;
  onSubmitLog: (draft: LogDraft) => void;
}

function skillLabel(skills: MarketingSkill[], skillId: string | undefined): string {
  return skills.find((skill) => skill.id === skillId)?.name ?? "General marketing";
}

function productLabel(product?: Product): string {
  if (!product) {
    return "today’s product";
  }

  return product.brand ? `${product.productName} by ${product.brand}` : product.productName;
}

function repInstruction(rep: Rep | undefined, product: Product | undefined, skills: MarketingSkill[]): { title: string; detail: string } {
  if (!rep) {
    return {
      title: "Choose one rep",
      detail: "Pick a single training rep before you do anything else.",
    };
  }

  if (rep.primarySkillId === "product-selection") {
    return {
      title: "Find 3 real products from your life worth advertising",
      detail: `Set a ${rep.estimatedDuration}-minute timer. Add only products you own, use, or understand deeply enough to make ads for.`,
    };
  }

  const target = productLabel(product);
  const repTitle = rep.name
    .replace(/for one product/gi, `for ${target}`)
    .replace(/one product/gi, target)
    .replace(/for today’s product/gi, `for ${target}`);

  return {
    title: repTitle,
    detail: `Set a ${rep.estimatedDuration}-minute timer. Train ${skillLabel(skills, rep.primarySkillId).toLowerCase()}.`,
  };
}

function adInstruction(ad: HomemadeAd | undefined): { title: string; detail: string } {
  if (!ad) {
    return {
      title: "Link one Homemade Ad",
      detail: "Pick the ad you want today’s rep to feed into.",
    };
  }

  switch (ad.status) {
    case "idea":
      return {
        title: `Write the hook for "${ad.title}"`,
        detail: "Turn the idea into one concrete opening line.",
      };
    case "draft":
      return {
        title: `Add 3 script lines to "${ad.title}"`,
        detail: "Move the draft forward, not the whole project.",
      };
    case "producing":
      return {
        title: `Make 1 production move on "${ad.title}"`,
        detail: "Shoot one scene or generate one usable visual.",
      };
    case "posted":
      return {
        title: "Pick the next Homemade Ad",
        detail: "Today’s linked ad is already posted. Queue the next one.",
      };
    default:
      return {
        title: `Move "${ad.title}" forward`,
        detail: "Make one visible step and stop there.",
      };
  }
}

function warmupInstruction(warmup: Warmup | undefined): { title: string; detail: string } {
  if (!warmup) {
    return {
      title: "Do a 2-minute warm-up",
      detail: "Set a 2-minute timer. Stop when it ends, then start the rep.",
    };
  }

  return {
    title: warmup.prompt,
    detail: `${warmup.duration} min. Stop when the timer ends, then start the rep.`,
  };
}

function notebookInstruction(rep: Rep | undefined, product: Product | undefined, skills: MarketingSkill[]): { title: string; detail: string } {
  if (rep?.primarySkillId === "product-selection") {
    return {
      title: "Write one line: “Today I’m looking for 3 products from my real life worth making ads for.”",
      detail: "One sentence only. Keep it literal and practical.",
    };
  }

  return {
    title: `Write one line: “Today I’m training ${skillLabel(skills, rep?.primarySkillId).toLowerCase()} on ${productLabel(product)}.”`,
    detail: "One sentence only. This reduces drift before you start.",
  };
}

function movementInstruction(): { title: string; detail: string } {
  return {
    title: "Do 2 minutes of movement",
    detail: "Walk, stretch, or do 20 squats. Just wake the body up.",
  };
}

function phoneInstruction(): { title: string; detail: string } {
  return {
    title: "Put your phone face down and out of reach",
    detail: "Do not pick it up again until this list is done.",
  };
}

function logInstruction(): { title: string; detail: string } {
  return {
    title: "Write one sentence for what sharpened",
    detail: "Make the end easy: one insight sentence is enough.",
  };
}

function shouldSkipWarmupTask(selectedWarmup: Warmup | undefined, liveRep: Rep | undefined): boolean {
  if (!selectedWarmup || !liveRep) {
    return false;
  }

  return selectedWarmup.skillFocusId === liveRep.primarySkillId;
}

export function DashboardScreen({
  dateKey,
  identityLine,
  checklist,
  reps,
  skills,
  todayState,
  logs,
  todayLog,
  shortlistProducts,
  selectedRep,
  selectedWarmup,
  selectedHomemadeAd,
  focusMode,
  onToggleChecklistItem,
  onIntentionChange,
  onSubmitLog,
}: DashboardScreenProps) {
  const activeChecklist = checklist.filter((item) => item.active).sort((left, right) => left.order - right.order);
  const pickedProduct = shortlistProducts.find((product) => product.id === todayState.pickedProductId) ?? shortlistProducts[0];
  const skillNodes = summarizeSkillNodes(skills, logs, dateKey);
  const frontierNode = [...skillNodes]
    .filter((node) => node.status === "Ready" || node.status === "Building")
    .sort((left, right) => left.skill.tier - right.skill.tier || left.count - right.count)[0];
  const reviewNode = [...skillNodes]
    .filter((node) => node.status === "Review due")
    .sort((left, right) => left.skill.tier - right.skill.tier || left.skill.order - right.skill.order)[0];
  const selectedSkillNode = skillNodes.find((node) => node.skill.id === selectedRep?.primarySkillId);
  const liveNode = selectedSkillNode ?? frontierNode;
  const liveRep = selectedRep ?? reps.find((rep) => rep.primarySkillId === liveNode?.skill.id);
  const skipWarmupTask = shouldSkipWarmupTask(selectedWarmup, liveRep);
  const [reflectionDraft, setReflectionDraft] = useState(todayLog?.adProgress ?? todayLog?.insight ?? "");

  const derivedTasks = activeChecklist.reduce<Array<{ id: string; checked: boolean; title: string; detail: string }>>((tasks, item) => {
    if (item.id === "check-warmup" && skipWarmupTask) {
      return tasks;
    }

    switch (item.id) {
      case "check-phone":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...phoneInstruction() });
        return tasks;
      case "check-movement":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...movementInstruction() });
        return tasks;
      case "check-reflection":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...notebookInstruction(liveRep, pickedProduct, skills) });
        return tasks;
      case "check-warmup":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...warmupInstruction(selectedWarmup) });
        return tasks;
      case "check-rep":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...repInstruction(liveRep, pickedProduct, skills) });
        return tasks;
      case "check-ads":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...adInstruction(selectedHomemadeAd) });
        return tasks;
      case "check-log":
        tasks.push({ id: item.id, checked: Boolean(todayState.checklistStatus[item.id]), ...logInstruction() });
        return tasks;
      default:
        tasks.push({
          id: item.id,
          checked: Boolean(todayState.checklistStatus[item.id]),
          title: item.label,
          detail: "Tap when done.",
        });
        return tasks;
      }
  }, []);
  const allTasksChecked = derivedTasks.length > 0 && derivedTasks.every((task) => task.checked);
  const remainingTasks = derivedTasks.filter((task) => !task.checked).length;

  return (
    <div className="grid gap-6">
      <section className="grid gap-6 xl:grid-cols-[1.22fr_0.78fr]">
        <Card className="bg-[linear-gradient(180deg,rgba(241,252,221,0.98),rgba(214,239,176,0.96))] xl:col-span-2">
          <CardContent className="p-0">
            <div className="border-b-[3px] border-[var(--line-strong)] bg-[rgba(24,115,76,0.12)] px-6 py-4">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink-soft)]">Tasks For The Day</p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">Do These First</h2>
            </div>
            <div className="grid gap-3 p-5">
              {derivedTasks.map((task, index) => {
                const checked = task.checked;
                return (
                  <button
                    key={task.id}
                    className={`flex items-center gap-3 px-4 py-4 text-left text-sm transition ${
                      checked
                        ? "gba-window-flat bg-[linear-gradient(180deg,rgba(237,248,229,0.98)_0%,rgba(221,238,210,0.96)_100%)] text-[var(--ink)]"
                        : "gba-window-flat text-[var(--ink)] hover:bg-[#f3f3ea]"
                    }`}
                    onClick={() => onToggleChecklistItem(task.id)}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border-[2px] border-[rgba(69,72,92,0.24)] bg-[rgba(227,235,205,0.7)] text-[0.95rem] text-[var(--accent-strong)]">
                      {index + 1}
                    </div>
                    <div className={`gba-triangle ${checked ? "gba-triangle-done scale-[1.04]" : ""}`} />
                    <div className="flex-1">
                      <p className="text-[1.15rem] leading-5 text-[var(--ink)]">{task.title}</p>
                      <p className="mt-1 text-[1rem] leading-4 text-[var(--ink-muted)]">{task.detail}</p>
                    </div>
                    {checked ? <Badge className="border-transparent bg-[rgba(24,115,76,0.12)] text-[var(--accent-strong)]">Done</Badge> : null}
                  </button>
                );
              })}
            </div>
            <div className="border-t-[3px] border-[var(--line-strong)] bg-[rgba(24,115,76,0.08)] p-5">
              <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">Submit Today</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
                    {allTasksChecked
                      ? "All tasks are done. Submit once and Diagnostics will update for today."
                      : `${remainingTasks} task${remainingTasks === 1 ? "" : "s"} left. Finish the list, then submit the day.`}
                  </p>
                  <Textarea
                    className="mt-3 min-h-[92px] rounded-[14px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] shadow-[inset_0_2px_0_rgba(255,255,255,0.45)]"
                    placeholder="Optional: one sentence for what changed today. Example: Wrote the script for the Audio-Technica ad and felt much sharper after getting the tasks done first."
                    value={reflectionDraft}
                    onChange={(event) => setReflectionDraft(event.target.value)}
                  />
                </div>
                <Button
                  className="w-full lg:w-auto"
                  disabled={!allTasksChecked}
                  onClick={() =>
                    onSubmitLog({
                      repId: liveRep?.id,
                      repName: liveRep?.name,
                      workedOn: liveRep?.name ?? "Completed the planned daily tasks",
                      adProgress: reflectionDraft.trim(),
                      primarySkillId: liveRep?.primarySkillId ?? liveNode?.skill.id ?? "product-selection",
                      secondarySkillIds: liveRep?.secondarySkillIds ?? [],
                      focusRating: todayLog?.focusRating ?? 3,
                      insight: reflectionDraft.trim() || "Completed the planned daily tasks.",
                      notes: todayState.intention.trim(),
                      shipped: selectedHomemadeAd?.status === "posted",
                      homemadeAdId: selectedHomemadeAd?.id,
                    })
                  }
                >
                  {todayLog ? "Update diagnostics" : "Submit day"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[linear-gradient(180deg,rgba(241,252,221,0.96),rgba(220,242,188,0.96))]">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-soft)]">{formatDisplayDate(dateKey)}</p>
                <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl leading-tight text-[var(--ink)] md:text-3xl">{identityLine}</h1>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border-[3px] border-[var(--line-strong)] bg-[var(--fire)] text-[#fff4e8] shadow-[0_4px_0_rgba(115,30,22,0.28)]">
                <Flame className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <DirectionRow icon={Target} label="Today’s Product" value={pickedProduct ? `${pickedProduct.productName} · ${pickedProduct.brand}` : "Pick from shortlist"} />
              <DirectionRow icon={Swords} label="Active Skill" value={liveNode ? liveNode.skill.name : skillLabel(skills, selectedRep?.primarySkillId)} />
              <DirectionRow icon={Flame} label="Homemade Ad" value={selectedHomemadeAd?.title ?? "No linked ad yet"} />
            </div>

            <div className="mt-5">
              <label className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">Today’s note</label>
              <Textarea
                className="mt-2 min-h-[86px] rounded-[14px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] shadow-[inset_0_2px_0_rgba(255,255,255,0.45)]"
                placeholder="One sentence. What matters today?"
                value={todayState.intention}
                onChange={(event) => onIntentionChange(event.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[linear-gradient(180deg,rgba(241,252,221,0.98),rgba(214,239,176,0.96))]">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-soft)]">Train Next</p>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
                  {liveNode?.skill.name ?? "Choose today’s rep"}
                </h2>
              </div>
              {liveNode ? <Badge>{liveNode.status}</Badge> : null}
            </div>

            <div className="mt-4 rounded-[16px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.9)] px-4 py-4">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">Focus Question</p>
              <p className="mt-2 text-[1.02rem] leading-5 text-[var(--ink)]">{liveNode?.skill.focusPrompt ?? "Pick one live node from the skill tree."}</p>
            </div>

            <div className="mt-4 grid gap-3">
              <MiniDataRow label="Recommended rep" value={liveRep?.name ?? "No linked rep yet"} />
              <MiniDataRow label="Stability progress" value={liveNode ? `${liveNode.count}/${liveNode.skill.unlockAtReps} reps` : "No progress yet"} />
              {reviewNode ? <MiniDataRow label="Review due" value={reviewNode.skill.name} /> : null}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr]">
        <Card>
          <CardContent className="p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-soft)]">Today’s Rep Lane</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">{liveRep?.name ?? "Pick one deliberate rep"}</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{liveRep?.description ?? "Use the skill tree to select an unlocked rep that matches today’s product."}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {liveNode ? <Badge>{liveNode.skill.name}</Badge> : null}
              {liveRep ? <Badge>{liveRep.estimatedDuration} min</Badge> : null}
              {liveRep ? <Badge>{liveRep.staminaFit}</Badge> : null}
              {liveRep?.supportsHomemadeAds ? <Badge className="border-transparent bg-[rgba(24,115,76,0.12)] text-[var(--accent-strong)]">Homemade Ads</Badge> : null}
            </div>

            <div className="mt-4 rounded-[16px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] px-4 py-4">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">When to use</p>
              <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{liveRep?.whenToUse ?? "Use one rep that advances the next unlocked node in the tree."}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      {focusMode ? null : (
        <div className="px-1 text-[11px] uppercase tracking-[0.2em] text-[var(--ink-soft)]">
          Open the other tabs when you want the deeper system. Morning Dashboard stays intentionally small.
        </div>
      )}
    </div>
  );
}

function DirectionRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Target;
  label: string;
  value: string;
}) {
  return (
    <div className="gba-window-flat flex items-center gap-3 px-4 py-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border-[2px] border-[rgba(69,72,92,0.2)] bg-[rgba(227,235,205,0.7)] text-[var(--accent-strong)]">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">{label}</p>
        <p className="mt-1 text-sm text-[var(--ink)]">{value}</p>
      </div>
    </div>
  );
}

function MiniDataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="gba-window-flat px-4 py-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">{label}</p>
      <p className="mt-1 text-sm text-[var(--ink)]">{value}</p>
    </div>
  );
}
