export type OrgStatus = "pending" | "verified" | "suspended";
export type OrgRole =
  | "owner"
  | "recruiter"
  | "event_manager"
  | "team_leader"
  | "organiser";

export interface Profile {
  id: string;
  display_name: string;
  dob: string | null;
  city: string | null;
  skills: string[];
  avatar_path: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  is_active: boolean;
  age_confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileContact {
  user_id: string;
  phone: string | null;
  phone_share_consent: boolean;
  updated_at: string;
}

export interface Organisation {
  id: string;
  name: string;
  city: string;
  status: OrgStatus;
  verification_notes: string | null;
  verified_at: string | null;
  verified_by: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Membership {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  created_at: string;
}
