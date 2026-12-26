import { cache } from "react";
import { ACCOUNTS, loadCatalog } from "@/lib/catalog";

/** The address the site is served from, for metadata and the sitemap. */
export const SITE_URL = (process.env.SITE_URL || "https://fullmeshlabs.com").replace(/\/$/, "");

export const SITE_NAME = "Full Mesh Labs";

export { INDEXABLE, IS_PRODUCTION } from "@/lib/indexing";

/**
 * A person's own page on the account service, which signs them in first if it has to. Only `next dev`
 * takes ACCOUNTS_URL, to work against the service's stand-in: a build always names the real one.
 */
export const ACCOUNT_PAGE = `${(process.env.NODE_ENV === "development" && process.env.ACCOUNTS_URL) || ACCOUNTS}/account`;

/** The catalog, loaded once per build. A malformed catalog throws and fails the build. */
export const getCatalog = cache(() => loadCatalog());

/** The stable address a download is reached by. src/lib/hosting.ts sends it on to the host. */
export function downloadPath(kind: "client" | "lab", id?: string) {
  return kind === "client" ? "/download/client" : `/download/labs/${id}`;
}
