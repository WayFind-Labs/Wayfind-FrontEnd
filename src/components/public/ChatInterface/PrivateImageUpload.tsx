"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  listPrivateImageSlots, uploadPrivateImage, type PrivateImageKind,
} from "@/lib/api/client";

const slots: { kind: PrivateImageKind; label: string; guide: string }[] = [
  { kind: "face", label: "Face", guide: "Keep one face inside the oval, in even light." },
  { kind: "left_hand", label: "Left hand", guide: "Show the whole left palm and fingertips inside the frame." },
  { kind: "right_hand", label: "Right hand", guide: "Show the whole right palm and fingertips inside the frame." },
];

export function PrivateImageUpload({ caseReference }: { caseReference: string }) {
  const [selected, setSelected] = useState<PrivateImageKind>("face");
  const [stored, setStored] = useState<PrivateImageKind[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoaded, setSlotsLoaded] = useState(false);
  const [reload, setReload] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const active = slots.find((slot) => slot.kind === selected)!;

  useEffect(() => {
    let cancelled = false;
    listPrivateImageSlots(caseReference)
      .then((result) => { if (!cancelled) { setStored(result); setSlotsLoaded(true); setError(null); } })
      .catch((reason) => { if (!cancelled) { setSlotsLoaded(false); setError(reason instanceof Error ? reason.message : "Could not load photos."); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [caseReference, reload]);

  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    const player = videoRef.current;
    setCameraReady(false);
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("This browser cannot open an in-page camera. Choose a photo instead.");
      return;
    }
    void navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: selected === "face" ? "user" : "environment" } }, audio: false,
    }).then(async (opened) => {
      if (cancelled) { opened.getTracks().forEach((track) => track.stop()); return; }
      stream = opened;
      if (player) {
        player.srcObject = opened;
        await player.play();
        if (!cancelled) setCameraReady(true);
      }
    }).catch(() => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (!cancelled) setCameraError("Camera access is unavailable. Choose a photo instead.");
    });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (player) player.srcObject = null;
    };
  }, [cameraOpen, selected]);

  function chooseSlot(kind: PrivateImageKind) {
    setCameraOpen(false);
    setSelected(kind);
    setFile(null);
    setError(null);
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!chosen) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(chosen.type) || chosen.size > 10 * 1024 * 1024) {
      setError("Choose a JPEG, PNG, or WebP photo smaller than 10 MB.");
      return;
    }
    setFile(chosen);
    setCameraOpen(false);
    setError(null);
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError("Wait for the camera image, then try again.");
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2048 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) { setCameraError("The photo could not be captured. Choose a photo instead."); return; }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob || blob.size > 10 * 1024 * 1024) {
      setCameraError("The photo could not be captured. Try again or choose a photo.");
      return;
    }
    setFile(new File([blob], `${selected}.jpg`, { type: "image/jpeg" }));
    setCameraOpen(false);
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !acknowledged || busy || loading || !slotsLoaded || stored.includes(selected)) return;
    setBusy(true);
    setError(null);
    try {
      await uploadPrivateImage(file, selected, caseReference);
      const completed = [...stored, selected];
      setStored(completed);
      setFile(null);
      const next = slots.find((slot) => !completed.includes(slot.kind));
      if (next) setSelected(next.kind);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The photo could not be stored.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="private-image-upload" aria-label="Optional private child photos">
      <h3>Add child photos</h3>
      <p>Add up to three photos: one face, one left hand, and one right hand. Only take photos if it is safe and the child is comfortable.</p>
      <p>Wayfind removes image metadata and stores the photos encrypted and privately. Photos are for case review; no face or fingerprint matching runs in this flow.</p>

      <div className="private-image-slots" role="group" aria-label="Photo type">
        {slots.map((slot) => (
          <button key={slot.kind} type="button" className={`private-image-slot${selected === slot.kind ? " selected" : ""}`}
            aria-pressed={selected === slot.kind} onClick={() => chooseSlot(slot.kind)} disabled={busy || loading}>
            <strong>{slot.label}</strong>
            <span>{stored.includes(slot.kind) ? "Stored privately" : "Not added"}</span>
          </button>
        ))}
      </div>

      {loading ? <p role="status">Checking saved photos…</p> : error && !file ? <p role="alert">{error}</p> : null}
      {!loading && error && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setLoading(true); setReload((value) => value + 1); }}>Refresh photo list</button>}

      {!loading && slotsLoaded && !stored.includes(selected) && (
        <form onSubmit={(event) => void submit(event)}>
          <p className="private-image-guide"><strong>{active.label} photo.</strong> {active.guide}</p>
          <p>Use a plain background if possible. Do not force the child to pose or hold their hand.</p>
          <div className="private-image-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCameraOpen(true)} disabled={busy}>Open camera</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>Choose photo</button>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
            aria-label={`Choose ${active.label.toLowerCase()} photo`} onChange={chooseFile} />

          {cameraOpen && (
            <div className="private-camera">
              <p className="private-camera-heading">Frame the {active.label.toLowerCase()}</p>
              <div className="private-camera-view">
                <video ref={videoRef} autoPlay playsInline muted aria-label="Live camera view" />
                <div className={`private-camera-guide ${selected === "face" ? "face" : "hand"}`} aria-hidden="true" />
              </div>
              <p>{active.guide}</p>
              {!cameraReady && !cameraError && <p role="status">Allow camera access to see the framing guide over the live view.</p>}
              {cameraError && <p role="alert">{cameraError}</p>}
              <div className="private-image-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void capturePhoto()} disabled={!cameraReady || !!cameraError}>Take photo</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCameraOpen(false)}>Close camera</button>
              </div>
            </div>
          )}

          {file && previewUrl && (
            <div className="private-image-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt={`Selected ${active.label.toLowerCase()} photo preview`} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFile(null)}>Remove selected photo</button>
            </div>
          )}
          <label className="private-image-acknowledgement">
            <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} />
            I understand these child photos will be encrypted and stored privately with this report.
          </label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-sm" disabled={!file || !acknowledged || busy}>
            {busy ? "Storing photo…" : `Store ${active.label.toLowerCase()} photo`}
          </button>
        </form>
      )}
      {!loading && slotsLoaded && stored.length === slots.length && <p role="status">All three photos are stored privately with this report.</p>}
    </section>
  );
}
