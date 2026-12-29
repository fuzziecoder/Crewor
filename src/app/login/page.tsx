"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Button, Card, Field, inputClassName } from "@/components/ui/primitives";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return;
    setSent(true);
  }

  return (
    <AppShell
      title="Sign in to Crewor"
      subtitle="Email magic link or Google. Age 18+ only · No Aadhaar ever."
      showBottomNav={false}
    >
      <Card variant="glass" className="space-y-4">
        {sent ? (
          <div className="space-y-2 text-sm">
            <p className="font-medium text-[var(--text-ink)]">Check your inbox</p>
            <p className="text-xs text-[var(--text-ash)]">
              Connect Supabase Auth keys in <code>.env.local</code> to send live magic links to{" "}
              <strong>{email}</strong>.
            </p>
            <Button variant="secondary" fullWidth onClick={() => setSent(false)}>
              Use a different email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <Field label="Email address">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClassName}
              />
            </Field>
            <Button type="submit" fullWidth>
              Send magic link
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => setSent(true)}
            >
              Continue with Google
            </Button>
          </form>
        )}
      </Card>
      <p className="px-2 text-center text-[11px] text-[var(--text-ash)]">
        Workers never pay to apply. Phone numbers stay hidden until you are selected and agree.
      </p>
    </AppShell>
  );
}
