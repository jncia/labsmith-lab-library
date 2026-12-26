"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PaidTag, SmallTag, StatusPill, TROUBLESHOOTING, TroubleshootingTag, type LabTag } from "@/components/lab-tags";
import { isFoundBy, isPaid, wantedAccess } from "@/lib/access";
import { LENGTH_BANDS, lengthBand, SIZE_BANDS, wantedTags, type LabSize, type TagKind } from "@/lib/tags";
import { labCount } from "@/lib/words";

export type CatalogCard = {
  id: string;
  title: string;
  summary: string;
  level: string;
  levelName: string;
  /** The set it belongs to, by the name its filter shows. */
  set: string;
  tags: LabTag[];
  stages: number;
  minutes: number;
  /** Routers in the drawing and their band, from the extractor. */
  size: LabSize;
  access: string;
  /** The access tier's id, which the Access filter goes by. */
  accessId: string;
  status: "in-review" | "released";
  searchText: string;
};

type Option = { id: string; name: string; disabled?: boolean; note?: string };

function Chip({
  pressed,
  onClick,
  children,
  title,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      title={title}
      className={`min-h-9 rounded border px-3 py-1 text-sm font-semibold transition-colors ${
        pressed ? "border-accent bg-accent text-on-accent" : "border-line bg-card text-ink hover:bg-selected"
      }`}
    >
      {children}
    </button>
  );
}

/** What each filter is set to: an option's id, or "all". */
const NO_FILTERS = { level: "all", set: "all", protocol: "all", skill: "all", access: "all", size: "all", length: "all" };
type Filters = typeof NO_FILTERS;

/** The filters behind "More filters", so that the list starts within reach on a phone. */
const MORE = ["access", "size", "length"] as const;

const hasTag = (lab: CatalogCard, kind: TagKind, id: string) => lab.tags.some((t) => t.kind === kind && t.id === id);

/** Whether a lab passes one filter that is set to `id`. */
const PASSES: Record<keyof Filters, (lab: CatalogCard, id: string) => boolean> = {
  level: (l, id) => l.level === id,
  set: (l, id) => l.set === id,
  protocol: (l, id) => hasTag(l, "protocol", id),
  skill: (l, id) => hasTag(l, "skill", id),
  access: (l, id) => isFoundBy(id, l.accessId),
  size: (l, id) => l.size.band === id,
  length: (l, id) => lengthBand(l.minutes) === id,
};
const FILTERS = Object.keys(PASSES) as (keyof Filters)[];

export function LabCatalog({
  labs,
  levels,
  sets,
  protocols,
  skills,
  tiers,
}: {
  labs: CatalogCard[];
  levels: Option[];
  sets: Option[];
  protocols: Option[];
  skills: Option[];
  /** The access tiers that find a lab: the subscription finds the paid course labs too. */
  tiers: Option[];
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [more, setMore] = useState(false);

  // Only what some lab has: a chip that can only empty the list helps nobody.
  const options = useMemo<Record<keyof Filters, Option[]>>(() => {
    const used = (key: keyof Filters, all: Option[]) => all.filter((o) => labs.some((l) => PASSES[key](l, o.id)));
    return {
      level: levels.filter((l) => !l.disabled),
      set: sets,
      protocol: used("protocol", protocols),
      skill: used("skill", skills),
      access: tiers,
      size: used("size", SIZE_BANDS.map((b) => ({ id: b.id, name: `${b.name}: ${b.range}` }))),
      length: used("length", LENGTH_BANDS),
    };
  }, [labs, levels, sets, protocols, skills, tiers]);

  // A link can open the list on any filter but the set: /?protocol=bgp#labs, /?skill=troubleshooting#labs and the
  // older /?topic=<id> (wantedTags in src/lib/tags.ts), one kind of access (wantedAccess in src/lib/access.ts), and
  // /?level=jncis-sp&size=L&length=long#labs.
  useEffect(() => {
    const { search } = window.location;
    const ids = (key: keyof Filters) => options[key].map((o) => o.id);
    const read = (key: "level" | "size" | "length") => {
      const asked = new URLSearchParams(search).get(key)?.toLowerCase();
      return ids(key).find((id) => id.toLowerCase() === asked);
    };
    const wanted = {
      ...wantedTags(search, { protocol: ids("protocol"), skill: ids("skill") }),
      access: wantedAccess(search, ids("access")),
      level: read("level"),
      size: read("size"),
      length: read("length"),
    };
    const set = Object.fromEntries(Object.entries(wanted).filter(([, id]) => id)) as Partial<Filters>;
    /* eslint-disable react-hooks/set-state-in-effect -- read once from the address after the static page loads */
    if (Object.keys(set).length) setFilters((f) => ({ ...f, ...set }));
    // A filter that is on is never hidden from the person it is on for.
    if (MORE.some((key) => set[key])) setMore(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [options]);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return labs.filter(
      (l) => FILTERS.every((key) => filters[key] === "all" || PASSES[key](l, filters[key])) && words.every((w) => l.searchText.includes(w)),
    );
  }, [labs, query, filters]);

  const filtered = query || FILTERS.some((key) => filters[key] !== "all");
  const moreOn = MORE.filter((key) => filters[key] !== "all").length;

  const row = (key: keyof Filters, legend: string, all: string, note?: React.ReactNode) => (
    <fieldset className="grid content-start gap-2">
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        <Chip pressed={filters[key] === "all"} onClick={() => setFilters({ ...filters, [key]: "all" })}>
          {all}
        </Chip>
        {options[key].map((o) => (
          <Chip key={o.id} pressed={filters[key] === o.id} title={o.note} onClick={() => setFilters({ ...filters, [key]: o.id })}>
            {o.name}
          </Chip>
        ))}
      </div>
      {note}
    </fieldset>
  );

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 rounded-lg border border-line bg-card p-4 sm:p-5">
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Search the labs</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="For example: OSPF, static route, load merge"
            className="min-h-10 w-full rounded border border-line bg-card px-3 text-base text-ink placeholder:text-quiet"
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          {row(
            "level",
            "Level",
            "All levels",
            levels.some((l) => l.disabled) ? (
              <p className="m-0 text-sm text-quiet">
                Coming soon:{" "}
                {levels
                  .filter((l) => l.disabled)
                  .map((l, i, soon) => (
                    <span key={l.id}>
                      <span className="whitespace-nowrap">
                        {l.name}
                        {i < soon.length - 1 ? "," : "."}
                      </span>{" "}
                    </span>
                  ))}
              </p>
            ) : null,
          )}
          {row("set", "Set", "All")}
        </div>
        {row("protocol", "Protocol", "All")}
        {row("skill", "Skill", "All")}
        <div>
          <button
            type="button"
            aria-expanded={more}
            aria-controls="more-filters"
            onClick={() => setMore(!more)}
            className="inline-flex min-h-9 items-center gap-2 rounded text-sm font-semibold text-ink underline-offset-2 hover:underline"
          >
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" className={more ? "rotate-180" : ""}>
              <path d="M3 6l5 5 5-5" />
            </svg>
            {more ? "Fewer filters" : "More filters: access, size, length"}
            {!more && moreOn ? ` (${moreOn} on)` : ""}
          </button>
        </div>
        <div id="more-filters" hidden={!more} className={more ? "grid gap-4" : undefined}>
          {row("access", "Access", "All")}
          <div className="grid gap-4 md:grid-cols-2">
            {row("size", "Size", "Any size")}
            {row("length", "Length", "Any length")}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm text-quiet" aria-live="polite">
        <span>
          {shown.length === labs.length ? labCount(labs.length) : `${shown.length} of ${labCount(labs.length)}`}
        </span>
        {filtered ? (
          <button
            type="button"
            className="rounded px-2 py-1 font-semibold text-ink underline-offset-2 hover:underline"
            onClick={() => {
              setQuery("");
              setFilters(NO_FILTERS);
            }}
          >
            Clear
          </button>
        ) : null}
      </div>

      {shown.length ? (
        <ul className="grid list-none gap-4 p-0 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((l) => (
            <li key={l.id}>
              <Link
                href={`/labs/${l.id}`}
                className="group flex h-full flex-col gap-2.5 rounded-lg border border-line bg-card p-4 text-ink no-underline transition-colors hover:border-focus"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={l.status} />
                  {isPaid(l.accessId) ? <PaidTag>{l.access}</PaidTag> : null}
                  {hasTag(l, "skill", TROUBLESHOOTING) ? <TroubleshootingTag /> : null}
                  <span className="text-xs font-semibold text-quiet">{l.set}</span>
                </div>
                <h3 className="m-0 text-[1.05rem] font-bold leading-snug group-hover:underline">{l.title}</h3>
                <p className="m-0 line-clamp-3 text-sm text-quiet">{l.summary}</p>
                <div className="mt-auto grid gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {l.tags
                      .filter((t) => t.id !== TROUBLESHOOTING)
                      .map((t) => (
                        <SmallTag key={t.id}>{t.name}</SmallTag>
                      ))}
                  </div>
                  <p className="m-0 text-xs text-quiet">
                    {l.levelName} · {l.stages} {l.stages === 1 ? "stage" : "stages"} · {l.minutes} min · {l.size.devices}{" "}
                    {l.size.devices === 1 ? "router" : "routers"} ·{" "}
                    <span className="font-semibold whitespace-nowrap text-ink">{l.access}</span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-line bg-card p-6 text-quiet">
          No lab matches that. Try fewer words, or clear the filters.
        </p>
      )}
    </div>
  );
}
