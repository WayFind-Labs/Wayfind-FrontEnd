"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { ConversationTurn } from "@/types/public";
import { InlineFormCard } from "./InlineFormCard";
import { InlineImageUploadCard } from "./InlineImageUploadCard";
import { InlineCaseReviewCard } from "./InlineCaseReviewCard";
import { InlineRecordedCaseCard } from "./InlineRecordedCaseCard";

interface MessageListProps {
  scenario?: "found" | "search" | "register";
  safetyNotice?: ReactNode;
  messages: ConversationTurn[];
  onFormSubmit?: (formData: Record<string, unknown>, turnId: string) => Promise<void>;
  onImageUpload?: (mediaId: string) => Promise<void>;
  onConfirm?: (draftId: string) => Promise<void>;
  onCancel?: (draftId: string) => Promise<void>;
  onSkip?: (field: string, turnId: string) => Promise<void>;
  onStartAnother?: () => Promise<void>;
  isProcessing?: boolean;
}

export function MessageList({
  scenario,
  safetyNotice,
  messages,
  onFormSubmit,
  onImageUpload,
  onConfirm,
  onCancel,
  onSkip,
  onStartAnother,
  isProcessing,
}: MessageListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const activeFormId = [...messages].reverse().find((message) => message.formFields)?.id;
  const activeConfirmationId = [...messages].reverse().find((message) => message.requiresConfirmation)?.id;
  const latestAgentId = [...messages].reverse().find((message) => message.role === "agent")?.id;

  useEffect(() => {
    if (messages.length <= 2) {
      listRef.current?.scrollTo({ top: 0 });
    } else {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages]);

  return (
    <div ref={listRef} className="message-list" aria-live="polite">
      {safetyNotice}
      {messages.map((message) => (
        <div
          key={message.id}
          className={message.role === "user" ? "message-row user" : "message-row agent"}
        >
          <div className={message.role === "user" ? "msg-user" : "msg-agent"}>
            {message.content && message.content.split("\n\n").filter(Boolean).map((paragraph, index) => (
              <p key={index} style={{ whiteSpace: "pre-line" }}>{paragraph}</p>
            ))}

            {/* Inline Form prompt from request_information */}
            {message.formFields && message.formFields.length > 0 && onFormSubmit && (
              <InlineFormCard
                fields={message.formFields}
                submitted={message.formDataSubmitted}
                disabled={isProcessing || message.id !== activeFormId}
                onSubmit={(data) => onFormSubmit(data, message.id)}
              />
            )}

            {/* Inline Photo upload prompt from request_image */}
            {message.requiresImage && onImageUpload && (
              <InlineImageUploadCard onImageUploaded={onImageUpload} />
            )}

            {/* Case review reference card from review_pending */}
            {message.reviewPending && message.caseReference && (
              <InlineCaseReviewCard
                caseReference={message.caseReference}
                confidenceTier={message.confidenceTier}
              />
            )}
            {message.recordedReport && message.caseReference && (
              <InlineRecordedCaseCard caseReference={message.caseReference} submittedAt={message.submittedAt} onStartAnother={onStartAnother} isProcessing={isProcessing} schemaVersion={message.schemaVersion} />
            )}
            {message.optionalField && !message.skipped && message.id === latestAgentId && onSkip && (
              <div className="msg-agent-actions">
                <button type="button" className="btn btn-secondary btn-sm" disabled={isProcessing} onClick={() => void onSkip(message.optionalField!, message.id)}>
                  Skip for now
                </button>
              </div>
            )}
            {message.requiresConfirmation && message.draftId && onConfirm && (
              <div className="msg-agent-actions">
                <button type="button" className="btn btn-primary btn-sm" disabled={isProcessing || message.id !== activeConfirmationId} onClick={() => void onConfirm(message.draftId!)}>
                  {scenario === "register" ? "Confirm and register" : "Confirm and record report"}
                </button>
                {onCancel && <button type="button" className="btn btn-secondary btn-sm" disabled={isProcessing || message.id !== activeConfirmationId} onClick={() => void onCancel(message.draftId!)}>
                  Clear draft
                </button>}
              </div>
            )}

            {message.status === "processing" && <span className="message-status">Thinking...</span>}

            {message.suggestedActions && message.suggestedActions.length > 0 && (
              <div className="msg-agent-actions">
                {message.suggestedActions.map((action) => (
                  <button key={action} className="btn btn-secondary btn-sm" type="button">
                    {action}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
