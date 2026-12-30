"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { useSocialNetwork } from "@/lib/hooks/use-social-network";
import { NETWORK_ORGS, NETWORK_WORKERS, ORG_KIND_LABEL } from "@/lib/social/network-data";

export default function WorkerPublicProfilePage() {
  const params = useParams<{ id: string }>();
  const worker = NETWORK_WORKERS.find((w) => w.id === params.id);
  const { isFollowingOrg, toggleFollowOrg, isFollowingBackWorker, toggleFollowBackWorker } =
    useSocialNetwork();

  if (!worker) {
    return (
      <AppShell title="Worker not found">
        <EmptyState
          title="Profile not found"
          description="This crew profile may no longer be available."
          action={
            <Link href="/network" className="text-xs font-medium underline">
              Back to Network
            </Link>
          }
        />
      </AppShell>
    );
  }

  const followedBack = isFollowingBackWorker(worker.id);
  const followingOrgs = NETWORK_ORGS.filter((o) => worker.followsAgencyIds.includes(o.id));

  return (
    <AppShell
      title={worker.name}
      subtitle={`${worker.city} · ${worker.level}`}
      rightSlot={
        <Link
          href="/network"
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-xs font-medium"
        >
          Network
        </Link>
      }
    >
      <Card variant="paper" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="mint">18+ Verified</Badge>
            <Badge tone="neutral">Phone hidden</Badge>
          </div>
          <Button
            variant={followedBack ? "secondary" : "primary"}
            onClick={() => toggleFollowBackWorker(worker.id)}
            className="px-4 py-2 text-xs"
          >
            {followedBack ? "Following back ✓" : "Follow back"}
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-[12px] bg-[var(--surface-canvas)] p-3">
            <p className="font-display text-xl font-medium">{worker.eventsAttended}</p>
            <p className="text-[11px] text-[var(--text-ash)]">Attended</p>
          </div>
          <div className="rounded-[12px] bg-[var(--surface-canvas)] p-3">
            <p className="font-display text-xl font-medium">{worker.verifiedHours}h</p>
            <p className="text-[11px] text-[var(--text-ash)]">Verified hrs</p>
          </div>
          <div className="rounded-[12px] bg-[var(--surface-canvas)] p-3">
            <p className="font-display text-xl font-medium">{followingOrgs.length}</p>
            <p className="text-[11px] text-[var(--text-ash)]">Following</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-ink)]">Skills</p>
          <div className="flex flex-wrap gap-1.5">
            {worker.skills.map((s) => (
              <Badge key={s} tone="neutral">
                {s}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-ink)]">Interests &amp; Badges</p>
          <div className="flex flex-wrap gap-1.5">
            {worker.interests.map((tag) => (
              <Badge key={tag} tone="lime">
                {tag}
              </Badge>
            ))}
            {worker.badges.map((b) => (
              <Badge key={b} tone="mint">
                {b}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      {/* Following list shown on volunteer / worker profiles */}
      <div className="space-y-2 pt-1">
        <h2 className="font-display text-base font-medium">
          Following ({followingOrgs.length})
        </h2>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {followingOrgs.map((org) => {
            const following = isFollowingOrg(org.id);
            return (
              <Card key={org.id} variant="paper" className="flex items-center justify-between gap-2">
                <Link href={`/agencies/${org.id}`} className="min-w-0">
                  <p className="truncate font-display text-sm font-medium hover:underline">
                    {org.name}
                  </p>
                  <p className="truncate text-xs text-[var(--text-ash)]">
                    {ORG_KIND_LABEL[org.kind]} · {org.city}
                  </p>
                </Link>
                <Button
                  variant={following ? "secondary" : "primary"}
                  onClick={() => toggleFollowOrg(org.id)}
                  className="shrink-0 px-3 py-1.5 text-[11px]"
                >
                  {following ? "Unfollow" : "Follow"}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
