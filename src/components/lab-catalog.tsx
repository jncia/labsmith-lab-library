"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FactTag, StatusPill, TROUBLESHOOTING, TroubleshootingTag } from "@/components/lab-tags";
import { LENGTH_BANDS, lengthBand, lengthName, SIZE_BANDS, sizeLabel, type LabSize, type LengthBand, type SizeBand } from "@/lib/tags";
import { labCount } from "@/lib/words";

export type CatalogCard = {
  id: string;
  title: string;
  summary: string;
  level: string;
  levelName: string;
  collection: string;
  collectionShort: string;
  topicGroups: string[];
  stages: number;
  minutes: number;
  /** Routers in the drawing and their band, from the extractor. */
  size: LabSize;
  access: string;
  /** The access tier's id: `open` needs no account. */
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

export function LabCatalog({
  labs,
  levels,
  collections,
  topics,
}: {
  labs: CatalogCard[];
  levels: Option[];
  collections: Option[];
  topics: Option[];
}) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [collection, setCollection] = useState<string>("all");
  const [topic, setTopic] = useState<string>("all");
  const [size, setSize] = useState<SizeBand | "all">("all");
  const [length, setLength] = useState<LengthBand | "all">("all");
  // "none": only labs that need no account to download.
  const [account, setAccount] = useState<"any" | "none">("any");
  // A link can open the list on one topic, such as /?topic=troubleshooting#labs, on labs that need no account,
  // /?account=none#labs, or on a level, size or length: /?level=jncis-sp&size=L&length=long#labs.
  useEffect(() => {
    const address = new URLSearchParams(window.location.search);
    const wanted = address.get("topic");
    /* eslint-disable react-hooks/set-state-in-effect -- read once from the address after the static page loads */
    if (wanted && topics.some((t) => t.id === wanted)) setTopic(wanted);
    if (address.get("account") === "none") setAccount("none");
    const wantedLevel = address.get("level");
    if (wantedLevel && levels.some((l) => l.id === wantedLevel && !l.disabled)) setLevel(wantedLevel);
    const wantedSize = SIZE_BANDS.find((b) => b.id === address.get("size")?.toUpperCase());
    if (wantedSize) setSize(wantedSize.id);
    const wantedLength = LENGTH_BANDS.find((b) => b.id === address.get("length")?.toLowerCase());
    if (wantedLength) setLength(wantedLength.id);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [topics, levels]);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return labs.filter(
      (l) =>
        (level === "all" || l.level === level) &&
        (collection === "all" || l.collection === collection) &&
        (topic === "all" || l.topicGroups.includes(topic)) &&
        (size === "all" || l.size.band === size) &&
        (length === "all" || lengthBand(l.minutes) === length) &&
        (account === "any" || l.accessId === "open") &&
        words.every((w) => l.searchText.includes(w)),
    );
  }, [labs, query, level, collection, topic, size, length, account]);

  const usedTopics = topics.filter((t) => labs.some((l) => l.topicGroups.includes(t.id)));
  // Only bands some lab falls in: a chip that can only empty the list helps nobody.
  const usedSizes = SIZE_BANDS.filter((b) => labs.some((l) => l.size.band === b.id));
  const usedLengths = LENGTH_BANDS.filter((b) => labs.some((l) => lengthBand(l.minutes) === b.id));
  const filtered =
    query || level !== "all" || collection !== "all" || topic !== "all" || size !== "all" || length !== "all" || account !== "any";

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
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Level</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={level === "all"} onClick={() => setLevel("all")}>
              All levels
            </Chip>
            {levels
              .filter((l) => !l.disabled)
              .map((l) => (
                <Chip key={l.id} pressed={level === l.id} title={l.note} onClick={() => setLevel(l.id)}>
                  {l.name}
                </Chip>
              ))}
          </div>
          {levels.some((l) => l.disabled) ? (
            <p className="m-0 text-sm text-quiet">
              Coming soon: {levels.filter((l) => l.disabled).map((l) => l.name).join(", ")}.
            </p>
          ) : null}
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Set</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={collection === "all"} onClick={() => setCollection("all")}>
              All
            </Chip>
            {collections.map((c) => (
              <Chip key={c.id} pressed={collection === c.id} onClick={() => setCollection(c.id)} title={c.note}>
                {c.name}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Topic</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={topic === "all"} onClick={() => setTopic("all")}>
              All topics
            </Chip>
            {usedTopics.map((t) => (
              <Chip key={t.id} pressed={topic === t.id} onClick={() => setTopic(t.id)}>
                {t.name}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-semibold">Size: routers in the lab</legend>
            <div className="flex flex-wrap gap-2">
              <Chip pressed={size === "all"} onClick={() => setSize("all")}>
                Any size
              </Chip>
              {usedSizes.map((b) => (
                <Chip key={b.id} pressed={size === b.id} onClick={() => setSize(b.id)}>
                  {b.name} · {b.range}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-semibold">Length</legend>
            <div className="flex flex-wrap gap-2">
              <Chip pressed={length === "all"} onClick={() => setLength("all")}>
                Any length
              </Chip>
              {usedLengths.map((b) => (
                <Chip key={b.id} pressed={length === b.id} onClick={() => setLength(b.id)}>
                  {b.name}
                </Chip>
              ))}
            </div>
          </fieldset>
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Account</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={account === "any"} onClick={() => setAccount("any")}>
              Any
            </Chip>
            <Chip pressed={account === "none"} onClick={() => setAccount("none")} title="Download straight away: no sign-up and no email address.">
              No account needed
            </Chip>
          </div>
        </fieldset>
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
              setLevel("all");
              setCollection("all");
              setTopic("all");
              setSize("all");
              setLength("all");
              setAccount("any");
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
                className="group grid h-full content-start gap-2.5 rounded-lg border border-line bg-card p-4 text-ink no-underline transition-colors hover:border-focus"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={l.status} />
                  {l.topicGroups.includes(TROUBLESHOOTING) ? <TroubleshootingTag /> : null}
                  <FactTag>{sizeLabel(l.size)}</FactTag>
                  <FactTag>{lengthName(lengthBand(l.minutes))}</FactTag>
                  <span className="text-xs font-semibold text-quiet">{l.collectionShort}</span>
                </div>
                <h3 className="m-0 text-[1.05rem] font-bold leading-snug group-hover:underline">{l.title}</h3>
                <p className="m-0 line-clamp-3 text-sm text-quiet">{l.summary}</p>
                <p className="m-0 mt-auto pt-1 text-xs text-quiet">
                  {l.levelName} · {l.stages} {l.stages === 1 ? "stage" : "stages"} · about {l.minutes} min ·{" "}
                  <span className="font-semibold text-ink">{l.access}</span>
                </p>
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
