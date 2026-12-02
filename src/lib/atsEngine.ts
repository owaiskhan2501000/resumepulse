/**
 * ResumePulse ATS engine.
 *
 * 100% deterministic and client-side: the same inputs always produce the same
 * outputs. No randomness, no network calls, no AI.
 *
 * Overall score = 50% keyword match + 25% impact/quantification + 25% structure.
 */

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export type SectionKey = "experience" | "education" | "skills" | "summary" | "projects";

export interface JdKeyword {
  /** Display text, e.g. "TypeScript" or "design systems". */
  keyword: string;
  /** Normalised stem key used for matching. */
  stem: string;
  kind: "term" | "phrase";
  /** Importance weight derived from frequency + technical-term boosts. */
  weight: number;
  /** Occurrences in the job description. */
  count: number;
  matched: boolean;
  /** Top ~40% of keywords by weight. */
  highImpact: boolean;
}

export interface KeywordAudit {
  keywords: JdKeyword[];
  matched: JdKeyword[];
  missing: JdKeyword[];
  /** 0-100, weighted by keyword importance. */
  score: number;
  jdWordCount: number;
  shortJd: boolean;
}

export interface WeakFinding {
  /** Canonical weak phrase label, e.g. "responsible for". */
  label: string;
  /** Exact text found in the resume. */
  matchedText: string;
  contextBefore: string;
  contextAfter: string;
  replacements: string[];
}

export interface WeakBreakdown {
  label: string;
  count: number;
  replacements: string[];
}

export interface ImpactAudit {
  bulletCount: number;
  strongStartCount: number;
  metricBulletCount: number;
  /** 0-100 */
  strongStartPct: number;
  /** 0-100 */
  metricPct: number;
  totalMetricsFound: number;
  weakFindings: WeakFinding[];
  weakCount: number;
  weakBreakdown: WeakBreakdown[];
  bulletsWithoutMetric: string[];
  bulletsWithoutStrongVerb: { text: string; firstWord: string }[];
  /** 0-100 */
  score: number;
}

export interface CheckItem {
  key: string;
  label: string;
  found: boolean;
  /** For sections: whether a clear heading was found (vs. content-only detection). */
  viaHeading?: boolean;
  points: number;
  maxPoints: number;
}

export interface StructureAudit {
  wordCount: number;
  wordCountStatus: "short" | "ideal" | "long";
  wordCountPoints: number;
  wordCountMaxPoints: number;
  sections: CheckItem[];
  contact: CheckItem[];
  /** 0-100 */
  score: number;
}

export interface AnalysisResult {
  /** 0-100 weighted overall ATS score. */
  overall: number;
  keyword: KeywordAudit;
  impact: ImpactAudit;
  structure: StructureAudit;
  weights: { keyword: number; impact: number; structure: number };
  resumeWordCount: number;
}

export const WEIGHTS = { keyword: 0.5, impact: 0.25, structure: 0.25 } as const;
export const IDEAL_WORDS = { min: 400, max: 850 } as const;

/* -------------------------------------------------------------------------- */
/*                               Word lists                                   */
/* -------------------------------------------------------------------------- */

const STOPWORDS = new Set(
  `a about above across after again against all almost along already also although always am among an and another any anyone anything
  are aren around as at away back be became because become becomes been before being below between both but by can cannot could couldn
  day days did didn do does doesn doing don done down during each either else enough especially etc even ever every everyone everything
  few first for from further get gets getting give given go going got had has hasn have haven having he her here hers him his how however
  i if in include included includes including into is isn it its itself just keep know last least less let like likely little look looking
  make makes many may me might more most much must my need needs neither never new next no nor not now of off often on once one only onto
  or other others our ours out over own per perhaps please plus quite rather really same several shall she should shouldn since so some
  someone something still such take than that the their theirs them themselves then there therefore these they this those though through
  throughout thus to together too toward towards under until up upon us use used uses using very want was wasn way we well were weren
  what when where whether which while who whom whose why will with within without won would wouldn yet you your yours
  e.g i.e ie eg vs via
  experience experienced years year work working works worked team teams role roles job jobs company position candidate candidates ability
  able strong skills skill knowledge understanding preferred required requirement requirements responsibilities responsibility qualifications
  qualification bonus excellent good great seeking join opportunity opportunities benefits salary equal employer employment location remote
  hybrid office time full part senior junior lead principal staff mid level levels highly high related relevant ensure ensuring help helping
  needed needs various variety across ideal impact passionate passion motivated environment culture mission growth growing fast paced
  fast-paced day-to-day daily everyday together collaborate collaborating collaboration part-time full-time based apply applying application
  applications resume cv cover letter equal opportunity diversity inclusive inclusion world class best-in-class drive driven proven track
  record demonstrated demonstrate demonstrates minimum maximum least bachelor bachelors degree equivalent plus nice have-to must-have
  engineer engineers developer developers people person individual individuals member members organization organizations business
  businesses customer customers client clients product products project projects system systems solution solutions service services
  process processes tool tools technology technologies feature features build building built create creating develop developing
  development design designing manage managing management support supporting provide providing deliver delivering write writing
  ownership own owning contribute contributing contributions contribution responsible lead leading leads thing things lot lots
  something anything everything etc approach approaches practice practices standard standards quality high-quality new-hire hire hiring
  today well-being wellbeing paid time-off pto insurance health dental vision k 401k stock equity compensation range per-year annually
  salary-range usd eoe e-verify`
    .split(/\s+/)
    .filter(Boolean)
);

/** Technical / professional terms that deserve a weight boost when seen in a JD. */
const DOMAIN_TERMS = new Set(
  `javascript typescript python java kotlin swift go golang rust ruby php scala c# c++ dotnet sql nosql html css sass scss less react
  angular vue svelte nextjs nuxt gatsby redux mobx zustand jquery nodejs node express fastify nestjs django flask fastapi spring rails laravel
  graphql rest api apis grpc websocket websockets json xml yaml docker kubernetes terraform ansible jenkins cicd git github gitlab bitbucket
  aws azure gcp lambda s3 ec2 cloudflare vercel netlify firebase supabase postgresql mysql sqlite mongodb redis dynamodb elasticsearch kafka
  rabbitmq spark hadoop airflow snowflake bigquery tableau powerbi looker excel pandas numpy scikit-learn tensorflow pytorch keras ml ai nlp
  llm devops sre linux unix bash shell webpack vite babel eslint prettier jest mocha cypress playwright selenium vitest junit pytest tdd bdd
  testing accessibility a11y wcag aria seo performance responsive frontend backend fullstack microservices serverless monolith oauth jwt sso
  saml security encryption agile scrum kanban jira confluence figma sketch ux ui storybook monorepo ssr ssg pwa spa cdn http https tcp dns
  analytics etl dashboard dashboards automation crm erp salesforce hubspot sap stakeholder stakeholders roadmap budget forecasting kpi kpis
  okr okrs p&l compliance gdpr hipaa sox audit leadership mentoring mentorship coaching negotiation presentation presentations
  recruiting onboarding payroll copywriting branding campaigns campaign marketing sales qa ci cd ios android flutter reactnative unity
  blockchain solidity web3 graphql-api openapi swagger postman rpa gis cad matlab simulink labview`
    .split(/\s+/)
    .filter(Boolean)
);

/** Common two-word phrases that are meaningful even when they appear once. */
const KNOWN_PHRASES = [
  "machine learning", "deep learning", "data science", "data analysis", "data engineering", "data structures", "project management",
  "product management", "program management", "design systems", "design system", "unit testing", "unit tests", "integration testing",
  "end to end", "code review", "code reviews", "performance optimization", "web performance", "responsive design", "state management",
  "version control", "problem solving", "critical thinking", "cross functional", "customer success", "customer service", "supply chain",
  "business analysis", "business intelligence", "user experience", "user interface", "user research", "quality assurance",
  "continuous improvement", "stakeholder management", "technical leadership", "software development", "software engineering",
  "agile methodologies", "react native", "rest api", "rest apis", "web accessibility", "cloud infrastructure", "cloud computing",
  "natural language", "computer vision", "financial modeling", "financial analysis", "account management", "social media",
  "content marketing", "search engine", "digital marketing", "lead generation", "public speaking", "time management",
];

const ACTION_VERBS = new Set(
  `accelerated accomplished achieved acquired activated adapted administered advised advocated aligned analyzed analysed appointed
  architected arranged assembled assessed attained audited authored automated balanced boosted briefed budgeted built calculated captured
  centralized chaired championed clarified coached collaborated compiled completed composed conceived conducted configured consolidated
  constructed consulted containerized converted coordinated created cultivated customized debugged decreased defined delivered demonstrated
  deployed designed detected developed devised diagnosed directed discovered documented doubled drafted drove earned edited educated
  eliminated emphasized enabled encouraged enforced engineered enhanced enlarged ensured established estimated evaluated exceeded executed
  expanded expedited experimented explored extended facilitated finalized forecasted formalized formulated founded generated governed grew
  guided halved headed identified implemented improved increased influenced informed initiated innovated inspected installed instituted
  integrated introduced invented investigated launched leveraged lifted maintained managed mapped marketed mastered maximized measured
  mediated mentored merged migrated minimized mobilized modeled modernized monitored motivated navigated negotiated normalized onboarded
  operated optimized orchestrated organized originated outperformed overhauled oversaw partnered performed pioneered planned positioned
  prepared presented prioritized processed procured produced programmed promoted proposed prototyped provisioned published queried raised
  ranked rebuilt recommended reconciled recruited redesigned reduced refactored refined rehabilitated reinforced released remediated
  renegotiated reorganized replaced reported researched resolved restructured retained revamped reviewed revised revitalized saved scaled
  scheduled secured selected shaped shipped simplified sold solved sourced spearheaded standardized steered streamlined strengthened
  structured studied succeeded supervised supported surpassed sustained synthesized systematized taught tested tracked trained transformed
  translated tripled troubleshot unified updated upgraded validated visualized won wrote led ran drove grew built made took sold taught
  lead build design develop manage create deliver drive launch own architect implement optimize reduce increase improve ship scale
  analyze automate coordinate mentor define establish streamline spearhead champion negotiate oversee present partner collaborate
  engineer refactor migrate deploy integrate maintain maintained ran`
    .split(/\s+/)
    .filter(Boolean)
);

/** First words that signal a passive / duty-style bullet. */
const WEAK_STARTERS = new Set([
  "assisted", "assist", "assisting", "helped", "help", "helping", "worked", "work", "working", "participated", "participate",
  "involved", "tasked", "responsible", "duties", "responsibilities", "handled", "was", "were", "am", "is", "attended", "exposure",
]);

/** Canonical token aliases so "JS" matches "JavaScript", "k8s" matches "Kubernetes", etc. */
const TOKEN_ALIAS: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  "node.js": "nodejs",
  node: "nodejs",
  "react.js": "react",
  reactjs: "react",
  "vue.js": "vue",
  vuejs: "vue",
  "next.js": "nextjs",
  "nuxt.js": "nuxt",
  "express.js": "express",
  expressjs: "express",
  k8s: "kubernetes",
  postgres: "postgresql",
  mongo: "mongodb",
  restful: "rest",
  html5: "html",
  css3: "css",
  golang: "go",
  "scikit-learn": "scikit",
  "a11y": "accessibility",
};

const DISPLAY: Record<string, string> = {
  javascript: "JavaScript", typescript: "TypeScript", nodejs: "Node.js", nextjs: "Next.js", nuxt: "Nuxt", react: "React", vue: "Vue",
  angular: "Angular", svelte: "Svelte", redux: "Redux", express: "Express", aws: "AWS", gcp: "GCP", azure: "Azure", cicd: "CI/CD",
  graphql: "GraphQL", postgresql: "PostgreSQL", mongodb: "MongoDB", mysql: "MySQL", sqlite: "SQLite", redis: "Redis",
  kubernetes: "Kubernetes", docker: "Docker", terraform: "Terraform", jenkins: "Jenkins", dotnet: ".NET", sql: "SQL", nosql: "NoSQL",
  html: "HTML", css: "CSS", sass: "Sass", scss: "SCSS", api: "API", apis: "APIs", rest: "REST", seo: "SEO", ui: "UI", ux: "UX",
  qa: "QA", ios: "iOS", android: "Android", python: "Python", java: "Java", kotlin: "Kotlin", swift: "Swift", go: "Go", rust: "Rust",
  ruby: "Ruby", php: "PHP", jest: "Jest", cypress: "Cypress", playwright: "Playwright", selenium: "Selenium", vitest: "Vitest",
  webpack: "Webpack", vite: "Vite", git: "Git", github: "GitHub", gitlab: "GitLab", jira: "Jira", figma: "Figma", wcag: "WCAG",
  aria: "ARIA", tdd: "TDD", ssr: "SSR", ssg: "SSG", pwa: "PWA", spa: "SPA", cdn: "CDN", oauth: "OAuth", jwt: "JWT", sso: "SSO",
  ml: "ML", ai: "AI", nlp: "NLP", llm: "LLM", etl: "ETL", crm: "CRM", erp: "ERP", kpi: "KPI", kpis: "KPIs", okr: "OKRs",
  tensorflow: "TensorFlow", pytorch: "PyTorch", pandas: "Pandas", numpy: "NumPy", tableau: "Tableau", powerbi: "Power BI",
  snowflake: "Snowflake", bigquery: "BigQuery", kafka: "Kafka", elasticsearch: "Elasticsearch", storybook: "Storybook",
  gdpr: "GDPR", hipaa: "HIPAA", sap: "SAP", salesforce: "Salesforce", hubspot: "HubSpot", linux: "Linux", devops: "DevOps",
  fullstack: "full-stack", frontend: "front-end", backend: "back-end",
};

/* -------------------------------------------------------------------------- */
/*                          Tokenisation & stemming                           */
/* -------------------------------------------------------------------------- */

export function stem(word: string): string {
  let w = word.toLowerCase();
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) {
    w = w.slice(0, -3) + "y";
  } else if (/(?:sses|shes|ches|xes|zes)$/.test(w)) {
    w = w.slice(0, -2);
  } else if (w.endsWith("s") && !/(?:ss|us|is)$/.test(w)) {
    w = w.slice(0, -1);
  }
  if (w.endsWith("ing") && w.length - 3 >= 4) {
    w = w.slice(0, -3).replace(/([bdgmnprt])\1$/, "$1");
  } else if (w.endsWith("ed") && w.length - 2 >= 4) {
    w = w.slice(0, -2).replace(/([bdgmnprt])\1$/, "$1");
  }
  if (w.endsWith("e") && w.length > 4) w = w.slice(0, -1);
  return w;
}

interface Tok {
  raw: string;
  norm: string;
  stem: string;
}

function preprocess(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\bamazon web services\b/gi, "aws")
    .replace(/\bgoogle cloud(?: platform)?\b/gi, "gcp")
    .replace(/\bci\s*\/\s*cd\b/gi, "cicd")
    .replace(/\bcontinuous\s+(?:integration|delivery|deployment)\b/gi, "cicd")
    .replace(/\bfront[\s-]?end\b/gi, "frontend")
    .replace(/\bback[\s-]?end\b/gi, "backend")
    .replace(/\bfull[\s-]?stack\b/gi, "fullstack")
    .replace(/\be-commerce\b/gi, "ecommerce")
    .replace(/(^|[\s(,;/])\.net\b/gi, "$1dotnet");
}

const SEGMENT_SPLIT = /[\n,;:!?()[\]{}•·●▪■◦|"“”]+|\.(?=\s|$)|\s[-–—]+\s/;
const TOKEN_RE = /[A-Za-z0-9][A-Za-z0-9#.]*(?:\+\+)?/g;

function tokenizeSegment(seg: string): Tok[] {
  const matches = seg.match(TOKEN_RE);
  if (!matches) return [];
  const out: Tok[] = [];
  for (const m of matches) {
    const raw = m.replace(/\.+$/, "");
    if (!raw) continue;
    let norm = raw.toLowerCase();
    norm = TOKEN_ALIAS[norm] ?? norm;
    out.push({ raw, norm, stem: stem(norm) });
  }
  return out;
}

function segmentsOf(text: string): Tok[][] {
  return preprocess(text)
    .split(SEGMENT_SPLIT)
    .map(tokenizeSegment)
    .filter((s) => s.length > 0);
}

function isEligible(t: Tok): boolean {
  if (STOPWORDS.has(t.norm)) return false;
  if (/^\d/.test(t.norm)) return false;
  if (t.norm.length < 2) return false;
  if (t.norm.length === 2 && !DOMAIN_TERMS.has(t.norm) && !/[#+]/.test(t.norm)) return false;
  return true;
}

function isTech(t: Tok): boolean {
  return DOMAIN_TERMS.has(t.norm) || DOMAIN_TERMS.has(t.stem);
}

function displayFor(t: Tok): string {
  const override = DISPLAY[t.norm];
  if (override) return override;
  const camel = /[a-z][A-Z]/.test(t.raw);
  const caps = /^[A-Z]{2,5}$/.test(t.raw);
  return camel || caps ? t.raw : t.raw.toLowerCase();
}

function isBoostedCase(t: Tok, segmentIsUpper: boolean): boolean {
  if (segmentIsUpper) return false;
  return /[a-z][A-Z]/.test(t.raw) || /^[A-Z]{2,5}$/.test(t.raw);
}

const KNOWN_PHRASE_STEMS = new Set(
  KNOWN_PHRASES.map((p) =>
    p
      .split(" ")
      .map((w) => stem(TOKEN_ALIAS[w] ?? w))
      .join(" ")
  )
);

/* -------------------------------------------------------------------------- */
/*                         Keyword extraction & match                         */
/* -------------------------------------------------------------------------- */

interface UniStat {
  stem: string;
  display: string;
  count: number;
  first: number;
  tech: boolean;
  boosted: boolean;
}

interface BiStat {
  stems: string;
  a: string;
  b: string;
  display: string;
  count: number;
  first: number;
  techCount: number;
}

const MAX_KEYWORDS = 25;
const MIN_KEYWORDS = 15;

export function extractKeywords(jd: string): Omit<JdKeyword, "matched">[] {
  const rawSegments = preprocess(jd).split(SEGMENT_SPLIT);
  const uni = new Map<string, UniStat>();
  const bi = new Map<string, BiStat>();
  let position = 0;

  for (const rawSeg of rawSegments) {
    const toks = tokenizeSegment(rawSeg);
    if (toks.length === 0) continue;
    const letters = rawSeg.replace(/[^A-Za-z]/g, "");
    const segmentIsUpper = letters.length > 3 && letters === letters.toUpperCase();

    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      position++;
      if (!isEligible(t)) continue;

      const boosted = isBoostedCase(t, segmentIsUpper);
      const existing = uni.get(t.stem);
      if (existing) {
        existing.count++;
        existing.boosted = existing.boosted || boosted;
      } else {
        uni.set(t.stem, {
          stem: t.stem,
          display: displayFor(t),
          count: 1,
          first: position,
          tech: isTech(t),
          boosted,
        });
      }

      const next = toks[i + 1];
      if (next && isEligible(next) && next.stem !== t.stem) {
        const key = `${t.stem} ${next.stem}`;
        const b = bi.get(key);
        if (b) {
          b.count++;
        } else {
          bi.set(key, {
            stems: key,
            a: t.stem,
            b: next.stem,
            display: `${displayFor(t)} ${displayFor(next)}`,
            count: 1,
            first: position,
            techCount: (isTech(t) ? 1 : 0) + (isTech(next) ? 1 : 0),
          });
        }
      }
    }
  }

  // Bigrams: keep real phrases only.
  const phrases = [...bi.values()]
    .filter((b) => b.count >= 2 || KNOWN_PHRASE_STEMS.has(b.stems) || b.techCount === 2)
    .map((b) => ({
      keyword: b.display,
      stem: b.stems,
      kind: "phrase" as const,
      count: b.count,
      first: b.first,
      weight: b.count * 2.5 * (1 + 0.5 * b.techCount) + (KNOWN_PHRASE_STEMS.has(b.stems) ? 3 : 0),
      parts: [b.a, b.b],
    }));

  // Order matters when deduping: strongest phrases claim their words first.
  phrases.sort((x, y) => y.weight - x.weight || x.first - y.first);
  const topPhrases = phrases.slice(0, 10);

  const phraseWordCount = new Map<string, number>();
  for (const p of topPhrases) {
    for (const part of p.parts) {
      phraseWordCount.set(part, Math.max(phraseWordCount.get(part) ?? 0, p.count));
    }
  }

  // Unigrams: frequent, technical, or explicitly cased terms.
  const terms = [...uni.values()]
    .filter((u) => u.count >= 2 || u.tech || u.boosted)
    .filter((u) => {
      // Drop words that are fully "explained" by a selected phrase.
      const covered = phraseWordCount.get(u.stem);
      return covered === undefined || u.count > covered || u.tech;
    })
    .map((u) => ({
      keyword: u.display,
      stem: u.stem,
      kind: "term" as const,
      count: u.count,
      first: u.first,
      weight: u.count * (u.tech ? 3 : 1) * (u.boosted ? 1.5 : 1),
    }));

  const combined: { keyword: string; stem: string; kind: "term" | "phrase"; count: number; first: number; weight: number }[] = [
    ...topPhrases.map(({ parts: _parts, ...rest }) => rest),
    ...terms,
  ];
  combined.sort((x, y) => y.weight - x.weight || x.first - y.first);
  let selected = combined.slice(0, MAX_KEYWORDS);

  // Backfill with remaining meaningful single words if we are under the minimum.
  if (selected.length < MIN_KEYWORDS) {
    const used = new Set(selected.map((s) => s.stem));
    const usedParts = new Set(selected.filter((s) => s.kind === "phrase").flatMap((s) => s.stem.split(" ")));
    const filler = [...uni.values()]
      .filter((u) => !used.has(u.stem) && !usedParts.has(u.stem) && u.display.length >= 4)
      .sort((x, y) => x.first - y.first)
      .slice(0, MIN_KEYWORDS - selected.length)
      .map((u) => ({
        keyword: u.display,
        stem: u.stem,
        kind: "term" as const,
        count: u.count,
        first: u.first,
        weight: 0.5,
      }));
    selected = [...selected, ...filler];
  }

  const highCut = Math.ceil(selected.length * 0.4);
  return selected.map(({ first: _first, ...k }, idx) => ({ ...k, highImpact: idx < highCut }));
}

function buildResumeStream(resume: string): string {
  const parts = segmentsOf(resume).map((seg) => seg.map((t) => t.stem).join(" "));
  return ` ${parts.join(" | ")} `;
}

function analyzeKeywords(resume: string, jd: string): KeywordAudit {
  const base = extractKeywords(jd);
  const stream = buildResumeStream(resume);
  const keywords: JdKeyword[] = base.map((k) => ({ ...k, matched: stream.includes(` ${k.stem} `) }));
  const matched = keywords.filter((k) => k.matched);
  const missing = keywords.filter((k) => !k.matched);
  const totalWeight = keywords.reduce((s, k) => s + k.weight, 0);
  const matchedWeight = matched.reduce((s, k) => s + k.weight, 0);
  const score = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
  const jdWordCount = countWords(jd);
  return { keywords, matched, missing, score, jdWordCount, shortJd: jdWordCount < 80 };
}

/* -------------------------------------------------------------------------- */
/*                         Line, section & bullet parsing                     */
/* -------------------------------------------------------------------------- */

export function countWords(text: string): number {
  const m = text.match(/[A-Za-z0-9\u00C0-\u024F][^\s]*/g);
  return m ? m.length : 0;
}

const HEADING_WORDS: Record<SectionKey, string[]> = {
  experience: [
    "experience", "work experience", "professional experience", "employment", "employment history", "work history",
    "relevant experience", "professional background", "career history", "industry experience", "experience and projects",
    "work experience and projects", "career experience",
  ],
  education: [
    "education", "academic background", "education and training", "education and certifications", "education certifications",
    "academics", "academic qualifications", "certifications and education", "education and awards",
  ],
  skills: [
    "skills", "technical skills", "core competencies", "skills and tools", "skills tools", "technologies", "key skills", "tech stack",
    "competencies", "technical proficiencies", "skills and technologies", "core skills", "technical expertise", "areas of expertise",
    "skills and certifications", "tools and technologies",
  ],
  summary: [
    "summary", "professional summary", "profile", "about", "about me", "objective", "career objective", "executive summary",
    "career summary", "personal statement", "professional profile", "summary of qualifications",
  ],
  projects: [
    "projects", "personal projects", "selected projects", "side projects", "open source", "key projects", "academic projects",
    "projects and open source", "portfolio", "technical projects", "notable projects",
  ],
};

function normalizeHeading(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lookupHeading(normalized: string): SectionKey | null {
  if (!normalized) return null;
  for (const key of Object.keys(HEADING_WORDS) as SectionKey[]) {
    if (HEADING_WORDS[key].includes(normalized)) return key;
  }
  return null;
}

function detectHeading(line: string): SectionKey | null {
  if (!line) return null;
  const inline = line.match(/^([A-Za-z &/]{3,32}):\s*\S/);
  if (inline) {
    const hit = lookupHeading(normalizeHeading(inline[1]));
    if (hit) return hit;
  }
  if (line.length > 50 || /[.!?]$/.test(line)) return null;
  const n = normalizeHeading(line);
  if (n.split(" ").length > 5) return null;
  return lookupHeading(n);
}

interface ParsedLine {
  text: string;
  section: SectionKey | null;
  isHeading: boolean;
}

function parseLines(text: string): ParsedLine[] {
  const out: ParsedLine[] = [];
  let section: SectionKey | null = null;
  for (const rawLine of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.replace(/\t/g, " ").replace(/\s+/g, " ").trim();
    if (!line) continue;
    const heading = detectHeading(line);
    if (heading) {
      section = heading;
      // Inline form "Skills: a, b" keeps its content as a line in that section.
      const isInline = /:\s*\S/.test(line) && lookupHeading(normalizeHeading(line)) === null;
      out.push({ text: line, section, isHeading: !isInline });
      continue;
    }
    out.push({ text: line, section, isHeading: false });
  }
  return out;
}

const BULLET_RE = /^\s*(?:[•●▪■◦‣∙·]\s*|[*>\-–—]\s+|\d{1,2}[.)]\s+)/;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /(?:https?:\/\/|www\.)\S+/i;
const DATE_RANGE_RE =
  /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:[-–—]|to)\s*(?:(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}|present|current|now)\b/i;

function isMetaLine(body: string): boolean {
  return EMAIL_RE.test(body) || URL_RE.test(body) || DATE_RANGE_RE.test(body) || /\blinkedin\.com\b/i.test(body);
}

interface Bullet {
  text: string;
  firstWord: string;
}

function extractBullets(lines: ParsedLine[]): Bullet[] {
  const hasAnyHeading = lines.some((l) => l.isHeading);
  const prefixedCount = lines.filter(
    (l) => !l.isHeading && l.section !== "skills" && l.section !== "education" && BULLET_RE.test(l.text)
  ).length;
  // When the resume uses explicit bullet markers, trust them and ignore title/company lines.
  const explicitMode = prefixedCount >= 3;
  const bullets: { text: string }[] = [];
  let last = -1;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.isHeading) {
      last = -1;
      continue;
    }
    if (l.section === "skills" || l.section === "education") {
      last = -1;
      continue;
    }
    const hadPrefix = BULLET_RE.test(l.text);
    const body = l.text.replace(BULLET_RE, "").trim();
    const words = body.split(/\s+/).filter(Boolean).length;

    if (hadPrefix) {
      if (EMAIL_RE.test(body) || (URL_RE.test(body) && words < 6)) {
        last = -1;
        continue;
      }
      if (words >= 3) {
        bullets.push({ text: body });
        last = bullets.length - 1;
      } else {
        last = -1;
      }
      continue;
    }

    // Wrapped continuation of the previous bullet (common in PDF extraction).
    if (last >= 0 && /^[a-z(]/.test(body) && !/[.;!?]$/.test(bullets[last].text)) {
      bullets[last].text += ` ${body}`;
      continue;
    }

    if (explicitMode) {
      last = -1;
      continue;
    }

    // Heuristic mode: no bullet markers (e.g. text copied from a PDF).
    const inBulletSection = l.section === "experience" || l.section === "projects" || !hasAnyHeading;
    const letters = body.replace(/[^A-Za-z]/g, "");
    const allCaps = letters.length > 3 && letters === letters.toUpperCase();
    const next = lines[i + 1];
    const looksLikeTitle =
      isMetaLine(body) ||
      (next !== undefined && !next.isHeading && DATE_RANGE_RE.test(next.text) && words < 14) ||
      (!/[.;]$/.test(body) && /[,|\u2014\u2013]/.test(body) && words < 14 && !ACTION_VERBS.has((body.split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z]/g, "")));
    if (inBulletSection && words >= 6 && words <= 60 && !allCaps && !looksLikeTitle) {
      bullets.push({ text: body });
      last = bullets.length - 1;
    } else {
      last = -1;
    }
  }

  return bullets.map((b) => ({
    text: b.text,
    firstWord: (b.text.split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z]/g, ""),
  }));
}

/* -------------------------------------------------------------------------- */
/*                              Impact auditing                               */
/* -------------------------------------------------------------------------- */

function stripNoiseForMetrics(text: string): string {
  return text
    .replace(EMAIL_RE, " ")
    .replace(URL_RE, " ")
    .replace(/\+?\d[\d\s().-]{8,}\d/g, " ") // phone-like
    .replace(/\b(?:19|20)\d{2}\b/g, " "); // years
}

const METRIC_PATTERNS: RegExp[] = [
  /\d+(?:[.,]\d+)?\s?%/g, // 28%
  /[$€£]\s?\d[\d,.]*\s?(?:[kKmMbB]\b)?/g, // $1.2M
  /\b\d+(?:\.\d+)?\s?x\b/gi, // 3x
  /\b\d+(?:[.,]\d+)?\s?[kKmMbB]\+?(?=\W|$)/g, // 50k, 2M
  /\b\d{1,3}(?:,\d{3})+\b/g, // 10,000
  /\b\d{2,}\+?\b/g, // 40 / 300+
  /\b\d\s+(?:[a-z]{4,}s)\b/gi, // 5 engineers
];

function countMetrics(text: string): number {
  const cleaned = stripNoiseForMetrics(text);
  const claimed = new Array<boolean>(cleaned.length).fill(false);
  let count = 0;
  for (const re of METRIC_PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(cleaned)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      const start = m.index;
      const end = start + m[0].length;
      let overlap = false;
      for (let i = start; i < end; i++) {
        if (claimed[i]) {
          overlap = true;
          break;
        }
      }
      if (overlap) continue;
      for (let i = start; i < end; i++) claimed[i] = true;
      count++;
    }
  }
  return count;
}

interface WeakPattern {
  label: string;
  re: RegExp;
  replacements: string[];
}

const WEAK_PATTERNS: WeakPattern[] = [
  { label: "responsible for", re: /\bresponsible\s+for\b/gi, replacements: ["Led", "Owned", "Drove", "Managed end-to-end"] },
  { label: "helped with", re: /\b(?:help|helped|helping)\s+(?:with|to|out)\b/gi, replacements: ["Contributed to", "Accelerated", "Enabled", "Co-built"] },
  { label: "worked on", re: /\bworked\s+(?:on|with)\b/gi, replacements: ["Built", "Developed", "Shipped", "Engineered"] },
  { label: "duties included", re: /\b(?:duties|responsibilities)\s+(?:included|include)\b/gi, replacements: ["Delivered", "Executed", "Owned"] },
  { label: "assisted", re: /\bassist(?:ed|ing)?(?:\s+(?:with|in|on))?\b/gi, replacements: ["Supported", "Partnered with", "Co-led", "Enabled"] },
  { label: "involved in", re: /\binvolved\s+in\b/gi, replacements: ["Drove", "Contributed to", "Co-led"] },
  { label: "participated in", re: /\bparticipated\s+in\b/gi, replacements: ["Contributed to", "Co-led", "Drove"] },
  { label: "tasked with", re: /\btasked\s+with\b/gi, replacements: ["Delivered", "Owned", "Executed"] },
  { label: "in charge of", re: /\bin\s+charge\s+of\b/gi, replacements: ["Led", "Directed", "Oversaw"] },
];

function findWeakPhrases(lines: ParsedLine[]): WeakFinding[] {
  const findings: WeakFinding[] = [];
  for (const l of lines) {
    if (l.isHeading) continue;
    const text = l.text.replace(BULLET_RE, "").trim();
    for (const p of WEAK_PATTERNS) {
      p.re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = p.re.exec(text)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        const from = Math.max(0, start - 60);
        const to = Math.min(text.length, end + 70);
        findings.push({
          label: p.label,
          matchedText: m[0],
          contextBefore: (from > 0 ? "…" : "") + text.slice(from, start),
          contextAfter: text.slice(end, to) + (to < text.length ? "…" : ""),
          replacements: p.replacements,
        });
      }
    }
  }
  return findings;
}

function analyzeImpact(lines: ParsedLine[]): ImpactAudit {
  const bullets = extractBullets(lines);

  let strongStartCount = 0;
  let metricBulletCount = 0;
  let totalMetricsFound = 0;
  const bulletsWithoutMetric: string[] = [];
  const bulletsWithoutStrongVerb: { text: string; firstWord: string }[] = [];

  for (const b of bullets) {
    const verb = b.firstWord;
    const weakStart = WEAK_STARTERS.has(verb);
    const strong = !weakStart && (ACTION_VERBS.has(verb) || (/ed$/.test(verb) && verb.length > 4));
    if (strong) strongStartCount++;
    else bulletsWithoutStrongVerb.push({ text: b.text, firstWord: verb || "(none)" });

    const metrics = countMetrics(b.text);
    totalMetricsFound += metrics;
    if (metrics > 0) metricBulletCount++;
    else bulletsWithoutMetric.push(b.text);
  }

  const weakFindings = findWeakPhrases(lines);
  const breakdownMap = new Map<string, WeakBreakdown>();
  for (const f of weakFindings) {
    const existing = breakdownMap.get(f.label);
    if (existing) existing.count++;
    else breakdownMap.set(f.label, { label: f.label, count: 1, replacements: f.replacements });
  }
  const weakBreakdown = [...breakdownMap.values()].sort((a, b) => b.count - a.count);
  const weakCount = weakFindings.length;

  const n = bullets.length;
  const strongStartPct = n ? Math.round((strongStartCount / n) * 100) : 0;
  const metricPct = n ? Math.round((metricBulletCount / n) * 100) : 0;

  const sv = Math.min(1, strongStartPct / 70);
  const mv = Math.min(1, metricPct / 50);
  const wp = Math.max(0, 1 - weakCount / 4);
  const score = Math.round(35 * sv + 45 * mv + 20 * wp);

  return {
    bulletCount: n,
    strongStartCount,
    metricBulletCount,
    strongStartPct,
    metricPct,
    totalMetricsFound,
    weakFindings,
    weakCount,
    weakBreakdown,
    bulletsWithoutMetric,
    bulletsWithoutStrongVerb,
    score,
  };
}

/* -------------------------------------------------------------------------- */
/*                           Structure auditing                               */
/* -------------------------------------------------------------------------- */

const DEGREE_RE = /\b(?:bachelor|master|b\.?s\.?c?|m\.?s\.?c?|ph\.?d|mba|b\.?a\.?|associate|diploma|university|college)\b/i;
const LINKEDIN_RE = /linkedin/i;
const PORTFOLIO_RE =
  /github|gitlab|bitbucket|behance|dribbble|\bportfolio\b|https?:\/\/(?!(?:www\.)?linkedin)\S+|\bwww\.(?!linkedin)\S+/i;

function analyzeStructure(resume: string, lines: ParsedLine[]): StructureAudit {
  const wordCount = countWords(resume);
  let wordCountStatus: StructureAudit["wordCountStatus"] = "ideal";
  let factor = 1;
  if (wordCount < IDEAL_WORDS.min) {
    wordCountStatus = "short";
    factor = wordCount / IDEAL_WORDS.min;
  } else if (wordCount > IDEAL_WORDS.max) {
    wordCountStatus = "long";
    factor = Math.max(0.3, 1 - (wordCount - IDEAL_WORDS.max) / 700);
  }
  const wordCountMaxPoints = 30;
  const wordCountPoints = Math.round(wordCountMaxPoints * factor * 10) / 10;

  const headingSet = new Set<SectionKey>();
  for (const l of lines) if (l.section && (l.isHeading || /:\s*\S/.test(l.text))) headingSet.add(l.section);

  const contentExperience = DATE_RANGE_RE.test(resume);
  const contentEducation = DEGREE_RE.test(resume);
  const contentSkills = /\bskills\b/i.test(resume);

  const mk = (key: string, label: string, max: number, viaHeading: boolean, viaContent: boolean): CheckItem => {
    const found = viaHeading || viaContent;
    const points = viaHeading ? max : viaContent ? max * 0.5 : 0;
    return { key, label, found, viaHeading, points, maxPoints: max };
  };

  const sections: CheckItem[] = [
    mk("experience", "Experience", 12, headingSet.has("experience"), contentExperience),
    mk("education", "Education", 10, headingSet.has("education"), contentEducation),
    mk("skills", "Skills", 10, headingSet.has("skills"), contentSkills),
    mk(
      "summary-projects",
      "Summary or Projects",
      8,
      headingSet.has("summary") || headingSet.has("projects"),
      false
    ),
  ];

  const emailFound = EMAIL_RE.test(resume);
  const linkedinFound = LINKEDIN_RE.test(resume);
  const portfolioFound = PORTFOLIO_RE.test(resume);
  const contact: CheckItem[] = [
    { key: "email", label: "Email address", found: emailFound, points: emailFound ? 12 : 0, maxPoints: 12 },
    { key: "linkedin", label: "LinkedIn profile", found: linkedinFound, points: linkedinFound ? 10 : 0, maxPoints: 10 },
    { key: "github", label: "GitHub / portfolio link", found: portfolioFound, points: portfolioFound ? 8 : 0, maxPoints: 8 },
  ];

  const total =
    wordCountPoints + sections.reduce((s, c) => s + c.points, 0) + contact.reduce((s, c) => s + c.points, 0);

  return {
    wordCount,
    wordCountStatus,
    wordCountPoints,
    wordCountMaxPoints,
    sections,
    contact,
    score: Math.max(0, Math.min(100, Math.round(total))),
  };
}

/* -------------------------------------------------------------------------- */
/*                                Entry point                                 */
/* -------------------------------------------------------------------------- */

export function analyze(resumeText: string, jdText: string): AnalysisResult {
  const resume = resumeText.replace(/\r\n?/g, "\n");
  const lines = parseLines(resume);

  const keyword = analyzeKeywords(resume, jdText);
  const impact = analyzeImpact(lines);
  const structure = analyzeStructure(resume, lines);

  const overall = Math.round(
    keyword.score * WEIGHTS.keyword + impact.score * WEIGHTS.impact + structure.score * WEIGHTS.structure
  );

  return {
    overall: Math.max(0, Math.min(100, overall)),
    keyword,
    impact,
    structure,
    weights: { ...WEIGHTS },
    resumeWordCount: structure.wordCount,
  };
}
