export default function AppLoading() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 px-4 pt-safe pb-24">
      <div className="h-9 w-32 animate-pulse rounded-full bg-white/60" />
      <div className="h-7 w-48 animate-pulse rounded-full bg-white/55" />
      <div className="h-28 w-full animate-pulse rounded-[16px] bg-white/65" />
      <div className="h-28 w-full animate-pulse rounded-[16px] bg-white/55" />
      <div className="h-28 w-full animate-pulse rounded-[16px] bg-white/50" />
    </div>
  );
}
