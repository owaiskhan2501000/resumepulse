import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE_CONFIG } from "@/lib/monetization";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE_CONFIG.siteName} handles your data: your resume is processed in your browser and never uploaded.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 2, 2026">
      <section>
        <h2>The short version</h2>
        <p>
          {SITE_CONFIG.siteName} analyses your resume and job description entirely inside your web browser. We do not upload,
          store, or sell your resume, and we do not require an account.
        </p>
      </section>

      <section>
        <h2>Your resume and job description</h2>
        <ul>
          <li>Text you paste and PDFs you select are processed locally on your device.</li>
          <li>That content is never sent to our servers or to any AI or third-party service.</li>
          <li>Results exist only in your open browser tab and disappear when you close or refresh it.</li>
          <li>The downloadable score card is drawn locally. It contains only your score, verdict and a generic one-liner, never your resume text.</li>
        </ul>
      </section>

      <section>
        <h2>Information we may collect</h2>
        <p>
          Like most websites, our hosting provider may keep standard server logs (such as IP address, browser type and pages
          requested) for security and reliability. If we enable privacy-friendly analytics, they will record aggregate usage
          such as page views and will not include your resume content.
        </p>
      </section>

      <section>
        <h2>Cookies and advertising</h2>
        <p>
          The tool itself does not set tracking cookies. If we show ads (for example Google AdSense), third-party vendors,
          including Google, may use cookies to serve ads based on your prior visits to this and other websites. You can opt
          out of personalised advertising at{" "}
          <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or{" "}
          <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">aboutads.info</a>. Where required by law,
          we will ask for your consent first.
        </p>
      </section>

      <section>
        <h2>Affiliate links</h2>
        <p>
          Some links in the &ldquo;Recommended Resources&rdquo; section may be affiliate links. If you buy through them we may
          earn a commission at no extra cost to you. Clicking a link takes you to that company&rsquo;s website, which has its
          own privacy policy. We never share your resume with them.
        </p>
      </section>

      <section>
        <h2>Sharing features</h2>
        <p>
          When you choose &ldquo;Share on X&rdquo; or &ldquo;Share on LinkedIn&rdquo;, your browser opens that network with a
          pre-filled message containing your score and verdict. Nothing is posted unless you submit it there.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>{SITE_CONFIG.siteName} is not directed at children under 13 and we do not knowingly collect their information.</p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update this policy and will change the date above when we do. Questions? Email{" "}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`}>{SITE_CONFIG.contactEmail}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
