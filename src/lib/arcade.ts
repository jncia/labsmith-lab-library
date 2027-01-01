// The public puzzle numbers are stable. Each of these puzzles links back to
// the lab in its brief and after completion. Leave unrelated labs unpaired.
export const phonePuzzles = new Map<string, readonly [string, string]>([
  ["jncia-practice-1-change-the-router-safely", ["02", "The unlabeled rack"]],
  ["jncia-practice-2-address-the-lab-router", ["19", "Same wire, different subnets"]],
  ["jncia-practice-3-find-and-fix-the-fault", ["08", "Still down"]],
  ["jncia-practice-4-routes-by-hand", ["24", "Half a block"]],
  ["jncia-practice-5-policy-on-ospf", ["27", "Hellos on the wrong wire"]],
  ["jncia-practice-n2-find-and-fix-three-routes", ["12", "Choose the winner"]],
  ["jncia-practice-n3-choose-what-ospf-hears", ["17", "One service missing"]],
  ["jncia-practice-the-longest-match-puzzle", ["04", "One host out"]],
  ["jncis-sp-practice-04-multiarea-ospf-on-four-routers", ["30", "The long commute"]],
  ["jncis-sp-practice-05-is-is-in-two-areas", ["32", "Two alarms at once"]],
  ["jncis-sp-practice-06-bgp-with-the-neighbouring-provider", ["18", "Three peers, two wires"]],
]);
