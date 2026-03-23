import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { IntegrityBadge } from "@/components/feed/IntegrityBadge";

const TRENDING = [
  "#signal-integrity",
  "#co-creation",
  "#attunement",
  "#longform",
  "#studio-north",
  "#integrity-bands",
  "#no-algorithm",
];

const FEATURED = [
  { name: "Jordan Rivers", handle: "jordan_rivers", band: "resonant" as const },
  { name: "Studio North", handle: "studio_north", band: "coherent" as const },
  { name: "Mira Chen", handle: "mira_chen", band: "sovereign" as const },
  { name: "Archive One", handle: "archive_one", band: "nascent" as const },
];

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)] md:text-3xl">
        Explore
      </h1>
      <p className="mt-2 text-[var(--color-text-secondary)]">
        Discover creators and posts — search API lands in Phase 2.
      </p>

      <label className="mt-8 block">
        <span className="sr-only">Search creators and posts</span>
        <input
          type="search"
          placeholder="Search creators and posts…"
          className="w-full rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-4 py-3 text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-brand)] focus:outline-none focus:ring-1 focus:ring-[var(--color-brand-primary)]/30"
          disabled
          title="Front-end only until search API"
        />
      </label>
      <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
        Input disabled in v1 — wire-up in Phase 2.
      </p>

      <section className="mt-10">
        <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--color-text-tertiary)]">
          Trending tags
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TRENDING.map((tag) => (
            <Badge key={tag}>{tag}</Badge>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--color-text-tertiary)]">
          Featured creators
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {FEATURED.map((c) => (
            <Card key={c.handle}>
              <div className="flex items-start gap-3">
                <Avatar
                  src={null}
                  alt=""
                  size="lg"
                  fallback={c.name[0]}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--color-text-primary)]">
                    {c.name}
                  </p>
                  <p className="font-mono text-sm text-[var(--color-text-tertiary)]">
                    @{c.handle}
                  </p>
                  <div className="mt-2">
                    <IntegrityBadge band={c.band} />
                  </div>
                  <Link
                    href="/signal"
                    className="mt-3 inline-block text-sm text-[var(--color-brand-primary)] hover:underline"
                  >
                    View in Signal
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
