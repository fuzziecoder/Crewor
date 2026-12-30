"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { useSocialNetwork } from "@/lib/hooks/use-social-network";
import { NETWORK_ORGS, NETWORK_WORKERS, ORG_KIND_LABEL } from "@/lib/social/network-data";

export default function AgencyPublicProfilePage() {
  const params = useParams<{ id: string }>();
  const org = NETWORK_ORGS.find((o) => o.id === params.id);
  const { isFollowingOrg, toggleFollowOrg, isFollowingBackWorker, toggleFollowBackWorker } =
    useSocialNetwork();

  if (!org) {
    return (
      <AppShell title="Profile not found">
        <EmptyState
          title="Organisation not found"
          description="This agency or organiser profile may have been removed."
          action={
            <Link href="/network" className="text-xs font-medium underline">
              Back to Network
            </Link>
          }
        />
      </AppShell>
    );
  }

  const following = isFollowingOrg(org.id);
  const followerCount = org.baseFollowers + (following ? 1 : 0);
  const orgFollowers = NETWORK_WORKERS.filter((w) => w.followsAgencyIds.includes(org.id));

  return (
    <AppShell
      title={org.name}
      subtitle={`${ORG_KIND_LABEL[org.kind]} · ${org.city}`}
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
            {org.verified ? <Badge tone="mint">Verified ✓</Badge> : null}
            <Badge tone="neutral">{ORG_KIND_LABEL[org.kind]}</Badge>
            <Badge tone="lime">{org.openShiftsCount} open shifts</Badge>
          </div>
          <Button
            variant={following ? "secondary" : "primary"}
            onClick={() => toggleFollowOrg(org.id)}
            className="px-4 py-2 text-xs"
          >
            {following ? "Following · Unfollow" : "Follow"}
          </Button>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-ash)]">{org.bio}</p>

        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-[12px] bg-[var(--surface-canvas)] p-3">
            <p className="font-display text-xl font-medium">{followerCount}</p>
            <p className="text-[11px] text-[var(--text-ash)]">Followers</p>
          </div>
          <div className="rounded-[12px] bg-[var(--surface-canvas)] p-3">
            <p className="font-display text-xl font-medium">{org.openShiftsCount}</p>
            <p className="text-[11px] text-[var(--text-ash)]">Open shifts</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {org.specialties.map((s) => (
            <Badge key={s} tone="neutral">
              {s}
            </Badge>
          ))}
        </div>
      </Card>

      {/* Followers list visible on agency / manpower / organiser / admin profiles */}
      <div className="space-y-2 pt-1">
        <h2 className="font-display text-base font-medium">
          Followers ({orgFollowers.length})
        </h2>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {orgFollowers.map((worker) => {
            const followedBack = isFollowingBackWorker(worker.id);
            return (
              <Card key={worker.id} variant="paper" className="flex items-center justify-between gap-2">
                <Link href={`/users/${worker.id}`} className="min-w-0">
                  <p className="truncate font-display text-sm font-medium hover:underline">
                    {worker.name}
                  </p>
                  <p className="truncate text-xs text-[var(--text-ash)]">
                    {worker.city} · {worker.verifiedHours}h verified
                  </p>
                </Link>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant={followedBack ? "secondary" : "primary"}
                    onClick={() => toggleFollowBackWorker(worker.id)}
                    className="px-3 py-1.5 text-[11px]"
                  >
                    {followedBack ? "Following" : "Follow back"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
