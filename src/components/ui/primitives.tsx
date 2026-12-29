import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  tone?: "ink" | "lime" | "mint" | "pink" | "neutral";
  className?: string;
}

const toneClasses: Record<NonNullable<BadgeProps["tone"]>, string> = {
  ink: "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]",
  lime: "bg-[var(--accent-volt)] text-[var(--text-ink)]",
  mint: "bg-[var(--accent-mint-soft)] text-[var(--text-ink)]",
  pink: "bg-[var(--accent-pink-soft)] text-[var(--text-ink)]",
  neutral: "bg-[var(--surface-canvas)] text-[var(--text-ink)] border border-[var(--border-hairline)]",
};

export function Badge({ children, tone = "neutral", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "volt";
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  fullWidth = false,
  className = "",
  ...props
}: ButtonProps) {
  const styles: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary: "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)] hover:opacity-90",
    secondary:
      "bg-[var(--surface-paper)] text-[var(--text-ink)] border border-[var(--border-glass)] hover:bg-[var(--surface-bone)]",
    ghost: "bg-transparent text-[var(--text-ink)] hover:bg-black/5",
    volt: "bg-[var(--accent-volt)] text-[var(--text-ink)] hover:brightness-95",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    />
  );
}

export function Card({
  children,
  variant = "glass",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "glass" | "paper" | "dark";
  className?: string;
}) {
  const base =
    variant === "dark"
      ? "rounded-[16px] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
      : variant === "paper"
      ? "rounded-[16px] bg-[var(--surface-paper)] border border-[var(--border-hairline)] text-[var(--text-ink)]"
      : "surface-crewor-glass text-[var(--text-ink)]";
  return <div className={`${base} p-4 ${className}`}>{children}</div>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card variant="paper" className="flex flex-col items-center gap-2 py-10 text-center">
      <p className="font-display text-base font-medium text-[var(--text-ink)]">{title}</p>
      <p className="max-w-xs text-xs text-[var(--text-ash)]">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </Card>
  );
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <Card variant="glass" className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--text-ash)]">
      <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--surface-obsidian)]" />
      <span>{label}</span>
    </Card>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <Card variant="paper" className="border-red-300 bg-red-50/80 text-sm text-red-900">
      {message}
    </Card>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-ink)]">
      <span>{label}</span>
      {children}
      {hint && !error ? <span className="font-normal text-[var(--text-ash)]">{hint}</span> : null}
      {error ? <span className="font-normal text-red-700">{error}</span> : null}
    </label>
  );
}

export const inputClassName =
  "w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-2.5 text-sm font-normal text-[var(--text-ink)] placeholder:text-[var(--text-ash)] focus:border-[var(--surface-obsidian)] focus:outline-none";
