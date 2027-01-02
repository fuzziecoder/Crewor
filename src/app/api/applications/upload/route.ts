import { createHash } from "crypto";
import { NextResponse } from "next/server";
import {
  getCloudinaryConfig,
  validateProfilePhoto,
} from "@/lib/cloudinary/server";
import { BANNED_DOC_PATTERN } from "@/lib/forms/templates";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    // Block Aadhaar/PAN uploads by filename per AGENTS.md rule #2
    if (BANNED_DOC_PATTERN.test(file.name)) {
      return NextResponse.json(
        { error: "Aadhaar and PAN documents are strictly not allowed on Crewor." },
        { status: 400 }
      );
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

    // 1. Prefer Cloudinary WebP upload when configured
    const cfg = getCloudinaryConfig();
    if (cfg) {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "crewor/application-photos";
      const publicId = `app-${user.id.slice(0, 8)}-${timestamp}-${Math.random().toString(36).slice(2, 6)}`;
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
        const webpUrl = data.secure_url.includes("/upload/")
          ? data.secure_url.replace("/upload/", "/upload/f_webp,q_auto:good,w_900/")
          : data.secure_url;
        return NextResponse.json({ ok: true, url: webpUrl });
      }
    }

    // 2. Fallback: compact WebP data URL (already resized & compressed in browser)
    const dataUrl = `data:image/webp;base64,${buffer.toString("base64")}`;
    return NextResponse.json({ ok: true, url: dataUrl });
  } catch {
    return NextResponse.json(
      { error: "Could not upload image. Please try again." },
      { status: 500 }
    );
  }
}
