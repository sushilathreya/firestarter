"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState, useTransition } from "react";
import { Focus, Flame, History, Library, Megaphone, Network, Package, Sunrise, type LucideIcon } from "lucide-react";
import { getTodayKey } from "@/lib/date";
import { skillLabel, summarizeSkillNodes } from "@/lib/skills";
import { countBy, downloadJson, slugify } from "@/lib/utils";
import { DashboardScreen } from "@/components/dashboard-screen";
import { HistoryScreen } from "@/components/history-screen";
import { HomemadeAdsScreen } from "@/components/homemade-ads-screen";
import { ProductBankScreen } from "@/components/product-bank-screen";
import { RepsLibraryScreen } from "@/components/reps-library-screen";
import { SkillMapScreen } from "@/components/skill-map-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ensureTodayState, findBestAdForProduct, generateShortlist, getCurrentStreak, getWeeklySummary, initializeState, pickDailyRepId, pickDailyWarmup, pickIdentityLine, upsertDailyLog } from "@/lib/logic";
import { saveAppState } from "@/lib/storage";
import type { AppState, DailyLog, HomemadeAd, Product, Rep, ScreenId } from "@/lib/types";

const navItems: Array<{ id: ScreenId; label: string; icon: LucideIcon }> = [
  { id: "dashboard", label: "Morning Dashboard", icon: Sunrise },
  { id: "skills", label: "Skill Tree", icon: Network },
  { id: "ads", label: "Homemade Ads", icon: Megaphone },
  { id: "products", label: "Product Bank", icon: Package },
  { id: "reps", label: "Reps Library", icon: Library },
  { id: "history", label: "Diagnostics", icon: History },
];

export function FirestarterApp({ initialState }: { initialState: AppState }) {
  const [state, setState] = useState<AppState>(() => initialState);
  const [screen, setScreen] = useState<ScreenId>("dashboard");
  const [focusMode, setFocusMode] = useState(false);
  const [isPending, startTransition] = useTransition();
  const initialSaveSkipped = useRef(false);

  const persistState = useEffectEvent((nextState: AppState) => {
    void saveAppState(nextState);
  });

  useEffect(() => {
    if (!initialSaveSkipped.current) {
      initialSaveSkipped.current = true;
      return;
    }

    const timeoutId = window.setTimeout(() => {
      persistState(state);
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [state]);

  const todayKey = getTodayKey();
  const resolvedState = useMemo(() => ensureTodayState(state, todayKey), [state, todayKey]);

  const todayState = resolvedState.dailyStates[todayKey];
  const todayLog = resolvedState.logs.find((log) => log.date === todayKey);
  const activeProducts = resolvedState.products.filter((product) => product.state === "active");
  const activeReps = resolvedState.reps.filter((rep) => rep.active);
  const activeWarmups = resolvedState.warmups.filter((warmup) => warmup.active);
  const activeSkills = resolvedState.skills.filter((skill) => skill.active);
  const shortlistProducts = todayState.shortlistIds
    .map((productId) => resolvedState.products.find((product) => product.id === productId))
    .filter((product): product is Product => Boolean(product));
  const selectedRep = resolvedState.reps.find((rep) => rep.id === todayState.selectedRepId);
  const selectedWarmup = resolvedState.warmups.find((warmup) => warmup.id === todayState.selectedWarmupId);
  const selectedHomemadeAd = resolvedState.homemadeAds.find((ad) => ad.id === todayState.selectedHomemadeAdId);

  const streak = getCurrentStreak(resolvedState.logs, todayKey);
  const totalRepsCompleted = resolvedState.logs.length;
  const shippedCount = resolvedState.logs.filter((log) => log.shipped).length;
  const identityLine = pickIdentityLine(todayKey);
  const weeklySummary = getWeeklySummary(resolvedState.logs, todayKey);

  const mostUsedProducts = countBy(resolvedState.logs, (log) => log.productLabel);
  const emotionalAngles = countBy(resolvedState.logs, (log) => {
    const ad = resolvedState.homemadeAds.find((entry) => entry.id === log.homemadeAdId);
    if (ad?.emotionalAngle) {
      return ad.emotionalAngle;
    }
    const product = resolvedState.products.find((entry) => entry.id === log.productId);
    return product?.emotionalAngle;
  });

  const skillNodeSummaries = summarizeSkillNodes(activeSkills, resolvedState.logs, todayKey);
  const trainedSkillCounts = skillNodeSummaries
    .filter((node) => node.count > 0)
    .map((node) => ({
      label: node.skill.name,
      count: node.count,
    }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
  const undertrainedSkillCounts = skillNodeSummaries
    .filter((node) => node.status !== "Locked")
    .map((node) => ({
      label: node.skill.name,
      count: node.count,
    }))
    .sort((left, right) => left.count - right.count || left.label.localeCompare(right.label));
  const mostTrainedSkills = trainedSkillCounts;
  const leastTrainedSkills = undertrainedSkillCounts;

  function updateState(updater: (current: AppState) => AppState) {
    startTransition(() => {
      setState((current) => updater(ensureTodayState(current ?? initializeState(), todayKey)));
    });
  }

  function handleSubmitLog(input: {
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
  }) {
    const resolvedRep = resolvedState.reps.find((rep) => rep.id === input.repId) ?? selectedRep;
    const repName = input.repName?.trim() || todayState.customRepName.trim() || resolvedRep?.name || "Custom deliberate rep";
    const pickedProduct = resolvedState.products.find((product) => product.id === todayState.pickedProductId);
    const linkedAd = resolvedState.homemadeAds.find((ad) => ad.id === input.homemadeAdId);

    const nextLog: DailyLog = {
      id: todayLog?.id ?? `log-${todayKey}`,
      date: todayKey,
      workedOn: input.workedOn.trim() || repName,
      adProgress: input.adProgress?.trim() || undefined,
      productId: pickedProduct?.id,
      productLabel: pickedProduct ? `${pickedProduct.productName} · ${pickedProduct.brand}` : undefined,
      repId: resolvedRep?.id,
      repName,
      primarySkillId: input.primarySkillId || resolvedRep?.primarySkillId || "creative-strategy",
      secondarySkillIds: input.secondarySkillIds ?? resolvedRep?.secondarySkillIds ?? [],
      focusRating: input.focusRating,
      insight: input.insight.trim(),
      notes: input.notes.trim(),
      shipped: input.shipped,
      completedChecklistIds: resolvedState.checklist.filter((item) => item.active && todayState.checklistStatus[item.id]).map((item) => item.id),
      warmupId: todayState.selectedWarmupId,
      homemadeAdId: linkedAd?.id,
      homemadeAdTitle: linkedAd?.title,
      createdAt: todayLog?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    updateState((current) => ({
      ...current,
      logs: upsertDailyLog(current.logs, nextLog),
      dailyStates: {
        ...current.dailyStates,
        [todayKey]: {
          ...current.dailyStates[todayKey],
          completed: true,
          logId: nextLog.id,
          selectedHomemadeAdId: linkedAd?.id ?? current.dailyStates[todayKey].selectedHomemadeAdId,
        },
      },
    }));
  }

  function exportBackup() {
    downloadJson(`firestarter-backup-${todayKey}.json`, resolvedState);
  }

  async function importBackup(file: File) {
    const raw = await file.text();
    const parsed = JSON.parse(raw) as AppState;
    setState(initializeState(parsed));
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-4 py-5 md:px-6 md:py-6">
      <header className="sticky top-4 z-20 rounded-[20px] border-[3px] border-[var(--line-strong)] bg-[rgba(235,248,207,0.88)] px-4 py-4 shadow-[0_8px_0_rgba(18,73,50,0.14),0_20px_40px_rgba(18,73,50,0.08)] backdrop-blur md:px-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border-[3px] border-[var(--line-strong)] bg-[var(--fire)] text-[#fff4e8] shadow-[0_4px_0_rgba(115,30,22,0.28)]">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">Firestarter</h1>
              <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">{todayKey}</p>
            </div>
          </div>

          {!focusMode ? (
            <nav className="flex flex-wrap gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <Button key={item.id} variant={active ? "primary" : "secondary"} className="rounded-full" onClick={() => setScreen(item.id)}>
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Button>
                );
              })}
            </nav>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Badge>{todayState.completed ? "Logged today" : "Start the rep"}</Badge>
            <Button variant={focusMode ? "primary" : "secondary"} onClick={() => setFocusMode((current) => !current)}>
              <Focus className="h-4 w-4" />
              {focusMode ? "Exit focus mode" : "Focus mode"}
            </Button>
          </div>
        </div>
      </header>

      <div className="mt-6">
        {focusMode ? (
          <DashboardScreen
            key={`${todayKey}-${todayLog?.updatedAt ?? "new"}-${selectedRep?.id ?? "rep"}-${selectedHomemadeAd?.id ?? "ad"}-focus`}
            dateKey={todayKey}
            identityLine={identityLine}
            checklist={resolvedState.checklist}
            reps={activeReps}
            skills={activeSkills}
            warmups={activeWarmups}
            homemadeAds={resolvedState.homemadeAds}
            todayState={todayState}
            logs={resolvedState.logs}
            todayLog={todayLog}
            shortlistProducts={shortlistProducts}
            selectedRep={selectedRep}
            selectedWarmup={selectedWarmup}
            selectedHomemadeAd={selectedHomemadeAd}
            focusMode
            onToggleChecklistItem={(itemId) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    checklistStatus: {
                      ...current.dailyStates[todayKey].checklistStatus,
                      [itemId]: !current.dailyStates[todayKey].checklistStatus[itemId],
                    },
                  },
                },
              }))
            }
            onChecklistLabelChange={() => undefined}
            onAddChecklistItem={() => undefined}
            onRemoveChecklistItem={() => undefined}
            onIntentionChange={() => undefined}
            onPickProduct={() => undefined}
            onRefreshShortlist={() => undefined}
            onSelectRep={() => undefined}
            onCustomRepNameChange={() => undefined}
            onSelectWarmup={() => undefined}
            onToggleWarmup={() => undefined}
            onSelectHomemadeAd={() => undefined}
            onUpdateHomemadeAdStatus={() => undefined}
            onSubmitLog={handleSubmitLog}
          />
        ) : screen === "dashboard" ? (
          <DashboardScreen
            key={`${todayKey}-${todayLog?.updatedAt ?? "new"}-${selectedRep?.id ?? "rep"}-${selectedHomemadeAd?.id ?? "ad"}-dashboard`}
            dateKey={todayKey}
            identityLine={identityLine}
            checklist={resolvedState.checklist}
            reps={activeReps}
            skills={activeSkills}
            warmups={activeWarmups}
            homemadeAds={resolvedState.homemadeAds}
            todayState={todayState}
            logs={resolvedState.logs}
            todayLog={todayLog}
            shortlistProducts={shortlistProducts}
            selectedRep={selectedRep}
            selectedWarmup={selectedWarmup}
            selectedHomemadeAd={selectedHomemadeAd}
            focusMode={false}
            onToggleChecklistItem={(itemId) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    checklistStatus: {
                      ...current.dailyStates[todayKey].checklistStatus,
                      [itemId]: !current.dailyStates[todayKey].checklistStatus[itemId],
                    },
                  },
                },
              }))
            }
            onChecklistLabelChange={(itemId, label) =>
              updateState((current) => ({
                ...current,
                checklist: current.checklist.map((item) => (item.id === itemId ? { ...item, label } : item)),
              }))
            }
            onAddChecklistItem={() =>
              updateState((current) => ({
                ...current,
                checklist: [
                  ...current.checklist,
                  {
                    id: `check-${crypto.randomUUID()}`,
                    label: "New checklist item",
                    active: true,
                    order: current.checklist.length,
                  },
                ],
              }))
            }
            onRemoveChecklistItem={(itemId) =>
              updateState((current) => ({
                ...current,
                checklist: current.checklist.map((item) => (item.id === itemId ? { ...item, active: false } : item)),
              }))
            }
            onIntentionChange={(value) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    intention: value,
                  },
                },
              }))
            }
            onPickProduct={(productId) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    pickedProductId: productId,
                    selectedHomemadeAdId: findBestAdForProduct(current.homemadeAds, productId),
                  },
                },
              }))
            }
            onRefreshShortlist={() =>
              updateState((current) => {
                const shortlistIds = generateShortlist(current.products, `${todayKey}:${Date.now()}`);
                const currentPicked = current.dailyStates[todayKey].pickedProductId;
                const pickedProductId = shortlistIds.includes(currentPicked ?? "") ? currentPicked : shortlistIds[0];
                const selectedRepId = pickDailyRepId(current.reps, current.skills, current.logs, todayKey, current.dailyStates[todayKey].selectedRepId);
                const selectedRep = current.reps.find((rep) => rep.id === selectedRepId);

                return {
                  ...current,
                  dailyStates: {
                    ...current.dailyStates,
                    [todayKey]: {
                      ...current.dailyStates[todayKey],
                      shortlistIds,
                      pickedProductId,
                      selectedRepId,
                      selectedWarmupId: pickDailyWarmup(current.warmups, current.skills, current.logs, todayKey, selectedRep?.primarySkillId),
                      selectedHomemadeAdId: findBestAdForProduct(current.homemadeAds, pickedProductId),
                      lastShortlistGeneratedAt: new Date().toISOString(),
                    },
                  },
                };
              })
            }
            onSelectRep={(repId) =>
              updateState((current) => {
                const selectedRep = current.reps.find((rep) => rep.id === repId);

                return {
                  ...current,
                  dailyStates: {
                    ...current.dailyStates,
                    [todayKey]: {
                      ...current.dailyStates[todayKey],
                      selectedRepId: repId,
                      selectedWarmupId: pickDailyWarmup(current.warmups, current.skills, current.logs, todayKey, selectedRep?.primarySkillId),
                      warmupCompleted: false,
                    },
                  },
                };
              })
            }
            onCustomRepNameChange={(value) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    customRepName: value,
                  },
                },
              }))
            }
            onSelectWarmup={(warmupId) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    selectedWarmupId: warmupId,
                    warmupCompleted: false,
                  },
                },
              }))
            }
            onToggleWarmup={() =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    warmupCompleted: !current.dailyStates[todayKey].warmupCompleted,
                  },
                },
              }))
            }
            onSelectHomemadeAd={(adId) =>
              updateState((current) => ({
                ...current,
                dailyStates: {
                  ...current.dailyStates,
                  [todayKey]: {
                    ...current.dailyStates[todayKey],
                    selectedHomemadeAdId: adId || undefined,
                  },
                },
              }))
            }
            onUpdateHomemadeAdStatus={(status) =>
              updateState((current) => ({
                ...current,
                homemadeAds: current.homemadeAds.map((ad) =>
                  ad.id === current.dailyStates[todayKey].selectedHomemadeAdId ? { ...ad, status, updatedAt: new Date().toISOString() } : ad,
                ),
              }))
            }
            onSubmitLog={handleSubmitLog}
          />
        ) : screen === "skills" ? (
          <SkillMapScreen skills={activeSkills} reps={resolvedState.reps} logs={resolvedState.logs} />
        ) : screen === "ads" ? (
          <HomemadeAdsScreen
            ads={resolvedState.homemadeAds}
            products={activeProducts}
            onUpsertAd={(ad) =>
              updateState((current) => {
                const timestamp = new Date().toISOString();
                const id = ad.id || `ad-${slugify(ad.title || "homemade-ad")}-${Date.now()}`;
                const existing = current.homemadeAds.find((entry) => entry.id === id);
                const nextAd: HomemadeAd = {
                  ...ad,
                  id,
                  createdAt: existing?.createdAt ?? timestamp,
                  updatedAt: timestamp,
                };

                return {
                  ...current,
                  homemadeAds: existing ? current.homemadeAds.map((entry) => (entry.id === id ? nextAd : entry)) : [nextAd, ...current.homemadeAds],
                  dailyStates: {
                    ...current.dailyStates,
                    [todayKey]: {
                      ...current.dailyStates[todayKey],
                      selectedHomemadeAdId: id,
                    },
                  },
                };
              })
            }
            onDeleteAd={(adId) =>
              updateState((current) => ({
                ...current,
                homemadeAds: current.homemadeAds.filter((ad) => ad.id !== adId),
              }))
            }
          />
        ) : screen === "products" ? (
          <ProductBankScreen
            products={resolvedState.products}
            homemadeAds={resolvedState.homemadeAds}
            onUpsertProduct={(product) =>
              updateState((current) => {
                const timestamp = new Date().toISOString();
                const id = product.id || `product-${slugify(product.productName || product.brand || "idea")}-${Date.now()}`;
                const existing = current.products.find((item) => item.id === id);
                const nextProduct: Product = {
                  ...product,
                  id,
                  createdAt: existing?.createdAt ?? timestamp,
                  updatedAt: timestamp,
                };

                return {
                  ...current,
                  products: existing ? current.products.map((item) => (item.id === id ? nextProduct : item)) : [nextProduct, ...current.products],
                };
              })
            }
            onDeleteProduct={(productId) =>
              updateState((current) => ({
                ...current,
                products: current.products.filter((product) => product.id !== productId),
              }))
            }
            onToggleFavorite={(productId) =>
              updateState((current) => ({
                ...current,
                products: current.products.map((product) =>
                  product.id === productId ? { ...product, favorite: !product.favorite, updatedAt: new Date().toISOString() } : product,
                ),
              }))
            }
            onTogglePriority={(productId) =>
              updateState((current) => ({
                ...current,
                products: current.products.map((product) =>
                  product.id === productId ? { ...product, priority: !product.priority, updatedAt: new Date().toISOString() } : product,
                ),
              }))
            }
            onToggleArchived={(productId) =>
              updateState((current) => ({
                ...current,
                products: current.products.map((product) =>
                  product.id === productId
                    ? {
                        ...product,
                        state: product.state === "archived" ? "active" : "archived",
                        updatedAt: new Date().toISOString(),
                      }
                    : product,
                ),
              }))
            }
            onRegenerateShortlist={() =>
              updateState((current) => {
                const shortlistIds = generateShortlist(current.products, `${todayKey}:${Date.now()}`);
                const pickedProductId = shortlistIds[0];
                const selectedRepId = pickDailyRepId(current.reps, current.skills, current.logs, todayKey, current.dailyStates[todayKey].selectedRepId);
                const selectedRep = current.reps.find((rep) => rep.id === selectedRepId);

                return {
                  ...current,
                  dailyStates: {
                    ...current.dailyStates,
                    [todayKey]: {
                      ...current.dailyStates[todayKey],
                      shortlistIds,
                      pickedProductId,
                      selectedRepId,
                      selectedWarmupId: pickDailyWarmup(current.warmups, current.skills, current.logs, todayKey, selectedRep?.primarySkillId),
                      selectedHomemadeAdId: findBestAdForProduct(current.homemadeAds, pickedProductId),
                      lastShortlistGeneratedAt: new Date().toISOString(),
                    },
                  },
                };
              })
            }
          />
        ) : screen === "reps" ? (
          <RepsLibraryScreen
            reps={resolvedState.reps}
            skills={activeSkills}
            logs={resolvedState.logs}
            onUpsertRep={(rep) =>
              updateState((current) => {
                const timestamp = new Date().toISOString();
                const id = rep.id || `rep-${slugify(rep.name || "rep")}-${Date.now()}`;
                const existing = current.reps.find((item) => item.id === id);
                const nextRep: Rep = {
                  ...rep,
                  id,
                  createdAt: existing?.createdAt ?? timestamp,
                  updatedAt: timestamp,
                };

                return {
                  ...current,
                  reps: existing ? current.reps.map((item) => (item.id === id ? nextRep : item)) : [nextRep, ...current.reps],
                };
              })
            }
            onDeleteRep={(repId) =>
              updateState((current) => ({
                ...current,
                reps: current.reps.filter((rep) => rep.id !== repId),
              }))
            }
            onToggleRepActive={(repId) =>
              updateState((current) => ({
                ...current,
                reps: current.reps.map((rep) => (rep.id === repId ? { ...rep, active: !rep.active, updatedAt: new Date().toISOString() } : rep)),
              }))
            }
          />
        ) : (
          <HistoryScreen
            logs={resolvedState.logs}
            products={activeProducts}
            skills={activeSkills}
            homemadeAds={resolvedState.homemadeAds}
            streak={streak}
            totalRepsCompleted={totalRepsCompleted}
            shippedCount={shippedCount}
            mostTrainedSkills={mostTrainedSkills}
            leastTrainedSkills={leastTrainedSkills}
            mostUsedProducts={mostUsedProducts}
            emotionalAngles={emotionalAngles}
            weeklySummary={weeklySummary}
            onExport={exportBackup}
            onImport={(file) => {
              void importBackup(file);
            }}
          />
        )}
      </div>

      <div className="mt-4 flex items-center justify-between px-1 text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">
        <span>{isPending ? "Saving..." : "Local-first state saved in your browser"}</span>
        <span>
          {todayState.completed
            ? `Today is on the board · ${skillLabel(activeSkills, todayLog?.primarySkillId ?? selectedRep?.primarySkillId)}`
            : "Warm up, isolate the skill, move the ad"}
        </span>
      </div>
    </main>
  );
}
