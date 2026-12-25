import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Wallet } from "lucide-react";

import { CONTACT_EMAIL, SITE_NAME, TERMS_UPDATED } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `The terms that apply when you use ${SITE_NAME}.`,
  alternates: { canonical: "/terms" },
};

// Plain-language starter terms. Have a lawyer review them before you go live with real customers.
const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. About these terms",
    body: [
      `These Terms & Conditions ("Terms") apply when you create an account or use ${SITE_NAME} (the "Service"). By creating an account or using the Service you agree to them. If you do not agree, please do not use the Service.`,
    ],
  },
  {
    title: "2. What the Service does",
    body: [
      "The Service helps you record your loans and see calculations such as EMI, amortization schedules, interest forecasts, part-payment impact and foreclosure amounts. It also shows an estimated credit health indicator.",
    ],
  },
  {
    title: "3. Estimates only — not financial advice",
    body: [
      "All figures are estimates based on the information you enter and standard formulas. Your lender's own calculations, charges, rounding and statements are final and may differ from what you see here.",
      "Nothing in the Service is financial, tax, legal or investment advice. Please check important decisions, such as making a part-payment or closing a loan, with your lender or a qualified adviser.",
    ],
  },
  {
    title: "4. Credit score",
    body: [
      "The credit health score in the Service is an estimate calculated from the loans and payments you enter. It is not an official score from CIBIL, Experian, Equifax, CRIF High Mark or any other credit bureau, and it does not affect your actual credit report.",
      "If you enter your actual bureau score yourself, we store it only to show it back to you.",
    ],
  },
  {
    title: "5. Your account",
    body: [
      "You must provide accurate information when you register and keep your password confidential. You are responsible for activity under your account. Tell us promptly if you think someone else has accessed it.",
      "You must be at least 18 years old, or the age of majority where you live, to use the Service.",
    ],
  },
  {
    title: "6. Your data",
    body: [
      "You own the loan and payment information you enter. We store it in your account so you can see it on any device, and each account can see only its own data.",
      "You can export your data (Excel, PDF or a JSON backup) from Settings at any time. You can ask us to delete your account and data using the contact details below.",
      "We do not sell your personal information.",
    ],
  },
  {
    title: "7. Acceptable use",
    body: [
      "Do not misuse the Service. This includes trying to access another person's account or data, interfering with or overloading the Service, attempting to break its security, or using it for anything unlawful.",
    ],
  },
  {
    title: "8. Availability and changes",
    body: [
      "We work to keep the Service available and accurate, but we do not promise it will be uninterrupted or error-free. We may change, add or remove features, and may update these Terms. When we make a material change we will update the date on this page; continuing to use the Service means you accept the updated Terms.",
    ],
  },
  {
    title: "9. Limitation of liability",
    body: [
      'The Service is provided "as is" and "as available". To the fullest extent permitted by law, we are not liable for any loss or damage — including financial loss, missed payments or penalties — that results from relying on the estimates or other content in the Service, or from the Service being unavailable.',
      "Nothing in these Terms limits any liability that cannot be limited by law.",
    ],
  },
  {
    title: "10. Suspension and termination",
    body: [
      "You may stop using the Service and delete your account at any time. We may suspend or close an account that breaks these Terms or puts the Service or other users at risk.",
    ],
  },
  {
    title: "11. Governing law",
    body: ["These Terms are governed by the laws of India. Courts in India will have jurisdiction over any dispute, unless the law says otherwise."],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#05080a] text-white antialiased">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-500/10 to-transparent" />

      <header className="relative border-b border-white/5">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Link href="/" className="group inline-flex items-center gap-2.5" aria-label={`${SITE_NAME} home`}>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-white shadow-lg shadow-emerald-500/20 transition group-hover:scale-105">
              <Wallet size={18} />
            </span>
            <span className="text-base font-semibold tracking-tight">{SITE_NAME}</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/50 transition hover:text-white">
            <ArrowLeft size={14} /> Back to home
          </Link>
        </div>
      </header>

      <main className="relative mx-auto max-w-3xl px-5 py-14">
        <p className="text-sm font-medium text-emerald-300">Legal</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Terms &amp; Conditions</h1>
        <p className="mt-3 text-sm text-white/45">Last updated: {TERMS_UPDATED}</p>

        <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 text-sm leading-relaxed text-emerald-100/80">
          <strong className="font-semibold text-emerald-200">In short:</strong> {SITE_NAME} gives you estimates to help you plan your loans. It is not financial
          advice, your lender&apos;s figures always win, and your data stays in your own account.
        </div>

        <div className="mt-10 space-y-9">
          {SECTIONS.map((s) => (
            <section key={s.title}>
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-white/65">
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}

          <section>
            <h2 className="text-lg font-semibold">12. Contact</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              {CONTACT_EMAIL ? (
                <>
                  Questions about these Terms, or want your data deleted? Email us at{" "}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-300 hover:underline">
                    {CONTACT_EMAIL}
                  </a>
                  .
                </>
              ) : (
                "Questions about these Terms, or want your data deleted? Please contact the operator of this service."
              )}
            </p>
          </section>
        </div>
      </main>

      <footer className="relative border-t border-white/5 px-5 py-8 text-center text-xs text-white/35">
        © {new Date().getFullYear()} {SITE_NAME}. Estimates only, not financial advice.
      </footer>
    </div>
  );
}
