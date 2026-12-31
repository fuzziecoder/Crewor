export type ContactRevealState = "locked" | "revealed";

export interface CardContactInfo {
  state: ContactRevealState;
  revealed: boolean;
  /** Strictly null before the application is selected. */
  phone: string | null;
  /** Strictly null before the application is selected. */
  email: string | null;
}

export const SKILL_OPTIONS = [
  "Banquet Service",
  "Registration Desk",
  "Ushering",
  "Stage Runner",
  "Hospitality",
  "Catering",
  "Logistics",
  "Crowd Control",
  "Photography",
  "First Aid",
] as const;

export const LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Tamil",
  "Kannada",
  "Telugu",
  "Malayalam",
  "Marathi",
  "Bengali",
  "Gujarati",
  "Punjabi",
] as const;

export function isContactRevealStatus(status: string): boolean {
  const normalized = status.trim().toLowerCase();
  return (
    normalized === "selected" ||
    normalized === "accepted" ||
    normalized === "confirmed"
  );
}

/**
 * Single source of truth for profile card contact visibility:
 *   - Before selection: phone & email are strictly null (blurred placeholder in UI).
 *   - After selection ('selected' / 'accepted' / 'confirmed'): real phone & email returned.
 */
export function resolveCardContact(input: {
  status: string;
  phone?: string | null;
  email?: string | null;
}): CardContactInfo {
  if (isContactRevealStatus(input.status)) {
    return {
      state: "revealed",
      revealed: true,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
    };
  }

  return {
    state: "locked",
    revealed: false,
    phone: null,
    email: null,
  };
}

export function formatIndianPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  const ten = digits.length >= 10 ? digits.slice(-10) : digits;
  if (ten.length === 10) {
    return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  }
  return phone;
}
