/**
 * Frontend API client for communicating with ShelterAppUiBackend.
 *
 * All backend URLs are loaded dynamically from environment variables
 * (NEXT_PUBLIC_BACKEND_URL or NEXT_PUBLIC_API_URL) so that in production
 * localhost can easily be replaced with the production URL.
 */

export interface AgentEvent {
  type:
    | "assistant_message"
    | "request_information"
    | "request_image"
    | "search_started"
    | "search_results"
    | "review_pending"
    | "submission_complete"
    | "request_confirmation"
    | "error";
  content?: string;
  fields?: string[];
  message?: string;
  results?: Array<Record<string, unknown>>;
  record_id?: string;
  submitted_at?: string;
  schema_version?: string;
  draft_id?: string;
  optional_field?: string;
  case_reference?: string;
  confidence_tier?: string;
  evidence?: Record<string, unknown>;
  media_id?: string;
}

export interface SessionData {
  sessionId: string;
  token: string;
}

const STORAGE_SESSION_KEY = "wayfind_session_id";
const STORAGE_TOKEN_KEY = "wayfind_session_token";

export function getCachedSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  const sessionId = sessionStorage.getItem(STORAGE_SESSION_KEY);
  const token = sessionStorage.getItem(STORAGE_TOKEN_KEY);
  return sessionId && token ? { sessionId, token } : null;
}

/**
 * Get base URL for backend from environment variables.
 * Defaults to http://localhost:8001 if not set.
 */
export function getBackendBaseUrl(): string {
  if (typeof window !== "undefined") {
    if (process.env.NEXT_PUBLIC_USE_SAME_ORIGIN_API === "true") {
      return window.location.origin;
    }
    return (
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ||
      "http://localhost:8001"
    );
  }
  return (
    process.env.BACKEND_INTERNAL_URL ||
    (process.env.BACKEND_INTERNAL_HOSTPORT
      ? `http://${process.env.BACKEND_INTERNAL_HOSTPORT}`
      : undefined) ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "http://localhost:8001"
  );
}

/**
 * Retrieve current active session or create a new session via backend POST /api/sessions.
 */
export async function getOrCreateSession(): Promise<SessionData> {
  const cached = getCachedSession();
  if (cached) return cached;

  const baseUrl = getBackendBaseUrl();
  const create = () => fetch(`${baseUrl}/api/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  let response = await create();
  if (response.status === 503) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    response = await create();
  }

  if (!response.ok) {
    throw new Error(response.status === 503
      ? "The conversation service is temporarily unavailable. Please try again shortly."
      : `Failed to initialize session (${response.status})`);
  }

  const data = (await response.json()) as { session_id: string; token: string };
  const sessionData: SessionData = {
    sessionId: data.session_id,
    token: data.token,
  };

  if (typeof window !== "undefined") {
    sessionStorage.setItem(STORAGE_SESSION_KEY, sessionData.sessionId);
    sessionStorage.setItem(STORAGE_TOKEN_KEY, sessionData.token);
  }

  return sessionData;
}

export async function getSessionSnapshot(): Promise<AgentEvent[] | null> {
  const session = getCachedSession();
  if (!session) return null;
  const response = await fetch(
    `${getBackendBaseUrl()}/api/sessions/${session.sessionId}/snapshot`,
    { headers: { Authorization: `Bearer ${session.token}` } }
  );
  if (response.status === 401 || response.status === 403 || response.status === 410) {
    clearSession();
    throw new Error("Your session expired. Start a new conversation.");
  }
  if (!response.ok) throw new Error("Could not restore this conversation. Please try again.");
  return (await response.json()) as AgentEvent[];
}

/**
 * Reset local session storage to begin a fresh conversation.
 */
export function clearSession(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_TOKEN_KEY);
  }
}

/**
 * Send a user message to the backend agent.
 */
export async function sendUserMessage(
  content: string,
  mediaId?: string
): Promise<AgentEvent[]> {
  const session = await getOrCreateSession();
  const baseUrl = getBackendBaseUrl();

  const response = await fetch(
    `${baseUrl}/api/sessions/${session.sessionId}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        content,
        media_id: mediaId || null,
      }),
    }
  );

  if (!response.ok) {
    if (response.status === 403 || response.status === 401 || response.status === 410) {
      // Do not replay a user turn into a fresh session: that can duplicate a
      // submission or apply a form answer to an unrelated draft.
      clearSession();
      throw new Error("Your session expired. Start a new conversation and resend this message.");
    }
    throw new Error("Unable to connect with the assistant. Please try again.");
  }

  return (await response.json()) as AgentEvent[];
}

/**
 * Upload an image to the backend safety intake pipeline.
 */
export async function uploadImage(file: File): Promise<{ mediaId: string }> {
  const session = await getOrCreateSession();
  const baseUrl = getBackendBaseUrl();

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    `${baseUrl}/api/sessions/${session.sessionId}/images`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error("Failed to upload image. Please check file type and size.");
  }

  const data = (await response.json()) as { media_id: string };
  return { mediaId: data.media_id };
}

export type PrivateImageKind = "face" | "left_hand" | "right_hand";

/** Read only the filled slots for this report; no image bytes leave private storage. */
export async function listPrivateImageSlots(caseReference: string): Promise<PrivateImageKind[]> {
  const session = getCachedSession();
  if (!session) throw new Error("Your report session has expired. Keep your reference and contact Wayfind for help.");
  const response = await fetch(
    `${getBackendBaseUrl()}/api/sessions/${session.sessionId}/private/images?case_reference=${encodeURIComponent(caseReference)}`,
    { headers: { Authorization: `Bearer ${session.token}` }, cache: "no-store" }
  );
  if (!response.ok) {
    if ([401, 403, 410].includes(response.status)) {
      clearSession();
      throw new Error("Your report session has expired. Keep your reference and contact Wayfind for help.");
    }
    throw new Error("Could not check which photos are already stored. Try again.");
  }
  const data = (await response.json()) as { stored: PrivateImageKind[] };
  return data.stored;
}

/** Store a confirmed report's optional image through the private encrypted path. */
export async function uploadPrivateImage(file: File, imageKind: PrivateImageKind, caseReference: string): Promise<{ assetId: string }> {
  const session = getCachedSession();
  if (!session) throw new Error("Your report session has expired. Keep your reference and contact Wayfind for help.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose a JPEG, PNG, or WebP image smaller than 10 MB.");
  }
  const response = await fetch(
    `${getBackendBaseUrl()}/api/sessions/${session.sessionId}/private/images?image_kind=${imageKind}&case_reference=${encodeURIComponent(caseReference)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.token}`,
        "Content-Type": file.type,
        "X-Privacy-Acknowledged": "true",
      },
      body: file,
    }
  );
  if (!response.ok) {
    if ([401, 403, 410].includes(response.status)) {
      clearSession();
      throw new Error("Your report session has expired. Keep your reference and contact Wayfind for help.");
    }
    throw new Error(response.status === 409
      ? "That photo is already stored with this report. Refresh the photo list."
      : response.status === 503
      ? "Private image storage is temporarily unavailable. Your report is still saved."
      : "The image could not be stored. Check the file and try again.");
  }
  const data = (await response.json()) as { asset_id: string; status: string };
  if (!data.asset_id || data.status !== "stored_encrypted") {
    throw new Error("The image store did not confirm a saved image.");
  }
  return { assetId: data.asset_id };
}

/**
 * Send structured form response data to the backend agent.
 */
export async function sendFormResponse(
  formData: Record<string, unknown>
): Promise<AgentEvent[]> {
  const session = await getOrCreateSession();
  const baseUrl = getBackendBaseUrl();

  const response = await fetch(
    `${baseUrl}/api/sessions/${session.sessionId}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        form_data: formData,
      }),
    }
  );

  if (!response.ok) {
    if (response.status === 403 || response.status === 401 || response.status === 410) {
      clearSession();
      throw new Error("Your session expired. Start a new conversation before resending these details.");
    }
    throw new Error("Unable to submit form details. Please try again.");
  }

  return (await response.json()) as AgentEvent[];
}

export interface RegisteredChildItem {
  id: string;
  name: string;
  age?: number;
  gender?: string;
  status: string;
  registered_at?: string;
}

/**
 * Fetch registered children for a guardian from backend API.
 */
export async function fetchRegisteredChildren(
  guardianId: string = "demo-guardian-1"
): Promise<RegisteredChildItem[]> {
  const baseUrl = getBackendBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/guardians/${guardianId}/children`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as RegisteredChildItem[];
  } catch {
    return [];
  }
}

/**
 * Direct REST child pre-registration without conversational turns.
 */
export async function registerChildDirect(
  data: Record<string, unknown>
): Promise<{ success: boolean; child_id: string; guardian_id: string; message: string }> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/api/guardians/register-child`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to register child profile.");
  }

  return await response.json();
}

