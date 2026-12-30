"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { useSocialNetwork } from "@/lib/hooks/use-social-network";
import { INTEREST_OPTIONS, ORG_KIND_LABEL } from "@/lib/social/network-data";

type NetworkTab = "suggestions" | "following" | "followers";

export default function NetworkPage() {
  const [tab, setTab] = useState<NetworkTab>("suggestions");
  const {
    followingOrgs,
    suggestedOrgs,
    followers,
    interests,
    isFollowingBackWorker,
    followOrg,
    unfollowOrg,
    toggleFollowBackWorker,
    toggleInterest,
  } = useSocialNetwork();

  return (
    <AppShell
      title="Network"
      subtitle="Follow agencies, manpower teams, and organisers based on your interests."
    >
      {/* Tabs */}
      <div className="flex w-fit gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-1">
        <button
          type="button"
          onClick={() => setTab("suggestions")}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
            tab === "suggestions"
              ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
              : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
          }`}
        >
          Suggestions ({suggestedOrgs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("following")}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
            tab === "following"
              ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
              : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
          }`}
        >
          Following ({followingOrgs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("followers")}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
            tab === "followers"
              ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
              : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
          }`}
        >
          Followers ({followers.length})
        </button>
      </div>

      {tab === "suggestions" ? (
        <div className="space-y-4">
          <Card variant="paper" className="space-y-2.5">
            <p className="text-xs font-medium text-[var(--text-ink)]">
              Your interests (ranks suggested agencies &amp; organisers)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((tag) => {
                const active = interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[var(--accent-volt)] text-[var(--text-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ash)]"
                    }`}
                  >
                    {active ? "✓ " : ""}
                    {tag}
                  </button>
                );
              })}
            </div>
          </Card>

          {suggestedOrgs.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="You are following every agency and organiser currently listed."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {suggestedOrgs.map((org) => (
                <Card key={org.id} variant="paper" className="flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/agencies/${org.id}`} className="min-w-0">
                        <h2 className="truncate font-display text-base font-medium hover:underline">
                          {org.name}
                        </h2>
                        <p className="text-xs text-[var(--text-ash)]">
                          {ORG_KIND_LABEL[org.kind]} · {org.city}
                        </p>
                      </Link>
                      {org.matchCount > 0 ? (
                        <Badge tone="mint">{org.matchCount} match</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-ash)]">{org.bio}</p>
                    <div className="flex flex-wrap gap-1">
                      {org.specialties.map((s) => (
                        <Badge key={s} tone="neutral">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Button onClick={() => followOrg(org.id)} className="flex-1 py-2 text-xs">
                      Follow
                    </Button>
                    <Link
                      href={`/agencies/${org.id}`}
                      className="rounded-full border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-canvas)]"
                    >
                      View
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === "following" ? (
        followingOrgs.length === 0 ? (
          <EmptyState
            title="Not following anyone yet"
            description="Open Suggestions to follow agencies, manpower teams, and organisers matching your interests."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {followingOrgs.map((org) => (
              <Card key={org.id} variant="paper" className="flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/agencies/${org.id}`}>
                      <h2 className="font-display text-base font-medium hover:underline">
                        {org.name}
                      </h2>
                      <p className="text-xs text-[var(--text-ash)]">
                        {ORG_KIND_LABEL[org.kind]} · {org.city}
                      </p>
                    </Link>
                    {org.verified ? <Badge tone="mint">Verified</Badge> : null}
                  </div>
                  <p className="text-xs text-[var(--text-ash)]">
                    {org.openShiftsCount} open shifts
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/agencies/${org.id}`}
                    className="flex-1 rounded-full bg-[var(--surface-obsidian)] px-3 py-2 text-center text-xs font-medium text-white"
                  >
                    View profile
                  </Link>
                  <Button
                    variant="secondary"
                    onClick={() => unfollowOrg(org.id)}
                    className="px-3.5 py-2 text-xs"
                  >
                    Unfollow
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : null}

      {tab === "followers" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {followers.map((worker) => {
            const followedBack = isFollowingBackWorker(worker.id);
            return (
              <Card key={worker.id} variant="paper" className="flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/users/${worker.id}`}>
                      <h2 className="font-display text-base font-medium hover:underline">
                        {worker.name}
                      </h2>
                      <p className="text-xs text-[var(--text-ash)]">
                        {worker.city} · {worker.level}
                      </p>
                    </Link>
                    <Badge tone="neutral">{worker.verifiedHours}h</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {worker.skills.map((s) => (
                      <Badge key={s} tone="neutral">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={followedBack ? "secondary" : "primary"}
                    onClick={() => toggleFollowBackWorker(worker.id)}
                    className="flex-1 py-2 text-xs"
                  >
                    {followedBack ? "Following back ✓" : "Follow back"}
                  </Button>
                  <Link
                    href={`/users/${worker.id}`}
                    className="rounded-full border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-canvas)]"
                  >
                    Profile
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}
    </AppShell>
  );
}
