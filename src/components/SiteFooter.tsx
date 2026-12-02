import Link from "next/link";
import { Heart } from "lucide-react";
import { SITE_CONFIG } from "@/lib/monetization";

export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-6 text-center text-sm text-slate-500 sm:px-6">
        <p>ResumePulse runs entirely in your browser. Nothing is uploaded, stored, or sent to any server or AI service.</p>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/privacy" className="hover:text-slate-900 hover:underline">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-slate-900 hover:underline">Terms of Use</Link>
          <a
            id="support-footer-link"
            href={SITE_CONFIG.supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 hover:underline"
          >
            <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden /> Support Free Tool
          </a>
        </nav>
        <p className="text-xs text-slate-400">&copy; {new Date().getFullYear()} {SITE_CONFIG.siteName}</p>
      </div>
    </footer>
  );
}
