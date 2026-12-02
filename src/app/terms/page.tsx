import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE_CONFIG } from "@/lib/monetization";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: `Terms of use for ${SITE_CONFIG.siteName}, the free browser-based ATS resume checker.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="December 2, 2026">
      <section>
        <h2>Acceptance</h2>
        <p>
          By using {SITE_CONFIG.siteName} you agree to these terms. If you do not agree, please do not use the site.
        </p>
      </section>

      <section>
        <h2>What the tool does</h2>
        <p>
          {SITE_CONFIG.siteName} is a free tool that estimates how well a resume matches a job description and gives writing
          suggestions. Scores are heuristic estimates for guidance only. Different employers and applicant tracking systems
          behave differently, and we do not guarantee interviews, job offers, or any particular outcome.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          You keep all rights to your resume and job description text. It is processed in your browser and is not uploaded to
          us. You are responsible for the accuracy of what you put on your resume and for only claiming skills you have.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <ul>
          <li>Do not attempt to disrupt, overload, or reverse engineer the service in a harmful way.</li>
          <li>Do not use the tool or the share card to mislead others or to harass anyone.</li>
          <li>Do not use the site for anything unlawful.</li>
        </ul>
      </section>

      <section>
        <h2>Third-party links and ads</h2>
        <p>
          The site may include advertising and affiliate links to third-party products. We do not control those sites and are
          not responsible for their content, products or policies. We may earn a commission from qualifying purchases.
        </p>
      </section>

      <section>
        <h2>Disclaimer and liability</h2>
        <p>
          The service is provided &ldquo;as is&rdquo; without warranties of any kind. To the fullest extent permitted by law,
          {" "}{SITE_CONFIG.siteName} and its operators are not liable for any indirect or consequential loss arising from your
          use of the site or reliance on its results.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms from time to time; continued use means you accept the updated terms. Contact us at{" "}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`}>{SITE_CONFIG.contactEmail}</a>. See also our{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </section>
    </LegalPage>
  );
}
