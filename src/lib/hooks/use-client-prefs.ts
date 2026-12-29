"use client";

import { useEffect, useState } from "react";

const SAVED_KEY = "crewor_saved_events";
const FOLLOW_KEY = "crewor_followed_agencies";

export function useSavedEvents() {
  const [savedIds, setSavedIds] = useState<string[]>(["evt-wedding-chennai"]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed.map(String));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleSave(eventId: string) {
    setSavedIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      try {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  return { savedIds, toggleSave, isSaved: (id: string) => savedIds.includes(id) };
}

export function useFollowedAgencies() {
  const [followed, setFollowed] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FOLLOW_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFollowed(parsed.map(String));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleFollow(agency: string) {
    setFollowed((prev) => {
      const next = prev.includes(agency)
        ? prev.filter((a) => a !== agency)
        : [...prev, agency];
      try {
        window.localStorage.setItem(FOLLOW_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  return { followed, toggleFollow, isFollowing: (a: string) => followed.includes(a) };
}
