"use client";

import { useRef, useState } from "react";
import { AlertTriangle, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { countWords } from "@/lib/atsEngine";
import { extractPdfText } from "@/lib/pdf";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const MAX_BYTES = 8 * 1024 * 1024;

export default function ResumeInput({ value, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const words = countWords(value);

  async function handleFile(file: File) {
    setError(null);
    setWarning(null);
    const name = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
    const isTxt = file.type === "text/plain" || name.endsWith(".txt");

    if (!isPdf && !isTxt) {
      setError("Unsupported file type. Please upload a .txt or .pdf file, or paste your resume text.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That file is larger than 8 MB. Please upload a smaller file or paste the text instead.");
      return;
    }

    setBusy(true);
    try {
      if (isTxt) {
        onChange((await file.text()).replace(/\r\n?/g, "\n"));
        setFileName(file.name);
      } else {
        const result = await extractPdfText(file);
        if (result.likelyScanned || !result.text) {
          setWarning(
            "This PDF looks scanned or image-only, so almost no text could be read. ATS software would struggle with it too. Export a text-based PDF from Word or Google Docs, or paste your text below."
          );
        }
        if (result.text) onChange(result.text);
        setFileName(file.name);
      }
    } catch (e) {
      console.error(e);
      setError(
        "Could not read that file. If it is a password-protected or damaged PDF, paste your resume text instead."
      );
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function clearAll() {
    onChange("");
    setFileName(null);
    setWarning(null);
    setError(null);
  }

  return (
    <section id="resume-panel" aria-labelledby="resume-title" className="panel flex flex-col p-4 sm:p-5">
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="resume-title" className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileText className="h-4 w-4 text-brand-600" aria-hidden />
            Your Resume
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">Paste text or upload a .txt / .pdf file.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <input
            ref={fileRef}
            id="resume-file"
            type="file"
            accept=".txt,.pdf,text/plain,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="btn-focus inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
            {busy ? "Reading…" : "Upload"}
          </button>
        </div>
      </header>

      <div
        className={`relative rounded-lg transition ${dragging ? "ring-2 ring-brand-500 ring-offset-2" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
      >
        <label htmlFor="resume-text" className="sr-only">
          Resume text
        </label>
        <textarea
          id="resume-text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (fileName) setFileName(null);
          }}
          placeholder="Paste your resume here, or drag and drop a .txt / .pdf file…"
          spellCheck={false}
          className="h-72 w-full resize-y rounded-lg border border-slate-300 bg-white p-3 font-mono text-[13px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:h-96"
        />
      </div>

      {warning && (
        <div role="alert" className="mt-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{warning}</p>
        </div>
      )}
      {error && (
        <div role="alert" className="mt-3 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error}</p>
        </div>
      )}

      <footer className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span id="resume-count" className="tabular-nums">
          {words.toLocaleString()} words · {value.length.toLocaleString()} characters
          {fileName ? <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{fileName}</span> : null}
        </span>
        {value && (
          <button
            type="button"
            onClick={clearAll}
            className="btn-focus inline-flex items-center gap-1 rounded text-slate-500 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Clear
          </button>
        )}
      </footer>
    </section>
  );
}
