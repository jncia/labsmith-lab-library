import { phonePuzzles } from "@/lib/arcade";
import { SITE_URL } from "@/lib/site";
import { LabLink } from "./lab-link";

export function PhoneLab({ id, title }: { id: string; title: string }) {
  const puzzle = phonePuzzles.get(id);
  return (
    <div className="phone-lab">
      <a className="lab-puzzle" href={puzzle ? `/arcade/p/${puzzle[0]}` : "/arcade/"}>
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="m11 7-5 10m12 0L13 7M7 19h10" />
          <circle cx="12" cy="5" r="2.5" /><circle cx="5" cy="19" r="2.5" /><circle cx="19" cy="19" r="2.5" />
        </svg>
        <span>
          <strong>{puzzle ? "Practice on this phone" : "Try Arcade on this phone"}</strong>
          {puzzle ? `${puzzle[1]} · Free in Arcade` : "Browse free Junos puzzles"}
        </span>
      </a>
      <LabLink key={id} title={title} url={`${SITE_URL}/labs/${id}`} />
    </div>
  );
}
