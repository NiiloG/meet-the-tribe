"use client";

import { useEffect } from "react";
import BookingForm from "./BookingForm";

interface Props {
  communitySlug: string;
  onClose: () => void;
}

export default function BookingModal({ communitySlug, onClose }: Props) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  // Prevent body scroll while open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(42,39,35,.6)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(16px,4vw,40px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#F4EFE6",
          borderRadius: 16,
          padding: "clamp(28px,4vw,44px)",
          width: "100%",
          maxWidth: 520,
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 18,
            right: 18,
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 20,
            color: "#8C8475",
            lineHeight: 1,
            padding: 4,
          }}
          aria-label="Close"
        >
          ✕
        </button>
        <BookingForm communitySlug={communitySlug} />
      </div>
    </div>
  );
}
