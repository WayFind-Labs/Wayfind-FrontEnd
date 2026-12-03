import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy notice" };

const reportOnlyEnabled = process.env.NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES === "true";
const privateMediaEnabled = process.env.NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS === "true";

export default function PrivacyPage() {
  return (
    <section className="info-page legal-page" aria-labelledby="privacy-title">
      <div className="info-page-header">
        <p className="t-label">Your information</p>
        <h1 id="privacy-title" className="t-page">Privacy notice</h1>
        <p className="t-small">Updated December 3, 2026</p>
      </div>
      <div className="legal-copy">
        <h2>What is processed</h2>
        <p>Your chat messages are sent to Wayfind and its configured AI provider to guide the conversation. A record is stored in Wayfind’s database only after you review and confirm it. The finder or reporting adult provides a full name and phone number for possible follow-up. An advance registration includes a guardian’s full name and phone number. Contact details stay private and do not appear on the public receipt. Share only details needed for the report.</p>
        <h2>Who can see a record</h2>
        <p>The prototype administrator is the sole reviewer. Records are checked irregularly, with no guaranteed monitoring or response time. Wayfind does not automatically notify police, shelters, or child-protection services. Contact the appropriate local authority directly when help is needed.</p>
        <h2>How long it is kept</h2>
        <p>A found-child report remains until the administrator confirms relocation or reunion. The child details are then removed, while a closure reference, outcome, and time remain.</p>
        {reportOnlyEnabled && <p>Missing-child reports and advance registrations have no automatic expiry in this prototype. Contact us to ask for a record to be reviewed or removed. A registration does not verify guardianship or activate a search.</p>}
        {privateMediaEnabled ? (
          <p>Optional face and finger photos can be added after a report is recorded. The image is re-encoded to remove source metadata, encrypted before private object storage, and linked to the report. A finger photo is not a verified fingerprint scan. Images are not used for matching yet. Contact us with the report reference to request deletion.</p>
        ) : (
          <p>Conversation recording and photo upload are outside this prototype.</p>
        )}
        <h2>Your choices</h2>
        <p>You can correct details before confirming. For a record question, complaint, or data request, email <a href="mailto:contact@wayfind.com">contact@wayfind.com</a> with your Wayfind reference if available. Avoid emailing photos or unnecessary child details.</p>
      </div>
    </section>
  );
}
