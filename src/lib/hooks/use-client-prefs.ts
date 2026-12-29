"use client";

import { useEffect, useState } from "react";

const SAVED_KEY = "crewor_saved_events";
const FOLLOW_KEY = "crewor_followed_agencies";
const ACCEPTED_KEY = "crewor_accepted_events";

export function useAcceptedEvents() {
  const [acceptedIds, setAcceptedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ACCEPTED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setAcceptedIds(parsed.map(String));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function acceptEvent(eventId: string) {
    setAcceptedIds((prev) => {
      if (prev.includes(eventId)) return prev;
      const next = [...prev, eventId];
      try {
        window.localStorage.setItem(ACCEPTED_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  function getSpotsLeft(eventId: string, headcount: number, confirmedCount: number) {
    const extraConfirmed = acceptedIds.includes(eventId) ? 1 : 0;
    return Math.max(0, headcount - (confirmedCount + extraConfirmed));
  }

  return {
    acceptedIds,
    acceptEvent,
    isAccepted: (id: string) => acceptedIds.includes(id),
    getSpotsLeft,
  };
}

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
