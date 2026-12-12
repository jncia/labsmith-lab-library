/*
 * How a lab is tagged for the catalog's filters: protocol groups, size and length.
 *
 * Every tag is computed from the lab's own metadata, never set by hand. The
 * extractor writes `topicGroups` and `size` into labs/<id>.json with these
 * functions, and the validator recomputes both and refuses a file that
 * disagrees, so a hand edit or a stale file fails the build. Length is worked
 * out from `estimatedMinutes` wherever it is shown.
 *
 * This file is imported by Next and run directly by Node (type stripping), so
 * it imports nothing.
 */

/**
 * Broad protocol groups for the topic filter, matched on the lab's title and
 * topics. Labs have story titles rather than protocol names, so the topics
 * carry most of the weight. A lab may match several groups or none; the text
 * search still finds it.
 *
 * There is no group for configuration in general: every lab configures something,
 * so it would filter nothing (owner, 2026-12-02); configuration groups have their
 * own. Troubleshooting is the find-the-fault labs.
 *
 * Every id here must be listed in catalog.yaml `topicGroups`, which names it and
 * orders the chips; the validator checks both ways.
 */
export const TOPIC_RULES: [string, RegExp][] = [
  ["troubleshooting", /troubleshoot|find and fix|\bfaults?\b|diagnos|one-way/i],
  ["groups", /configuration groups?|apply-groups/i],
  ["addressing", /addressing|interface addresses|\bip(?:v4|v6)? address|subnet|\barp\b|interface configuration|prefix lengths/i],
  // "Static MAC entries" and "Static rendezvous point" are not static routing.
  ["static", /\bstatic\b(?! mac| rendezvous| rp\b)|qualified[- ]next[- ]hops?|aggregate routes?|generated routes?|contributing routes/i],
  ["instances", /routing instances?|virtual[- ]routers?|virtual-router instances|rib groups?|next-table|instance (?:import|routing tables?)|forwarding instances?/i],
  ["tunnels", /\bgre\b|ip-ip|routing through a tunnel|tunnel source/i],
  ["ospf", /ospf|\blsas?\b|stub(?:by)? areas?|not-so-stubby|\bnssa\b|area border|\babrs?\b|virtual links?|sham links?|transit areas?|dr and bdr/i],
  ["isis", /is-is|\bisis\b|\bnets\b|family iso|\blevel [12]\b|overload bit|attached bit|wide metrics|\bdis\b|up\/down bit/i],
  [
    "bgp",
    /bgp|route reflect|reflectors?\b|cluster (?:ids?|lists?)|originator id|\bas[- ]path|as override|private as|four-octet as|own as\b|peer as\b|local preference|\bmed\b|add-path|next[- ]hop[- ]self|confederations?|labell?ed unicast/i,
  ],
  [
    "policy",
    /\bpolic(?:y|ies)\b|route[- ]filters?|prefix lists?|communit(?:y|ies)|as[- ]path (?:regular expressions|expressions|matching|prepending)|conditional advertisement|\bas prepending/i,
  ],
  [
    "mpls",
    /mpls|rsvp|\bldp\b|\blsps?\b|label[- ]switched|\bcspf\b|explicit (?:paths?|routes?)|bypass lsps?|fast reroute|detours?\b|inet\.3|administrative groups|bandwidth reservation|(?:node-)?link protection|standby secondary/i,
  ],
  ["sr", /segment routing|\bsr\b|\bsr-|\bsids?\b|\bsrgb\b|ti-lfa|mapping server/i],
  [
    "l3vpn",
    /layer 3 vpn|\bl3vpn|(?<!mac-)\bvrfs?\b|route distinguishers?|pe-ce|as override|option [abc]\b|inter-provider vpn|hub-and-spoke vpn|\bvpn route|hidden vpn routes|vpn tables|routes? in a vpn|access for vpns|\bmvpn/i,
  ],
  [
    "l2vpn",
    /layer 2 vpn|\bl2vpn|layer 2 circuits?|l2 circuits?|\bvpls\b|pseudowires?|\bevpn\b|virtual circuit ids?|site ids?\b|site identifiers?|label blocks?|ethernet segments?|designated forwarders?|multihom/i,
  ],
  [
    "multicast",
    /multicast|\bpim\b|\bigmp\b|\bmld\b|rendezvous|\brps?\b|bootstrap router|\bmvpn|\bmsdp\b|anycast rp|c-multicast|provider tunnels|source-specific/i,
  ],
  ["cos", /class of service|\bcos\b|forwarding classes|classifiers?\b|schedulers?\b|rewrite rules?|\bdscp\b|strict-high|shaping|drop profiles?|loss priority/i],
  [
    "switching",
    /ethernet switching|spanning tree|\bstp\b|\brstp\b|\bmstp\b|\bvstp\b|\bbpdu|\bvlans?\b(?!-aware)|bridge domains?|access and trunk|trunk ports?|\birb\b|q-in-q|storm control|loop protection/i,
  ],
  ["ipv6", /ipv6|ospfv3|dual[- ]stack|neighbou?r discovery|link-local|\bmld\b|multi-topology/i],
  [
    "filters",
    /firewall|filter terms|transit filter|loopback filter|routing engine|unicast rpf|input filters|source address match|anti-spoofing|policers?\b|filter-based forwarding|flow routes?|inetflow|control-plane filters?/i,
  ],
  [
    "security",
    /authentication|\bmd5\b|keychains?|routing engine (?:protection)?|protecting the routing engine|loopback (?:firewall )?filters?|control-plane filters?|avoiding lockout|anti-spoofing|unicast rpf|bpdu protection|loop protection|storm control|flow route validation/i,
  ],
  [
    "ha",
    /\bbfd\b|\bvrrp\b|\blag\b|\blacp\b|aggregated ethernet|fast reroute|(?:node-)?link protection|ti-lfa|bypass lsps?|standby secondary|graceful restart|nonstop|\bgres\b|\bnsr\b|failover|backup paths?|multihom/i,
  ],
  ["automation", /commit scripts?|op scripts?|event scripts?|script files|\bslax\b|pyez|netconf|automation|persistent changes|transient changes/i],
  ["fabric", /vxlan|ip fabric|underlay|overlay|\bfabrics?\b|\bspines?\b|\bleaf\b|\bleaves\b|\bvteps?\b|esi-lag|anycast (?:irb|gateway)|symmetric (?:irb|routing)|mac-vrf|type[- ]5 routes?/i],
];

export const TOPIC_GROUP_IDS: string[] = TOPIC_RULES.map(([id]) => id);

/** The protocol groups a lab with this title and these topics falls in, in TOPIC_RULES order. */
export function topicGroupsFor(title: string, topics: string[]): string[] {
  const haystack = [title, ...topics].join(" ; ");
  return TOPIC_RULES.filter(([, re]) => re.test(haystack)).map(([id]) => id);
}

/*
 * Size: how many routers and switches the learner sees in the lab's drawing.
 *
 * Hosts (the "LAN host" and the like, drawn as hosts) are not counted. Stand-ins
 * such as the Provider are counted: they are routers in the drawing and the
 * learner reaches them from their own terminals, and packets do not mark them
 * apart consistently. Logical systems count as routers, as the learner sees them.
 */
export type SizeBand = "S" | "M" | "L";
export type LabSize = { devices: number; band: SizeBand };

export const SIZE_BANDS: { id: SizeBand; name: string; range: string }[] = [
  { id: "S", name: "Small", range: "2–3 routers" },
  { id: "M", name: "Medium", range: "4–5 routers" },
  { id: "L", name: "Large", range: "6 or more routers" },
];

export function sizeBand(devices: number): SizeBand {
  if (devices >= 6) return "L";
  if (devices >= 4) return "M";
  return "S";
}

/** A lab's size from its drawing: every node that is not a host. */
export function sizeFor(nodes: { shape: string }[]): LabSize {
  const devices = nodes.filter((n) => n.shape !== "host").length;
  return { devices, band: sizeBand(devices) };
}

export function sizeName(band: SizeBand): string {
  return SIZE_BANDS.find((b) => b.id === band)?.name ?? band;
}

/** "Small · 2 routers": a lab's size as cards and lab pages show it. */
export function sizeLabel(size: LabSize): string {
  return `${sizeName(size.band)} · ${size.devices} ${size.devices === 1 ? "router" : "routers"}`;
}

/* Length: how long the work takes, from the lab's estimated minutes. */
export type LengthBand = "short" | "medium" | "long";

export const LENGTH_BANDS: { id: LengthBand; name: string }[] = [
  { id: "short", name: "Up to 45 min" },
  { id: "medium", name: "46–90 min" },
  { id: "long", name: "Over 90 min" },
];

export function lengthName(band: LengthBand): string {
  return LENGTH_BANDS.find((b) => b.id === band)?.name ?? band;
}

export function lengthBand(minutes: number): LengthBand {
  if (minutes > 90) return "long";
  if (minutes > 45) return "medium";
  return "short";
}
