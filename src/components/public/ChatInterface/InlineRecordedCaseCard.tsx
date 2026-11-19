"use client";
import { useState } from "react";

interface InlineRecordedCaseCardProps { caseReference: string; submittedAt?: string; onStartAnother?: () => Promise<void>; isProcessing?: boolean }

export function InlineRecordedCaseCard({ caseReference, submittedAt, onStartAnother, isProcessing }: InlineRecordedCaseCardProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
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
      <p className="t-label">Report recorded</p>
      <p>Wayfind reference</p>
      <strong>{caseReference}</strong>
      {submittedAt && <p>Recorded {new Date(submittedAt).toLocaleString()}</p>}
      <p>This is a Wayfind report reference, not an official police case number. Contact local authorities directly if you have not already.</p>
      <p>Reports are reviewed irregularly. Wayfind cannot guarantee monitoring or a response time. For a report question or data request, email <a href="mailto:contact@wayfind.com">contact@wayfind.com</a> and include this reference.</p>
      <div className="msg-agent-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyReference()}>
          {copied ? "Copied" : "Copy reference"}
        </button>
        {onStartAnother && <button type="button" className="btn btn-secondary btn-sm" disabled={isProcessing} onClick={() => void onStartAnother()}>
          Dismiss receipt and start another report
        </button>}
      </div>
      {onStartAnother && <p>Starting another report keeps this recorded report saved.</p>}
      {copyFailed && <p role="alert">Copy unavailable. Select the reference above to copy it manually.</p>}
    </div>
  );
}
