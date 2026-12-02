"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Flame, Heart, Lock, Sparkles, UserCheck, Zap } from "lucide-react";
import ResumeInput from "@/components/ResumeInput";
import JdInput from "@/components/JdInput";
import Results from "@/components/Results";
import SeoSections from "@/components/SeoSections";
import SiteFooter from "@/components/SiteFooter";
import { SITE_CONFIG } from "@/lib/monetization";
import { analyze, type AnalysisResult } from "@/lib/atsEngine";
import { SAMPLE_JD, SAMPLE_RESUME } from "@/lib/sample";
import type { Mode } from "@/lib/feedback";

export default function Home() {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [mode, setMode] = useState<Mode>("recruiter");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  function runAnalysis(r = resume, j = jd) {
    setError(null);
    if (r.trim().split(/\s+/).filter(Boolean).length < 20) {
      setError("Please add your resume first: paste at least a few lines of text or upload a .txt / .pdf file.");
      return;
    }
    if (j.trim().split(/\s+/).filter(Boolean).length < 10) {
      setError("Please paste the job description you are targeting (at least a few sentences).");
      return;
    }
    setAnalyzing(true);
    // Yield a frame so the button state paints before the (fast) synchronous analysis.
    window.setTimeout(() => {
      try {
        setResult(analyze(r, j));
        setScrollTick((t) => t + 1);
      } catch (e) {
        console.error(e);
        setError("Something went wrong while analysing. Please check your text and try again.");
      } finally {
        setAnalyzing(false);
      }
    }, 120);
  }

  function loadSample() {
    setResume(SAMPLE_RESUME);
    setJd(SAMPLE_JD);
    setError(null);
    runAnalysis(SAMPLE_RESUME, SAMPLE_JD);
  }

  useEffect(() => {
    if (scrollTick > 0) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [scrollTick]);

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 text-white">
              <Zap className="h-4 w-4" aria-hidden />
            </span>
            ResumePulse
          </a>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 text-sm text-slate-500 md:inline-flex">
              <Lock className="h-3.5 w-3.5" aria-hidden /> No uploads. No accounts. No servers.
            </span>
            <a
              id="support-header-link"
              href={SITE_CONFIG.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-focus inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden /> Support Free Tool
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        {/* Hero */}
        <section id="hero" className="mx-auto max-w-3xl pt-10 text-center sm:pt-14">
          <div
            id="privacy-badge"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-800"
          >
            <Lock className="h-4 w-4" aria-hidden />
            100% Browser-Only — Your resume never leaves your device.
          </div>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Will an ATS Reject Your Resume? <span className="text-brand-600">Find Out in 5 Seconds.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Paste your resume and a job description. Get a keyword match, an impact audit, and a structure check, all
            computed locally in your browser with no AI and no data sent anywhere.
          </p>
          <button
            id="load-sample-btn"
            type="button"
            onClick={loadSample}
            className="btn-focus mt-6 inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-100"
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            Load Sample Resume &amp; Job Description
          </button>
        </section>

        {/* Workspace */}
        <section id="workspace" aria-label="Input workspace" className="mt-10">
          <div className="grid gap-4 lg:grid-cols-2">
            <ResumeInput value={resume} onChange={setResume} />
            <JdInput value={jd} onChange={setJd} />
          </div>

          <div className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-4">
            <div role="radiogroup" aria-label="Feedback mode" className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                id="mode-recruiter"
                type="button"
                role="radio"
                aria-checked={mode === "recruiter"}
                onClick={() => setMode("recruiter")}
                className={`btn-focus flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  mode === "recruiter" ? "bg-brand-600 text-white shadow" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <UserCheck className="h-4 w-4" aria-hidden /> Recruiter Mode
              </button>
              <button
                id="mode-roast"
                type="button"
                role="radio"
                aria-checked={mode === "roast"}
                onClick={() => setMode("roast")}
                className={`btn-focus flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  mode === "roast" ? "bg-red-600 text-white shadow" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Flame className="h-4 w-4" aria-hidden /> Brutal Roast Mode
              </button>
            </div>
            <p className="-mt-2 text-center text-xs text-slate-500">
              {mode === "recruiter"
                ? "Professional, constructive feedback."
                : "Witty, sarcastic, brutally honest. Great for sharing."}
            </p>

            <button
              id="analyze-btn"
              type="button"
              onClick={() => runAnalysis()}
              disabled={analyzing}
              className="btn-focus inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-70"
            >
              <Zap className="h-5 w-5" aria-hidden />
              {analyzing ? "Analyzing…" : "Analyze My Resume"}
            </button>

            {error && (
              <div id="error-message" role="alert" className="flex w-full gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <p>{error}</p>
              </div>
            )}
          </div>
        </section>

        {/* Results */}
        <div ref={resultsRef} className="mt-12 scroll-mt-6">
          {result && <Results result={result} mode={mode} onModeChange={setMode} />}
        </div>

        {/* Editorial content (SEO) - sits below the tool, never inside it */}
        <SeoSections />
      </main>

      <SiteFooter />
    </div>
  );
}
