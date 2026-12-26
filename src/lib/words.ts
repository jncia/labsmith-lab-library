// Budget for startup separately from each lab's estimated practice time.
export const STARTUP_GUIDANCE = "Allow 10 to 15 minutes for the lab to start.";

// "OSPF", "OSPF and BGP", "OSPF, BGP and MPLS".
export function listNames(names: string[], join = "and"): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${join} ${names[names.length - 1]}`;
}

// "1 lab", "5 labs", "5 more labs". Safe in client components (no file reads).
export function labCount(n: number, qualifier?: string): string {
  return `${n} ${qualifier ? `${qualifier} ` : ""}${n === 1 ? "lab" : "labs"}`;
}
