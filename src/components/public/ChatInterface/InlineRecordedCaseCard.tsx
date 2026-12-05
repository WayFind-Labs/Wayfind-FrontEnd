"use client";
import { useState } from "react";
import { PrivateImageUpload } from "./PrivateImageUpload";

const privateMediaEnabled = process.env.NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS === "true";

interface InlineRecordedCaseCardProps { caseReference: string; submittedAt?: string; onStartAnother?: () => Promise<void>; isProcessing?: boolean; schemaVersion?: string }

export function InlineRecordedCaseCard({ caseReference, submittedAt, onStartAnother, isProcessing, schemaVersion }: InlineRecordedCaseCardProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const isRegistration = schemaVersion === "AdvanceChildRegistrationV1";
  const isMissing = schemaVersion === "MissingChildReportV1";
  async function copyReference() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(caseReference);
      } else {
        const input = document.createElement("textarea");
        input.value = caseReference;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const successful = document.execCommand("copy");
        input.remove();
        if (!successful) throw new Error("clipboard unavailable");
      }
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }
  return (
    <div className="inline-case-card inline-recorded-case-card" role="status">
      <p className="t-label">{isRegistration ? "Registration recorded" : "Report recorded"}</p>
      <p>Wayfind reference</p>
      <strong>{caseReference}</strong>
      {submittedAt && <p>Recorded {new Date(submittedAt).toLocaleString()}</p>}
      {isRegistration ? (
        <p>This registration stores the details you supplied. It does not verify guardianship or monitor the child.</p>
      ) : (
        <p>This is a Wayfind report reference, not an official police case number. Contact local authorities directly if you have not already.</p>
      )}
      {isMissing && <p>Wayfind has not started a search or contacted authorities.</p>}
      <p>Reports are reviewed irregularly. Wayfind cannot guarantee monitoring or a response time. For a report question or data request, email <a href="mailto:contact@wayfind.com">contact@wayfind.com</a> and include this reference.</p>
      <div className="msg-agent-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyReference()}>
          {copied ? "Copied" : "Copy reference"}
        </button>
        {onStartAnother && <button type="button" className="btn btn-secondary btn-sm" disabled={isProcessing} onClick={() => void onStartAnother()}>
          {isRegistration ? "Dismiss and register another child" : "Dismiss receipt and start another report"}
        </button>}
      </div>
      {onStartAnother && <p>Starting another {isRegistration ? "registration" : "report"} keeps this record saved.</p>}
      {copyFailed && <p role="alert">Copy unavailable. Select the reference above to copy it manually.</p>}
      {privateMediaEnabled && <PrivateImageUpload caseReference={caseReference} />}
    </div>
  );
}
