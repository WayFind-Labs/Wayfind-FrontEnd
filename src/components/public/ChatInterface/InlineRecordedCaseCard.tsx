"use client";

interface InlineRecordedCaseCardProps { caseReference: string }

export function InlineRecordedCaseCard({ caseReference }: InlineRecordedCaseCardProps) {
  return (
    <div className="inline-case-card inline-recorded-case-card" role="status">
      <p className="t-label">Report recorded</p>
      <p>Wayfind reference</p>
      <strong>{caseReference}</strong>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => void navigator.clipboard?.writeText(caseReference)}>
        Copy reference
      </button>
    </div>
  );
}
