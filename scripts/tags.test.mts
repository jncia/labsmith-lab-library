/*
 * The catalog's tag rules: protocol groups from topics, size and length bands.
 *
 * Titles here are invented story titles; topics are the plain protocol words labs
 * carry. Run with `npm test`.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { LENGTH_BANDS, lengthBand, SIZE_BANDS, sizeBand, sizeFor, sizeLabel, TOPIC_GROUP_IDS, topicGroupsFor } from "../src/lib/tags.ts";

const groups = (topics: string[], title = "A quiet Monday") => topicGroupsFor(title, topics);

test("each protocol group is found from topic words alone, under a story title", () => {
  const cases: [string[], string][] = [
    [["Troubleshooting", "Troubleshooting method", "Find and fix"], "troubleshooting"],
    [["Configuration groups", "apply-groups order"], "groups"],
    [["IPv4 addressing and subnets", "ARP"], "addressing"],
    [["Static routes", "Qualified next hops"], "static"],
    [["Aggregate routes", "Generated routes", "Contributing routes"], "static"],
    [["Virtual-router instances", "RIB groups", "next-table routes"], "instances"],
    [["GRE tunnels", "Tunnel source and destination"], "tunnels"],
    [["Stub areas", "Not-so-stubby areas", "Type 7 LSAs"], "ospf"],
    [["NETs and family iso", "Attached bit", "Overload bit", "Wide metrics"], "isis"],
    [["EBGP", "Route reflection", "Cluster IDs", "Local preference", "Add-path"], "bgp"],
    [["Policy chains", "Route filters", "Community matching", "Prefix lists"], "policy"],
    [["RSVP-TE", "CSPF", "LDP", "inet.3", "Bypass LSPs"], "mpls"],
    [["SRGB and node SIDs", "TI-LFA", "Mapping server"], "sr"],
    [["VRFs", "Route distinguishers and targets", "PE-CE BGP", "AS override"], "l3vpn"],
    [["LDP-signalled VPLS", "Pseudowires", "EVPN over MPLS", "Designated forwarders"], "l2vpn"],
    [["EVPN-VXLAN", "VXLAN", "MAC-VRF", "ESI-LAG", "Border leaf"], "fabric"],
    [["IP fabric", "EBGP underlay"], "fabric"],
    [["PIM sparse mode", "Bootstrap router", "IGMP", "Next-generation MVPN"], "multicast"],
    [["Forwarding classes", "Multifield classifiers", "Schedulers", "Rewrite rules", "DSCP"], "cos"],
    [["RSTP", "Access and trunk ports", "Bridge domains", "Q-in-Q tunneling"], "switching"],
    [["OSPFv3", "Link-local addresses", "Dual stack"], "ipv6"],
    [["Firewall filters", "Policers", "Filter-based forwarding"], "filters"],
    [["BGP authentication", "MD5", "Keychains", "Routing Engine protection", "BPDU protection"], "security"],
    [["BFD", "VRRP", "LACP", "Aggregated Ethernet", "Fast reroute detours", "All-active multihoming"], "ha"],
    [["Commit scripts", "Transient changes", "Script files"], "automation"],
  ];
  for (const [topics, group] of cases) {
    for (const t of topics) assert.ok(groups([t]).includes(group), `"${t}" should be in ${group}, got [${groups([t]).join(", ")}]`);
  }
  // Every group has at least one case above.
  const covered = new Set(cases.map(([, g]) => g));
  assert.deepEqual(TOPIC_GROUP_IDS.filter((g) => !covered.has(g)), []);
});

test("words that look alike do not put a lab in the wrong group", () => {
  const notIn: [string, string][] = [
    ["Static MAC entries", "static"],
    ["Static rendezvous point", "static"],
    ["EVPN route types", "l3vpn"],
    ["MAC-VRF", "l3vpn"],
    ["Type 7 to Type 5 translation", "fabric"],
    ["VLAN-aware service", "switching"],
    ["VPLS MAC learning", "switching"],
    ["Mesh groups", "groups"],
    ["LDP tunnelling over RSVP", "tunnels"],
    ["Provider tunnels", "tunnels"],
    ["Route preference", "static"],
    ["Longest route-filter entry", "static"],
    ["Inter-area filters", "filters"],
    ["Layer 2 firewall filters", "l2vpn"],
    ["Default routes", "static"],
    ["Forwarding table", "static"],
    ["Policers", "cos"],
  ];
  for (const [topic, group] of notIn) assert.ok(!groups([topic]).includes(group), `"${topic}" should not be in ${group}`);
});

test("a lab's groups follow the rules' order and its title counts too", () => {
  assert.deepEqual(groups(["Static routes", "OSPF export policy"]), ["static", "ospf", "policy"]);
  assert.deepEqual(topicGroupsFor("Find and fix: the quiet branch", ["Static routes"]), ["troubleshooting", "static"]);
  assert.deepEqual(groups(["Configuration mode", "Rollback"]), []);
});

test("size counts routers in the drawing, not hosts, in plain bands", () => {
  assert.equal(sizeBand(1), "S");
  assert.equal(sizeBand(2), "S");
  assert.equal(sizeBand(3), "S");
  assert.equal(sizeBand(4), "M");
  assert.equal(sizeBand(5), "M");
  assert.equal(sizeBand(6), "L");
  assert.equal(sizeBand(12), "L");
  const nodes = [{ shape: "router" }, { shape: "router" }, { shape: "router" }, { shape: "host" }, { shape: "router" }];
  assert.deepEqual(sizeFor(nodes), { devices: 4, band: "M" });
  assert.deepEqual(SIZE_BANDS.map((b) => b.id), ["S", "M", "L"]);
  assert.equal(sizeLabel({ devices: 6, band: "L" }), "Large · 6 routers");
});

test("length bands: up to 45 min, 46 to 90, over 90", () => {
  assert.equal(lengthBand(5), "short");
  assert.equal(lengthBand(45), "short");
  assert.equal(lengthBand(46), "medium");
  assert.equal(lengthBand(90), "medium");
  assert.equal(lengthBand(91), "long");
  assert.equal(lengthBand(180), "long");
  assert.deepEqual(LENGTH_BANDS.map((b) => b.name), ["Up to 45 min", "46–90 min", "Over 90 min"]);
});
