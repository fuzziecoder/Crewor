import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  containsAadhaarLikeNumber,
  isAtLeast18,
  normalizeIndianPhone,
} from "@/lib/validation/auth";

const updateProfileSchema = z
  .object({
    role: z.enum(["worker", "agency", "team_leader"]),
    displayName: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name is too long")
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    city: z.string().trim().min(2, "City is required").max(60),
    dob: z.string().trim().optional().default(""),
    bio: z
      .string()
      .trim()
      .max(160, "Short bio must be 160 characters or fewer")
      .optional()
      .default("")
      .refine((v) => v === "" || !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    skills: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
    languages: z
      .array(z.string().trim().min(1).max(30))
      .max(10)
      .optional()
      .default([])
      .refine(
        (items) => items.every((item) => !containsAadhaarLikeNumber(item)),
        "Aadhaar numbers are not allowed"
      ),
    phone: z
      .string()
      .trim()
      .max(20)
      .optional()
      .default("")
      .refine(
        (v) => v === "" || normalizeIndianPhone(v) !== null,
        "Enter a valid 10-digit Indian mobile number"
      ),
    phoneShareConsent: z.boolean().optional().default(false),
    orgName: z
      .string()
      .trim()
      .max(120)
      .optional()
      .default("")
      .refine((v) => v === "" || !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    orgCity: z.string().trim().max(60).optional().default(""),
  })
  .refine(
    (v) =>
      v.role !== "worker" ||
      v.dob === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(v.dob) && isAtLeast18(v.dob)),
    {
      message: "You must be 18 or older to use Crewor",
      path: ["dob"],
    }
  );

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Check your profile details." },
        { status: 400 }
      );
    }

    // Re-derive membership server-side so clients can never spoof role/ownership.
    const { data: memberships } = await supabase
      .from("memberships")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(5);

    const isAgencyMember = Boolean(
      memberships?.some((m) =>
        ["owner", "recruiter", "event_manager", "organiser"].includes(String(m.role))
      )
    );
    const ownerMembership = memberships?.find((m) => m.role === "owner");
    const effectiveIsWorker = !isAgencyMember && !memberships?.some((m) => m.role === "team_leader");

    const profileUpdate: {
      id: string;
      display_name: string;
      city: string;
      bio?: string | null;
      skills?: string[];
      languages?: string[];
      dob?: string;
      age_confirmed_at?: string;
    } = {
      id: user.id,
      display_name: parsed.data.displayName,
      city: parsed.data.city,
    };

    if (effectiveIsWorker) {
      profileUpdate.bio = parsed.data.bio || null;
      profileUpdate.skills = parsed.data.skills;
      profileUpdate.languages = parsed.data.languages;
      if (parsed.data.dob) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(parsed.data.dob) || !isAtLeast18(parsed.data.dob)) {
          return NextResponse.json(
            { error: "You must be 18 or older to use Crewor." },
            { status: 400 }
          );
        }
        profileUpdate.dob = parsed.data.dob;
        profileUpdate.age_confirmed_at = new Date().toISOString();
      }
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(profileUpdate, { onConflict: "id" });

    if (profileError) {
      return NextResponse.json(
        { error: "Could not update your profile right now." },
        { status: 400 }
      );
    }

    const normalizedPhone = parsed.data.phone ? normalizeIndianPhone(parsed.data.phone) : null;
    const { error: contactError } = await supabase.from("profile_contacts").upsert(
      {
        user_id: user.id,
        phone: normalizedPhone,
        phone_share_consent: Boolean(normalizedPhone && parsed.data.phoneShareConsent),
      },
      { onConflict: "user_id" }
    );

    if (contactError) {
      return NextResponse.json(
        { error: "Profile saved, but contact preferences could not be updated." },
        { status: 400 }
      );
    }

    // Only org owners may edit organisation name/city (RLS & trigger protect status/verification).
    if (
      ownerMembership &&
      parsed.data.orgName.length >= 2 &&
      parsed.data.orgCity.length >= 2
    ) {
      const { error: orgError } = await supabase
        .from("organisations")
        .update({
          name: parsed.data.orgName,
          city: parsed.data.orgCity,
        })
        .eq("id", ownerMembership.org_id);

      if (orgError) {
        return NextResponse.json(
          { error: "Profile saved, but organisation details could not be updated." },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Profile updated.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not update your profile right now." },
      { status: 500 }
    );
  }
}
