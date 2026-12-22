"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

interface UploadZoneProps {
  onSelect: (file: File) => void;
}

export default function UploadZone({
  onSelect,
}: UploadZoneProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onSelect(acceptedFiles[0]);
    }
  }, [onSelect]);

  const {
    getRootProps,
    getInputProps,
    isDragActive,
  } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "image/*": [],
    },
  });

  return (
    <div
      {...getRootProps()}
      className="
      border-2
      border-dashed
      border-white/20
      rounded-3xl
      p-12
      text-center
      cursor-pointer
      transition
      hover:border-white/50
      "
    >
      <input {...getInputProps()} />

      <div className="space-y-4">

        <div className="text-5xl">
          📷
        </div>

        <h3 className="text-xl font-semibold">
          {isDragActive
            ? "Drop your photo"
            : "Choose a photo"}
        </h3>

        <p className="text-white/60">
          Drag & Drop or click here
        </p>

      </div>

    </div>
  );
}