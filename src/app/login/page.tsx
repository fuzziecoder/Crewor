import { redirect } from "next/navigation";

export default async function LoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; error?: string; message?: string }>;
}) {
  const params = await searchParams;
  const targetPath = params.mode === "signup" ? "/signup" : "/signin";
  const query = new URLSearchParams();
  if (params.next) query.set("next", params.next);
  if (params.error) query.set("error", params.error);
  if (params.message) query.set("message", params.message);
  const qs = query.toString();
  redirect(qs ? `${targetPath}?${qs}` : targetPath);
}
