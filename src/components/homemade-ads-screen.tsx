"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { HomemadeAd, Product } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface HomemadeAdsScreenProps {
  ads: HomemadeAd[];
  products: Product[];
  onUpsertAd: (ad: Omit<HomemadeAd, "createdAt" | "updatedAt">) => void;
  onDeleteAd: (adId: string) => void;
}

type AdDraft = Omit<HomemadeAd, "createdAt" | "updatedAt">;

function emptyAdDraft(): AdDraft {
  return {
    id: "",
    title: "",
    productId: "",
    productLabel: "",
    emotionalAngle: "",
    coreInsight: "",
    hook: "",
    concept: "",
    script: "",
    productionMode: "homemade",
    status: "idea",
    postedInstagramUrl: "",
    postedTwitterUrl: "",
    notes: "",
  };
}

export function HomemadeAdsScreen({ ads, products, onUpsertAd, onDeleteAd }: HomemadeAdsScreenProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [draft, setDraft] = useState<AdDraft>(emptyAdDraft());
  const deferredQuery = useDeferredValue(query);

  const filteredAds = useMemo(() => {
    const searchTerm = deferredQuery.trim().toLowerCase();

    return ads.filter((ad) => {
      const matchesSearch =
        searchTerm.length === 0 ||
        [ad.title, ad.emotionalAngle, ad.coreInsight, ad.hook, ad.productLabel, ad.notes].some((value) => value?.toLowerCase().includes(searchTerm));
      const matchesStatus = statusFilter === "all" || ad.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [ads, deferredQuery, statusFilter]);

  function handleSubmit() {
    if (!draft.title.trim()) {
      return;
    }

    const product = products.find((entry) => entry.id === draft.productId);

    onUpsertAd({
      ...draft,
      title: draft.title.trim(),
      emotionalAngle: draft.emotionalAngle.trim(),
      coreInsight: draft.coreInsight.trim(),
      hook: draft.hook.trim(),
      concept: draft.concept.trim(),
      script: draft.script.trim(),
      notes: draft.notes.trim(),
      productId: draft.productId || undefined,
      productLabel: product ? `${product.productName} · ${product.brand}` : draft.productLabel?.trim() || undefined,
      postedInstagramUrl: draft.postedInstagramUrl?.trim() || undefined,
      postedTwitterUrl: draft.postedTwitterUrl?.trim() || undefined,
    });

    setDraft(emptyAdDraft());
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
      <Card>
        <CardHeader>
          <CardTitle>Homemade Ads pipeline</CardTitle>
          <CardDescription>Track ideas, drafts, production, and posted work in one place.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Title</label>
            <Input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Product</label>
              <Select
                value={draft.productId ?? ""}
                onChange={(event) => {
                  const product = products.find((entry) => entry.id === event.target.value);
                  setDraft((current) => ({
                    ...current,
                    productId: event.target.value,
                    productLabel: product ? `${product.productName} · ${product.brand}` : "",
                    emotionalAngle: current.emotionalAngle || product?.emotionalAngle || "",
                  }));
                }}
              >
                <option value="">No linked product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.productName} · {product.brand}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Status</label>
              <Select value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as HomemadeAd["status"] }))}>
                <option value="idea">Idea</option>
                <option value="draft">Draft</option>
                <option value="producing">Producing</option>
                <option value="posted">Posted</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Emotional angle</label>
            <Input value={draft.emotionalAngle} onChange={(event) => setDraft((current) => ({ ...current, emotionalAngle: event.target.value }))} />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Core insight</label>
            <Textarea value={draft.coreInsight} onChange={(event) => setDraft((current) => ({ ...current, coreInsight: event.target.value }))} />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Hook</label>
            <Textarea value={draft.hook} onChange={(event) => setDraft((current) => ({ ...current, hook: event.target.value }))} />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Concept</label>
            <Textarea value={draft.concept} onChange={(event) => setDraft((current) => ({ ...current, concept: event.target.value }))} />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Script</label>
            <Textarea value={draft.script} onChange={(event) => setDraft((current) => ({ ...current, script: event.target.value }))} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Production mode</label>
              <Select
                value={draft.productionMode}
                onChange={(event) => setDraft((current) => ({ ...current, productionMode: event.target.value as HomemadeAd["productionMode"] }))}
              >
                <option value="homemade">Homemade</option>
                <option value="ai-video">AI video</option>
                <option value="mixed">Mixed</option>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Instagram URL</label>
              <Input value={draft.postedInstagramUrl ?? ""} onChange={(event) => setDraft((current) => ({ ...current, postedInstagramUrl: event.target.value }))} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Twitter / X URL</label>
            <Input value={draft.postedTwitterUrl ?? ""} onChange={(event) => setDraft((current) => ({ ...current, postedTwitterUrl: event.target.value }))} />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Notes</label>
            <Textarea value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setDraft(emptyAdDraft())}>
              Clear
            </Button>
            <Button onClick={handleSubmit}>{draft.id ? "Update ad" : "Save ad"}</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline view</CardTitle>
            <CardDescription>Look up concepts by title, insight, or stage in the lane.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input placeholder="Search ads" value={query} onChange={(event) => setQuery(event.target.value)} />
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="idea">Idea</option>
              <option value="draft">Draft</option>
              <option value="producing">Producing</option>
              <option value="posted">Posted</option>
            </Select>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          {filteredAds.map((ad) => (
            <Card key={ad.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <Badge>{ad.status}</Badge>
                      <Badge>{ad.productionMode}</Badge>
                      {ad.productLabel ? <Badge>{ad.productLabel}</Badge> : null}
                    </div>
                    <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">{ad.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{ad.emotionalAngle}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setDraft({ ...ad, productId: ad.productId ?? "", productLabel: ad.productLabel ?? "", postedInstagramUrl: ad.postedInstagramUrl ?? "", postedTwitterUrl: ad.postedTwitterUrl ?? "" })}>
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => onDeleteAd(ad.id)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-[var(--ink-muted)]">{ad.coreInsight}</p>
                {ad.hook ? <p className="mt-3 text-sm leading-6 text-[var(--ink)]">{ad.hook}</p> : null}
                {ad.notes ? <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{ad.notes}</p> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
