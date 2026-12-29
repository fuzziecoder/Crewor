import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default function QrPassPage() {
  const event = DEMO_EVENTS[0]!;
  const code = "CRW-2027-KAV-0042";

  return (
    <AppShell title="QR Pass" subtitle="Show this to your team leader for check-in & check-out.">
      <Card variant="paper" className="flex flex-col items-center gap-4 py-6 text-center">
        <Badge tone="mint">Confirmed crew</Badge>
        {/* Deterministic vector QR placeholder pattern */}
        <svg viewBox="0 0 120 120" width="168" height="168" role="img" aria-label={`QR code ${code}`}>
          <rect width="120" height="120" rx="12" fill="#FFFFFF" stroke="#E7E5EA" />
          <rect x="12" y="12" width="32" height="32" rx="4" fill="#0A0A0A" />
          <rect x="18" y="18" width="20" height="20" rx="2" fill="#FFFFFF" />
          <rect x="23" y="23" width="10" height="10" fill="#0A0A0A" />
          <rect x="76" y="12" width="32" height="32" rx="4" fill="#0A0A0A" />
          <rect x="82" y="18" width="20" height="20" rx="2" fill="#FFFFFF" />
          <rect x="87" y="23" width="10" height="10" fill="#0A0A0A" />
          <rect x="12" y="76" width="32" height="32" rx="4" fill="#0A0A0A" />
          <rect x="18" y="82" width="20" height="20" rx="2" fill="#FFFFFF" />
          <rect x="23" y="87" width="10" height="10" fill="#0A0A0A" />
          <rect x="52" y="16" width="8" height="8" fill="#0A0A0A" />
          <rect x="52" y="32" width="16" height="8" fill="#0A0A0A" />
          <rect x="52" y="52" width="16" height="16" rx="3" fill="#0A0A0A" />
          <rect x="76" y="52" width="10" height="24" fill="#0A0A0A" />
          <rect x="94" y="58" width="14" height="10" fill="#0A0A0A" />
          <rect x="56" y="78" width="12" height="12" fill="#0A0A0A" />
          <rect x="76" y="88" width="16" height="16" fill="#0A0A0A" />
          <rect x="98" y="82" width="10" height="22" fill="#0A0A0A" />
        </svg>
        <div>
          <p className="font-mono text-sm font-medium text-[var(--text-ink)]">{code}</p>
          <p className="mt-1 text-xs text-[var(--text-ash)]">{event.title}</p>
          <p className="text-xs text-[var(--text-ash)]">{event.dateLabel} · {event.shiftLabel}</p>
        </div>
        <p className="max-w-xs text-[11px] text-[var(--text-ash)]">
          Duplicate check-in scans are blocked server-side and manual corrections are logged to <code>audit_log</code>.
        </p>
      </Card>
    </AppShell>
  );
}
