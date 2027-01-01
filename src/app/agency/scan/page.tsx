"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";

interface ScanResult {
  ok: boolean;
  duplicate?: boolean;
  action: "check_in" | "check_out";
  code: string;
  workerName: string;
  eventTitle: string;
  roleTitle: string;
  timestamp: string;
  message: string;
}

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

export default function AgencyScanPage() {
  const [action, setAction] = useState<"check_in" | "check_out">("check_in");
  const [codeInput, setCodeInput] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function verifyCode(rawCode: string) {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      setError("Enter or scan a valid QR pass code.");
      return;
    }
    setError(null);
    setResult(null);
    setScanning(true);
    try {
      const res = await fetch("/api/agency/attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed, action }),
      });
      const data = (await res.json().catch(() => ({}))) as ScanResult & { error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not verify QR pass.");
        return;
      }
      setResult(data);
      setHistory((prev) => [data, ...prev.slice(0, 9)]);
      setCodeInput("");
    } catch {
      setError("Network error while verifying pass.");
    } finally {
      setScanning(false);
    }
  }

  async function startCamera() {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not available on this device. Upload a QR screenshot or type the code below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
      if (Detector) {
        const detector = new Detector({ formats: ["qr_code", "code_128"] });
        const tick = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = codes[0]?.rawValue?.trim();
            if (value) {
              stopCamera();
              setCodeInput(value);
              await verifyCode(value);
              return;
            }
          } catch {
            // keep scanning next frame
          }
          rafRef.current = requestAnimationFrame(() => {
            void tick();
          });
        };
        rafRef.current = requestAnimationFrame(() => {
          void tick();
        });
      }
    } catch {
      setError("Could not start camera. Allow camera permission or enter the code manually.");
      stopCamera();
    }
  }

  async function handleImageUpload(file: File | null) {
    if (!file) return;
    setError(null);
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Detector) {
      setError("Your browser does not support automatic QR image decoding. Please type the CRW-XXXX code below.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new Detector({ formats: ["qr_code", "code_128"] });
      const codes = await detector.detect(bitmap);
      const value = codes[0]?.rawValue?.trim();
      if (!value) {
        setError("No QR code found in that image. Try a clearer photo or enter the code manually.");
        return;
      }
      setCodeInput(value);
      await verifyCode(value);
    } catch {
      setError("Could not read QR code from that image.");
    }
  }

  return (
    <AppShell
      role="agency"
      title="Scan Crew QR"
      subtitle="Verify shortlisted or selected volunteers and mark attendance instantly."
      rightSlot={
        <Link
          href="/agency"
          className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
        >
          ← Dashboard
        </Link>
      }
    >
      {/* Check-in / Check-out toggle */}
      <div className="grid grid-cols-2 gap-1.5 rounded-[14px] bg-[var(--surface-bone)] p-1">
        <button
          type="button"
          onClick={() => setAction("check_in")}
          className={`rounded-[10px] py-2 text-xs font-medium transition ${
            action === "check_in"
              ? "bg-[var(--surface-obsidian)] text-white"
              : "text-[var(--text-ash)]"
          }`}
        >
          Check in (Present)
        </button>
        <button
          type="button"
          onClick={() => setAction("check_out")}
          className={`rounded-[10px] py-2 text-xs font-medium transition ${
            action === "check_out"
              ? "bg-[var(--surface-obsidian)] text-white"
              : "text-[var(--text-ash)]"
          }`}
        >
          Check out
        </button>
      </div>

      {/* Camera / Upload QR Card */}
      <Card variant="dark" className="space-y-3">
        {cameraActive ? (
          <div className="relative overflow-hidden rounded-[16px] bg-black">
            <video ref={videoRef} playsInline muted className="h-56 w-full object-cover" />
            <button
              type="button"
              onClick={stopCamera}
              className="absolute right-3 bottom-3 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-black"
            >
              Stop camera
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-[16px] border border-dashed border-white/25 bg-white/5 py-7 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-volt)] text-lg font-bold text-[var(--surface-obsidian)]">
              QR
            </div>
            <p className="text-xs text-white/80">
              Scan a volunteer&apos;s Crew Pass directly or upload a screenshot.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="volt" onClick={startCamera}>
                Open camera scanner
              </Button>
              <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20">
                Upload QR image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleImageUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>
        )}
      </Card>

      {/* Manual pass code entry */}
      <Card variant="paper" className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verifyCode(codeInput);
          }}
          className="space-y-2.5"
        >
          <Field label="Or enter Crew Pass code" hint="Shown beneath the barcode/QR in the volunteer's My Shifts tab">
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="e.g. CRW-4A9F8B1C2D"
              className={`${inputClassName} font-mono uppercase`}
            />
          </Field>
          <Button type="submit" fullWidth disabled={scanning}>
            {scanning
              ? "Verifying..."
              : action === "check_in"
              ? "Verify & mark present ✓"
              : "Verify & check out ✓"}
          </Button>
        </form>
      </Card>

      {error ? <ErrorState message={error} /> : null}

      {result ? (
        <Card
          variant="paper"
          className={`space-y-2 ${
            result.duplicate
              ? "border-amber-300 bg-amber-50"
              : "border-[var(--accent-volt)] bg-[#E6F9D8]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm font-medium text-[var(--text-ink)]">
              {result.workerName}
            </p>
            <Badge tone={result.duplicate ? "lime" : "mint"}>
              {result.duplicate ? "Duplicate blocked" : "Approved ✓"}
            </Badge>
          </div>
          <p className="text-xs text-[var(--text-ink)]">{result.message}</p>
          <p className="text-[11px] text-[var(--text-ash)]">
            {result.eventTitle} · {result.roleTitle} · {result.code}
          </p>
        </Card>
      ) : null}

      {history.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-ash)]">Recent scans this session</p>
          {history.map((item, idx) => (
            <Card key={`${item.code}-${idx}`} variant="paper" className="flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-medium text-[var(--text-ink)]">{item.workerName}</p>
                <p className="text-[var(--text-ash)]">
                  {item.eventTitle} · {new Date(item.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <Badge tone={item.duplicate ? "neutral" : "mint"}>
                {item.action === "check_in" ? "Present" : "Checked out"}
              </Badge>
            </Card>
          ))}
        </div>
      ) : null}
    </AppShell>
  );
}
