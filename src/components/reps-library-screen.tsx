"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { LockKeyhole, Pencil, Trash2 } from "lucide-react";
import { getTodayKey } from "@/lib/date";
import { summarizeSkillNodes } from "@/lib/skills";
import type { DailyLog, MarketingSkill, Rep } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface RepsLibraryScreenProps {
  reps: Rep[];
  skills: MarketingSkill[];
  logs: DailyLog[];
  onUpsertRep: (rep: Omit<Rep, "createdAt" | "updatedAt">) => void;
  onDeleteRep: (repId: string) => void;
  onToggleRepActive: (repId: string) => void;
}

type RepDraft = Omit<Rep, "createdAt" | "updatedAt">;

function emptyRepDraft(primarySkillId: string): RepDraft {
  return {
    id: "",
    name: "",
    description: "",
    primarySkillId,
    secondarySkillIds: [],
    difficulty: "Easy",
    estimatedDuration: 20,
    staminaFit: "Low",
    supportsHomemadeAds: true,
    whenToUse: "",
    active: true,
  };
}

function skillName(skills: MarketingSkill[], skillId: string): string {
  return skills.find((skill) => skill.id === skillId)?.name ?? skillId;
}

export function RepsLibraryScreen({ reps, skills, logs, onUpsertRep, onDeleteRep, onToggleRepActive }: RepsLibraryScreenProps) {
  const activeSkills = skills.filter((skill) => skill.active);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<RepDraft>(emptyRepDraft(activeSkills.find((skill) => skill.kind === "subskill")?.id ?? "desire-decoding"));
  const deferredQuery = useDeferredValue(query);
  const skillNodes = useMemo(() => summarizeSkillNodes(skills, logs, getTodayKey()), [skills, logs]);

  const repsWithState = useMemo(() => {
    const skillNodeMap = new Map(skillNodes.map((node) => [node.skill.id, node]));

    return reps.map((rep) => {
      const node = skillNodeMap.get(rep.primarySkillId);
      const status = node?.status ?? "Ready";
      const searchBlob = [rep.name, rep.description, skillName(skills, rep.primarySkillId), rep.difficulty, rep.staminaFit, rep.whenToUse, status]
        .join(" ")
        .toLowerCase();

      return {
        rep,
        node,
        status,
        searchBlob,
      };
    });
  }, [reps, skills, skillNodes]);

  const filteredReps = useMemo(() => {
    const searchTerm = deferredQuery.trim().toLowerCase();

    if (!searchTerm) {
      return repsWithState;
    }

    return repsWithState.filter((entry) => entry.searchBlob.includes(searchTerm));
  }, [repsWithState, deferredQuery]);

  const readyReps = filteredReps.filter((entry) => entry.status === "Ready" || entry.status === "Building").sort((left, right) => left.rep.estimatedDuration - right.rep.estimatedDuration);
  const stableReps = filteredReps.filter((entry) => entry.status === "Stable" || entry.status === "Compounding" || entry.status === "Review due");
  const lockedReps = filteredReps.filter((entry) => entry.status === "Locked");
  const unlockedSubskills = activeSkills
    .filter((skill) => skill.kind === "subskill")
    .filter((skill) => {
      const node = skillNodes.find((entry) => entry.skill.id === skill.id);
      return node?.status !== "Locked";
    })
    .sort((left, right) => left.order - right.order);
  const fallbackSkillId = unlockedSubskills[0]?.id ?? activeSkills.find((skill) => skill.kind === "subskill")?.id ?? "desire-decoding";

  function handleSubmit() {
    if (!draft.name.trim() || !draft.primarySkillId.trim()) {
      return;
    }

    onUpsertRep({
      ...draft,
      name: draft.name.trim(),
      description: draft.description.trim(),
      whenToUse: draft.whenToUse.trim(),
    });

    setDraft(emptyRepDraft(fallbackSkillId));
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <div className="grid gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">Rep Library</p>
                <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">Choose reps that fit the tree</h1>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">This library stores repeatable drill templates. It does not store what you completed today.</p>
              </div>
              <Input className="max-w-[320px]" placeholder="Search rep, skill, stamina, status" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <MetricChip label="Ready now" value={String(readyReps.length)} />
              <MetricChip label="Stable / review" value={String(stableReps.length)} />
              <MetricChip label="Locked" value={String(lockedReps.length)} dull={lockedReps.length > 0} />
            </div>
          </CardContent>
        </Card>

        <RepSection title="Ready now" description="These reps are aligned with your current frontier or active practice zone." entries={readyReps} skills={skills} onDeleteRep={onDeleteRep} onToggleRepActive={onToggleRepActive} onEdit={setDraft} />

        <RepSection title="Stable and review" description="Use these when you want reinforcement or a spaced revisit." entries={stableReps} skills={skills} onDeleteRep={onDeleteRep} onToggleRepActive={onToggleRepActive} onEdit={setDraft} />

        <RepSection title="Locked for later" description="These reps belong to skills whose prerequisites are not stable yet." entries={lockedReps} skills={skills} onDeleteRep={onDeleteRep} onToggleRepActive={onToggleRepActive} onEdit={setDraft} locked />
      </div>

      <Card>
          <CardContent className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">Rep Editor</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">{draft.id ? "Edit rep template" : "Create rep template"}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">A rep template is a reusable drill like “Write 10 hooks” or “Create 3 angles.” The actual products you found or outputs you made belong in the Product Bank, Homemade Ads, or your daily log.</p>

            <div className="mt-4 space-y-4">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Rep name</label>
              <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Description</label>
              <Textarea value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} />
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Primary skill</label>
              <Select value={draft.primarySkillId} onChange={(event) => setDraft((current) => ({ ...current, primarySkillId: event.target.value }))}>
                {unlockedSubskills
                  .sort((left, right) => left.order - right.order)
                  .map((skill) => (
                    <option key={skill.id} value={skill.id}>
                      {skill.name}
                    </option>
                  ))}
              </Select>
              <p className="text-xs leading-5 text-[var(--ink-soft)]">Only unlocked skills can receive new rep templates.</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Secondary skills</label>
              <Input
                placeholder="Voice of market, hook writing"
                value={draft.secondarySkillIds.map((skillId) => skillName(skills, skillId)).join(", ")}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    secondarySkillIds: event.target.value
                      .split(",")
                      .map((label) => skills.find((skill) => skill.name.toLowerCase() === label.trim().toLowerCase())?.id)
                      .filter((skillId): skillId is string => Boolean(skillId)),
                  }))
                }
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Difficulty</label>
                <Select value={draft.difficulty} onChange={(event) => setDraft((current) => ({ ...current, difficulty: event.target.value as Rep["difficulty"] }))}>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Duration</label>
                <Input min={5} type="number" value={draft.estimatedDuration} onChange={(event) => setDraft((current) => ({ ...current, estimatedDuration: Number(event.target.value) || 0 }))} />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Stamina fit</label>
                <Select value={draft.staminaFit} onChange={(event) => setDraft((current) => ({ ...current, staminaFit: event.target.value as Rep["staminaFit"] }))}>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </Select>
              </div>
              <label className="mt-7 flex items-center gap-2 rounded-[14px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] px-3 py-2 text-sm text-[var(--ink)]">
                <input checked={draft.supportsHomemadeAds} type="checkbox" onChange={(event) => setDraft((current) => ({ ...current, supportsHomemadeAds: event.target.checked }))} />
                Homemade Ads
              </label>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">When to use</label>
              <Textarea value={draft.whenToUse} onChange={(event) => setDraft((current) => ({ ...current, whenToUse: event.target.value }))} />
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 rounded-[14px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] px-3 py-2 text-sm text-[var(--ink)]">
                <input checked={draft.active} type="checkbox" onChange={(event) => setDraft((current) => ({ ...current, active: event.target.checked }))} />
                Active
              </label>
              <Button variant="secondary" onClick={() => setDraft(emptyRepDraft(fallbackSkillId))}>
                Clear
              </Button>
              <Button onClick={handleSubmit}>{draft.id ? "Update rep" : "Save rep"}</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RepSection({
  title,
  description,
  entries,
  skills,
  onDeleteRep,
  onToggleRepActive,
  onEdit,
  locked = false,
}: {
  title: string;
  description: string;
  entries: Array<{
    rep: Rep;
    status: string;
    node?: ReturnType<typeof summarizeSkillNodes>[number];
  }>;
  skills: MarketingSkill[];
  onDeleteRep: (repId: string) => void;
  onToggleRepActive: (repId: string) => void;
  onEdit: (draft: RepDraft) => void;
  locked?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">{title}</p>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{description}</p>
          </div>
          <Badge>{entries.length}</Badge>
        </div>

        <div className="mt-4 grid gap-4">
          {entries.length > 0 ? (
            entries.map(({ rep, status, node }) => (
              <article
                key={rep.id}
                className={
                  locked
                    ? "rounded-[20px] border-[3px] border-[rgba(67,81,72,0.22)] bg-[rgba(171,179,151,0.28)] p-4 opacity-80"
                    : "rounded-[20px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] p-4"
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      {locked ? (
                        <Badge className="border-transparent bg-[rgba(67,81,72,0.14)] text-[var(--ink-soft)]">
                          <LockKeyhole className="mr-1 h-3.5 w-3.5" />
                          Locked
                        </Badge>
                      ) : null}
                      <Badge>{skillName(skills, rep.primarySkillId)}</Badge>
                      <Badge>{status}</Badge>
                      <Badge>{rep.estimatedDuration} min</Badge>
                      <Badge>{rep.staminaFit}</Badge>
                      {!rep.active ? <Badge>Inactive</Badge> : null}
                    </div>
                    <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">{rep.name}</h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        onEdit({
                          id: rep.id,
                          name: rep.name,
                          description: rep.description,
                          primarySkillId: rep.primarySkillId,
                          secondarySkillIds: rep.secondarySkillIds,
                          difficulty: rep.difficulty,
                          estimatedDuration: rep.estimatedDuration,
                          staminaFit: rep.staminaFit,
                          supportsHomemadeAds: rep.supportsHomemadeAds,
                          whenToUse: rep.whenToUse,
                          active: rep.active,
                        })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onToggleRepActive(rep.id)}>
                      {rep.active ? "Deactivate" : "Activate"}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => onDeleteRep(rep.id)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">{rep.description}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{rep.whenToUse}</p>

                {node?.prerequisites.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {node.prerequisites.map((skill) => (
                      <Badge key={skill.id}>{skill.name}</Badge>
                    ))}
                  </div>
                ) : null}
              </article>
            ))
          ) : (
            <p className="text-sm leading-6 text-[var(--ink-muted)]">No reps in this section.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function MetricChip({ label, value, dull = false }: { label: string; value: string; dull?: boolean }) {
  return (
    <div
      className={
        dull
          ? "rounded-[16px] border-[3px] border-[rgba(67,81,72,0.22)] bg-[rgba(171,179,151,0.28)] px-4 py-3 opacity-80"
          : "rounded-[16px] border-[3px] border-[var(--line-strong)] bg-[rgba(239,249,215,0.92)] px-4 py-3"
      }
    >
      <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">{label}</p>
      <p className="mt-1 text-lg text-[var(--ink)]">{value}</p>
    </div>
  );
}
