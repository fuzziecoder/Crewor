"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function SplashRedirect({ to }: { to: string }) {
  const router = useRouter();

  useEffect(() => {
    router.prefetch(to);
    const softTimer = setTimeout(() => {
      router.replace(to);
    }, 550);
    const hardTimer = setTimeout(() => {
      if (typeof window !== "undefined" && window.location.pathname === "/") {
        window.location.replace(to);
      }
    }, 1100);
    return () => {
      clearTimeout(softTimer);
      clearTimeout(hardTimer);
    };
  }, [router, to]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 pt-safe pb-safe">
      <div className="app-enter flex flex-col items-center gap-4">
        <Image
          src="/brand/crewor-wordmark-dark.svg"
          alt="crewor"
          width={208}
          height={44}
          priority
        />
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--surface-obsidian)]" />
      </div>
    </main>
  );
}
