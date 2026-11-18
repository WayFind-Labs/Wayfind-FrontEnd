import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact Wayfind" };

export default function ContactPage() {
  return (
    <section className="info-page contact-page" aria-labelledby="contact-title">
      <div className="info-page-header">
        <p className="t-label">Wayfind contact</p>
        <h1 id="contact-title" className="t-page">Contact us</h1>
        <p className="t-body t-muted">For a report question, complaint, or data request, email the MVP administrator.</p>
      </div>
      <div className="legal-copy">
        <p><a href="mailto:contact@wayfind.com">contact@wayfind.com</a></p>
        <p>Include your Wayfind reference if you have one. Please avoid sending photos or unnecessary child details by email.</p>
        <p>Reports are reviewed irregularly. There is no guaranteed response or monitoring time. For immediate help, contact the appropriate local authority directly.</p>
      </div>
    </section>
  );
}
