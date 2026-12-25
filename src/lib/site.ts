// Set NEXT_PUBLIC_SITE_URL (e.g. https://emipilot.in) in Vercel once you have a domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "EMI Pilot";
export const SITE_TITLE = "EMI Pilot — Loan EMI Calculator, Part-Payment & Foreclosure Planner";
export const SITE_DESCRIPTION =
  "Free loan EMI calculator and tracker. See your amortization schedule, simulate part-payments, check foreclosure amount, forecast interest and track your credit health — in one private dashboard.";

// Shown on the landing page AND emitted as FAQPage JSON-LD, so they must stay identical.
export const FAQ = [
  {
    q: "What is EMI Pilot?",
    a: "EMI Pilot is a loan planning dashboard. You add your loans once and it shows your EMI schedule, interest forecast, outstanding balance, part-payment impact and foreclosure amount.",
  },
  {
    q: "How does the part-payment simulator work?",
    a: "Enter an amount, a date and your bank's prepayment charge. The simulator shows the interest you would save, the new EMI or tenure, and your outstanding principal after the payment — before you actually pay.",
  },
  {
    q: "Is my loan data private?",
    a: "Yes. Every account has its own dashboard and only that account can see its loans, payments and settings.",
  },
  {
    q: "Can I use it for home, car and personal loans?",
    a: "Yes. You can add any loan type, with fixed or floating interest, rate changes, EMI holidays, late fees and your bank's foreclosure and part-payment charges.",
  },
  {
    q: "Does EMI Pilot show my real credit score?",
    a: "It estimates your credit health from your repayment habits and lets you save your actual bureau score yourself. It does not fetch scores from CIBIL or other bureaus.",
  },
  {
    q: "Can I export my data?",
    a: "Yes. You can export your EMI schedule to Excel or PDF and download a full JSON backup from Settings.",
  },
] as const;

// Optional: set NEXT_PUBLIC_CONTACT_EMAIL so the Terms page shows a contact address.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
export const TERMS_UPDATED = "19 November 2026";
