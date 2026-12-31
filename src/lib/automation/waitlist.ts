export interface WaitlistCandidate {
  id: string;
  name: string;
  waitlistedAt: string;
  priority: number;
  hasConflict: boolean;
}

/**
 * Selects the single next eligible waitlisted/backup candidate without double booking.
 */
export function pickNextReplacement(
  queue: WaitlistCandidate[]
): WaitlistCandidate | null {
  const eligible = queue
    .filter((c) => !c.hasConflict)
    .sort(
      (a, b) =>
        a.priority - b.priority ||
        new Date(a.waitlistedAt).getTime() - new Date(b.waitlistedAt).getTime()
    );
  return eligible[0] ?? null;
}
