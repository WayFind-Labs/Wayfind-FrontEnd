"use client";

import { useEffect, useRef, useState } from "react";
import type { ConversationTurn } from "@/types/public";
import { AgentEvent, getCachedSession, getSessionSnapshot, sendUserMessage, sendFormResponse } from "@/lib/api/client";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";

export type ChatScenario = "register" | "search" | "found";

const examples = [
  "I found a child alone near Saddar",
];
const CALL_RETURN_KEY = "wayfind_karachi_call_opened";

interface ChatInterfaceProps {
  /** Pre-seed text sent automatically on mount to establish intent context */
  seedMessage?: string;
  /** Visual scenario context for the sub-header pill */
  scenario?: ChatScenario;
  /** Called when user wants to go back to the landing page */
  onBack?: () => void;
}

const SCENARIO_LABELS: Record<ChatScenario, { label: string; color: string }> = {
  register: { label: "Registering a child", color: "accent" },
  search:   { label: "Reporting a missing child", color: "error" },
  found:    { label: "Found a child", color: "teal" },
};

export function ChatInterface({ seedMessage, scenario, onBack }: ChatInterfaceProps = {}) {
  const [messages, setMessages] = useState<ConversationTurn[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCallReturn, setShowCallReturn] = useState(false);
  const seededRef = useRef(false);

  useEffect(() => {
    const showReturnPrompt = () => {
      if (sessionStorage.getItem(CALL_RETURN_KEY) === "1") setShowCallReturn(true);
    };
    showReturnPrompt();
    window.addEventListener("focus", showReturnPrompt);
    document.addEventListener("visibilitychange", showReturnPrompt);
    return () => {
      window.removeEventListener("focus", showReturnPrompt);
      document.removeEventListener("visibilitychange", showReturnPrompt);
    };
  }, []);

  const noteCallOpened = () => {
    sessionStorage.setItem(CALL_RETURN_KEY, "1");
    setShowCallReturn(true);
  };

  // Restore the server-owned draft or receipt before starting a new turn.
  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    if (!getCachedSession()) {
      if (seedMessage) void handleSend(seedMessage);
      return;
    }
    setIsProcessing(true);
    void getSessionSnapshot()
      .then(async (events) => {
        if (events && events.length > 0) processEvents(events);
        else if (seedMessage) await handleSend(seedMessage);
      })
      .catch((restoreError) => {
        setError(restoreError instanceof Error ? restoreError.message : "Could not restore this conversation.");
      })
      .finally(() => setIsProcessing(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processEvents = (events: AgentEvent[]) => {
    const newTurns: ConversationTurn[] = [];

    for (const evt of events) {
      const timestamp = new Date().toISOString();
      const uniqueId = `agent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (evt.type === "assistant_message" && evt.content) {
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.content,
          status: "completed",
          timestamp,
          draftId: evt.draft_id,
          optionalField: evt.optional_field,
        });
      } else if (evt.type === "request_information" && evt.fields && evt.fields.length > 0) {
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.content || "Please provide the following details to help us proceed:",
          status: "completed",
          timestamp,
          formFields: evt.fields,
        });
      } else if (evt.type === "request_image") {
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.content || "Please attach a photo if available:",
          status: "completed",
          timestamp,
          requiresImage: true,
        });
      } else if (evt.type === "review_pending") {
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.content || "Your case has been forwarded to our shelter verification team.",
          status: "completed",
          timestamp,
          caseReference: evt.case_reference,
          confidenceTier: evt.confidence_tier,
          reviewPending: true,
        });
      } else if (evt.type === "request_confirmation") {
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.content || "Review the report and confirm when ready.",
          status: "completed",
          timestamp,
          requiresConfirmation: true,
          draftId: evt.draft_id,
          schemaVersion: evt.schema_version,
        });
      } else if (evt.type === "submission_complete") {
        const reference = evt.record_id || evt.case_reference;
        if (!reference) continue;
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.schema_version === "MissingChildReportV1"
            ? "Your missing-child report has been recorded. Keep this reference for follow-up. Wayfind has not started a search."
            : evt.schema_version === "AdvanceChildRegistrationV1"
              ? "The advance registration has been recorded. Keep this reference for follow-up."
              : "Your found-child report has been recorded. Keep this reference for follow-up.",
          status: "completed",
          timestamp,
          caseReference: reference,
          recordedReport: true,
          submittedAt: evt.submitted_at,
          schemaVersion: evt.schema_version,
        });
      } else if (evt.type === "error" && (evt.message || evt.content)) {
        newTurns.push({
          id: uniqueId,
          role: "agent",
          content: evt.message || evt.content || "An error occurred.",
          status: "error",
          timestamp,
        });
      }
    }

    if (newTurns.length > 0) {
      setMessages((current) => [...current, ...newTurns]);
    }
  };

  async function handleSend(content: string) {
    const now = new Date().toISOString();
    setMessages((current) => [
      ...current,
      { id: `user-${Date.now()}`, role: "user", content, status: "completed", timestamp: now },
    ]);
    setIsProcessing(true);
    setError(null);

    try {
      const events: AgentEvent[] = await sendUserMessage(content);
      if (!events || events.length === 0) {
        throw new Error("The assistant returned an empty response.");
      }
      processEvents(events);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The assistant could not be reached. Please check your connection."
      );
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleFormSubmit(formData: Record<string, unknown>, turnId?: string) {
    setIsProcessing(true);
    setError(null);

    try {
      const events: AgentEvent[] = await sendFormResponse(formData);
      if (!events || events.length === 0) throw new Error("The assistant returned an empty response.");
      const failedEvent = events.find((event) => event.type === "error");
      if (failedEvent) throw new Error(failedEvent.message || "The assistant could not save these details.");
      processEvents(events);
      if (turnId) {
        setMessages((current) => current.map((turn) =>
          turn.id === turnId ? { ...turn, formDataSubmitted: true } : turn
        ));
      }
      if ((formData.confirm_found_report === true || formData.confirm_report_only === true) && events.some((event) => event.type === "submission_complete")) {
        setMessages((current) => current.map((turn) => ({ ...turn, requiresConfirmation: false })));
      }
      if (formData.cancel_found_report === true || formData.cancel_report_only === true) {
        setMessages((current) => current.map((turn) => ({ ...turn, requiresConfirmation: false, formFields: undefined })));
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to send details. Please try again."
      );
      throw requestError;
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleImageUpload(mediaId: string) {
    setIsProcessing(true);
    setError(null);

    try {
      const events: AgentEvent[] = await sendUserMessage("", mediaId);
      if (events && events.length > 0) {
        processEvents(events);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to register image with the assistant."
      );
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleNewReport() {
    if (isProcessing) return;
    setIsProcessing(true);
    setError(null);
    try {
      const events = await sendFormResponse(scenario === "found" ? { new_found_report: true } : { new_report_only: true });
      const failedEvent = events.find((event) => event.type === "error");
      if (failedEvent) throw new Error(failedEvent.message || "Could not start a new report.");
      setMessages([]);
      processEvents(events);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not start a new report.");
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleSkip(field: string, turnId: string) {
    if (isProcessing) return;
    const allowed = scenario === "found"
      ? ["age", "clothing", "current_circumstances", "identifying_features"]
      : scenario === "search"
        ? ["age", "clothing", "identifying_features", "last_seen_time_description"]
        : ["identifying_features", "child_age"];
    if (!allowed.includes(field)) return;
    setIsProcessing(true);
    setError(null);
    try {
      const statusField = field === "age" ? "approx_age" : field;
      const events = await sendFormResponse(scenario === "found"
        ? { _field_statuses: { [statusField]: "unknown" } }
        : { _report_only_skip: field, draft_id: activeDraftId });
      const failedEvent = events.find((event) => event.type === "error");
      if (failedEvent) throw new Error(failedEvent.message || "Could not skip this detail.");
      setMessages((current) => [...current.map((turn) =>
        turn.id === turnId ? { ...turn, skipped: true } : turn
      ), { id: `user-skip-${Date.now()}`, role: "user", content: "Skipped this detail.", status: "completed", timestamp: new Date().toISOString() }]);
      processEvents(events);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not skip this detail.");
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleClearDraft(draftId: string) {
    if (isProcessing) return;
    setIsProcessing(true);
    setError(null);
    try {
      const events = await sendFormResponse(scenario === "found"
        ? { cancel_found_report: true, draft_id: draftId }
        : { cancel_report_only: true, draft_id: draftId });
      const failedEvent = events.find((event) => event.type === "error");
      if (failedEvent) throw new Error(failedEvent.message || "Could not clear this draft.");
      setMessages([]);
      processEvents(events);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not clear this draft.");
    } finally {
      setIsProcessing(false);
    }
  }

  const scenarioMeta = scenario ? SCENARIO_LABELS[scenario] : null;
  const activeDraftId = [...messages].reverse().find((message) => message.draftId)?.draftId;
  const hasRecordedReport = messages.some((message) => message.recordedReport);

  return (
    <section className={`agent-workspace${messages.length > 0 ? " has-messages" : ""}`} aria-labelledby="agent-title">
      {/* Back button + scenario pill when seeded from landing page */}
      {(onBack || scenarioMeta) && (
        <div className="agent-context-bar">
          {onBack && (
            <button type="button" className="agent-back-btn" onClick={onBack} aria-label="Back to home">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="18" height="18"><path d="M19 12H5" /><path d="m12 5-7 7 7 7" /></svg>
              Back
            </button>
          )}
          {scenarioMeta && (
            <span className={`badge badge-${scenarioMeta.color} agent-scenario-pill`}>
              {scenarioMeta.label}
            </span>
          )}
          {activeDraftId && !hasRecordedReport && (
            <button type="button" className="agent-back-btn" onClick={() => void handleClearDraft(activeDraftId)} disabled={isProcessing}>
              Clear draft
            </button>
          )}
        </div>
      )}

      {messages.length === 0 && !seedMessage && (
        <div className="agent-heading">
          <span className="agent-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4.5 7.5v9L12 21l7.5-4.5v-9L12 3Z" /><path d="m8 12 2.5 2.5L16 9" /></svg>
          </span>
          <p className="t-label">Wayfind assistant</p>
          <h1 id="agent-title" className="agent-title">What do you need help with?</h1>
          <p className="agent-description">Tell me what happened, who you are looking for, or where you need to safely bring a child. I will work out the right next step.</p>
        </div>
      )}

      {(scenario === "found" || scenario === "search") && (
        <aside className="found-child-safety" aria-label="Immediate safety guidance">
          {scenario === "search" ? (
            <>
              <p><strong>If the child may be in danger, call Karachi police at 15 now.</strong> For rescue, call 1122.</p>
              <div className="found-child-call-actions" aria-label="Karachi help numbers">
                <a href="tel:15" onClick={noteCallOpened}>Call police · 15</a>
                <a href="tel:1122" onClick={noteCallOpened}>Call rescue · 1122</a>
              </div>
              <p>Wayfind does not contact authorities or search for a child when you record a report.</p>
              {showCallReturn && <p role="status">Your draft is still open. Continue here when it is safe.</p>}
            </>
          ) : <>
          <strong>In Karachi, call for help before finishing this report.</strong>
          <p>If the child is in danger or seriously hurt, move to safety and call now.</p>
          <div className="found-child-call-actions" aria-label="Karachi help numbers">
            <a href="tel:15" onClick={noteCallOpened}>Call police · 15</a>
            <a href="tel:1122" onClick={noteCallOpened}>Call rescue · 1122</a>
            <a href="tel:1121" onClick={noteCallOpened}>Child-rights help · 1121</a>
          </div>
          <p>Outside Karachi? Call your local emergency service instead.</p>
          <p>Stay with the child in a visible public place. Do not take them home or share their photo or location online.</p>
          {showCallReturn ? (
            <p role="status">When you return from the phone app, continue your report here. Your draft is still open. Wayfind cannot tell whether the call connected.</p>
          ) : (
            <p>Wayfind does not make calls or contact authorities. Your draft stays here while you open the phone app.</p>
          )}
          </>}
        </aside>
      )}

      <div className="agent-conversation">
        {messages.length > 0 ? (
          <MessageList
            messages={messages}
            onFormSubmit={handleFormSubmit}
            onImageUpload={handleImageUpload}
            onConfirm={(draftId) => handleFormSubmit(scenario === "found"
              ? { confirm_found_report: true, draft_id: draftId }
              : { confirm_report_only: true, draft_id: draftId }).catch(() => {})}
            onCancel={handleClearDraft}
            onSkip={handleSkip}
            onStartAnother={handleNewReport}
            isProcessing={isProcessing}
            scenario={scenario}
          />
        ) : (
          <div className="agent-empty-space" aria-hidden="true" />
        )}
        {isProcessing && <div className="agent-processing" aria-live="polite"><span className="processing-dot" /> Wayfind is thinking</div>}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
      </div>

      <div className="agent-composer-wrap">
        {messages.length === 0 && !seedMessage && (
          <div className="prompt-examples" aria-label="Example prompts">
            <p className="prompt-examples-label">Try starting with</p>
            <div className="prompt-example-list">
              {examples.map((example) => (
                <button
                  key={example}
                  className="prompt-example"
                  type="button"
                  onClick={() => void handleSend(example)}
                >
                  {example}
                  <span aria-hidden="true">&#8594;</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <MessageInput onSend={handleSend} disabled={isProcessing} />
        <p className="agent-privacy">This MVP supports English conversation. Your messages are processed by Wayfind and its configured AI provider. A report is stored only after you confirm it. Reports are reviewed irregularly, with no guaranteed response time. Share only details needed to help the child.</p>
      </div>
    </section>
  );
}
