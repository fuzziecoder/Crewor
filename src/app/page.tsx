import Image from "next/image";

const categories = [
  "Tech",
  "Weddings",
  "Catering",
  "Corporate",
  "Promotions",
  "Concerts",
  "Sports",
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-4 py-6">
      <header className="flex items-center justify-between">
        <Image
          src="/brand/crewor-wordmark-dark.svg"
          alt="crewor"
          width={156}
          height={32}
          priority
        />
        <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3 py-1 text-xs font-medium text-[var(--text-ink)] backdrop-blur-md">
          Phase 0
        </span>
      </header>

      <section className="my-8 flex flex-col gap-6">
        <div className="space-y-3">
          <p className="inline-flex items-center rounded-full bg-[var(--surface-obsidian)] px-3 py-1 text-xs font-medium text-[var(--text-on-dark)]">
            Event Staffing · India · 18+
          </p>
          <h1 className="font-display text-4xl leading-[1.08] font-normal tracking-tight text-[var(--text-ink)]">
            Event crews, without the WhatsApp chaos.
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-ash)]">
            Agencies post verified shifts, crew apply in one tap, confirmed
            teams get private event groups, QR check-in, and clear pay tracking.
          </p>
        </div>

        <div className="surface-crewor-glass p-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[12px] bg-[var(--surface-paper)] p-3">
              <p className="text-xs text-[var(--text-ash)]">Apply fee</p>
              <p className="font-display mt-1 text-xl font-medium text-[var(--text-ink)]">
                ₹0
              </p>
            </div>
            <div className="rounded-[12px] bg-[var(--surface-paper)] p-3">
              <p className="text-xs text-[var(--text-ash)]">Age rule</p>
              <p className="font-display mt-1 text-xl font-medium text-[var(--text-ink)]">
                18+
              </p>
            </div>
            <div className="rounded-[12px] bg-[var(--surface-paper)] p-3">
              <p className="text-xs text-[var(--text-ash)]">Aadhaar</p>
              <p className="font-display mt-1 text-xl font-medium text-[var(--text-ink)]">
                Never
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1 text-xs font-medium text-[var(--text-ink)]"
              >
                {cat}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="surface-crewor-glass flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between text-xs text-[var(--text-ash)]">
          <span>Foundation ready</span>
          <span>Aurora theme · PWA</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a
            href="#worker"
            className="flex items-center justify-center rounded-full bg-[var(--surface-obsidian)] px-4 py-3 text-sm font-medium text-[var(--text-on-dark)] transition-opacity hover:opacity-90"
          >
            Find shifts
          </a>
          <a
            href="#agency"
            className="flex items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--surface-paper)] px-4 py-3 text-sm font-medium text-[var(--text-ink)] transition-colors hover:bg-[var(--surface-bone)]"
          >
            Post a crew
          </a>
        </div>
      </footer>
    </main>
  );
}
