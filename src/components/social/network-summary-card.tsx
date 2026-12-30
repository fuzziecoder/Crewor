"use client";

import Link from "next/link";
import { Badge, Card } from "@/components/ui/primitives";
import { useSocialNetwork } from "@/lib/hooks/use-social-network";

export function NetworkSummaryCard({ role }: { role: "worker" | "agency" | "team_leader" }) {
  const { followingOrgs, followers, suggestedOrgs } = useSocialNetwork();
  const isOrgSide = role === "agency" || role === "team_leader";

  return (
    <Card variant="paper" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-display text-sm font-medium text-[var(--text-ink)]">
            {isOrgSide ? "Followers & Crew Network" : "Following & Suggestions"}
          </p>
          <p className="text-xs text-[var(--text-ash)]">
            {isOrgSide
              ? `${followers.length} followers · follow back or inspect profiles`
              : `${followingOrgs.length} following · ${suggestedOrgs.length} interest matches`}
          </p>
        </div>
        <Badge tone="mint">
          {isOrgSide ? `${followers.length} followers` : `${followingOrgs.length} following`}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/network"
          className="rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-medium text-[var(--text-on-dark)] transition hover:opacity-90"
        >
          {isOrgSide ? "View followers & follow back" : "Manage following & discover"}
        </Link>
        {isOrgSide ? (
          <Link
            href="/users/usr-meera"
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-ink)]"
          >
            Preview worker profile
          </Link>
        ) : (
          <Link
            href="/agencies/org-kaveri"
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-ink)]"
          >
            View agency profile
          </Link>
        )}
      </div>
    </Card>
  );
}
