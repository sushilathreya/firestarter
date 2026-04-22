"use client";

import { BarChart3, Download, Flame, HardDriveUpload, Package2, ShipWheel, type LucideIcon } from "lucide-react";
import { formatShortDate } from "@/lib/date";
import type { DailyLog, HomemadeAd, MarketingSkill, Product, WeeklySummary } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface HistoryScreenProps {
  logs: DailyLog[];
  products: Product[];
  skills: MarketingSkill[];
  homemadeAds: HomemadeAd[];
  streak: number;
  totalRepsCompleted: number;
  shippedCount: number;
  mostTrainedSkills: Array<{ label: string; count: number }>;
  leastTrainedSkills: Array<{ label: string; count: number }>;
  mostUsedProducts: Array<{ label: string; count: number }>;
  emotionalAngles: Array<{ label: string; count: number }>;
  weeklySummary: WeeklySummary;
  onExport: () => void;
  onImport: (file: File) => void;
}

export function HistoryScreen({
  logs,
  products,
  skills,
  homemadeAds,
  streak,
  totalRepsCompleted,
  shippedCount,
  mostTrainedSkills,
  leastTrainedSkills,
  mostUsedProducts,
  emotionalAngles,
  weeklySummary,
  onExport,
  onImport,
}: HistoryScreenProps) {
  const postedAds = homemadeAds.filter((ad) => ad.status === "posted").length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">Diagnostics</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">Progress and weak spots</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onExport}>
            <Download className="h-4 w-4" />
            Export backup
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--panel-strong)] px-4 py-2 text-sm font-medium text-[var(--ink)]">
            <HardDriveUpload className="h-4 w-4" />
            Import backup
            <input
              className="hidden"
              type="file"
              accept="application/json"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onImport(file);
                }
                event.currentTarget.value = "";
              }}
            />
          </label>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard icon={Flame} label="Current streak" value={`${streak} days`} note="Counts days with a logged deliberate rep." />
        <MetricCard icon={BarChart3} label="Total reps" value={String(totalRepsCompleted)} note="Every completed daily log." />
        <MetricCard icon={ShipWheel} label="Shipped count" value={String(shippedCount)} note="Days you shipped something tangible." />
        <MetricCard icon={Package2} label="Posted ads" value={String(postedAds)} note="Homemade Ads that made it out." />
        <MetricCard icon={Package2} label="Product bank" value={String(products.filter((product) => product.state === "active").length)} note="Active products available for training." />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Weekly review</CardTitle>
            <CardDescription>A small diagnostic readout for the last seven days.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <ReviewStat label="Completed days" value={weeklySummary.completedDays} />
              <ReviewStat label="Shipped days" value={weeklySummary.shippedDays} />
              <ReviewStat label="Avg focus" value={Number(weeklySummary.averageFocus.toFixed(1))} />
            </div>

            <DiagnosticBlock title="Most trained skills" items={mostTrainedSkills.slice(0, 6)} emptyLabel="No skills logged yet." />
            <DiagnosticBlock title="Least trained skills" items={leastTrainedSkills.slice(0, 6)} emptyLabel="All active skills have at least some reps." />
            <DiagnosticBlock title="Products used most often" items={mostUsedProducts.slice(0, 6)} emptyLabel="No products logged yet." />
            <DiagnosticBlock title="Emotional angles used most" items={emotionalAngles.slice(0, 6)} emptyLabel="No emotional angles have surfaced yet." />

            <div className="rounded-[24px] border border-[var(--line)] bg-[var(--panel-strong)] p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Reflection prompt</p>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
                Which skill is getting real evidence of improvement, and which one are you disguising as “I just need more output”?
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily logs</CardTitle>
            <CardDescription>What you trained, what you learned, and whether it moved the Homemade Ads lane forward.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {logs.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-[var(--line-strong)] bg-[var(--panel-strong)] p-6">
                <p className="text-sm text-[var(--ink-muted)]">No logs yet. The first deliberate rep will light this page up.</p>
              </div>
            ) : (
              logs.map((log) => (
                <article key={log.id} className="rounded-[26px] border border-[var(--line)] bg-[var(--panel-strong)] p-5">
                  {(() => {
                    const mergedReflection =
                      log.adProgress && log.insight && log.adProgress === log.insight
                        ? log.insight
                        : undefined;

                    return (
                      <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{formatShortDate(log.date)}</Badge>
                      <Badge>{log.focusRating}/5 focus</Badge>
                    </div>
                    {log.shipped ? <Badge className="border-transparent bg-[rgba(100,112,91,0.12)] text-[var(--accent-strong)]">Shipped</Badge> : null}
                  </div>
                  <div className="mt-4 rounded-[20px] border border-[var(--line)] bg-[rgba(255,255,255,0.28)] px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{skills.find((skill) => skill.id === log.primarySkillId)?.name ?? log.primarySkillId}</Badge>
                      <Badge>Training rep</Badge>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-[var(--ink)]">{log.repName}</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{log.workedOn}</p>
                  </div>
                  {mergedReflection ? (
                    <div className="mt-4 rounded-[20px] border border-[var(--line)] bg-[rgba(255,255,255,0.35)] px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>What changed today</Badge>
                        {log.homemadeAdTitle ? <Badge>{log.homemadeAdTitle}</Badge> : null}
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{mergedReflection}</p>
                    </div>
                  ) : log.adProgress ? (
                    <div className="mt-4 rounded-[20px] border border-[var(--line)] bg-[rgba(255,255,255,0.35)] px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>Homemade Ads move</Badge>
                        {log.homemadeAdTitle ? <Badge>{log.homemadeAdTitle}</Badge> : null}
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{log.adProgress}</p>
                    </div>
                  ) : null}
                  {log.insight && !mergedReflection ? (
                    <div className="mt-4 rounded-[20px] border border-[var(--line)] bg-[rgba(255,255,255,0.35)] px-4 py-4">
                      <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Insight</p>
                      <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{log.insight}</p>
                    </div>
                  ) : null}
                  {log.notes ? <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{log.notes}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {log.productLabel ? <Badge>{log.productLabel}</Badge> : null}
                  </div>
                      </>
                    );
                  })()}
                </article>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">{label}</p>
          <Icon className="h-4 w-4 text-[var(--accent-strong)]" />
        </div>
        <p className="mt-4 text-4xl font-semibold text-[var(--ink)]">{value}</p>
        <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{note}</p>
      </CardContent>
    </Card>
  );
}

function ReviewStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[24px] border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-[var(--ink)]">{value}</p>
    </div>
  );
}

function DiagnosticBlock({
  title,
  items,
  emptyLabel,
}: {
  title: string;
  items: Array<{ label: string; count: number }>;
  emptyLabel: string;
}) {
  return (
    <div className="rounded-[24px] border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.length > 0 ? items.map((item) => <Badge key={item.label}>{item.label} · {item.count}</Badge>) : <p className="text-sm text-[var(--ink-muted)]">{emptyLabel}</p>}
      </div>
    </div>
  );
}
