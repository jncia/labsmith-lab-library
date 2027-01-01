import { NavLinks } from "@/components/nav-links";
import { SiteMark } from "@/components/site-mark";
import { ACCOUNT_PAGE } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="family-bar">
      <div>
        <NavLinks accountPage={ACCOUNT_PAGE} mark={<SiteMark className="size-8" />} />
      </div>
    </header>
  );
}
