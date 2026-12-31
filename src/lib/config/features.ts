export interface FeatureFlags {
  community_ngo: boolean;
  community_for_cause: boolean;
  licensed_payments: boolean;
}

/**
 * Default flags: Community NGO & For Cause and Licensed Payments are OFF
 * until explicitly enabled by a platform administrator after reviews.
 */
export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  community_ngo: false,
  community_for_cause: false,
  licensed_payments: false,
};

export const FEATURE_FLAGS_STORAGE_KEY = "crewor_feature_flags_v1";

export function isCommunityEnabled(flags: FeatureFlags): boolean {
  return flags.community_ngo || flags.community_for_cause;
}
