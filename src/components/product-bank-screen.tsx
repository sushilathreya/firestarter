"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Archive, ArchiveRestore, Pencil, Star, Trash2 } from "lucide-react";
import type { HomemadeAd, Product } from "@/lib/types";
import { uniqueValues } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface ProductBankScreenProps {
  products: Product[];
  homemadeAds: HomemadeAd[];
  onUpsertProduct: (product: Omit<Product, "createdAt" | "updatedAt">) => void;
  onDeleteProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onTogglePriority: (productId: string) => void;
  onToggleArchived: (productId: string) => void;
  onRegenerateShortlist: () => void;
}

type ProductDraft = Omit<Product, "createdAt" | "updatedAt">;

function emptyProductDraft(): ProductDraft {
  return {
    id: "",
    category: "",
    productName: "",
    brand: "",
    whyPeopleWantIt: "",
    emotionalAngle: "",
    storyHook: "",
    tags: [],
    favorite: false,
    priority: false,
    state: "active",
    loveScore: 3,
    ownedAndUsed: false,
    adPotential: 3,
    visualPotential: 3,
    emotionalRichness: 3,
  };
}

export function ProductBankScreen({
  products,
  homemadeAds,
  onUpsertProduct,
  onDeleteProduct,
  onToggleFavorite,
  onTogglePriority,
  onToggleArchived,
  onRegenerateShortlist,
}: ProductBankScreenProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [emotionFilter, setEmotionFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("");
  const [draft, setDraft] = useState<ProductDraft>(emptyProductDraft());

  const deferredSearch = useDeferredValue(search);
  const deferredTag = useDeferredValue(tagFilter);

  const categories = uniqueValues(products.map((product) => product.category)).sort();
  const emotions = uniqueValues(products.map((product) => product.emotionalAngle)).sort();
  const tags = uniqueValues(products.flatMap((product) => product.tags)).sort();

  const adCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ad of homemadeAds) {
      if (ad.productId) {
        counts.set(ad.productId, (counts.get(ad.productId) ?? 0) + 1);
      }
    }
    return counts;
  }, [homemadeAds]);

  const filteredProducts = useMemo(() => {
    const searchTerm = deferredSearch.trim().toLowerCase();
    const tagTerm = deferredTag.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        searchTerm.length === 0 ||
        [product.productName, product.brand, product.category, product.whyPeopleWantIt, product.storyHook, product.emotionalAngle]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(searchTerm));

      const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
      const matchesEmotion = emotionFilter === "all" || product.emotionalAngle === emotionFilter;
      const matchesTag = tagTerm.length === 0 || product.tags.some((tag) => tag.toLowerCase().includes(tagTerm));

      return matchesSearch && matchesCategory && matchesEmotion && matchesTag;
    });
  }, [products, deferredSearch, categoryFilter, emotionFilter, deferredTag]);

  function handleSubmit() {
    if (!draft.productName.trim() || !draft.category.trim()) {
      return;
    }

    onUpsertProduct({
      ...draft,
      storyHook: draft.storyHook?.trim() || undefined,
      tags: uniqueValues(draft.tags),
      productName: draft.productName.trim(),
      category: draft.category.trim(),
      brand: draft.brand.trim(),
      whyPeopleWantIt: draft.whyPeopleWantIt.trim(),
      emotionalAngle: draft.emotionalAngle.trim(),
    });

    setDraft(emptyProductDraft());
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
      <Card>
        <CardHeader>
          <CardTitle>Manage products</CardTitle>
          <CardDescription>Bias the bank toward products you love, can actually shoot, and can attach real emotion to.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Category</label>
              <Input value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} />
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Product name</label>
              <Input value={draft.productName} onChange={(event) => setDraft((current) => ({ ...current, productName: event.target.value }))} />
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Brand</label>
              <Input value={draft.brand} onChange={(event) => setDraft((current) => ({ ...current, brand: event.target.value }))} />
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Emotional angle</label>
              <Input value={draft.emotionalAngle} onChange={(event) => setDraft((current) => ({ ...current, emotionalAngle: event.target.value }))} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Why people want it</label>
              <Textarea value={draft.whyPeopleWantIt} onChange={(event) => setDraft((current) => ({ ...current, whyPeopleWantIt: event.target.value }))} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Story hook</label>
              <Textarea value={draft.storyHook ?? ""} onChange={(event) => setDraft((current) => ({ ...current, storyHook: event.target.value }))} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">Tags</label>
              <Input
                placeholder="durability, owned, emotional"
                value={draft.tags.join(", ")}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean),
                  }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <MetricField label="Love" value={draft.loveScore} onChange={(value) => setDraft((current) => ({ ...current, loveScore: value }))} />
            <MetricField label="Ad" value={draft.adPotential} onChange={(value) => setDraft((current) => ({ ...current, adPotential: value }))} />
            <MetricField label="Visual" value={draft.visualPotential} onChange={(value) => setDraft((current) => ({ ...current, visualPotential: value }))} />
            <MetricField label="Emotion" value={draft.emotionalRichness} onChange={(value) => setDraft((current) => ({ ...current, emotionalRichness: value }))} />
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-2 text-sm text-[var(--ink)]">
              <input checked={draft.favorite} type="checkbox" onChange={(event) => setDraft((current) => ({ ...current, favorite: event.target.checked }))} />
              Favorite
            </label>
            <label className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-2 text-sm text-[var(--ink)]">
              <input checked={draft.priority} type="checkbox" onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.checked }))} />
              Priority
            </label>
            <label className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-2 text-sm text-[var(--ink)]">
              <input checked={draft.ownedAndUsed} type="checkbox" onChange={(event) => setDraft((current) => ({ ...current, ownedAndUsed: event.target.checked }))} />
              Owned / used
            </label>
            <Button variant="secondary" onClick={() => setDraft(emptyProductDraft())}>
              Clear
            </Button>
            <Button onClick={handleSubmit}>{draft.id ? "Update product" : "Save product"}</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Product bank</CardTitle>
              <CardDescription>Filter, favorite, archive, and regenerate the shortlist from the products with the strongest emotional charge.</CardDescription>
            </div>
            <Button variant="secondary" onClick={onRegenerateShortlist}>
              Regenerate today&apos;s shortlist
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input placeholder="Search products" value={search} onChange={(event) => setSearch(event.target.value)} />
            <Input placeholder="Filter tags" value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} />
            <Select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
            <Select value={emotionFilter} onChange={(event) => setEmotionFilter(event.target.value)}>
              <option value="all">All emotional angles</option>
              {emotions.map((emotion) => (
                <option key={emotion} value={emotion}>
                  {emotion}
                </option>
              ))}
            </Select>
            {tags.length > 0 ? (
              <div className="md:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {tags.slice(0, 12).map((tag) => (
                    <button key={tag} className="rounded-full border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-1 text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]" onClick={() => setTagFilter(tag)}>
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          {filteredProducts.map((product) => (
            <Card key={product.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{product.category}</Badge>
                      {product.priority ? <Badge className="border-transparent bg-[rgba(100,112,91,0.12)] text-[var(--accent-strong)]">Priority</Badge> : null}
                      {product.favorite ? <Badge className="border-transparent bg-[rgba(23,24,23,0.08)] text-[var(--ink)]">Favorite</Badge> : null}
                      {product.ownedAndUsed ? <Badge>Owned</Badge> : null}
                      {product.state === "archived" ? <Badge>Archived</Badge> : null}
                    </div>
                    <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">{product.productName}</h3>
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">{product.brand}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setDraft({
                          id: product.id,
                          category: product.category,
                          productName: product.productName,
                          brand: product.brand,
                          whyPeopleWantIt: product.whyPeopleWantIt,
                          emotionalAngle: product.emotionalAngle,
                          storyHook: product.storyHook ?? "",
                          tags: product.tags,
                          favorite: product.favorite,
                          priority: product.priority,
                          state: product.state,
                          loveScore: product.loveScore,
                          ownedAndUsed: product.ownedAndUsed,
                          adPotential: product.adPotential,
                          visualPotential: product.visualPotential,
                          emotionalRichness: product.emotionalRichness,
                        })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onToggleFavorite(product.id)}>
                      <Star className={`h-4 w-4 ${product.favorite ? "fill-current" : ""}`} />
                      Favorite
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onTogglePriority(product.id)}>
                      Priority
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onToggleArchived(product.id)}>
                      {product.state === "archived" ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                      {product.state === "archived" ? "Restore" : "Archive"}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => onDeleteProduct(product.id)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-[var(--ink-muted)]">{product.whyPeopleWantIt}</p>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{product.emotionalAngle}</p>
                {product.storyHook ? <p className="mt-3 text-sm italic text-[var(--ink-soft)]">&quot;{product.storyHook}&quot;</p> : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge>Love {product.loveScore}/5</Badge>
                  <Badge>Ad {product.adPotential}/5</Badge>
                  <Badge>Visual {product.visualPotential}/5</Badge>
                  <Badge>Emotion {product.emotionalRichness}/5</Badge>
                  <Badge>{adCounts.get(product.id) ?? 0} ads</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: 1 | 2 | 3 | 4 | 5;
  onChange: (value: 1 | 2 | 3 | 4 | 5) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">{label}</label>
      <Select value={String(value)} onChange={(event) => onChange(Number(event.target.value) as 1 | 2 | 3 | 4 | 5)}>
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="3">3</option>
        <option value="4">4</option>
        <option value="5">5</option>
      </Select>
    </div>
  );
}
