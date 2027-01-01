import { NextResponse } from "next/server";
import { getAppSession } from "@/lib/auth/session";
import {
  getCloudinaryConfig,
  uploadImageToCloudinary,
  validateProfilePhoto,
} from "@/lib/cloudinary/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  if (!getCloudinaryConfig()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData().catch(() => null);
    const entry = formData?.get("file");
    if (!entry || !(entry instanceof File)) {
      return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
    }

    const buffer = Buffer.from(await entry.arrayBuffer());
    const validationError = validateProfilePhoto({
      mimeType: entry.type || "",
      size: buffer.length,
      buffer,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // Stored in Cloudinary as .webp (1200x675) so Supabase Storage usage stays near zero.
    const uploaded = await uploadImageToCloudinary({
      buffer,
      mimeType: entry.type,
      folder: "crewor/blogs",
      publicIdPrefix: "blog-cover",
      transformation: "c_fill,w_1200,h_675,q_auto:good,f_webp",
    });

    return NextResponse.json({
      ok: true,
      url: uploaded.secureUrl,
      publicId: uploaded.publicId,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not upload cover image right now." },
      { status: 502 }
    );
  }
}
