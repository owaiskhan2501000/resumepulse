/**
 * Client-side PDF text extraction.
 *
 * pdfjs-dist is imported DYNAMICALLY inside the function so it is never evaluated
 * during server-side rendering / build (it touches DOM globals at import time).
 * The worker is served from /public (copied at install time) so there is no CDN
 * dependency; if the local worker 404s we fall back to a pinned CDN copy.
 */

const PDFJS_VERSION = "3.11.174";
const LOCAL_WORKER = "/pdf.worker.min.js";
const CDN_WORKER = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.js`;

export interface PdfParseResult {
  text: string;
  pages: number;
  /** True when so little text was extracted that the PDF is probably a scan / image-only. */
  likelyScanned: boolean;
}

async function pickWorkerSrc(): Promise<string> {
  try {
    const res = await fetch(LOCAL_WORKER, { method: "HEAD" });
    if (res.ok) return LOCAL_WORKER;
  } catch {
    /* ignore and fall back */
  }
  return CDN_WORKER;
}

interface PdfTextItem {
  str: string;
  transform: number[];
  hasEOL?: boolean;
}

export async function extractPdfText(file: File): Promise<PdfParseResult> {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing is only available in the browser.");
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = await pickWorkerSrc();

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;

  const pageTexts: string[] = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const items = content.items.filter((it): it is typeof it & PdfTextItem => "str" in it);

      // Rebuild lines using the y-coordinate so bullets / headings stay on their own line.
      let lastY: number | null = null;
      let line = "";
      const lines: string[] = [];
      for (const it of items) {
        const y = Math.round(it.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 2) {
          if (line.trim()) lines.push(line.trim());
          line = "";
        }
        line += it.str + (it.hasEOL ? "\n" : "");
        lastY = y;
      }
      if (line.trim()) lines.push(line.trim());
      pageTexts.push(lines.join("\n"));
      page.cleanup();
    }
  } finally {
    await doc.destroy();
  }

  const text = pageTexts.join("\n\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const wordCount = (text.match(/\S+/g) ?? []).length;
  const likelyScanned = wordCount < 30 * Math.max(1, Math.min(doc.numPages, 1)) || wordCount / doc.numPages < 20;

  return { text, pages: doc.numPages, likelyScanned };
}
