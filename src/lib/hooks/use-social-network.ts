"use client";

import { useEffect, useMemo, useState } from "react";
import {
  NETWORK_ORGS,
  NETWORK_WORKERS,
  type InterestTag,
  type NetworkOrgProfile,
  type NetworkWorkerProfile,
} from "@/lib/social/network-data";

const FOLLOWING_ORGS_KEY = "crewor_following_orgs_v1";
const FOLLOW_BACK_WORKERS_KEY = "crewor_followback_workers_v1";
const INTERESTS_KEY = "crewor_user_interests_v1";

export function useSocialNetwork() {
  const [followingOrgIds, setFollowingOrgIds] = useState<string[]>([
    "org-kaveri",
    "org-feed-chennai",
  ]);
  const [followBackWorkerIds, setFollowBackWorkerIds] = useState<string[]>(["usr-meera"]);
  const [interests, setInterests] = useState<InterestTag[]>([
    "Weddings",
    "Tech",
    "NGO",
  ]);

  useEffect(() => {
    try {
      const fOrgs = window.localStorage.getItem(FOLLOWING_ORGS_KEY);
      if (fOrgs) {
        const parsed = JSON.parse(fOrgs);
        if (Array.isArray(parsed)) setFollowingOrgIds(parsed.map(String));
      }
      const fWorkers = window.localStorage.getItem(FOLLOW_BACK_WORKERS_KEY);
      if (fWorkers) {
        const parsed = JSON.parse(fWorkers);
        if (Array.isArray(parsed)) setFollowBackWorkerIds(parsed.map(String));
      }
      const savedInterests = window.localStorage.getItem(INTERESTS_KEY);
      if (savedInterests) {
        const parsed = JSON.parse(savedInterests);
        if (Array.isArray(parsed)) setInterests(parsed as InterestTag[]);
      }
    } catch {
      // ignore storage read errors
    }
  }, []);

  function persist(key: string, value: string[]) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage write errors
    }
  }

  function followOrg(orgId: string) {
    setFollowingOrgIds((prev) => {
      if (prev.includes(orgId)) return prev;
      const next = [...prev, orgId];
      persist(FOLLOWING_ORGS_KEY, next);
      return next;
    });
  }

  function unfollowOrg(orgId: string) {
    setFollowingOrgIds((prev) => {
      const next = prev.filter((id) => id !== orgId);
      persist(FOLLOWING_ORGS_KEY, next);
      return next;
    });
  }

  function toggleFollowOrg(orgId: string) {
    if (followingOrgIds.includes(orgId)) {
      unfollowOrg(orgId);
    } else {
      followOrg(orgId);
    }
  }

  function toggleFollowBackWorker(workerId: string) {
    setFollowBackWorkerIds((prev) => {
      const next = prev.includes(workerId)
        ? prev.filter((id) => id !== workerId)
        : [...prev, workerId];
      persist(FOLLOW_BACK_WORKERS_KEY, next);
      return next;
    });
  }

  function toggleInterest(tag: InterestTag) {
    setInterests((prev) => {
      const next = prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag];
      persist(INTERESTS_KEY, next);
      return next;
    });
  }

  const followingOrgs: NetworkOrgProfile[] = useMemo(
    () => NETWORK_ORGS.filter((org) => followingOrgIds.includes(org.id)),
    [followingOrgIds]
  );

  // Suggestions ranked by overlapping user interests (excluding already-followed)
  const suggestedOrgs: Array<NetworkOrgProfile & { matchCount: number }> = useMemo(() => {
    return NETWORK_ORGS.filter((org) => !followingOrgIds.includes(org.id))
      .map((org) => ({
        ...org,
        matchCount: org.specialties.filter((s) => interests.includes(s)).length,
      }))
      .sort((a, b) => b.matchCount - a.matchCount || b.baseFollowers - a.baseFollowers);
  }, [followingOrgIds, interests]);

  const followers: NetworkWorkerProfile[] = useMemo(() => NETWORK_WORKERS, []);

  return {
    followingOrgIds,
    followingOrgs,
    suggestedOrgs,
    followers,
    followBackWorkerIds,
    interests,
    isFollowingOrg: (orgId: string) => followingOrgIds.includes(orgId),
    isFollowingBackWorker: (workerId: string) => followBackWorkerIds.includes(workerId),
    followOrg,
    unfollowOrg,
    toggleFollowOrg,
    toggleFollowBackWorker,
    toggleInterest,
  };
}
