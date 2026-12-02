# ResumePulse

**Privacy-first ATS resume matcher and brutal roaster.** Paste a resume and a job description and get a keyword match, an impact audit and a structure check in seconds.

Everything runs **100% in your browser**. There is no backend, no database, no API keys and no AI calls. Your resume never leaves your device.

## Quick start

Requires Node.js 18.17 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

## Deploy to Vercel

Push the folder to a Git repo and import it in Vercel. The framework preset is detected automatically, so no environment variables or settings are needed. Alternatively run `npx vercel` from this folder.

## How scoring works (`src/lib/atsEngine.ts`)

The engine is deterministic: the same input always gives the same score. There is no randomness and no network access.

| Component | Weight | What it measures |
|---|---|---|
| Keyword Match | 50% | Top 15-25 stopword-filtered terms and two-word phrases from the JD, weighted by frequency and technical relevance, matched against the resume with light stemming and aliases (JS = JavaScript, k8s = Kubernetes) |
| Impact & Quantification | 25% | Share of bullets that start with a strong action verb, share containing metrics (numbers, %, $, multipliers), and a penalty for weak phrases such as "responsible for", "helped with", "worked on", "duties included", "assisted" |
| Structure & Formatting | 25% | Word count (ideal 400-850), Experience / Education / Skills / Summary-or-Projects sections, and email, LinkedIn and GitHub/portfolio links |

Verdicts: 80+ Interview Ready, 60-79 Almost There, 40-59 Needs Surgery, below 40 ATS Ghosted.

## PDF handling

`pdfjs-dist` is imported dynamically inside a client-only function (`src/lib/pdf.ts`), so it never runs during server rendering. The worker is served from `public/pdf.worker.min.js`, copied from `pdfjs-dist@3.11.174`. If that file is missing it falls back to the pinned jsDelivr CDN copy. Scanned or image-only PDFs trigger a warning, because ATS software cannot read them either.

If you change the `pdfjs-dist` version, re-copy the worker:

```bash
cp node_modules/pdfjs-dist/build/pdf.worker.min.js public/pdf.worker.min.js
```

## V2: viral, SEO and monetization upgrades

**Before launch, edit `src/lib/monetization.ts`** (or set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_SUPPORT_URL`, see `.env.example`):

- `SITE_CONFIG`: `siteUrl` drives canonical, OpenGraph, JSON-LD, share links and the PNG watermark; `supportUrl` powers the "Support Free Tool" links; `contactEmail` appears on the Privacy and Terms pages.
- `RECOMMENDED_TOOLS`: three resource cards shown under Actionable Fixes. Replace each `url` placeholder with your real product or affiliate link. Affiliate links get `rel="sponsored"` automatically when `sponsored: true`.

What was added:

| Feature | Where |
|---|---|
| 1200x630 PNG score card (pure `<canvas>`, no fonts or CORS), Share on X / LinkedIn | `src/components/ShareCard.tsx`, used inside the Score Hero in `Results.tsx` |
| Central monetization config | `src/lib/monetization.ts` |
| Recommended Resources strip with disclosure | bottom of the fixes section in `Results.tsx` |
| Score breakdown, 5 Fast Fixes, FAQ accordion | `src/components/SeoSections.tsx` (copy in `src/lib/content.ts`) |
| JSON-LD `WebApplication` + `FAQPage`, OpenGraph, Twitter, canonical | `src/app/layout.tsx` |
| Privacy and Terms pages | `src/app/privacy/page.tsx`, `src/app/terms/page.tsx` |

Notes:

- The share text contains only the score and verdict, never resume text. LinkedIn ignores pre-filled text in share URLs, so the caption is copied to the clipboard when you click Share on LinkedIn.
- The FAQ JSON-LD and the visible FAQ are generated from the same `FAQS` array, so they cannot drift apart.
- Optional: add a 1200x630 `public/og.png` and reference it under `openGraph.images` / `twitter.images` in `layout.tsx` for a rich link preview.
- Review the Privacy and Terms text with your own details before applying to AdSense or affiliate programs.

## Project layout

```
src/app/            layout, page (state + workspace), global styles
src/components/     ResumeInput, JdInput, ScoreGauge, Results, ShareCard, SeoSections, SiteFooter, LegalPage
src/lib/atsEngine.ts   keyword / impact / structure analysis (pure functions)
src/lib/feedback.ts    Recruiter vs Roast copy, verdicts, priorities
src/lib/pdf.ts         client-side PDF text extraction
src/lib/sample.ts      sample resume + job description
src/lib/monetization.ts  site config + recommended resources (edit before launch)
src/lib/content.ts       FAQ and fast-fix copy (also feeds JSON-LD)
public/pdf.worker.min.js
```

## Stack

Next.js 14.2 (App Router), React 18, TypeScript 5, Tailwind CSS 3, Lucide React, pdfjs-dist 3.11.

## Known limits

- Matching is lexical. It does not understand synonyms beyond the built-in alias list.
- Heavily multi-column PDFs can extract in a scrambled order. Pasting the text is the most reliable input.
- Only `.txt` and `.pdf` uploads are supported (no `.docx`).
