import type { Metadata } from "next";

export const metadata: Metadata = { title: "FAQ" };

const questions = [
  ["What can I ask Wayfind?", "This MVP helps you record details when you find an unaccompanied child and gives immediate safety guidance. Missing-child search and child registration are not available yet."],
  ["What is a Wayfind shelter?", "A Wayfind shelter is an authorized child-care or child-intake location where a child can be safely brought or information can be submitted to trained staff. Wayfind is not a general housing or local-assistance directory."],
  ["Can Wayfind confirm a match?", "No. Public users will not receive an unverified identity match. Any potential match must be reviewed through the appropriate child-protection process."],
  ["What should I do in an emergency?", "Contact local emergency services or a trusted child-protection authority immediately. Wayfind does not replace emergency response."],
  ["How is my message handled?", "Your message is processed by Wayfind and its configured AI provider. A report is stored only after you review and confirm it. The MVP administrator is the sole reviewer, but reports are checked irregularly with no guaranteed response time."],
  ["Which languages can I use?", "The conversational MVP supports English. Urdu and Roman Urdu support are planned for a later release."],
];

export default function FaqPage() {
  return <section className="info-page" aria-labelledby="faq-title"><div className="info-page-header"><p className="t-label">Answers</p><h1 id="faq-title" className="t-page">Frequently asked questions</h1><p className="t-body t-muted">A short guide to using Wayfind safely.</p></div><div className="faq-list">{questions.map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>;
}
