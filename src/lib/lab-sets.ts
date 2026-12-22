/**
 * The Set filter on the lab list. Collections that share a short name are one set: "Course labs" is every
 * course's labs, whatever the level (owner, 2026-12-22). The Level filter narrows it to one course.
 */
export type LabSet = { id: string; name: string; note: string };

export function labSets(collections: { id: string; short: string; summary: string }[], used: Set<string>): LabSet[] {
  const sets = new Map<string, LabSet>();
  for (const c of collections) {
    if (used.has(c.id) && !sets.has(c.short)) sets.set(c.short, { id: c.short, name: c.short, note: c.summary });
  }
  return [...sets.values()];
}
