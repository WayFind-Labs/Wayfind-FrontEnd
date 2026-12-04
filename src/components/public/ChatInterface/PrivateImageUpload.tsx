"use client";

import { useState, type FormEvent } from "react";
import { uploadPrivateImage } from "@/lib/api/client";

export function PrivateImageUpload() {
  const [imageKind, setImageKind] = useState<"face" | "finger">("face");
  const [file, setFile] = useState<File | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stored, setStored] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !acknowledged || busy) return;
    setBusy(true);
    setError(null);
    try {
      await uploadPrivateImage(file, imageKind);
      setStored(true);
      setFile(null);
      setAcknowledged(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The image could not be stored.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="private-image-upload" aria-label="Optional private child image">
      <h3>Add an optional child image</h3>
      <p>Only add an image needed for this report. Wayfind removes source metadata and encrypts the image before private storage.</p>
      <p>The administrator may review it. A face comparison is only a signal, never proof of identity.</p>
      {stored && <p role="status">Image stored privately with this report. You may add another image.</p>}
      <form onSubmit={(event) => void submit(event)}>
        <label htmlFor="private-image-kind">Image type</label>
        <select id="private-image-kind" value={imageKind} onChange={(event) => setImageKind(event.target.value as "face" | "finger")}>
          <option value="face">Face photo</option>
          <option value="finger">Finger photo</option>
        </select>
        <p>A finger photo is stored as evidence. Wayfind does not match fingerprints.</p>
        <label htmlFor="private-image-file">Choose an image</label>
        <input id="private-image-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        <label className="private-image-acknowledgement">
          <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} />
          I understand this image will be encrypted and stored privately with this report for child safety case work.
        </label>
        <button type="submit" className="btn btn-secondary btn-sm" disabled={!file || !acknowledged || busy}>
          {busy ? "Storing image…" : "Store image privately"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
