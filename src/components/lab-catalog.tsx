"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PaidTag, StatusPill, TROUBLESHOOTING, TroubleshootingTag } from "@/components/lab-tags";
import { isFoundBy, isPaid, wantedAccess } from "@/lib/access";
import { labCount } from "@/lib/words";

export type CatalogCard = {
  id: string;
  title: string;
  summary: string;
  level: string;
  levelName: string;
  /** The set it belongs to, by the name its filter shows. */
  set: string;
  topicGroups: string[];
  stages: number;
  minutes: number;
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

export function LabCatalog({
  labs,
  levels,
  sets,
  topics,
  tiers,
}: {
  labs: CatalogCard[];
  levels: Option[];
  sets: Option[];
  topics: Option[];
  /** The access tiers that find a lab: the subscription finds the paid course labs too. */
  tiers: Option[];
}) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [labSet, setLabSet] = useState<string>("all");
  const [topic, setTopic] = useState<string>("all");
  const [access, setAccess] = useState<string>("all");
  // A link can open the list on one topic, such as /?topic=troubleshooting#labs, or on one kind of access
  // (wantedAccess in src/lib/access.ts).
  useEffect(() => {
    const address = new URLSearchParams(window.location.search);
    const wanted = address.get("topic");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address after the static page loads
    if (wanted && topics.some((t) => t.id === wanted)) setTopic(wanted);
    const tier = wantedAccess(window.location.search, tiers.map((t) => t.id));
    if (tier) setAccess(tier);
  }, [topics, tiers]);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return labs.filter(
      (l) =>
        (level === "all" || l.level === level) &&
        (labSet === "all" || l.set === labSet) &&
        (topic === "all" || l.topicGroups.includes(topic)) &&
        (access === "all" || isFoundBy(access, l.accessId)) &&
        words.every((w) => l.searchText.includes(w)),
    );
  }, [labs, query, level, labSet, topic, access]);

  const usedTopics = topics.filter((t) => labs.some((l) => l.topicGroups.includes(t.id)));
  const filtered = query || level !== "all" || labSet !== "all" || topic !== "all" || access !== "all";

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
            <Chip pressed={labSet === "all"} onClick={() => setLabSet("all")}>
              All
            </Chip>
            {sets.map((s) => (
              <Chip key={s.id} pressed={labSet === s.id} onClick={() => setLabSet(s.id)} title={s.note}>
                {s.name}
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
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Access</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={access === "all"} onClick={() => setAccess("all")}>
              All
            </Chip>
            {tiers.map((t) => (
              <Chip key={t.id} pressed={access === t.id} onClick={() => setAccess(t.id)} title={t.note}>
                {t.name}
              </Chip>
            ))}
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
              setLabSet("all");
              setTopic("all");
              setAccess("all");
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
                  {isPaid(l.accessId) ? <PaidTag>{l.access}</PaidTag> : null}
                  {l.topicGroups.includes(TROUBLESHOOTING) ? <TroubleshootingTag /> : null}
                  <span className="text-xs font-semibold text-quiet">{l.set}</span>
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
