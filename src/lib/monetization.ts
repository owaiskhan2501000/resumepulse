/**
 * Central place for everything you will want to edit before launch:
 * site identity, support link, and the "Recommended Resources" cards.
 *
 * - Set NEXT_PUBLIC_SITE_URL (and optionally NEXT_PUBLIC_SUPPORT_URL) in your
 *   Vercel Environment Variables, or edit the fallbacks below.
 * - Once your affiliate accounts (Kickresume, Teal, Grammarly, Coursera, Gumroad)
 *   are approved, paste your tracking URLs below and set `sponsored: true`.
 */

export const SITE_CONFIG = {
  siteName: "ResumePulse",
  /** Public canonical URL, no trailing slash. Used for SEO, share links and the PNG watermark. */
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "https://resumepulse.vercel.app").replace(/\/+$/, ""),
  /** "Support Free Tool" destination (replace with Buy Me a Coffee / Ko-fi once created). */
  supportUrl: process.env.NEXT_PUBLIC_SUPPORT_URL || "https://owais-portfolio-web.vercel.app",
  tagline: "Privacy-first ATS resume matcher & roaster",
  /** Contact address shown on the Privacy and Terms pages. */
  contactEmail: "owaiskhan2501000@gmail.com",
} as const;

export interface RecommendedTool {
  id: string;
  title: string;
  tagline: string;
  badge: string;
  ctaLabel: string;
  /** Replace with your affiliate tracking link once approved. */
  url: string;
  /** Set to true once you add an affiliate / paid link (adds rel="sponsored"). */
  sponsored: boolean;
}

export const RECOMMENDED_TOOLS: RecommendedTool[] = [
  {
    id: "ats-template-pack",
    title: "ATS-Friendly Resume Templates",
    tagline: "Clean, single-column templates that ATS parsers read accurately without layout errors.",
    badge: "Templates",
    ctaLabel: "Browse templates",
    url: "https://www.kickresume.com/en/templates/",
    sponsored: false,
  },
  {
    id: "ai-resume-builder",
    title: "Teal Resume Builder & Tracker",
    tagline: "Organize job applications and turn your fixed bullets into a recruiter-ready resume.",
    badge: "Resume builder",
    ctaLabel: "Try Teal free",
    url: "https://www.tealhq.com/tools/resume-builder",
    sponsored: false,
  },
  {
    id: "interview-prep",
    title: "Grammarly Writing Assistant",
    tagline: "Catch grammar mistakes, passive phrasing, and typos before a recruiter sees your resume.",
    badge: "Writing polish",
    ctaLabel: "Check grammar free",
    url: "https://www.grammarly.com/",
    sponsored: false,
  },
];

/** Hostname for display, e.g. "resumepulse.vercel.app". */
export function siteHost(): string {
  try {
    return new URL(SITE_CONFIG.siteUrl).host;
  } catch {
    return SITE_CONFIG.siteUrl.replace(/^https?:\/\//, "");
  }
}
