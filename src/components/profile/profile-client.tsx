"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AppShell, resetCachedClientRole } from "@/components/layout/app-shell";
import { WorkerProfileCard } from "@/components/profile/worker-profile-card";
import { CitySelect } from "@/components/ui/city-select";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { NetworkSummaryCard } from "@/components/social/network-summary-card";
import {
  LANGUAGE_OPTIONS,
  resolveCardContact,
  SKILL_OPTIONS,
} from "@/lib/profile/contact-reveal";
import type { AppSession } from "@/lib/auth/session";
import type { OrgRole, OrgStatus } from "@/types/database";

export interface ProfilePageData {
  displayName: string;
  email: string;
  city: string;
  dob: string;
  bio: string;
  skills: string[];
  languages: string[];
  avatarUrl: string | null;
  ageVerified: boolean;
  createdAt: string | null;
  phone: string;
  phoneShareConsent: boolean;
  org: {
    id: string;
    name: string;
    city: string;
    status: OrgStatus;
    verifiedAt: string | null;
    memberRole: OrgRole;
  } | null;
  stats: {
    first: { label: string; value: number };
    second: { label: string; value: number };
    third: { label: string; value: number };
  };
}

const ORG_ROLE_LABELS: Record<OrgRole, string> = {
  owner: "Owner",
  recruiter: "Recruiter",
  event_manager: "Event Manager",
  team_leader: "Team Leader",
  organiser: "Organiser",
};

const ORG_STATUS_BADGE: Record<OrgStatus, { label: string; tone: "mint" | "lime" | "pink" }> = {
  verified: { label: "Verified ✓", tone: "mint" },
  pending: { label: "Pending verification", tone: "lime" },
  suspended: { label: "Suspended", tone: "pink" },
};

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "C";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatMemberSince(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function ProfileClient({
  session,
  initialData,
}: {
  session: AppSession;
  initialData: ProfilePageData;
}) {
  const router = useRouter();
  const isWorker = session.role === "worker";
  const isAgency = session.role === "agency";
  const isLeader = session.role === "team_leader";
  const isOrgOwner = initialData.org?.memberRole === "owner";

  const [displayName, setDisplayName] = useState(initialData.displayName);
  const [city, setCity] = useState(initialData.city);
  const [dob, setDob] = useState(initialData.dob);
  const [bio, setBio] = useState(initialData.bio);
  const [skills, setSkills] = useState<string[]>(initialData.skills);
  const [languages, setLanguages] = useState<string[]>(initialData.languages);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialData.avatarUrl);
  const [photoUploading, setPhotoUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [phone, setPhone] = useState(initialData.phone.replace(/^\+91/, ""));
  const [phoneConsent, setPhoneConsent] = useState(initialData.phoneShareConsent);
  const [orgName, setOrgName] = useState(initialData.org?.name ?? "");
  const [orgCity, setOrgCity] = useState(initialData.org?.city ?? "");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initials = getInitials(displayName, initialData.email);
  const memberSince = formatMemberSince(initialData.createdAt);
  const orgStatusInfo = initialData.org ? ORG_STATUS_BADGE[initialData.org.status] : null;
  const previewContact = resolveCardContact({ status: "applied" });

  function toggleSkill(skill: string) {
    setSkills((prev) =>
      prev.includes(skill)
        ? prev.filter((item) => item !== skill)
        : prev.length < 15
          ? [...prev, skill]
          : prev
    );
  }

  function toggleLanguage(lang: string) {
    setLanguages((prev) =>
      prev.includes(lang)
        ? prev.filter((item) => item !== lang)
        : prev.length < 10
          ? [...prev, lang]
          : prev
    );
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Upload a JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be 5 MB or smaller.");
      return;
    }

    setError(null);
    setSavedMsg(null);
    setPhotoUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/profile/photo", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        avatarUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.avatarUrl) {
        setError(data.error ?? "Could not upload your photo.");
        return;
      }
      setAvatarUrl(data.avatarUrl);
      setSavedMsg("Profile photo converted to WebP and updated.");
      router.refresh();
    } catch {
      setError("Network error while uploading photo. Please try again.");
    } finally {
      setPhotoUploading(false);
    }
  }

  async function handlePhotoRemove() {
    setError(null);
    setSavedMsg(null);
    setPhotoUploading(true);
    try {
      const res = await fetch("/api/profile/photo", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not remove photo.");
        return;
      }
      setAvatarUrl(null);
      setSavedMsg("Profile photo removed.");
      router.refresh();
    } catch {
      setError("Network error while removing photo.");
    } finally {
      setPhotoUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: session.role,
          displayName,
          city,
          dob: isWorker ? dob : "",
          bio: isWorker ? bio : "",
          skills: isWorker ? skills : [],
          languages: isWorker ? languages : [],
          phone,
          phoneShareConsent: phoneConsent,
          orgName: isAgency && isOrgOwner ? orgName : "",
          orgCity: isAgency && isOrgOwner ? orgCity : "",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save your profile.");
        return;
      }
      setSavedMsg(data.message ?? "Profile saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      resetCachedClientRole();
      router.replace("/signin");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const quickLinks = isAgency
    ? [
      { href: "/agency", label: "Agency home" },
      { href: "/agency/events", label: "Manage events" },
      { href: "/agency/events/new", label: "+ Post event" },
      { href: "/chats", label: "Event chats" },
    ]
    : isLeader
      ? [
        { href: "/leader/team", label: "My team" },
        { href: "/leader/scan", label: "QR scanner" },
        { href: "/leader/issues", label: "Issues" },
        { href: "/chats", label: "Event chats" },
      ]
      : [
        { href: "/schedule", label: "My shifts" },
        { href: "/applications", label: "Applications" },
        { href: "/payments", label: "Payments" },
        { href: "/saved", label: "Saved events" },
        { href: "/invite", label: "Invite friends" },
      ];

  const roleLabel = isAgency
    ? initialData.org
      ? `Organiser · ${ORG_ROLE_LABELS[initialData.org.memberRole]}`
      : "Organiser"
    : isLeader
      ? "Team Leader"
      : "Crew Member";

  return (
    <AppShell
      role={session.role}
      title={isAgency ? "Organiser Profile" : isLeader ? "Leader Profile" : "Your Profile"}
      subtitle={
        isAgency
          ? "Manage your agency identity, verification status, and account details."
          : isLeader
            ? "Manage your team leader profile and shift tools."
            : "Keep your crew details, skills, and contact preferences up to date."
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[364px_1fr] lg:items-start">
        {/* Left Column — Live Profile Card Preview (Workers) or Identity Card (Agency/Leader) */}
        <aside className="space-y-3">
          {isWorker ? (
            <div className="space-y-2.5">
              <div className="space-y-0.5 px-1">
                <p className="text-xs font-medium text-[var(--text-ink)]">
                  Your card preview
                </p>
                <p className="text-[11px] text-[var(--text-ash)]">
                  Before selection, organisers see this card with your mobile number &amp; email blurred. They unlock automatically after you are selected.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="sr-only"
                aria-label="Upload profile photo"
              />

              <WorkerProfileCard
                name={displayName || "Crew Member"}
                city={city || undefined}
                bio={bio}
                avatarUrl={avatarUrl}
                skills={skills}
                languages={languages}
                ageVerified={initialData.ageVerified || Boolean(dob)}
                eventsCount={initialData.stats.second.value}
                hoursCount={initialData.stats.second.value * 6}
                reliabilityLabel={initialData.stats.second.value > 0 ? "Verified" : "New"}
                contact={previewContact}
                topMeta={memberSince ? `Since ${memberSince}` : undefined}
                footer={
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={photoUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 rounded-full bg-[var(--surface-obsidian)] px-4 py-2.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                    >
                      {photoUploading
                        ? "Uploading WebP..."
                        : avatarUrl
                          ? "Change photo"
                          : "Upload photo"}
                    </button>
                    {avatarUrl ? (
                      <button
                        type="button"
                        disabled={photoUploading}
                        onClick={handlePhotoRemove}
                        className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)] disabled:opacity-60"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                }
              />

              <p className="px-1 text-center text-[11px] text-[var(--text-ash)]">
                JPG, PNG, or WebP up to 5 MB. Automatically cropped &amp; saved as WebP.
              </p>
            </div>
          ) : (
            <Card variant="dark" className="space-y-4 p-5">
              <div className="flex items-center gap-3.5">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName || "Profile avatar"}
                    width={56}
                    height={56}
                    unoptimized
                    className="h-14 w-14 shrink-0 rounded-full border border-white/15 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--accent-volt)] font-display text-lg font-semibold text-[var(--surface-obsidian)]">
                    {initials}
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="truncate font-display text-lg font-medium text-white">
                    {displayName || (isAgency ? "Agency Organiser" : "Crewor Member")}
                  </h2>
                  <p className="truncate text-xs text-white/70">{initialData.email}</p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-medium text-[var(--accent-volt)]">
                      {roleLabel}
                    </span>
                    {session.isAdmin ? (
                      <span className="rounded-full bg-[var(--accent-mint)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--surface-obsidian)]">
                        Admin
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-white/70">
                <span>{city || (isAgency ? initialData.org?.city : "City not set") || "City not set"}</span>
                {memberSince ? <span>Joined {memberSince}</span> : null}
              </div>

              {/* Live role-specific counts */}
              <div className="grid grid-cols-3 gap-2 text-center">
                {[initialData.stats.first, initialData.stats.second, initialData.stats.third].map(
                  (stat) => (
                    <div key={stat.label} className="rounded-[12px] bg-white/8 p-2.5">
                      <p className="font-display text-xl font-medium text-white">{stat.value}</p>
                      <p className="text-[10px] text-white/65">{stat.label}</p>
                    </div>
                  )
                )}
              </div>
            </Card>
          )}

          {/* Organiser Verification Status Card */}
          {isAgency && initialData.org && orgStatusInfo ? (
            <Card variant="paper" className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--text-ink)]">Agency verification</p>
                <Badge tone={orgStatusInfo.tone}>{orgStatusInfo.label}</Badge>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-ash)]">
                {initialData.org.status === "verified"
                  ? "Your agency is verified and can publish shifts directly to the public feed."
                  : initialData.org.status === "suspended"
                    ? "Your agency is currently suspended. Reach out to support for review."
                    : "Your agency is pending admin verification. Verified agencies can publish public shifts."}
              </p>
            </Card>
          ) : null}

          {/* Quick Links */}
          <Card variant="paper" className="space-y-2 p-4">
            <p className="text-xs font-medium text-[var(--text-ink)]">Quick links</p>
            <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between py-2.5 text-sm font-medium text-[var(--text-ink)] transition hover:opacity-75"
                >
                  <span>{item.label}</span>
                  <span className="text-[var(--text-ash)]">→</span>
                </Link>
              ))}
            </div>
          </Card>

          <div className="hidden lg:block">
            <Button
              variant="secondary"
              fullWidth
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </aside>

        {/* Right Column — Editable Profile, Organisation & Security */}
        <div className="space-y-4">
          {error ? <ErrorState message={error} /> : null}
          {savedMsg ? (
            <Card
              variant="paper"
              className="border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] text-xs font-medium text-[var(--text-ink)]"
            >
              {savedMsg}
            </Card>
          ) : null}

          <form onSubmit={handleSave} className="space-y-4">
            {/* Personal Details */}
            <Card variant="paper" className="space-y-4 p-5">
              <div className="space-y-0.5">
                <h3 className="font-display text-lg font-medium text-[var(--text-ink)]">
                  Personal details
                </h3>
                <p className="text-xs text-[var(--text-ash)]">
                  {isWorker
                    ? "Visible to agencies only when you apply or accept a shift."
                    : "Your coordinator contact identity for Crewor."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field label="Full name">
                  <input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your full name"
                    className={inputClassName}
                  />
                </Field>

                <Field label="City">
                  <CitySelect
                    required
                    value={city}
                    onChange={setCity}
                    placeholder="Select city"
                    ariaLabel="City"
                  />
                </Field>

                {isWorker ? (
                  <Field label="Date of birth" hint="18+ only · Never shared publicly">
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className={inputClassName}
                    />
                  </Field>
                ) : null}

                <Field label="Private mobile (+91)" hint="Never ask or enter Aadhaar">
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={14}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98765 43210"
                    className={inputClassName}
                  />
                </Field>
              </div>

              {isWorker ? (
                <Field
                  label="Short bio on your card"
                  hint={`${bio.length}/160 · Shown to organisers when you apply`}
                >
                  <textarea
                    rows={2}
                    maxLength={160}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="e.g. Hospitality & registration desk crew. Punctual and fluent in English & Hindi."
                    className={`${inputClassName} resize-none`}
                  />
                </Field>
              ) : null}

              {isWorker ? (
                <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3 text-xs leading-relaxed text-[var(--text-ash)]">
                  <span className="font-medium text-[var(--text-ink)]">Contact privacy rule: </span>
                  Your mobile number and email stay blurred to organisers before selection and become visible only after your application is selected for their event.
                </div>
              ) : (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3 text-xs text-[var(--text-ink)]">
                  <input
                    type="checkbox"
                    checked={phoneConsent}
                    onChange={(e) => setPhoneConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--surface-obsidian)]"
                  />
                  <span>
                    Allow confirmed team leaders to view my phone number for event coordination.
                  </span>
                </label>
              )}
            </Card>

            {/* Worker ONLY — Skills & Languages */}
            {isWorker ? (
              <>
                <Card variant="paper" className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-medium text-[var(--text-ink)]">
                        Skills & roles
                      </h3>
                      <p className="text-xs text-[var(--text-ash)]">
                        Tap the roles you enjoy — helps agencies shortlist you faster.
                      </p>
                    </div>
                    <Badge tone="neutral">{skills.length}/15</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {SKILL_OPTIONS.map((skill) => {
                      const selected = skills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          aria-pressed={selected}
                          className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${selected
                            ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]/40"
                            }`}
                        >
                          {selected ? `${skill} ✓` : skill}
                        </button>
                      );
                    })}
                  </div>
                </Card>

                <Card variant="paper" className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-medium text-[var(--text-ink)]">
                        Languages spoken
                      </h3>
                      <p className="text-xs text-[var(--text-ash)]">
                        Displayed on your profile card so event teams can match guest-facing roles.
                      </p>
                    </div>
                    <Badge tone="neutral">{languages.length}/10</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {LANGUAGE_OPTIONS.map((lang) => {
                      const selected = languages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => toggleLanguage(lang)}
                          aria-pressed={selected}
                          className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${selected
                            ? "border-[var(--surface-obsidian)] bg-[var(--accent-volt)] text-[var(--text-ink)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]/40"
                            }`}
                        >
                          {selected ? `${lang} ✓` : lang}
                        </button>
                      );
                    })}
                  </div>
                </Card>
              </>
            ) : null}

            {/* Organiser ONLY — Organisation Details */}
            {isAgency && initialData.org ? (
              <Card variant="paper" className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-medium text-[var(--text-ink)]">
                      Organisation details
                    </h3>
                    <p className="text-xs text-[var(--text-ash)]">
                      {isOrgOwner
                        ? "Displayed on verified shifts and rosters."
                        : "Only organisation owners can edit these details."}
                    </p>
                  </div>
                  {orgStatusInfo ? (
                    <Badge tone={orgStatusInfo.tone}>{orgStatusInfo.label}</Badge>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <Field label="Agency name">
                    <input
                      value={orgName}
                      disabled={!isOrgOwner}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="Organisation name"
                      className={`${inputClassName} disabled:opacity-60`}
                    />
                  </Field>

                  <Field label="Agency city">
                    {isOrgOwner ? (
                      <CitySelect
                        value={orgCity}
                        onChange={setOrgCity}
                        placeholder="Select city"
                        ariaLabel="Organisation city"
                      />
                    ) : (
                      <input
                        value={orgCity}
                        disabled
                        className={`${inputClassName} disabled:opacity-60`}
                      />
                    )}
                  </Field>
                </div>
              </Card>
            ) : null}

            <div className="flex items-center justify-end gap-3">
              <Button type="submit" disabled={saving} className="w-full sm:w-auto sm:px-8">
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>

          {/* Following (workers) / Followers & follow-back (agencies/leaders) */}
          <NetworkSummaryCard role={session.role} />

          {/* Crew Tools & Features (workers only — agencies manage everything inside each event) */}
          {!isAgency ? (
            <Card variant="paper" className="space-y-3 p-5">
              <h3 className="font-display text-lg font-medium text-[var(--text-ink)]">
                Tools & preferences
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  { href: "/passport", label: "Work Passport" },
                  { href: "/squads", label: "Squads" },
                  { href: "/notifications", label: "Notifications" },
                  { href: "/safety", label: "Safety Mode" },
                  { href: "/settings/language", label: "Language (EN/TA/HI)" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Account & Security */}
          <Card variant="paper" className="space-y-3 p-5">
            <h3 className="font-display text-lg font-medium text-[var(--text-ink)]">
              Account & security
            </h3>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs">
                <p className="font-medium text-[var(--text-ink)]">Signed-in email</p>
                <p className="text-[var(--text-ash)]">{initialData.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/forgot-password"
                  className="inline-flex items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
                >
                  Reset password
                </Link>
                <Link
                  href="/delete-account"
                  className="inline-flex items-center justify-center rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 transition hover:bg-red-100"
                >
                  Delete account
                </Link>
              </div>
            </div>
          </Card>

          <div className="lg:hidden">
            <Button
              variant="secondary"
              fullWidth
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
