/*
 * How a lab is tagged for the catalog's filters: protocols, skills, size and length.
 *
 * Every tag is computed from the lab's own metadata, never set by hand. The
 * extractor writes `protocols`, `skills` and `size` into labs/<id>.json with
 * these functions, and the validator recomputes them and refuses a file that
 * disagrees, so a hand edit or a stale file fails the build. Length is worked
 * out from `estimatedMinutes` wherever it is shown.
 *
 * This file is imported by Next and run directly by Node (type stripping), so
 * it imports nothing.
 */

/** The two kinds of tag, each with its own filter row and its own word in the address (/?protocol=bgp#labs). */
export type TagKind = "protocol" | "skill";

/** A tag's id and the words that give it. */
type TagRules = [string, RegExp][];

/*
 * Both lists match on the lab's title and topics. Labs have story titles rather
 * than protocol names, so the topics carry most of the weight. A lab may have
 * several tags of each kind, or none of one kind, but never none at all: the
 * validator refuses that, because no filter would find it.
 *
 * Every id must be listed in catalog.yaml, under `protocols` or `skills`, which
 * names it and orders the chips; the validator checks both ways. An id belongs
 * to one kind only, so that an old /?topic=<id> link still says which row it means.
 */

/** Protocols: what runs on the routers. */
export const PROTOCOL_RULES: TagRules = [
  // A title that goes "beyond OSPF" is about something else.
  ["ospf", /(?<!beyond )ospf|\blsas?\b|stub(?:by)? areas?|not-so-stubby|\bnssa\b|area border|\babrs?\b|virtual links?|sham links?|transit areas?|dr and bdr/i],
  ["isis", /is-is|\bisis\b|\bnets\b|family iso|\blevel [12]\b|overload bit|attached bit|wide metrics|\bdis\b|up\/down bit/i],
  [
    "bgp",
    /bgp|route reflect|reflectors?\b|cluster (?:ids?|lists?)|originator id|\bas[- ]path|as override|private as|four-octet as|own as\b|peer as\b|local preference|\bmed\b|add-path|next[- ]hop[- ]self|confederations?|labell?ed unicast/i,
  ],
  // "Static MAC entries" and "Static rendezvous point" are not static routing.
  ["static", /\bstatic\b(?! mac| rendezvous| rp\b)|qualified[- ]next[- ]hops?|aggregate routes?|generated routes?|contributing routes/i],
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
  [
    "switching",
    /ethernet switching|spanning tree|\bstp\b|\brstp\b|\bmstp\b|\bvstp\b|\bbpdu|\bvlans?\b(?!-aware)|bridge domains?|access and trunk|trunk ports?|\birb\b|q-in-q|storm control|loop protection/i,
  ],
  ["ipv6", /ipv6|ospfv3|dual[- ]stack|neighbou?r discovery|link-local|\bmld\b|multi-topology/i],
  ["tunnels", /\bgre\b|ip-ip|routing through a tunnel|tunnel source/i],
  ["fabric", /vxlan|ip fabric|underlay|overlay|\bfabrics?\b|\bspines?\b|\bleaf\b|\bleaves\b|\bvteps?\b|esi-lag|anycast (?:irb|gateway)|symmetric (?:irb|routing)|mac-vrf|type[- ]5 routes?/i],
];

/**
 * Skills: what the learner practices.
 *
 * There is no skill for configuration in general: every lab configures something,
 * so it would filter nothing (owner, 2026-12-02). Commit and rollback is for the
 * labs about changing a router safely; troubleshooting is the find-the-fault labs.
 */
export const SKILL_RULES: TagRules = [
  ["troubleshooting", /troubleshoot|find and fix|\bfaults?\b|diagnos|one-way/i],
  // Not "commit scripts", which are automation.
  ["commit", /commit (?:check|confirmed|and rollback)|roll(?:ing)? ?back|rescue configuration|candidate (?:and active )?configuration|comparing changes|load (?:merge|override|replace|set|patch)/i],
  ["addressing", /addressing|interface addresses|\bip(?:v4|v6)? address|subnet|\barp\b|interface configuration|prefix lengths/i],
  [
    "policy",
    /\bpolic(?:y|ies)\b|route[- ]filters?|route leaking|prefix filters?|prefix lists?|communit(?:y|ies)|as[- ]path (?:regular expressions|expressions|matching|prepending)|conditional advertisement|\bas prepending/i,
  ],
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
  ["instances", /routing instances?|virtual[- ]routers?|virtual-router instances|rib groups?|next-table|instance (?:import|routing tables?)|forwarding instances?/i],
  ["groups", /configuration groups?|apply-groups/i],
  ["cos", /class of service|\bcos\b|forwarding classes|classifiers?\b|schedulers?\b|rewrite rules?|\bdscp\b|strict-high|shaping|drop profiles?|loss priority/i],
  ["automation", /commit scripts?|op scripts?|event scripts?|script files|\bslax\b|pyez|netconf|automation|persistent changes|transient changes/i],
];

export const PROTOCOL_IDS: string[] = PROTOCOL_RULES.map(([id]) => id);
export const SKILL_IDS: string[] = SKILL_RULES.map(([id]) => id);

function matching(rules: TagRules, title: string, topics: string[]): string[] {
  const haystack = [title, ...topics].join(" ; ");
  return rules.filter(([, re]) => re.test(haystack)).map(([id]) => id);
}

/** The protocols of a lab with this title and these topics, in PROTOCOL_RULES order. */
export const protocolsFor = (title: string, topics: string[]) => matching(PROTOCOL_RULES, title, topics);

/** The skills of a lab with this title and these topics, in SKILL_RULES order. */
export const skillsFor = (title: string, topics: string[]) => matching(SKILL_RULES, title, topics);

/** The list of labs, filtered on one tag. */
export const tagHref = (kind: TagKind, id: string) => `/?${kind}=${id}#labs`;

/** A topic the site once had and now calls something else. Every other old topic is a protocol or a skill by the same id. */
const RENAMED_TOPICS: Record<string, string> = { config: "commit" };

/**
 * The tags an address asks for: /?protocol=bgp, /?skill=troubleshooting, or both. There was once one list,
 * /?topic=<id>, and links to it are still out there: the id says which kind it is now. An id that is not in `known`
 * asks for nothing.
 */
export function wantedTags(search: string, known: Record<TagKind, string[]>): Record<TagKind, string | null> {
  const address = new URLSearchParams(search);
  const read = (key: string) => address.get(key)?.toLowerCase() ?? "";
  const old = Object.hasOwn(RENAMED_TOPICS, read("topic")) ? RENAMED_TOPICS[read("topic")] : read("topic");
  const pick = (kind: TagKind) => [read(kind), old].find((id) => known[kind].includes(id)) ?? null;
  return { protocol: pick("protocol"), skill: pick("skill") };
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

/* Length: how long the work takes, from the lab's estimated minutes. */
export type LengthBand = "short" | "medium" | "long";

export const LENGTH_BANDS: { id: LengthBand; name: string }[] = [
  { id: "short", name: "Up to 45 min" },
  { id: "medium", name: "46–90 min" },
  { id: "long", name: "Over 90 min" },
];

export function lengthBand(minutes: number): LengthBand {
  if (minutes > 90) return "long";
  if (minutes > 45) return "medium";
  return "short";
}
