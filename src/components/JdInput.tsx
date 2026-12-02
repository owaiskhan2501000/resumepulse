"use client";

import { Briefcase, Trash2 } from "lucide-react";
import { countWords } from "@/lib/atsEngine";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

export default function JdInput({ value, onChange }: Props) {
  const words = countWords(value);
  return (
    <section id="jd-panel" aria-labelledby="jd-title" className="panel flex flex-col p-4 sm:p-5">
      <header className="mb-3">
        <h2 id="jd-title" className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Briefcase className="h-4 w-4 text-emerald-600" aria-hidden />
          Target Job Description
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">Paste the full job posting you are applying to.</p>
      </header>

      <label htmlFor="jd-text" className="sr-only">
        Job description text
      </label>
      <textarea
        id="jd-text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the job description here…"
        spellCheck={false}
        className="h-72 w-full resize-y rounded-lg border border-slate-300 bg-white p-3 font-mono text-[13px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:h-96"
      />

      <footer className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span id="jd-count" className="tabular-nums">
          {words.toLocaleString()} words · {value.length.toLocaleString()} characters
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="btn-focus inline-flex items-center gap-1 rounded text-slate-500 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Clear
          </button>
        )}
      </footer>
    </section>
  );
}
