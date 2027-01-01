import { NextResponse } from "next/server";
import { getAppSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const admin = createAdminClient();

    // Free-tier friendly: use head:true exact counts (0 row egress) + bounded limit(50) lists in parallel.
    const [
      orgsTotalRes,
      orgsPendingRes,
      orgsVerifiedRes,
      profilesTotalRes,
      eventsTotalRes,
      eventsPublishedRes,
      incidentsOpenRes,
      orgsListRes,
      eventsListRes,
      usersListRes,
      membershipsRes,
      blogsListRes,
      auditListRes,
    ] = await Promise.all([
      admin.from("organisations").select("id", { count: "exact", head: true }),
      admin.from("organisations").select("id", { count: "exact", head: true }).eq("status", "pending"),
      admin.from("organisations").select("id", { count: "exact", head: true }).eq("status", "verified"),
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("events").select("id", { count: "exact", head: true }),
      admin.from("events").select("id", { count: "exact", head: true }).eq("status", "published"),
      admin.from("incidents").select("id", { count: "exact", head: true }).eq("status", "open"),
      admin
        .from("organisations")
        .select("id, name, city, status, verification_notes, verified_at, created_by, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("events")
        .select("id, org_id, title, city, category, description, pay_type, status, is_volunteer, created_at, organisations(name), positions(id, title, headcount, pay_amount_inr)")
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("profiles")
        .select("id, display_name, city, avatar_url, is_admin, is_active, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("memberships")
        .select("user_id, org_id, role, organisations(name)")
        .limit(200),
      admin
        .from("blog_posts")
        .select("id, slug, title, tag, excerpt, body, cover_image_url, cover_image_public_id, cover_alt, author_name, audience, city_tag, focus_keyword, seo_title, meta_description, canonical_url, noindex, published, published_at, updated_at, created_at")
        .order("published_at", { ascending: false })
        .limit(50),
      admin
        .from("audit_log")
        .select("id, action, entity_type, entity_id, metadata, created_at")
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

    // Determine distinct organiser user count from memberships without unbounded profile scans.
    const membershipByUser = new Map<string, { role: string; orgName: string | null }>();
    const organiserUserIds = new Set<string>();
    for (const m of membershipsRes.data ?? []) {
      const uid = String(m.user_id);
      const role = String(m.role);
      const rawOrg = m.organisations as { name?: string } | Array<{ name?: string }> | null;
      const orgName = Array.isArray(rawOrg) ? rawOrg[0]?.name ?? null : rawOrg?.name ?? null;
      if (["owner", "recruiter", "event_manager", "organiser"].includes(role)) {
        organiserUserIds.add(uid);
      }
      if (!membershipByUser.has(uid)) {
        membershipByUser.set(uid, { role, orgName });
      }
    }

    const totalProfiles = profilesTotalRes.count ?? 0;
    const organiserUsersCount = organiserUserIds.size;
    const workersCount = Math.max(0, totalProfiles - organiserUsersCount);

    let blogsAvailable = !blogsListRes.error;
    let rawBlogs = blogsAvailable ? (blogsListRes.data as Array<Record<string, unknown>> ?? []) : [];

    // Graceful fallback if the optional SEO migration columns haven't been run yet.
    if (blogsListRes.error) {
      const basicBlogsRes = await admin
        .from("blog_posts")
        .select("id, slug, title, tag, excerpt, body, cover_image_url, cover_image_public_id, published, published_at, updated_at, created_at")
        .order("published_at", { ascending: false })
        .limit(50);
      if (!basicBlogsRes.error && basicBlogsRes.data) {
        blogsAvailable = true;
        rawBlogs = basicBlogsRes.data as Array<Record<string, unknown>>;
      }
    }

    const blogs = rawBlogs;
    const blogsPublishedCount = blogs.filter((b) => Boolean(b.published)).length;

    // Enrich each organisation with owner contact details (admin-only server lookup)
    // and real event/member counts so admin sees EVERY detail before Accept / Reject.
    const rawOrgs = orgsListRes.data ?? [];
    const ownerIds = Array.from(
      new Set(rawOrgs.map((o) => String(o.created_by || "")).filter(Boolean))
    );

    const ownerProfilesMap = new Map<
      string,
      { displayName: string; city: string; avatarUrl: string | null; isActive: boolean }
    >();
    const ownerPhonesMap = new Map<string, string | null>();
    const ownerEmailsMap = new Map<string, { email: string | null; verified: boolean }>();

    if (ownerIds.length > 0) {
      const [{ data: ownerProfiles }, { data: ownerContacts }] = await Promise.all([
        admin
          .from("profiles")
          .select("id, display_name, city, avatar_url, is_active")
          .in("id", ownerIds),
        admin
          .from("profile_contacts")
          .select("user_id, phone")
          .in("user_id", ownerIds),
      ]);

      for (const p of ownerProfiles ?? []) {
        ownerProfilesMap.set(String(p.id), {
          displayName: String(p.display_name || "Organiser"),
          city: p.city ? String(p.city) : "—",
          avatarUrl: p.avatar_url ? String(p.avatar_url) : null,
          isActive: p.is_active !== false,
        });
      }
      for (const c of ownerContacts ?? []) {
        ownerPhonesMap.set(String(c.user_id), c.phone ? String(c.phone) : null);
      }

      // Bounded parallel lookup only for distinct org owners (capped at 50 orgs).
      await Promise.all(
        ownerIds.slice(0, 50).map(async (uid) => {
          try {
            const { data: authRes } = await admin.auth.admin.getUserById(uid);
            ownerEmailsMap.set(uid, {
              email: authRes?.user?.email ?? null,
              verified: Boolean(authRes?.user?.email_confirmed_at),
            });
          } catch {
            ownerEmailsMap.set(uid, { email: null, verified: false });
          }
        })
      );
    }

    const eventsCountByOrg = new Map<string, { total: number; published: number }>();
    for (const evt of eventsListRes.data ?? []) {
      const oid = String(evt.org_id);
      const cur = eventsCountByOrg.get(oid) ?? { total: 0, published: 0 };
      cur.total += 1;
      if (String(evt.status) === "published") cur.published += 1;
      eventsCountByOrg.set(oid, cur);
    }

    const membersCountByOrg = new Map<string, number>();
    for (const m of membershipsRes.data ?? []) {
      const oid = String(m.org_id);
      membersCountByOrg.set(oid, (membersCountByOrg.get(oid) ?? 0) + 1);
    }

    const organisations = rawOrgs.map((o) => {
      const oid = String(o.id);
      const ownerId = o.created_by ? String(o.created_by) : "";
      const op = ownerProfilesMap.get(ownerId);
      const oe = ownerEmailsMap.get(ownerId);
      const evtStats = eventsCountByOrg.get(oid) ?? { total: 0, published: 0 };

      return {
        id: oid,
        name: String(o.name),
        city: String(o.city),
        status: String(o.status) as "pending" | "verified" | "suspended",
        verificationNotes: o.verification_notes ? String(o.verification_notes) : "",
        verifiedAt: o.verified_at ? String(o.verified_at) : null,
        createdAt: String(o.created_at),
        updatedAt: o.updated_at ? String(o.updated_at) : null,
        eventsCount: evtStats.total,
        publishedEventsCount: evtStats.published,
        membersCount: membersCountByOrg.get(oid) ?? 0,
        owner: {
          id: ownerId || null,
          name: op?.displayName ?? "—",
          city: op?.city ?? "—",
          email: oe?.email ?? null,
          emailVerified: Boolean(oe?.verified),
          phone: ownerPhonesMap.get(ownerId) ?? null,
          isActive: op?.isActive ?? true,
        },
      };
    });

    const events = (eventsListRes.data ?? []).map((e) => {
      const rawOrg = e.organisations as { name?: string } | Array<{ name?: string }> | null;
      const orgName = Array.isArray(rawOrg) ? rawOrg[0]?.name ?? "Organiser" : rawOrg?.name ?? "Organiser";
      const positions = Array.isArray(e.positions) ? e.positions : [];
      const firstPos = positions[0] as
        | { title?: string; headcount?: number; pay_amount_inr?: number | null }
        | undefined;
      const totalHeadcount = positions.reduce(
        (sum: number, p: { headcount?: number | null }) => sum + (Number(p?.headcount) || 0),
        0
      );
      return {
        id: String(e.id),
        orgId: String(e.org_id),
        orgName: String(orgName),
        title: String(e.title),
        city: String(e.city),
        category: String(e.category || "Corporate"),
        description: e.description ? String(e.description) : "",
        payType: String(e.pay_type || "paid"),
        status: String(e.status || "draft"),
        isVolunteer: Boolean(e.is_volunteer),
        roleTitle: firstPos?.title ? String(firstPos.title) : "Crew",
        headcount: totalHeadcount,
        payAmountInr: firstPos?.pay_amount_inr != null ? Number(firstPos.pay_amount_inr) : null,
        createdAt: String(e.created_at),
      };
    });

    const users = (usersListRes.data ?? []).map((u) => {
      const uid = String(u.id);
      const membership = membershipByUser.get(uid);
      return {
        id: uid,
        displayName: String(u.display_name || "Crewor User"),
        city: u.city ? String(u.city) : "—",
        isAdmin: Boolean(u.is_admin),
        isActive: u.is_active !== false,
        accountType: u.is_admin
          ? "admin"
          : membership && ["owner", "recruiter", "event_manager", "organiser"].includes(membership.role)
          ? "organiser"
          : membership?.role === "team_leader"
          ? "team_leader"
          : "worker",
        orgRole: membership?.role ?? null,
        orgName: membership?.orgName ?? null,
        createdAt: String(u.created_at),
      };
    });

    return NextResponse.json(
      {
        ok: true,
        counts: {
          organisersTotal: orgsTotalRes.count ?? 0,
          organisersPending: orgsPendingRes.count ?? 0,
          organisersVerified: orgsVerifiedRes.count ?? 0,
          usersTotal: totalProfiles,
          organiserUsers: organiserUsersCount,
          workersTotal: workersCount,
          eventsTotal: eventsTotalRes.count ?? 0,
          eventsPublished: eventsPublishedRes.count ?? 0,
          blogsPublished: blogsPublishedCount,
          openIncidents: incidentsOpenRes.count ?? 0,
        },
        organisations,
        events,
        users,
        blogs: blogs.map((b) => ({
          id: String(b.id),
          slug: String(b.slug),
          title: String(b.title),
          tag: String(b.tag || "Updates"),
          excerpt: String(b.excerpt || ""),
          body: Array.isArray(b.body) ? (b.body as string[]) : [],
          coverImageUrl: b.cover_image_url ? String(b.cover_image_url) : null,
          coverAlt: b.cover_alt ? String(b.cover_alt) : "",
          authorName: b.author_name ? String(b.author_name) : "Crewor Editorial Team",
          audience:
            b.audience === "workers" || b.audience === "agencies"
              ? b.audience
              : "both",
          cityTag: b.city_tag ? String(b.city_tag) : "",
          focusKeyword: b.focus_keyword ? String(b.focus_keyword) : "",
          seoTitle: b.seo_title ? String(b.seo_title) : "",
          metaDescription: b.meta_description ? String(b.meta_description) : "",
          canonicalUrl: b.canonical_url ? String(b.canonical_url) : "",
          noindex: Boolean(b.noindex),
          published: Boolean(b.published),
          publishedAt: String(b.published_at),
          updatedAt: String(b.updated_at || b.published_at),
        })),
        blogsAvailable,
        auditLogs: (auditListRes.data ?? []).map((a) => ({
          id: String(a.id),
          action: String(a.action),
          entityType: String(a.entity_type),
          entityId: String(a.entity_id),
          createdAt: String(a.created_at),
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load admin dashboard data." },
      { status: 500 }
    );
  }
}
