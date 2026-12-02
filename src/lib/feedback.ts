/**
 * Tone layer: turns the numeric AnalysisResult into human copy.
 * All text is derived from the actual audit numbers - nothing is random.
 */
import type { AnalysisResult } from "./atsEngine";
import { IDEAL_WORDS } from "./atsEngine";

export type Mode = "recruiter" | "roast";
export type Severity = "good" | "warn" | "bad";

export interface Verdict {
  label: string;
  tone: Severity;
  /** Tailwind-independent hex used by the gauge. */
  color: string;
  recruiter: string;
  roast: string;
}

export function getVerdict(score: number): Verdict {
  if (score >= 80) {
    return {
      label: "Interview Ready",
      tone: "good",
      color: "#059669",
      recruiter: "Strong alignment with this role. A few small polish items remain, but this should pass most ATS filters.",
      roast: "Okay, show-off. Recruiters will actually have to read this one. Fix the little stuff and go collect your offer.",
    };
  }
  if (score >= 60) {
    return {
      label: "Almost There",
      tone: "good",
      color: "#4f46e5",
      recruiter: "Solid foundation with clear gaps. Closing the missing keywords and tightening bullets would meaningfully improve your odds.",
      roast: "Not a dumpster fire, just a dumpster smolder. A few targeted edits and this stops being 'maybe' and starts being 'yes'.",
    };
  }
  if (score >= 40) {
    return {
      label: "Needs Surgery",
      tone: "warn",
      color: "#d97706",
      recruiter: "This resume is likely to be filtered out for this role. Focus on keyword coverage and quantified results first.",
      roast: "The ATS looked at this, sighed, and reached for the 'reject' button. Good news: it's fixable. Bad news: it's a lot of fixing.",
    };
  }
  return {
    label: "ATS Ghosted",
    tone: "bad",
    color: "#dc2626",
    recruiter: "Very low match for this job description. Consider tailoring the resume heavily to this specific role before applying.",
    roast: "The ATS didn't reject you, it forgot you existed. Your resume and this job description are strangers who've never met.",
  };
}

export interface FeedbackCard {
  id: string;
  title: string;
  score: number;
  severity: Severity;
  stat: string;
  headline: string;
  body: string;
}

function sev(score: number): Severity {
  return score >= 70 ? "good" : score >= 45 ? "warn" : "bad";
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function buildCards(r: AnalysisResult, mode: Mode): FeedbackCard[] {
  const roast = mode === "roast";
  const { keyword: k, impact: i, structure: s } = r;

  /* ---------------------------- Keyword card ---------------------------- */
  const kwTotal = k.keywords.length;
  const kwMatched = k.matched.length;
  const topMissing = k.missing.filter((m) => m.highImpact).slice(0, 3).map((m) => m.keyword);
  const missingList = topMissing.length ? topMissing.join(", ") : k.missing.slice(0, 3).map((m) => m.keyword).join(", ");

  let kwHead: string;
  let kwBody: string;
  if (kwTotal === 0) {
    kwHead = roast ? "No job description, no judgment." : "Add a job description to score keyword fit.";
    kwBody = roast
      ? "I can't tell you what you're missing if you won't tell me what they want. Paste the JD."
      : "Paste the full job description so ResumePulse can extract the keywords the ATS will look for.";
  } else if (k.score >= 75) {
    kwHead = roast ? "You speak fluent Job Description." : "Excellent keyword coverage.";
    kwBody = roast
      ? `You hit ${kwMatched} of ${kwTotal} keywords. Either you're qualified or you copy-pasted well. Both are valid strategies.`
      : `Your resume contains ${kwMatched} of the ${kwTotal} key terms in this posting, so keyword filters should surface it.`;
  } else if (k.score >= 45) {
    kwHead = roast ? "Half the vocabulary, half the callbacks." : "Partial keyword match.";
    kwBody = roast
      ? `${kwMatched} of ${kwTotal} keywords. The ATS is grading on a curve and you're still not passing. Missing: ${missingList}.`
      : `You match ${kwMatched} of ${kwTotal} keywords. The most important gaps are ${missingList}. Add them where they truthfully apply.`;
  } else {
    kwHead = roast ? "Did you read the job post, or just the title?" : "Low keyword coverage.";
    kwBody = roast
      ? `${kwMatched} of ${kwTotal}. The ATS skimmed your resume looking for ${missingList} and found vibes instead.`
      : `Only ${kwMatched} of ${kwTotal} key terms appear. Prioritise these missing terms: ${missingList}.`;
  }
  if (k.shortJd && kwTotal > 0) {
    kwBody += roast ? " (Also, that JD is tiny. Paste the whole thing for a fairer roast.)" : " Note: the job description is quite short; paste the full posting for a more reliable score.";
  }

  /* ----------------------------- Impact card ---------------------------- */
  let imHead: string;
  let imBody: string;
  if (i.bulletCount === 0) {
    imHead = roast ? "I couldn't find a single bullet." : "No bullet points detected.";
    imBody = roast
      ? "Either your experience is a wall of text or it's empty. Both make recruiters close the tab. Use bullets."
      : "Use short bullet points under each role that start with an action verb and include a measurable result.";
  } else if (i.score >= 70) {
    imHead = roast ? "Verbs! Numbers! Look at you go." : "Strong, quantified bullets.";
    imBody = roast
      ? `${i.metricPct}% of your bullets have actual numbers and ${i.strongStartPct}% start like you did something. Rare. Keep it up.`
      : `${i.metricPct}% of bullets include a metric and ${i.strongStartPct}% open with a strong action verb. Weak phrasing is minimal.`;
  } else if (i.score >= 45) {
    imHead = roast ? "Some impact, some filler." : "Mixed impact.";
    imBody = roast
      ? `${plural(i.weakCount, "weak phrase")} detected and only ${i.metricBulletCount} of ${i.bulletCount} bullets have a number. Duties are not achievements.`
      : `${i.metricBulletCount} of ${i.bulletCount} bullets are quantified, and ${plural(i.weakCount, "weak phrase")} found. Rework the weaker bullets using the fixes below.`;
  } else {
    imHead = roast ? "'Responsible for' is not a personality." : "Bullets describe duties, not results.";
    imBody = roast
      ? `${i.metricBulletCount} of ${i.bulletCount} bullets have a metric and ${plural(i.weakCount, "weak phrase")} are doing the heavy lifting. A recruiter reads this and learns that you attended things.`
      : `Only ${i.metricBulletCount} of ${i.bulletCount} bullets are quantified and ${plural(i.weakCount, "weak phrase")} found. Rewrite bullets as "Action verb + what you did + measurable result".`;
  }

  /* --------------------------- Structure card --------------------------- */
  const missingSections = s.sections.filter((x) => !x.found).map((x) => x.label);
  const missingContact = s.contact.filter((x) => !x.found).map((x) => x.label);
  const gaps = [...missingSections, ...missingContact];

  const wcNote =
    s.wordCountStatus === "short"
      ? `${s.wordCount} words is under the ${IDEAL_WORDS.min}-${IDEAL_WORDS.max} sweet spot`
      : s.wordCountStatus === "long"
      ? `${s.wordCount} words is over the ${IDEAL_WORDS.min}-${IDEAL_WORDS.max} sweet spot`
      : `${s.wordCount} words is in the ${IDEAL_WORDS.min}-${IDEAL_WORDS.max} sweet spot`;

  let stHead: string;
  let stBody: string;
  if (s.score >= 85 && gaps.length === 0 && s.wordCountStatus === "ideal") {
    stHead = roast ? "Boringly well-organised. Respect." : "Clean, ATS-friendly structure.";
    stBody = roast
      ? `${wcNote}, every section is present and the contact info is all there. Nothing to mock. I'm uncomfortable.`
      : `${wcNote}, all core sections are present and contact details are complete.`;
  } else {
    const gapText = gaps.length ? `Missing: ${gaps.join(", ")}.` : "All core sections and contact details are present.";
    if (s.score >= 60) {
      stHead = roast ? "Mostly tidy, a few loose threads." : "Good structure with minor gaps.";
    } else {
      stHead = roast ? "This layout was assembled in the dark." : "Structure needs work.";
    }
    stBody = roast
      ? `${wcNote}. ${gapText} ATS parsers are not mind readers.`
      : `${wcNote}. ${gapText}`;
  }

  return [
    { id: "keywords", title: "Keyword Match", score: k.score, severity: sev(k.score), stat: `${kwMatched}/${kwTotal} matched`, headline: kwHead, body: kwBody },
    { id: "impact", title: "Impact & Quantification", score: i.score, severity: sev(i.score), stat: `${i.metricBulletCount}/${i.bulletCount} quantified`, headline: imHead, body: imBody },
    { id: "structure", title: "Structure & Readability", score: s.score, severity: sev(s.score), stat: `${s.wordCount} words`, headline: stHead, body: stBody },
  ];
}

/** The shareable one-liner that sits under the gauge. */
export function buildSummaryLine(r: AnalysisResult, mode: Mode): string {
  const v = getVerdict(r.overall);
  return mode === "roast" ? v.roast : v.recruiter;
}

/** Ordered list of what to fix first, based on where the most weighted points are being lost. */
export function buildPriorities(r: AnalysisResult, mode: Mode): string[] {
  const roast = mode === "roast";
  const losses = [
    { key: "keyword", loss: (100 - r.keyword.score) * r.weights.keyword },
    { key: "impact", loss: (100 - r.impact.score) * r.weights.impact },
    { key: "structure", loss: (100 - r.structure.score) * r.weights.structure },
  ].sort((a, b) => b.loss - a.loss);

  const text: Record<string, [string, string]> = {
    keyword: ["Work missing keywords into your Skills and Experience sections where they are truthful.", "Steal the missing keywords from the JD (honestly) and put them where the robot can see them."],
    impact: ["Rewrite weak bullets with strong action verbs and add numbers (%, $, volume, time saved).", "Delete the 'responsible for' energy. Start bullets with verbs and finish them with numbers."],
    structure: ["Fix missing sections or contact links and aim for 400-850 words.", "Add the missing sections and links, and stop making the parser guess. Aim for 400-850 words."],
  };
  return losses.filter((l) => l.loss > 3).map((l) => text[l.key][roast ? 1 : 0]);
}
