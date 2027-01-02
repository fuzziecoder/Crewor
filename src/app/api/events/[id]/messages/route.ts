import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Enter a message.").max(2000),
  isAnnouncement: z.boolean().optional().default(false),
});

async function authorizeEventGroup(eventId: string, userId: string) {
  const admin = createAdminClient();
  const { data: evt } = await admin
    .from("events")
    .select("id, org_id, title, city, dress_code, venues(name, map_url), shifts(label, start_at)")
    .eq("id", eventId)
    .maybeSingle();

  if (!evt) {
    return { error: NextResponse.json({ error: "Event not found." }, { status: 404 }) };
  }

  const [{ data: membership }, { data: app }, { data: profile }] = await Promise.all([
    admin
      .from("memberships")
      .select("role")
      .eq("user_id", userId)
      .eq("org_id", evt.org_id)
      .maybeSingle(),
    admin
      .from("applications")
      .select("id, status")
      .eq("event_id", eventId)
      .eq("worker_id", userId)
      .in("status", ["shortlisted", "selected"])
      .maybeSingle(),
    admin.from("profiles").select("is_admin").eq("id", userId).maybeSingle(),
  ]);

  const isStaff = Boolean(membership) || Boolean(profile?.is_admin);
  const isMember = isStaff || Boolean(app);

  if (!isMember) {
    return {
      error: NextResponse.json(
        { error: "Only selected volunteers and agency staff can access this event group." },
        { status: 403 }
      ),
    };
  }

  // Ensure channel exists (auto-create for older events too)
  let { data: channel } = await admin
    .from("channels")
    .select("id, name")
    .eq("event_id", eventId)
    .maybeSingle();

  if (!channel) {
    const { data: created } = await admin
      .from("channels")
      .insert({ event_id: eventId, name: `${evt.title} Crew Group` })
      .select("id, name")
      .single();
    channel = created;
  }

  if (!channel) {
    return {
      error: NextResponse.json({ error: "Could not initialize event group channel." }, { status: 500 }),
    };
  }

  return { admin, evt, channel, isStaff };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const auth = await authorizeEventGroup(id, user.id);
  if ("error" in auth) return auth.error;

  const { data: rows } = await auth.admin
    .from("messages")
    .select("id, sender_id, body, is_announcement, created_at, profiles(display_name)")
    .eq("channel_id", auth.channel.id)
    .order("created_at", { ascending: true })
    .limit(200);

  const venueObj = Array.isArray(auth.evt.venues) ? auth.evt.venues[0] : auth.evt.venues;
  const shiftObj = Array.isArray(auth.evt.shifts) ? auth.evt.shifts[0] : auth.evt.shifts;

  const messages = (rows ?? []).map((m) => {
    const p = Array.isArray(m.profiles) ? m.profiles[0] : (m.profiles as { display_name?: string | null } | null);
    return {
      id: String(m.id),
      senderId: String(m.sender_id),
      senderName: m.sender_id === user.id ? "You" : p?.display_name || "Crew Member",
      body: String(m.body),
      isAnnouncement: Boolean(m.is_announcement),
      createdAt: String(m.created_at),
    };
  });

  return NextResponse.json({
    event: {
      id: String(auth.evt.id),
      title: String(auth.evt.title),
      city: String(auth.evt.city),
      venue: venueObj?.name || auth.evt.city,
      mapUrl: venueObj?.map_url || null,
      dressCode: auth.evt.dress_code || null,
      shiftLabel: shiftObj?.label || null,
    },
    channelId: String(auth.channel.id),
    channelName: String(auth.channel.name),
    isStaff: auth.isStaff,
    messages,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message." },
      { status: 400 }
    );
  }

  const auth = await authorizeEventGroup(id, user.id);
  if ("error" in auth) return auth.error;

  const { data: msg, error } = await auth.admin
    .from("messages")
    .insert({
      channel_id: auth.channel.id,
      sender_id: user.id,
      body: parsed.data.body,
      is_announcement: auth.isStaff && parsed.data.isAnnouncement,
    })
    .select("id, sender_id, body, is_announcement, created_at")
    .single();

  if (error || !msg) {
    return NextResponse.json({ error: "Could not send message." }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    message: {
      id: String(msg.id),
      senderId: String(msg.sender_id),
      senderName: "You",
      body: String(msg.body),
      isAnnouncement: Boolean(msg.is_announcement),
      createdAt: String(msg.created_at),
    },
  });
}
