"use client";
import { useState } from "react";

interface InlineRecordedCaseCardProps { caseReference: string }

export function InlineRecordedCaseCard({ caseReference }: InlineRecordedCaseCardProps) {
  const [copied, setCopied] = useState(false);
  async function copyReference() {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(caseReference);
      else throw new Error("clipboard unavailable");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="inline-case-card inline-recorded-case-card" role="status">
      <p className="t-label">Report recorded</p>
      <p>Wayfind reference</p>
      <strong>{caseReference}</strong>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyReference()}>
        {copied ? "Copied" : "Copy reference"}
      </button>
    </div>
  );
}
