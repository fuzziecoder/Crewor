import { redirect } from "next/navigation";

export default async function QrPassPage() {
  // Unique QR Crew Passes live inside My Shifts (/schedule), loaded live from Supabase
  redirect("/schedule");
}
