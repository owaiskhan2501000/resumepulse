"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQS, FAST_FIXES } from "@/lib/content";

const BREAKDOWN = [
  {
    id: "keywords",
    label: "Keywords",
    weight: 50,
    bar: "bg-brand-600",
    body: "We pull the meaningful skills, tools and phrases out of the job description, ignore filler words, and check how many appear in your resume (matching word variants like 'manage' and 'managing'). High-impact terms count more than generic ones.",
  },
  {
    id: "impact",
    label: "Impact",
    weight: 25,
    bar: "bg-emerald-500",
    body: "We look at your bullet points: how many start with a strong action verb, how many contain a number, %, or $ amount, and how many lean on weak phrases like 'responsible for' or 'helped with'.",
  },
  {
    id: "structure",
    label: "Structure",
    weight: 25,
    bar: "bg-amber-500",
    body: "We check for standard sections (Experience, Education, Skills), contact details such as email, phone and LinkedIn, and a sensible length of about 400 to 850 words so a parser can read it cleanly.",
  },
];

function Accordion({ items, idPrefix }: { items: { q: string; a: string }[]; idPrefix: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {items.map((it, idx) => {
        const isOpen = open === idx;
        return (
          <div key={it.q}>
            <h3>
              <button
                type="button"
                id={`${idPrefix}-btn-${idx}`}
                aria-expanded={isOpen}
                aria-controls={`${idPrefix}-panel-${idx}`}
                onClick={() => setOpen(isOpen ? null : idx)}
                className="btn-focus flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-slate-900 hover:bg-slate-50"
              >
                {it.q}
                <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden />
              </button>
            </h3>
            <div
              id={`${idPrefix}-panel-${idx}`}
              role="region"
              aria-labelledby={`${idPrefix}-btn-${idx}`}
              hidden={!isOpen}
              className="px-5 pb-5 text-sm leading-relaxed text-slate-600"
            >
              {it.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function SeoSections() {
  return (
    <div id="learn-more" className="mx-auto mt-20 max-w-4xl space-y-16 border-t border-slate-200 pt-14">
      {/* a) Score breakdown */}
      <section id="how-it-works" aria-labelledby="how-it-works-title">
        <h2 id="how-it-works-title" className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          How ResumePulse Calculates Your ATS Score
        </h2>
        <p className="mt-3 text-slate-600">
          Your overall score out of 100 is a transparent weighted blend of three parts. There is no hidden AI and no black
          box: every point comes from something we can show you in your results.
        </p>

        <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full bg-slate-200" role="img" aria-label="Score weights: 50% keywords, 25% impact, 25% structure">
          {BREAKDOWN.map((b) => (
            <div key={b.id} className={b.bar} style={{ width: `${b.weight}%` }} />
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {BREAKDOWN.map((b) => (
            <article key={b.id} className="panel p-5">
              <p className="text-3xl font-extrabold tabular-nums text-slate-900">{b.weight}%</p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">{b.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{b.body}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-500">
          Score bands: 80+ Interview Ready, 60 to 79 Almost There, 40 to 59 Needs Surgery, below 40 ATS Ghosted.
        </p>
      </section>

      {/* b) Fast fixes */}
      <section id="fast-fixes" aria-labelledby="fast-fixes-title">
        <h2 id="fast-fixes-title" className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          5 Fast Fixes That Actually Beat ATS Filters in 2026
        </h2>
        <p className="mt-3 text-slate-600">
          You do not need a rewrite. These five changes fix the problems we see most often, and each takes minutes.
        </p>
        <ol className="mt-6 space-y-3">
          {FAST_FIXES.map((f, idx) => (
            <li key={f.title} className="panel flex gap-4 p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {idx + 1}
              </span>
              <div>
                <h3 className="text-base font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* c) FAQ */}
      <section id="faq" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-6">
          <Accordion items={FAQS} idPrefix="faq" />
        </div>
      </section>
    </div>
  );
}
