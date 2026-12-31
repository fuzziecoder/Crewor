export interface CandidateForAssignment {
  id: string;
  name: string;
  city: string;
  skills: string[];
  languages: string[];
  experienceShifts: number;
  hasScheduleConflict: boolean;
  alreadyAssigned: boolean;
}

export interface RoleRequirement {
  requiredCount: number;
  city: string;
  requiredSkills: string[];
  preferredLanguages?: string[];
}

export interface RankedRecommendation {
  candidate: CandidateForAssignment;
  score: number;
  reasons: string[];
  eligible: boolean;
  blockedReason?: string;
}

/**
 * Deterministic scoring & conflict-check engine for smart auto-assignment.
 * Never auto-confirms without agency approval.
 */
export function rankCandidatesForRole(
  candidates: CandidateForAssignment[],
  requirement: RoleRequirement
): RankedRecommendation[] {
  return candidates
    .map((candidate) => {
      if (candidate.alreadyAssigned) {
        return {
          candidate,
          score: 0,
          reasons: [],
          eligible: false,
          blockedReason: "Already assigned to this role",
        };
      }
      if (candidate.hasScheduleConflict) {
        return {
          candidate,
          score: 0,
          reasons: [],
          eligible: false,
          blockedReason: "Overlapping shift conflict",
        };
      }

      let score = 0;
      const reasons: string[] = [];

      if (candidate.city.toLowerCase() === requirement.city.toLowerCase()) {
        score += 30;
        reasons.push("Same city");
      }

      const skillMatches = requirement.requiredSkills.filter((req) =>
        candidate.skills.some((s) => s.toLowerCase() === req.toLowerCase())
      );
      if (skillMatches.length > 0) {
        score += skillMatches.length * 20;
        reasons.push(`${skillMatches.length} skill match`);
      }

      if (requirement.preferredLanguages?.length) {
        const langMatches = requirement.preferredLanguages.filter((l) =>
          candidate.languages.some((cl) => cl.toLowerCase() === l.toLowerCase())
        );
        if (langMatches.length > 0) {
          score += langMatches.length * 10;
          reasons.push(`Speaks ${langMatches.join(", ")}`);
        }
      }

      const expPoints = Math.min(25, candidate.experienceShifts * 5);
      if (expPoints > 0) {
        score += expPoints;
        reasons.push(`${candidate.experienceShifts} verified shifts`);
      }

      return { candidate, score, reasons, eligible: true };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score);
}
