"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Flame,
  ListChecks,
  Target,
  UserCheck,
  XCircle,
} from "lucide-react";
import type { AnalysisResult } from "@/lib/atsEngine";
import { IDEAL_WORDS } from "@/lib/atsEngine";
import { buildCards, buildPriorities, buildSummaryLine, getVerdict, type Mode, type Severity } from "@/lib/feedback";
import { RECOMMENDED_TOOLS } from "@/lib/monetization";
import ScoreGauge from "./ScoreGauge";
import ShareCard from "./ShareCard";

interface Props {
  result: AnalysisResult;
  mode: Mode;
  onModeChange: (m: Mode) => void;
}

const SEV_STYLES: Record<Severity, { bar: string; chip: string; text: string }> = {
  good: { bar: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700 border-emerald-200", text: "text-emerald-700" },
  warn: { bar: "bg-amber-500", chip: "bg-amber-50 text-amber-800 border-amber-200", text: "text-amber-700" },
  bad: { bar: "bg-red-500", chip: "bg-red-50 text-red-700 border-red-200", text: "text-red-700" },
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

export default function Results({ result, mode, onModeChange }: Props) {
  const roast = mode === "roast";
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const verdict = getVerdict(result.overall);
  const cards = useMemo(() => buildCards(result, mode), [result, mode]);
  const summary = buildSummaryLine(result, mode);
  const priorities = useMemo(() => buildPriorities(result, mode), [result, mode]);

  const { keyword: k, impact: i, structure: s } = result;
  const missingHigh = k.missing.filter((m) => m.highImpact);
  const missingOther = k.missing.filter((m) => !m.highImpact);

  async function copyMissing() {
    const text = k.missing.map((m) => m.keyword).join(", ");
    const ok = await copyText(text);
    setCopied(ok);
    setCopyFailed(!ok);
    window.setTimeout(() => {
      setCopied(false);
      setCopyFailed(false);
    }, 2200);
  }

  // Build the checklist of concrete fixes from the actual audit findings.
  interface Fix {
    id: string;
    title: string;
    detail?: string;
    examples?: { pre: string; weak: string; post: string }[];
    after?: string[];
  }
  const fixes: Fix[] = [];

  const weakGroups = new Map<string, Fix>();
  for (const f of i.weakFindings) {
    const total = i.weakBreakdown.find((w) => w.label === f.label)?.count ?? 1;
    let g = weakGroups.get(f.label);
    if (!g) {
      g = {
        id: `weak-${f.label}`,
        title: total > 1 ? `Replace "${f.label}" (found ${total} times)` : `Replace "${f.label}"`,
        examples: [],
        after: f.replacements,
      };
      weakGroups.set(f.label, g);
    }
    if ((g.examples?.length ?? 0) < 2) g.examples?.push({ pre: f.contextBefore, weak: f.matchedText, post: f.contextAfter });
  }
  fixes.push(...weakGroups.values());

  if (missingHigh.length > 0) {
    fixes.push({
      id: "kw-high",
      title: `Add high-impact keywords: ${missingHigh.slice(0, 6).map((m) => m.keyword).join(", ")}`,
      detail: "Use them in your Skills section and in bullets where they truthfully apply. Only add skills you really have.",
    });
  }
  if (i.bulletCount > 0 && i.metricPct < 50) {
    const ex = i.bulletsWithoutMetric[0];
    fixes.push({
      id: "metrics",
      title: `Quantify more bullets (${i.metricBulletCount} of ${i.bulletCount} have numbers; aim for at least half)`,
      detail: ex
        ? `Example without a metric: "${truncate(ex, 110)}". Add a %, $ amount, user count, team size, or time saved.`
        : "Add a %, $ amount, user count, team size, or time saved.",
    });
  }
  const weakVerbBullet = i.bulletsWithoutStrongVerb.find((b) => b.firstWord && b.firstWord !== "(none)");
  if (i.bulletCount > 0 && i.strongStartPct < 70 && weakVerbBullet) {
    fixes.push({
      id: "verbs",
      title: `Start more bullets with strong action verbs (${i.strongStartCount} of ${i.bulletCount} do)`,
      detail: `Example: "${truncate(weakVerbBullet.text, 90)}" currently starts with "${weakVerbBullet.firstWord}". Try Led, Built, Shipped, Reduced, Automated.`,
    });
  }
  for (const sec of s.sections) {
    if (!sec.found) fixes.push({ id: `sec-${sec.key}`, title: `Add a clear "${sec.label}" section heading` });
    else if (sec.viaHeading === false)
      fixes.push({ id: `sec-h-${sec.key}`, title: `Give "${sec.label}" an explicit heading`, detail: "We inferred this from your content. ATS parsers rely on standard headings." });
  }
  for (const c of s.contact) {
    if (!c.found) fixes.push({ id: `contact-${c.key}`, title: `Add ${c.label.toLowerCase()} to your header` });
  }
  if (s.wordCountStatus === "short") {
    fixes.push({
      id: "wc",
      title: `Expand your resume (${s.wordCount} words; ideal ${IDEAL_WORDS.min}-${IDEAL_WORDS.max})`,
      detail: "Add detail on achievements, tools used, and scope of your work.",
    });
  } else if (s.wordCountStatus === "long") {
    fixes.push({
      id: "wc",
      title: `Trim your resume (${s.wordCount} words; ideal ${IDEAL_WORDS.min}-${IDEAL_WORDS.max})`,
      detail: "Cut older or irrelevant roles and shorten bullets to one or two lines.",
    });
  }

  const doneCount = fixes.filter((f) => checked[f.id]).length;

  return (
    <section id="results" aria-labelledby="results-title" className="animate-fadeUp scroll-mt-6">
      <h2 id="results-title" className="sr-only">
        Analysis results
      </h2>

      {/* ------------------------------ Score hero ----------------------------- */}
      <div className="panel overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[auto,1fr] md:items-center">
          <div className="flex justify-center">
            <ScoreGauge score={result.overall} color={verdict.color} label={verdict.label} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span
                id="verdict-label"
                className="inline-flex items-center rounded-full border px-3 py-1 text-sm font-bold"
                style={{ color: verdict.color, borderColor: verdict.color, backgroundColor: `${verdict.color}12` }}
              >
                {verdict.label}
              </span>
              {/* Result-side mode switch so tone can be flipped without re-running */}
              <div role="group" aria-label="Feedback tone" className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onModeChange("recruiter")}
                  aria-pressed={!roast}
                  className={`btn-focus rounded-md px-2.5 py-1 transition ${!roast ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Recruiter
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange("roast")}
                  aria-pressed={roast}
                  className={`btn-focus rounded-md px-2.5 py-1 transition ${roast ? "bg-white text-red-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Roast
                </button>
              </div>
            </div>

            <p id="verdict-summary" className="mt-3 text-lg font-medium leading-snug text-slate-800">
              {summary}
            </p>

            <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Keywords", value: k.score, weight: "50%" },
                { label: "Impact", value: i.score, weight: "25%" },
                { label: "Structure", value: s.score, weight: "25%" },
              ].map((x) => (
                <div key={x.label} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {x.label} <span className="font-normal normal-case text-slate-400">({x.weight})</span>
                  </dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{x.value}</dd>
                </div>
              ))}
            </dl>

            {priorities.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Fix first</h3>
                <ol className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {priorities.map((p, idx) => (
                    <li key={p} className="flex gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <ShareCard
              data={{
                score: result.overall,
                verdict,
                mode,
                oneLiner: summary,
                keyword: k.score,
                impact: i.score,
                structure: s.score,
              }}
            />
          </div>
        </div>
      </div>

      {/* --------------------------- Feedback cards --------------------------- */}
      <div id="feedback-cards" className="mt-6 grid gap-4 md:grid-cols-3">
        {cards.map((c) => {
          const st = SEV_STYLES[c.severity];
          return (
            <article key={c.id} className="panel flex flex-col p-5" data-card={c.id}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{c.title}</h3>
                <span className={`rounded-full border px-2 py-0.5 text-xs font-bold tabular-nums ${st.chip}`}>{c.score}</span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${st.bar} transition-all duration-700`} style={{ width: `${c.score}%` }} />
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-base font-semibold text-slate-900">
                {roast ? <Flame className={`h-4 w-4 shrink-0 ${st.text}`} aria-hidden /> : <UserCheck className={`h-4 w-4 shrink-0 ${st.text}`} aria-hidden />}
                {c.headline}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.body}</p>
              <p className="mt-auto pt-4 text-xs font-medium uppercase tracking-wide text-slate-400">{c.stat}</p>
            </article>
          );
        })}
      </div>

      {/* ------------------------------ Keywords ------------------------------ */}
      <div id="keywords-section" className="panel mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Target className="h-4 w-4 text-brand-600" aria-hidden />
              Keyword Analysis
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              {k.keywords.length === 0
                ? "No keywords could be extracted. Paste a longer job description."
                : `${k.matched.length} of ${k.keywords.length} job-description keywords found in your resume.`}
            </p>
          </div>
          {k.missing.length > 0 && (
            <button
              id="copy-missing-btn"
              type="button"
              onClick={copyMissing}
              className={`btn-focus inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
                copied
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : copyFailed
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? "Copied!" : copyFailed ? "Copy failed" : "Copy Missing Keywords"}
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Matched Keywords ({k.matched.length})
            </h4>
            <ul id="matched-keywords" className="flex flex-wrap gap-2">
              {k.matched.length === 0 && <li className="text-sm text-slate-500">None matched yet.</li>}
              {k.matched.map((m) => (
                <li key={m.stem} className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-sm font-medium text-emerald-800">
                  {m.keyword}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-700">
              <XCircle className="h-3.5 w-3.5" aria-hidden /> Missing High-Impact Keywords ({missingHigh.length})
            </h4>
            <ul id="missing-keywords" className="flex flex-wrap gap-2">
              {missingHigh.length === 0 && <li className="text-sm text-slate-500">No high-impact keywords missing.</li>}
              {missingHigh.map((m) => (
                <li key={m.stem} className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-sm font-medium text-red-800">
                  {m.keyword}
                </li>
              ))}
            </ul>
            {missingOther.length > 0 && (
              <>
                <h4 className="mb-2 mt-4 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Also Missing ({missingOther.length})
                </h4>
                <ul id="missing-other-keywords" className="flex flex-wrap gap-2">
                  {missingOther.map((m) => (
                    <li key={m.stem} className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-sm font-medium text-amber-900">
                      {m.keyword}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------ Fix list ------------------------------ */}
      <div id="fixes-section" className="panel mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ListChecks className="h-4 w-4 text-brand-600" aria-hidden />
            Actionable Fixes
          </h3>
          {fixes.length > 0 && (
            <span className="text-sm tabular-nums text-slate-500">
              {doneCount} of {fixes.length} done
            </span>
          )}
        </div>

        {fixes.length === 0 ? (
          <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {roast
              ? "I found nothing to complain about, which is deeply annoying. Go apply."
              : "No major fixes found. Your resume is in great shape for this role."}
          </p>
        ) : (
          <ul id="fix-list" className="mt-4 divide-y divide-slate-100">
            {fixes.map((f) => {
              const done = !!checked[f.id];
              return (
                <li key={f.id} className="py-3">
                  <label className="flex cursor-pointer gap-3">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={done}
                      onChange={() => setChecked((p) => ({ ...p, [f.id]: !p[f.id] }))}
                    />
                    <span className="mt-0.5 shrink-0 text-slate-300 peer-checked:text-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 rounded-full">
                      {done ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : <Circle className="h-5 w-5" aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm font-semibold ${done ? "text-slate-400 line-through" : "text-slate-900"}`}>{f.title}</span>
                      {f.detail && <span className="mt-1 block text-sm text-slate-600">{f.detail}</span>}
                      {f.examples && (
                        <span className="mt-2 block space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[13px] leading-relaxed">
                          {f.examples.map((ex, n) => (
                            <span key={n} className="block text-slate-600">
                              <span className="mr-1.5 text-[10px] font-bold uppercase tracking-wider text-red-600">Found</span>
                              {ex.pre}
                              <mark className="rounded bg-red-100 px-0.5 font-semibold text-red-800">{ex.weak}</mark>
                              {ex.post}
                            </span>
                          ))}
                          <span className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="mr-0.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                              Try <ArrowRight className="h-3 w-3" aria-hidden />
                            </span>
                            {f.after?.map((r) => (
                              <span key={r} className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                                {r}
                              </span>
                            ))}
                          </span>
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ------------------------ Recommended resources ------------------------ */}
      <aside id="recommended-resources" aria-labelledby="resources-title" className="mt-6 rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 id="resources-title" className="text-base font-semibold text-slate-900">
              Next Step: Fix Your Resume Faster
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">Optional tools that pair well with the fixes above.</p>
          </div>
          <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recommended Resources
          </span>
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {RECOMMENDED_TOOLS.map((t) => (
            <li key={t.id} className="flex flex-col rounded-lg border border-slate-200 bg-white p-4" data-resource={t.id}>
              <span className="w-fit rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">{t.badge}</span>
              <h4 className="mt-2 text-sm font-semibold text-slate-900">{t.title}</h4>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.tagline}</p>
              <a
                href={t.url}
                target="_blank"
                rel={t.sponsored ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                className="btn-focus mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-sm font-semibold text-brand-700 hover:text-brand-900"
              >
                {t.ctaLabel} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-500">
          Disclosure: some links may be affiliate links. We may earn a commission at no extra cost to you, which helps keep
          ResumePulse free. Your resume is never shared with these services.
        </p>
      </aside>

      {/* ------------------------- Audit detail strip ------------------------- */}
      <div id="audit-details" className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-slate-900">Impact audit</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex justify-between"><span>Bullets detected</span><span className="font-semibold tabular-nums text-slate-900">{i.bulletCount}</span></li>
            <li className="flex justify-between"><span>Start with a strong action verb</span><span className="font-semibold tabular-nums text-slate-900">{i.strongStartCount} ({i.strongStartPct}%)</span></li>
            <li className="flex justify-between"><span>Contain a metric (number, %, $, x)</span><span className="font-semibold tabular-nums text-slate-900">{i.metricBulletCount} ({i.metricPct}%)</span></li>
            <li className="flex justify-between"><span>Weak passive phrases</span><span className={`font-semibold tabular-nums ${i.weakCount ? "text-red-600" : "text-emerald-700"}`}>{i.weakCount}</span></li>
          </ul>
          {i.weakBreakdown.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {i.weakBreakdown.map((w) => (
                <span key={w.label} className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                  {w.label} ×{w.count}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-slate-900">Structure audit</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex justify-between">
              <span>Word count (ideal {IDEAL_WORDS.min}-{IDEAL_WORDS.max})</span>
              <span className={`font-semibold tabular-nums ${s.wordCountStatus === "ideal" ? "text-emerald-700" : "text-amber-700"}`}>{s.wordCount}</span>
            </li>
            {[...s.sections, ...s.contact].map((c) => (
              <li key={c.key} className="flex items-center justify-between">
                <span>{c.label}</span>
                {c.found ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> Found</span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-600"><XCircle className="h-4 w-4" aria-hidden /> Missing</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
