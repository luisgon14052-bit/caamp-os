"use client";

import { useState } from "react";
import UploadZone from "./upload-zone";
import { uploadMemory } from "@/lib/memories/upload-memory";

export default function UploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const preview = file ? URL.createObjectURL(file) : "";

  async function handleSubmit() {
    if (!file) return;

    try {
      setLoading(true);

      await uploadMemory(file, name);

      setSuccess(true);
      setFile(null);
      setName("");
    } catch (err) {
      console.error(err);
      alert("Couldn't upload your memory.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center space-y-4">
        <div className="text-6xl">❤️</div>

        <h2 className="text-3xl font-bold">
          Thank you!
        </h2>

        <p className="text-white/70">
          Your memory has been submitted.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {!file ? (
        <UploadZone onSelect={setFile} />
      ) : (
        <div className="space-y-6">
          <img
            src={preview}
            alt="Preview"
            className="w-full aspect-square rounded-3xl object-cover"
          />

          <button
            onClick={() => setFile(null)}
            className="text-sm text-white/60 hover:text-white"
          >
            Choose another photo
          </button>
        </div>
      )}

      <input
        type="text"
        placeholder="Your name (optional)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full rounded-xl bg-zinc-900 p-4 outline-none"
      />

      <button
        disabled={!file || loading}
        onClick={handleSubmit}
        className="w-full rounded-xl bg-white py-4 font-semibold text-black disabled:opacity-50"
      >
        {loading ? "Uploading..." : "Share Memory"}
      </button>
    </div>
  );
}