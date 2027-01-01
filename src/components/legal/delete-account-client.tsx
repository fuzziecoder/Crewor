"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetCachedClientRole } from "@/components/layout/app-shell";
import { Button, ErrorState, inputClassName } from "@/components/ui/primitives";

export function DeleteAccountClient({
  isAuthenticated,
  userEmail,
  privacyEmail,
  selectedEventTitles = [],
}: {
  isAuthenticated: boolean;
  userEmail: string | null;
  privacyEmail: string;
  selectedEventTitles?: string[];
}) {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    if (confirmText.trim() !== "DELETE") {
      setError("Type DELETE in capital letters to confirm.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not delete your account right now.");
        return;
      }
      resetCachedClientRole();
      setDoneMessage(
        data.message ?? "Your Crewor account has been permanently deleted."
      );
      window.setTimeout(() => {
        router.replace("/welcome");
        router.refresh();
      }, 2200);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (doneMessage) {
    return (
      <div className="rounded-[18px] border border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] p-5 text-sm font-medium text-[#14532d]">
        {doneMessage} Redirecting to the home page...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-4 rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-5">
        <p className="text-sm font-medium text-[var(--text-ink)]">
          Sign in to delete your account immediately
        </p>
        <p className="text-xs leading-relaxed text-[var(--text-ash)]">
          For security, you must be signed into the account you want to delete. You can also email{" "}
          <strong>{privacyEmail}</strong> from your registered email address with the subject{" "}
          <em>&ldquo;Privacy Request — Account Deletion&rdquo;</em>.
        </p>
        <Link
          href="/signin?next=/delete-account"
          className="inline-flex rounded-full bg-[var(--surface-obsidian)] px-5 py-2.5 text-xs font-medium text-white transition hover:opacity-90"
        >
          Sign in to continue →
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleDelete}
      className="space-y-4 rounded-[18px] border border-red-200 bg-red-50/70 p-5"
    >
      <div className="space-y-1">
        <p className="text-sm font-semibold text-red-900">
          Delete account ({userEmail})
        </p>
        <p className="text-xs leading-relaxed text-red-800/85">
          This permanently disables your login and wipes your personal details, phone number, email
          and uploaded photo. It cannot be undone. See our{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      {selectedEventTitles.length > 0 ? (
        <div className="rounded-[14px] border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
          <p className="font-semibold">
            You are currently selected for {selectedEventTitles.length} event
            {selectedEventTitles.length > 1 ? "s" : ""}:
          </p>
          <ul className="mt-1 list-disc pl-4">
            {selectedEventTitles.slice(0, 3).map((title) => (
              <li key={title}>{title}</li>
            ))}
            {selectedEventTitles.length > 3 ? (
              <li>+ {selectedEventTitles.length - 3} more</li>
            ) : null}
          </ul>
          <p className="mt-1.5 text-amber-900/85">
            You can still delete your account anytime — deleting will automatically withdraw you,
            release your seat, and notify the organiser.
          </p>
        </div>
      ) : null}

      {error ? <ErrorState message={error} /> : null}

      <div className="space-y-1.5">
        <label htmlFor="delete-confirm" className="text-xs font-medium text-red-900">
          Type <code className="rounded bg-white px-1.5 py-0.5 font-mono">DELETE</code> to confirm
        </label>
        <input
          id="delete-confirm"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          className={`${inputClassName} bg-white`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={loading || confirmText.trim() !== "DELETE"}
          className="!bg-red-700 !text-white hover:!bg-red-800 disabled:opacity-50"
        >
          {loading ? "Deleting account..." : "Delete my account permanently"}
        </Button>
        <Link
          href="/profile"
          className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-white px-4 py-2 text-xs font-medium text-[var(--text-ink)]"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
