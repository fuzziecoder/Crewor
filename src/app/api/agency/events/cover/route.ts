import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getCloudinaryConfig,
  validateProfilePhoto,
} from "@/lib/cloudinary/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const { data: memberships } = await supabase
      .from("memberships")
      .select("role")
      .eq("user_id", user.id)
      .limit(5);

    const allowedRoles = ["owner", "recruiter", "event_manager", "organiser"];
    if (!memberships?.some((m) => allowedRoles.includes(String(m.role)))) {
      return NextResponse.json(
        { error: "Only agency accounts can upload event covers." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validationErr = validateProfilePhoto({
      mimeType: file.type,
      size: file.size,
      buffer,
    });
    if (validationErr) {
      return NextResponse.json({ error: validationErr }, { status: 400 });
    }

    // 1. Prefer Cloudinary (forces WebP delivery) if configured
    const cfg = getCloudinaryConfig();
    if (cfg) {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "crewor/event-covers";
      const publicId = `evt-${user.id.slice(0, 8)}-${timestamp}`;
      const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`;
      const signature = createHash("sha1")
        .update(`${paramsToSign}${cfg.apiSecret}`)
        .digest("hex");

      const uploadForm = new FormData();
      uploadForm.append(
        "file",
        new Blob([buffer], { type: file.type || "image/webp" }),
        `${publicId}.webp`
      );
      uploadForm.append("api_key", cfg.apiKey);
      uploadForm.append("timestamp", String(timestamp));
      uploadForm.append("signature", signature);
      uploadForm.append("folder", folder);
      uploadForm.append("public_id", publicId);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`,
        { method: "POST", body: uploadForm }
      );
      const data = (await res.json().catch(() => null)) as
        | { secure_url?: string; error?: { message?: string } }
        | null;

      if (res.ok && data?.secure_url) {
        // Ensure .webp transformation URL
        const webpUrl = data.secure_url.includes("/upload/")
          ? data.secure_url.replace("/upload/", "/upload/f_webp,q_auto:good,w_1200/")
          : data.secure_url;
        return NextResponse.json({ ok: true, url: webpUrl, format: "webp" });
      }
      return NextResponse.json(
        { error: data?.error?.message || "Cloudinary upload failed." },
        { status: 500 }
      );
    }

    // 2. Fallback: return compact WebP data URL (client already converts to small .webp)
    const dataUrl = `data:image/webp;base64,${buffer.toString("base64")}`;
    return NextResponse.json({ ok: true, url: dataUrl, format: "webp" });
  } catch {
    return NextResponse.json(
      { error: "Could not process image upload. Please try again." },
      { status: 500 }
    );
  }
}
