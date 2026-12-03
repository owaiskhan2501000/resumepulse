/**
 * Central place for everything you will want to edit before launch:
 * site identity, support link, and the "Recommended Resources" cards.
 */

export const SITE_CONFIG = {
  siteName: "ResumePulse",
  /** Public canonical URL, no trailing slash. Used for SEO, share links and the PNG watermark. */
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "https://resumepulse-eight.vercel.app").replace(/\/+$/, ""),
  /** "Support Free Tool" destination pointing to your Gumroad ATS Template Pack. */
  supportUrl: process.env.NEXT_PUBLIC_SUPPORT_URL || "https://owaiskhan84.gumroad.com/l/ats-resume-pack",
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
  url: string;
  sponsored: boolean;
}

export const RECOMMENDED_TOOLS: RecommendedTool[] = [
  {
    id: "ats-template-pack",
    title: "ATS-Proof Resume Template Pack (2026)",
    tagline: "3 single-column editable .docx templates + Action-Verb Cheat Sheet built to pass modern ATS parsers.",
    badge: "$9 Pack",
    ctaLabel: "Get the template pack",
    url: "https://owaiskhan84.gumroad.com/l/ats-resume-pack",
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

/** Hostname for display, e.g. "resumepulse-eight.vercel.app". */
export function siteHost(): string {
  try {
    return new URL(SITE_CONFIG.siteUrl).host;
  } catch {
    return SITE_CONFIG.siteUrl.replace(/^https?:\/\//, "");
  }
}
