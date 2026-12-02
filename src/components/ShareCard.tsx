"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Download, Eye, EyeOff, Linkedin, Twitter } from "lucide-react";
import type { Mode, Verdict } from "@/lib/feedback";
import { SITE_CONFIG, siteHost } from "@/lib/monetization";

export interface ShareCardData {
  score: number;
  verdict: Verdict;
  mode: Mode;
  /** The roast / recruiter one-liner (derived from the score only, never from resume text). */
  oneLiner: string;
  keyword: number;
  impact: number;
  structure: number;
}

const W = 1200;
const H = 630;
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/* -------------------------------------------------------------------------- */
/*                           Pure canvas drawing code                          */
/* -------------------------------------------------------------------------- */

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let n = 0; n < words.length; n++) {
    const test = line ? `${line} ${words[n]}` : words[n];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[n];
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  // If we ran out of room, add an ellipsis to the last visible line.
  const consumed = lines.join(" ").split(/\s+/).length;
  if (consumed < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

export function drawShareCard(canvas: HTMLCanvasElement, d: ShareCardData): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const roast = d.mode === "roast";

  const accent = roast ? "#ef4444" : "#818cf8";
  const accentSoft = roast ? "rgba(239,68,68,0.16)" : "rgba(129,140,248,0.16)";
  const bgA = roast ? "#1a0b0e" : "#0b1120";
  const bgB = roast ? "#2a0d12" : "#162038";

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, bgA);
  bg.addColorStop(1, bgB);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft glow behind the score
  const glow = ctx.createRadialGradient(300, 300, 20, 300, 300, 420);
  glow.addColorStop(0, roast ? "rgba(239,68,68,0.22)" : "rgba(99,102,241,0.22)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle grid texture
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Accent bar on top
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 8);

  // Branding (logo tile + name)
  ctx.fillStyle = accent;
  roundRect(ctx, 56, 44, 44, 44, 11);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); // lightning bolt
  ctx.moveTo(81, 51);
  ctx.lineTo(69, 68);
  ctx.lineTo(77, 68);
  ctx.lineTo(74, 82);
  ctx.lineTo(87, 64);
  ctx.lineTo(79, 64);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.font = `800 30px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(SITE_CONFIG.siteName, 114, 67);

  // Mode tag (top right)
  const tag = roast ? "BRUTAL ROAST MODE" : "ATS RESUME CHECK";
  ctx.font = `700 18px ${FONT}`;
  const tagW = ctx.measureText(tag).width + 36;
  ctx.fillStyle = accentSoft;
  roundRect(ctx, W - 56 - tagW, 48, tagW, 38, 19);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = roast ? "#fca5a5" : "#c7d2fe";
  ctx.textAlign = "center";
  ctx.fillText(tag, W - 56 - tagW / 2, 68);

  // Score ring
  const cx = 290;
  const cy = 318;
  const radius = 138;
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  const pct = Math.max(0, Math.min(100, d.score)) / 100;
  if (pct > 0) {
    ctx.strokeStyle = d.verdict.color;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 120px ${FONT}`;
  ctx.fillText(String(d.score), cx, cy - 6);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText("/ 100  ATS SCORE", cx, cy + 66);

  // Verdict badge
  const rx = 560;
  ctx.textAlign = "left";
  ctx.font = `800 36px ${FONT}`;
  const vText = d.verdict.label.toUpperCase();
  const vW = ctx.measureText(vText).width + 48;
  ctx.fillStyle = d.verdict.color;
  roundRect(ctx, rx, 134, vW, 62, 31);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(vText, rx + 24, 166);

  // One-liner
  ctx.fillStyle = roast ? "#6b7280" : "#475569";
  ctx.font = `800 90px Georgia, serif`;
  ctx.fillText("\u201C", rx - 4, 262);
  ctx.fillStyle = "#f1f5f9";
  ctx.font = `600 31px ${FONT}`;
  const lines = wrapLines(ctx, d.oneLiner, W - rx - 64, 4);
  lines.forEach((ln, idx) => ctx.fillText(ln, rx + 8, 276 + idx * 44));

  // Metric pills
  const pills = [
    { label: "Keywords", value: d.keyword },
    { label: "Impact", value: d.impact },
    { label: "Structure", value: d.structure },
  ];
  const gap = 14;
  const pillW = Math.floor((W - 56 - rx - gap * 2) / 3);
  const pillH = 84;
  const py = 448;
  pills.forEach((p, idx) => {
    const x = rx + idx * (pillW + gap);
    const col = p.value >= 70 ? "#34d399" : p.value >= 45 ? "#fbbf24" : "#f87171";
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    roundRect(ctx, x, py, pillW, pillH, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Label (top-left) with status dot
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + 22, py + 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `600 18px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(p.label.toUpperCase(), x + 38, py + 26);
    // Value (below, large)
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 36px ${FONT}`;
    ctx.fillText(String(p.value), x + 20, py + 60);
    ctx.font = `800 36px ${FONT}`;
    const numW = ctx.measureText(String(p.value)).width;
    ctx.fillStyle = "#64748b";
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText("/100", x + 20 + numW + 6, py + 62);
  });

  // Watermark footer
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(56, 566, W - 112, 1);
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 22px ${FONT}`;
  const wmLead = "Check yours free at ";
  ctx.fillText(wmLead, 56, 600);
  const leadW = ctx.measureText(wmLead).width;
  ctx.fillStyle = roast ? "#fca5a5" : "#c7d2fe";
  ctx.font = `800 22px ${FONT}`;
  ctx.fillText(siteHost(), 56 + leadW, 600);
  ctx.textAlign = "right";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 18px ${FONT}`;
  ctx.fillText("100% browser-only. Resume never uploaded.", W - 56, 600);
}

/* -------------------------------------------------------------------------- */
/*                               Share text                                    */
/* -------------------------------------------------------------------------- */

/** Punchy caption: score + verdict only. Never includes any resume text. */
export function buildShareText(d: ShareCardData): string {
  const base = `I just got ${d.score}/100 on my ATS resume check: "${d.verdict.label}"`;
  const hook =
    d.mode === "roast"
      ? d.score >= 80
        ? "The roast bot had nothing to say. Can you beat me?"
        : d.score >= 60
        ? "Roasted, but I'll live. Can you beat my score?"
        : "A robot just roasted my resume. Brutal. Can you do better?"
      : d.score >= 80
      ? "Interview-ready. Can you beat my score?"
      : "Time to fix my resume. What's your score?";
  return `${base}. ${hook} Free & private:`;
}

/* -------------------------------------------------------------------------- */
/*                                Component                                    */
/* -------------------------------------------------------------------------- */

export default function ShareCard({ data }: { data: ShareCardData }) {
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { score, verdict, mode, oneLiner, keyword, impact, structure } = data;
  const stable = useMemo<ShareCardData>(
    () => ({ score, verdict, mode, oneLiner, keyword, impact, structure }),
    [score, verdict, mode, oneLiner, keyword, impact, structure]
  );

  // Redraw the on-page preview whenever the data (or tone) changes.
  useEffect(() => {
    if (showPreview && previewRef.current) drawShareCard(previewRef.current, stable);
  }, [showPreview, stable]);

  const flash = useCallback((msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(null), 4000);
  }, []);

  const download = useCallback(() => {
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      drawShareCard(canvas, stable);
      canvas.toBlob((blob) => {
        setBusy(false);
        if (!blob) {
          flash("Could not create the image. Please try again.");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `resumepulse-score-${stable.score}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        flash("Card downloaded. Attach it to your post!");
      }, "image/png");
    } catch {
      setBusy(false);
      flash("Could not create the image. Please try again.");
    }
  }, [stable, flash]);

  const shareX = useCallback(() => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(buildShareText(stable))}&url=${encodeURIComponent(SITE_CONFIG.siteUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }, [stable]);

  const shareLinkedIn = useCallback(async () => {
    // LinkedIn ignores pre-filled text in share URLs, so copy the caption for easy pasting.
    const caption = `${buildShareText(stable)} ${SITE_CONFIG.siteUrl}`;
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE_CONFIG.siteUrl)}`,
      "_blank",
      "noopener,noreferrer"
    );
    try {
      await navigator.clipboard.writeText(caption);
      flash("Caption copied. Paste it into your LinkedIn post.");
    } catch {
      flash("LinkedIn opened. Add your score to the post text.");
    }
  }, [stable, flash]);

  const roast = mode === "roast";
  const btn =
    "btn-focus inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition disabled:opacity-60";

  return (
    <div id="share-card-panel" className="mt-5 border-t border-slate-100 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          id="download-card-btn"
          type="button"
          onClick={download}
          disabled={busy}
          className={`${btn} text-white shadow-sm ${roast ? "bg-red-600 hover:bg-red-700" : "bg-brand-600 hover:bg-brand-700"}`}
        >
          <Download className="h-4 w-4" aria-hidden />
          Download Roast Card (PNG)
        </button>
        <button
          id="share-x-btn"
          type="button"
          onClick={shareX}
          className={`${btn} bg-slate-900 text-white hover:bg-slate-800`}
        >
          <Twitter className="h-4 w-4" aria-hidden />
          Share on X
        </button>
        <button
          id="share-linkedin-btn"
          type="button"
          onClick={shareLinkedIn}
          className={`${btn} bg-[#0a66c2] text-white hover:bg-[#084f96]`}
        >
          <Linkedin className="h-4 w-4" aria-hidden />
          Share on LinkedIn
        </button>
        <button
          id="toggle-card-preview-btn"
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          aria-expanded={showPreview}
          className={`${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
        >
          {showPreview ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          {showPreview ? "Hide preview" : "Preview card"}
        </button>
      </div>

      <p className="mt-2 text-xs text-slate-500">
        Shares only your score and verdict. Your resume text is never included.
      </p>
      <p role="status" aria-live="polite" className="mt-1 min-h-[1rem] text-xs font-medium text-emerald-700">
        {status && (
          <span className="inline-flex items-center gap-1">
            <Check className="h-3.5 w-3.5" aria-hidden /> {status}
          </span>
        )}
      </p>

      {showPreview && (
        <canvas
          ref={previewRef}
          id="share-card-preview"
          aria-label={`Preview of your shareable score card: ${score} out of 100, ${verdict.label}`}
          className="mt-3 h-auto w-full max-w-xl rounded-xl border border-slate-200 shadow-sm"
          style={{ aspectRatio: `${W} / ${H}` }}
        />
      )}
    </div>
  );
}
