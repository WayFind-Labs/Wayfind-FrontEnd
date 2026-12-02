import type { Metadata } from "next";

export const metadata: Metadata = { title: "FAQ" };

const reportOnlyEnabled = process.env.NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES === "true";

const questions = [
  ["What can I ask Wayfind?", reportOnlyEnabled
    ? "Wayfind gives found-child safety guidance and helps record found-child, missing-child, and advance-registration details after your review. It does not search for children, confirm matches, or contact authorities."
    : "This prototype helps you record details when you find an unaccompanied child and gives immediate safety guidance. Missing-child reporting and advance registration are coming later."],
  ["Can Wayfind confirm a match?", "No. Wayfind does not currently search records or confirm identity. Any future match must be reviewed through an appropriate child-protection process."],
  ["What should I do in an emergency?", "In Karachi, call police at 15 or rescue at 1122. Outside Karachi, call the appropriate local emergency service. Wayfind does not dispatch help."],
  ["How is my message handled?", "Your message is processed by Wayfind and its configured AI provider. A report is stored only after you review and confirm it. The administrator reviews records irregularly, with no guaranteed response time."],
  ["Which languages can I use?", "The conversation supports English. Urdu and Roman Urdu are planned for a later release."],
];

export default function FaqPage() {
  return <section className="info-page" aria-labelledby="faq-title"><div className="info-page-header"><p className="t-label">Answers</p><h1 id="faq-title" className="t-page">Frequently asked questions</h1><p className="t-body t-muted">A short guide to using Wayfind safely.</p></div><div className="faq-list">{questions.map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>;
}
