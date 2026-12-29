import { Suspense } from "react";
import { AuthFormClient } from "@/components/auth/auth-form-client";

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="bg-crewor-app min-h-dvh w-full" />}>
      <AuthFormClient mode="signin" />
    </Suspense>
  );
}
