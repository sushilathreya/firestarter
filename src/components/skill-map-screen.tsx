"use client";

import type { ReactNode } from "react";
import { ArrowRight, Compass, LockKeyhole, Repeat2, type LucideIcon } from "lucide-react";
import { formatShortDate, getTodayKey } from "@/lib/date";
import { buildSkillProgressMaps, summarizeSkillNodes, type SkillNodeSummary, type SkillStatus } from "@/lib/skills";
import type { DailyLog, MarketingSkill, Rep } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SkillMapScreenProps {
  skills: MarketingSkill[];
  reps: Rep[];
  logs: DailyLog[];
}

const tierMeta: Record<1 | 2 | 3 | 4 | 5, { label: string; description: string }> = {
  1: {
    label: "Tier 1 · Read the market",
    description: "Start with signal. Bad product choice and weak desire-reading corrupt everything downstream.",
  },
  2: {
    label: "Tier 2 · Shape the offer",
    description: "Once the buyer and product are legible, sharpen the promise, the angle, and the disbelief barrier.",
  },
  3: {
    label: "Tier 3 · Write the ad",
    description: "Now turn strategy into language and concepts that can actually carry attention.",
  },
  4: {
    label: "Tier 4 · Build the asset",
    description: "Sequence the script, choose the scenes, and make the idea concrete enough to ship.",
  },
  5: {
    label: "Tier 5 · Learn from the market",
    description: "Package natively, test intentionally, and diagnose response so the next rep gets smarter.",
  },
};

function statusTone(status: SkillStatus): string {
  switch (status) {
    case "Compounding":
      return "border-transparent bg-[rgba(24,115,76,0.16)] text-[var(--accent-strong)]";
    case "Stable":
      return "border-transparent bg-[rgba(24,115,76,0.12)] text-[var(--accent-strong)]";
    case "Review due":
      return "border-transparent bg-[rgba(201,95,55,0.14)] text-[var(--fire)]";
    case "Building":
      return "border-transparent bg-[rgba(34,74,59,0.12)] text-[var(--ink)]";
    case "Ready":
      return "border-transparent bg-[rgba(132,150,102,0.18)] text-[var(--ink)]";
    default:
      return "border-transparent bg-[rgba(67,81,72,0.12)] text-[var(--ink-soft)]";
  }
}

function hpTone(progress: number): "green" | "yellow" | "red" {
  if (progress <= 24) {
    return "red";
  }
  if (progress <= 49) {
    return "yellow";
  }
  return "green";
}

export function SkillMapScreen({ skills, reps, logs }: SkillMapScreenProps) {
  const todayKey = getTodayKey();
  const coreSkills = skills.filter((skill) => skill.kind === "core" && skill.active).sort((left, right) => left.order - right.order);
  const { directCounts, rootCounts, rootLastTrained } = buildSkillProgressMaps(skills, logs);
  const nodes = summarizeSkillNodes(skills, logs, todayKey).map((node) => ({
    ...node,
    linkedReps: reps.filter((rep) => rep.primarySkillId === node.skill.id || rep.secondarySkillIds.includes(node.skill.id)),
  }));

  const readyNodes = nodes.filter((node) => node.status === "Ready" || node.status === "Building").sort((left, right) => left.skill.tier - right.skill.tier || left.count - right.count);
  const reviewNodes = nodes.filter((node) => node.status === "Review due").sort((left, right) => right.skill.tier - left.skill.tier || left.skill.order - right.skill.order);
  const lockedNodes = nodes
    .filter((node) => node.status === "Locked")
    .sort((left, right) => left.skill.tier - right.skill.tier || left.prerequisiteCompletion - right.prerequisiteCompletion);

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 xl:grid-cols-3">
        <DiagnosticCard
          icon={Compass}
          title="Current frontier"
          description="These are the next nodes you can train without skipping the staircase."
        >
          {readyNodes.length > 0 ? (
            <div className="grid gap-3">
              {readyNodes.slice(0, 4).map((node) => (
                <MiniNode
                  key={node.skill.id}
                  title={node.skill.name}
                  note={node.count === 0 ? `Unlocked now · ${node.skill.unlockAtReps} reps to stabilize` : `${node.count}/${node.skill.unlockAtReps} reps toward stability`}
                />
              ))}
            </div>
          ) : (
            <EmptyState text="Nothing is sitting at the frontier right now. That usually means you should either review older skills or raise the challenge level of what is already stable." />
          )}
        </DiagnosticCard>

        <DiagnosticCard
          icon={Repeat2}
          title="Due for review"
          description="These nodes were trained before, but they are now old enough to need a revisit."
        >
          {reviewNodes.length > 0 ? (
            <div className="grid gap-3">
              {reviewNodes.slice(0, 4).map((node) => (
                <MiniNode
                  key={node.skill.id}
                  title={node.skill.name}
                  note={`Last trained ${node.lastDate ? formatShortDate(node.lastDate) : "recently"} · review every ${node.skill.reviewEveryDays}d`}
                />
              ))}
            </div>
          ) : (
            <EmptyState text="No skill is overdue. That means your review load is under control right now." />
          )}
        </DiagnosticCard>

        <DiagnosticCard
          icon={LockKeyhole}
          title="Bottlenecks"
          description="These locked nodes tell you where the missing prerequisite work is."
        >
          {lockedNodes.length > 0 ? (
            <div className="grid gap-3">
              {lockedNodes.slice(0, 4).map((node) => (
                <MiniNode
                  key={node.skill.id}
                  title={node.skill.name}
                  note={`Blocked by ${node.prerequisites.map((entry) => entry.name).join(" + ")}`}
                />
              ))}
            </div>
          ) : (
            <EmptyState text="No immediate bottlenecks. Your tree is open enough that the next choice is about focus, not missing prerequisites." />
          )}
        </DiagnosticCard>
      </section>

      <section className="grid gap-6">
        {([1, 2, 3, 4, 5] as const).map((tier) => {
          const tierSkills = nodes.filter((node) => node.skill.tier === tier);
          const meta = tierMeta[tier];

          return (
            <Card key={tier}>
              <CardHeader>
                <CardTitle>{meta.label}</CardTitle>
                <CardDescription>{meta.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 xl:grid-cols-3">
                {tierSkills.map((node) => (
                  <SkillNodeCard
                    key={node.skill.id}
                    node={node}
                    directCounts={directCounts}
                  />
                ))}
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-5">
        {coreSkills.map((skill) => {
          const count = rootCounts.get(skill.id) ?? 0;
          const lastDate = rootLastTrained.get(skill.id);

          return (
            <Card key={skill.id}>
              <CardContent className="p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">{skill.name}</p>
                <p className="mt-3 text-4xl font-semibold text-[var(--ink)]">{count}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">logged reps inside this trunk</p>
                <p className="mt-4 text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                  {lastDate ? `Last trained ${formatShortDate(lastDate)}` : "No reps yet"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

function DiagnosticCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--panel-strong)]">
            <Icon className="h-4 w-4 text-[var(--accent-strong)]" />
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function SkillNodeCard({
  node,
  directCounts,
}: {
  node: SkillNodeSummary & { linkedReps: Rep[] };
  directCounts: Map<string, number>;
}) {
  const locked = node.status === "Locked";
  return (
    <div
      className={
        locked
          ? "gba-window-flat bg-[linear-gradient(180deg,rgba(222,222,214,0.94)_0%,rgba(201,201,189,0.92)_100%)] p-5 opacity-80"
          : "gba-window-flat p-5"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge>{node.parent?.name ?? "Core"}</Badge>
        <Badge className={statusTone(node.status)}>{node.status}</Badge>
      </div>

      <div className="mt-4 flex items-start gap-3">
        {locked ? (
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[rgba(67,81,72,0.18)] bg-[rgba(67,81,72,0.08)] text-[var(--ink-soft)]">
            <LockKeyhole className="h-4 w-4" />
          </div>
        ) : null}
        <h3 className="font-[family-name:var(--font-display)] text-2xl leading-tight text-[var(--ink)]">{node.skill.name}</h3>
      </div>
      <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{node.skill.description}</p>

      <div className="mt-4 rounded-[18px] border border-[var(--line)] bg-[rgba(255,255,255,0.32)] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Progress</p>
          <p className="text-sm text-[var(--ink)]">{node.count}/{node.skill.masteryReps} reps</p>
        </div>
        <div className="pokemon-hp-shell mt-3">
          <span className="pokemon-hp-label">HP</span>
          <div className="pokemon-hp-track">
            <div className="pokemon-hp-fill transition-[width]" data-tone={hpTone(node.progress)} style={{ width: `${node.progress}%` }} />
          </div>
          <span className="pokemon-hp-value">{node.progress}%</span>
        </div>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
          Unlocks others at {node.skill.unlockAtReps} reps. Review every {node.skill.reviewEveryDays} days once stable.
        </p>
      </div>

      <div className="mt-4">
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Prerequisites</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {node.prerequisites.length > 0 ? (
            node.prerequisites.map((entry) => {
              const count = directCounts.get(entry.id) ?? 0;
              const complete = count >= entry.unlockAtReps;
              return (
                <Badge key={entry.id} className={complete ? "border-transparent bg-[rgba(24,115,76,0.12)] text-[var(--accent-strong)]" : ""}>
                  {entry.name} · {count}/{entry.unlockAtReps}
                </Badge>
              );
            })
          ) : (
            <Badge>No prerequisite gate</Badge>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-[18px] border border-[var(--line)] bg-[rgba(255,255,255,0.32)] p-4">
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Focus question</p>
        <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{node.skill.focusPrompt}</p>
      </div>

      <div className="mt-4">
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Best reps for this node</p>
        <div className="mt-3 grid gap-2">
          {node.linkedReps.length > 0 ? (
            node.linkedReps.slice(0, 2).map((rep) => (
              <div key={rep.id} className="flex items-start gap-3 rounded-[18px] border border-[var(--line)] bg-[rgba(255,255,255,0.26)] px-4 py-3">
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-strong)]" />
                <div>
                  <p className="text-sm text-[var(--ink)]">{rep.name}</p>
                  <p className="mt-1 text-sm leading-5 text-[var(--ink-muted)]">{rep.estimatedDuration} min · {rep.whenToUse}</p>
                </div>
              </div>
            ))
          ) : (
            <EmptyState text="No reps linked yet." />
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">
        <span>{node.lastDate ? `Last trained ${formatShortDate(node.lastDate)}` : "Never trained"}</span>
        {node.dueReview ? <span>· Review this now</span> : null}
      </div>
    </div>
  );
}

function MiniNode({ title, note }: { title: string; note: string }) {
  return (
    <div className="rounded-[20px] border border-[var(--line)] bg-[var(--panel-strong)] px-4 py-4">
      <p className="text-sm text-[var(--ink)]">{title}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{note}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="text-sm leading-6 text-[var(--ink-muted)]">{text}</p>;
}
