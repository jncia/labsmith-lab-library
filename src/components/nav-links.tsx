"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AccountLink } from "@/components/account-link";

// Arcade has its own Worker. Use full document navigation for those links
// so the static Next router never looks for a page in the Labs export.
function Menu({ name, children, title, product = false }: {
  name: string;
  children: React.ReactNode;
  title: React.ReactNode;
  product?: boolean;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (event: Event) => {
      if (menu.current && event.target instanceof Node && !menu.current.contains(event.target)) {
        menu.current.open = false;
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  return (
    <details ref={menu} className={product ? "family" : "small-nav"} onKeyDown={(event) => {
      if (event.key === "Escape") {
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }
    }}>
      <summary aria-label={product ? undefined : name}>{title}</summary>
      <nav aria-label={name} onClick={() => { if (menu.current) menu.current.open = false; }}>
        {children}
      </nav>
    </details>
  );
}

export function NavLinks({ accountPage, mark }: { accountPage: string; mark: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const links = (compact: boolean) => (
    <>
      <Link href="/#labs" aria-current={pathname.startsWith("/labs/") ? "location" : undefined}>
        {compact ? "PC labs" : "Labs"}
      </Link>
      <a href="/arcade/">{compact ? "Arcade puzzles" : "Arcade"}</a>
      <Link href="/start" aria-current={pathname.startsWith("/start") ? "page" : undefined}>
        {compact ? "PC setup guide" : "Getting started"}
      </Link>
    </>
  );
  const app = (compact: boolean) => (
    <Link href="/client" className="app-link" aria-current={pathname === "/client" ? "page" : undefined}>
      {compact ? "Windows app" : "Get the app"}
    </Link>
  );
  return (
    <>
      <Menu name="Full Mesh products" title={<>{mark}Full Mesh Labs</>} product>
        <a href="https://fullmeshacademy.com/" rel="noreferrer">Full Mesh Academy</a>
        <Link href="/" aria-current="page">Full Mesh Labs</Link>
        <a href="/arcade/">Full Mesh Arcade</a>
      </Menu>
      <nav aria-label="Main" className="main-nav">{links(false)}</nav>
      <AccountLink href={accountPage} />
      {app(false)}
      <Menu name="More links" title={
        <svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true">
          {[4, 11, 18].map((x) => <circle cx={x} cy="11" r="1.6" key={x} />)}
        </svg>
      }>
        {links(true)}{app(true)}
      </Menu>
    </>
  );
}
