import { NextResponse } from "next/server";
import {
  deleteCloudinaryImage,
  getCloudinaryConfig,
  uploadProfilePhotoToCloudinary,
  validateProfilePhoto,
} from "@/lib/cloudinary/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    if (!getCloudinaryConfig()) {
      return NextResponse.json(
        { error: "Photo uploads are not configured yet. Add Cloudinary keys to enable uploads." },
        { status: 503 }
      );
    }

    const formData = await request.formData().catch(() => null);
    const entry = formData?.get("file");

    if (!entry || !(entry instanceof File)) {
      return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
    }

    const arrayBuffer = await entry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const validationError = validateProfilePhoto({
      mimeType: entry.type || "",
      size: buffer.length,
      buffer,
    });

    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // Grab previous Cloudinary public_id so we can clean it up after saving the new one.
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("avatar_public_id")
      .eq("id", user.id)
      .maybeSingle();

    const oldPublicId = existingProfile?.avatar_public_id as string | null | undefined;

    const uploaded = await uploadProfilePhotoToCloudinary(buffer, entry.type, user.id);

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        avatar_url: uploaded.secureUrl,
        avatar_public_id: uploaded.publicId,
      })
      .eq("id", user.id);

    if (updateError) {
      // Clean up the newly uploaded orphan if DB save failed.
      await deleteCloudinaryImage(uploaded.publicId);
      return NextResponse.json(
        { error: "Photo uploaded, but could not save to your profile. Please run the latest database migration." },
        { status: 500 }
      );
    }

    if (oldPublicId && oldPublicId !== uploaded.publicId) {
      await deleteCloudinaryImage(oldPublicId);
    }

    return NextResponse.json({
      ok: true,
      avatarUrl: uploaded.secureUrl,
      format: uploaded.format,
    });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "CLOUDINARY_NOT_CONFIGURED") {
      return NextResponse.json(
        { error: "Photo uploads are not configured yet." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Could not upload your photo right now. Please try another JPG, PNG, or WebP image." },
      { status: 502 }
    );
  }
}

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("avatar_public_id")
      .eq("id", user.id)
      .maybeSingle();

    const oldPublicId = existingProfile?.avatar_public_id as string | null | undefined;

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        avatar_url: null,
        avatar_public_id: null,
      })
      .eq("id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: "Could not remove your photo right now." },
        { status: 400 }
      );
    }

    await deleteCloudinaryImage(oldPublicId);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not remove your photo right now." },
      { status: 500 }
    );
  }
}
