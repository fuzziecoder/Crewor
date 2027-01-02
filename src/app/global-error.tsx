"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F5F6F7",
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          color: "#111315",
          padding: "24px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            background: "#FFFFFF",
            border: "1px solid #E6E8EB",
            borderRadius: "24px",
            padding: "28px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              height: "5px",
              borderRadius: "9999px",
              background: "linear-gradient(90deg,#ffbdf0 0%,#e7ff2e 50%,#3fe652 100%)",
              marginBottom: "20px",
            }}
          />
          <h1 style={{ fontSize: "20px", fontWeight: 600, margin: "0 0 8px" }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: "14px", color: "#6B7280", margin: "0 0 20px", lineHeight: 1.5 }}>
            We&apos;ve logged this error so we can fix it. Please try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: "#1A1E1F",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "9999px",
              padding: "12px 24px",
              fontSize: "14px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
