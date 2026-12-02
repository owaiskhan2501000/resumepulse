/** Editorial copy shared by the visible page and the JSON-LD FAQ schema, so they never drift apart. */

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQS: FaqItem[] = [
  {
    q: "Is my resume uploaded or stored anywhere?",
    a: "No. ResumePulse runs entirely in your browser. Your resume text and PDF are processed on your own device, and nothing is sent to a server, stored, or shared with an AI service. The share card is also drawn locally and only contains your score, verdict and a generic one-liner, never your resume text.",
  },
  {
    q: "Is there really an ATS 'score' that employers see?",
    a: "Mostly no. Most applicant tracking systems parse your resume into fields and let recruiters search and filter it. They rarely auto-reject based on a single number. A score like ours is a practical proxy: it measures how well your resume matches a job description's keywords, how convincingly your bullets show results, and how cleanly a parser can read your structure.",
  },
  {
    q: "Why does my PDF come out wrong, or not parse at all?",
    a: "Text-based PDFs exported from Word or Google Docs parse well. PDFs made from scanned images, heavy multi-column layouts, text boxes, tables or icons often scramble the reading order or contain no selectable text at all. If your upload looks off, export a fresh single-column PDF, or paste your text directly.",
  },
  {
    q: "How long should my resume be?",
    a: "For most people, one page (roughly 400 to 850 words) is ideal, and two pages is fine with 10 or more years of relevant experience. Length matters less than relevance: cut old or unrelated roles and keep every bullet doing a job.",
  },
  {
    q: "Is keyword stuffing a good way to raise my score?",
    a: "No. Copying a job description into white text or listing skills you do not have can get you rejected by humans and flagged by modern systems. Add keywords only where they are true, in your Skills section and inside bullets that show how you used them.",
  },
  {
    q: "Does a higher score guarantee an interview?",
    a: "No tool can promise that. A higher score means your resume is easier to find, parse and understand for that specific job. Interviews still depend on your experience, the competition, timing and how well your story fits. Use the score as a guide for what to fix, then tailor again for each role.",
  },
];

export const FAST_FIXES: { title: string; body: string }[] = [
  {
    title: "Mirror the job description's exact wording",
    body: "If the posting says 'stakeholder management' and you wrote 'worked with managers', a keyword filter sees no match. Reuse the employer's phrasing for skills you genuinely have, in both your Skills section and your bullets.",
  },
  {
    title: "Put a number in at least half of your bullets",
    body: "Percentages, dollar amounts, team sizes, users, volume and time saved turn duties into evidence. 'Cut report time from 6 hours to 45 minutes' beats 'Responsible for reporting'.",
  },
  {
    title: "Start bullets with strong action verbs",
    body: "Led, built, shipped, reduced and automated read as ownership. Swap 'responsible for', 'helped with' and 'worked on' for verbs that show what you actually did.",
  },
  {
    title: "Use standard section headings and one column",
    body: "Experience, Education, Skills and Projects are what parsers look for. Creative headings, tables, text boxes and two-column layouts can scramble reading order and hide your content.",
  },
  {
    title: "Include a clean contact header and export a text-based PDF",
    body: "Email, phone, city and a LinkedIn or portfolio link should sit in the body of the page, not in the document header or an image. Export from Word or Google Docs so the text stays selectable.",
  },
];
