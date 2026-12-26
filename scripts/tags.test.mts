/*
 * The catalog's tag rules: protocols and skills from topics, size and length bands, and the links that ask for them.
 *
 * Titles here are invented story titles; topics are the plain protocol words labs
 * carry. Run with `npm test`.
 */
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { loadCatalog } from "../src/lib/catalog.ts";
import { LENGTH_BANDS, lengthBand, PROTOCOL_IDS, protocolsFor, SIZE_BANDS, sizeBand, sizeFor, SKILL_IDS, skillsFor, tagHref, wantedTags } from "../src/lib/tags.ts";

const tags = (topics: string[], title = "A quiet Monday") => [...protocolsFor(title, topics), ...skillsFor(title, topics)];

test("each protocol and skill is found from topic words alone, under a story title", () => {
  const cases: [string[], string][] = [
    [["Troubleshooting", "Troubleshooting method", "Find and fix"], "troubleshooting"],
    [["Commit check and commit", "Commit confirmed", "Rollback", "Rolling back", "Candidate and active configuration", "Comparing changes", "Load merge"], "commit"],
    [["Configuration groups", "apply-groups order"], "groups"],
    [["IPv4 addressing and subnets", "ARP"], "addressing"],
    [["Static routes", "Qualified next hops"], "static"],
    [["Aggregate routes", "Generated routes", "Contributing routes"], "static"],
    [["Virtual-router instances", "RIB groups", "next-table routes"], "instances"],
    [["GRE tunnels", "Tunnel source and destination"], "tunnels"],
    [["Stub areas", "Not-so-stubby areas", "Type 7 LSAs"], "ospf"],
    [["NETs and family iso", "Attached bit", "Overload bit", "Wide metrics"], "isis"],
    [["EBGP", "Route reflection", "Cluster IDs", "Local preference", "Add-path", "IBGP on loopbacks", "Next hop self", "BGP over LSPs", "BGP for IPv6", "BGP failover", "MED"], "bgp"],
    [["Policy chains", "Route filters", "Community matching", "Prefix lists", "Customer prefix filters", "Route leaking"], "policy"],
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
    for (const t of topics) assert.ok(tags([t]).includes(group), `"${t}" should give ${group}, got [${tags([t]).join(", ")}]`);
  }
  // Every rule has at least one case above.
  const covered = new Set(cases.map(([, g]) => g));
  assert.deepEqual([...PROTOCOL_IDS, ...SKILL_IDS].filter((g) => !covered.has(g)), []);
});

test("words that look alike do not give a lab the wrong tag", () => {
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
    ["Commit scripts", "commit"],
    // Words that BGP labs use too, but that do not mean BGP by themselves.
    ["Hidden routes", "bgp"],
    ["Path selection", "bgp"],
    ["Import and export policy", "bgp"],
    ["Hold time and keepalives", "bgp"],
    ["External routes", "bgp"],
    ["Media MTU", "bgp"],
    ["Route preference", "bgp"],
  ];
  for (const [topic, group] of notIn) assert.ok(!tags([topic]).includes(group), `"${topic}" should not give ${group}`);
});

test("protocols say what runs on the routers, skills what the learner practices, and the title counts too", () => {
  assert.deepEqual(protocolsFor("A quiet Monday", ["Static routes", "OSPF export policy"]), ["ospf", "static"]);
  assert.deepEqual(skillsFor("A quiet Monday", ["Static routes", "OSPF export policy"]), ["policy"]);
  assert.deepEqual(protocolsFor("Find and fix: the quiet branch", ["Static routes"]), ["static"]);
  assert.deepEqual(skillsFor("Find and fix: the quiet branch", ["Static routes"]), ["troubleshooting"]);
  assert.deepEqual(protocolsFor("Life beyond OSPF", ["IS-IS"]), ["isis"]);
  // Configuring something is no skill of its own: every lab does it.
  assert.deepEqual(tags(["Configuration mode", "Ping"]), []);
  // An id is one kind only, so an old topic link has one meaning.
  assert.deepEqual(PROTOCOL_IDS.filter((id) => SKILL_IDS.includes(id)), []);
});

test("the BGP filter finds every listed lab that uses BGP, and only those", () => {
  const { labs } = loadCatalog(path.join(import.meta.dirname, "..", "content", "catalog"), { production: false });
  const found = labs.filter((l) => l.protocols.includes("bgp")).map((l) => l.id);
  for (const id of ["jncis-sp-practice-06", "jncis-sp-practice-08", "jncis-sp-practice-09", "troubleshooting-01", "troubleshooting-11"]) {
    assert.ok(found.some((f) => f.startsWith(`${id}-`)), `the BGP filter should find ${id}`);
  }
  // A lab that never says BGP on its own page has no business under BGP.
  for (const l of labs.filter((x) => x.protocols.includes("bgp"))) {
    assert.match([l.title, l.summary, ...l.topics, ...l.stages.map((s) => `${s.title} ${s.goal}`)].join(" "), /BGP/, l.id);
  }
});

test("an address opens the list on a protocol, a skill or both, and every old topic link still works", () => {
  const known = { protocol: PROTOCOL_IDS, skill: SKILL_IDS };
  const none = { protocol: null, skill: null };
  assert.deepEqual(wantedTags("?protocol=bgp", known), { protocol: "bgp", skill: null });
  assert.deepEqual(wantedTags("?skill=troubleshooting", known), { protocol: null, skill: "troubleshooting" });
  assert.deepEqual(wantedTags("?protocol=BGP&skill=policy", known), { protocol: "bgp", skill: "policy" });
  // The topics the site had before there were two lists, and the one it had renamed before that.
  assert.deepEqual(wantedTags("?topic=troubleshooting", known), { protocol: null, skill: "troubleshooting" });
  for (const id of ["static", "ospf"]) assert.deepEqual(wantedTags(`?topic=${id}`, known), { protocol: id, skill: null });
  for (const id of ["groups", "addressing", "policy", "filters"]) assert.deepEqual(wantedTags(`?topic=${id}`, known), { protocol: null, skill: id });
  assert.deepEqual(wantedTags("?topic=config", known), { protocol: null, skill: "commit" });
  // The newer words win, an id in the wrong row or unknown asks for nothing, and so does a tag no listed lab has.
  assert.deepEqual(wantedTags("?topic=ospf&protocol=isis", known), { protocol: "isis", skill: null });
  for (const search of ["", "?topic=", "?topic=nothing", "?topic=constructor", "?protocol=troubleshooting", "?skill=bgp"]) assert.deepEqual(wantedTags(search, known), none, search);
  assert.deepEqual(wantedTags("?protocol=bgp", { protocol: ["ospf"], skill: [] }), none);
  // The links the site makes are ones it can read.
  assert.equal(tagHref("protocol", "bgp"), "/?protocol=bgp#labs");
  assert.deepEqual(wantedTags(new URL(tagHref("skill", "ha"), "https://example.com").search, known), { protocol: null, skill: "ha" });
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
