# Firestarter

Firestarter is a dead-simple, local-first training dashboard for daily founder-level marketing practice. It is designed to be the first thing you open every morning: shortlist a product, pick a deliberate rep, clear a compact checklist, and log the work.

## Stack

- Next.js 16
- TypeScript
- Tailwind CSS 4
- Local-first browser storage
- Shadcn-style component structure in `src/components/ui`

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the app:

```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000)

## Available scripts

```bash
npm run dev
npm run lint
npm run build
npm run start
```

## What is included

- Morning training dashboard with intention, warm-up, checklist, product shortlist, rep selection, Homemade Ads lane, and daily log
- Skill graph showing core marketing skills, neglected areas, and rep coverage
- Product Bank with starter products, emotional richness metrics, favorites, archive state, and editing
- Reps Library with primary/secondary skills, stamina fit, and Homemade Ads relevance
- Homemade Ads pipeline for ideas, drafts, production, posted work, and links
- Diagnostics view with weekly review, streaks, shipped count, least/most trained skills, and log history
- Focus Mode for a stripped-down morning practice view
- Export / import JSON backup for local data portability

## Data model

All app data is stored in the browser under a single local storage key. On first load, Firestarter seeds:

- starter product bank
- starter reps library
- marketing skill graph
- warm-up library
- Homemade Ads examples
- default checklist
- curated identity lines

No auth, backend, or external database is required.

## Notes

- The app is desktop-first but mobile-friendly.
- Daily streaks count days where a deliberate rep was logged.
- Each new day gets a fresh shortlist from the active product bank, and you can regenerate it at any time.
