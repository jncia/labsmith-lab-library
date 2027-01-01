import type { Metadata } from "next";
import { formatBytes } from "@/lib/catalog";
import { ENGINE_SOURCE } from "@/lib/open-source";

export const metadata: Metadata = {
  title: "Open-source software",
  description: "The open-source software in the Full Mesh Labs app, its licences, and where to get the source code.",
};

const LINK = "font-semibold text-ink underline underline-offset-2";

// What the published Windows package holds, with the licence each part states for itself.
const PARTS: { name: string; licence: string }[] = [
  { name: "QEMU 11.1.1, changed by Full Mesh Labs", licence: "GPL 2.0" },
  { name: "SeaBIOS", licence: "LGPL 3.0" },
  { name: "iPXE", licence: "GPL 2.0 or later" },
  { name: "GLib", licence: "LGPL 2.1 or later" },
  { name: "gettext (libintl)", licence: "LGPL 2.1 or later" },
  { name: "libiconv", licence: "LGPL 2.1 or later" },
  { name: "paramiko", licence: "LGPL 2.1" },
  { name: "zeroconf", licence: "LGPL 2.1 or later" },
  { name: "libslirp, PCRE2, pycparser, pywebview", licence: "BSD 3-Clause" },
  { name: "invoke, proxy_tools", licence: "BSD 2-Clause" },
  { name: "bottle, clr_loader, ifaddr, pixman, pythonnet, PyYAML, spake2, xterm.js", licence: "MIT" },
  { name: "cffi", licence: "MIT-0" },
  { name: "winpthreads", licence: "MIT and BSD" },
  { name: "bcrypt, cryptography, OpenSSL, PyNaCl", licence: "Apache 2.0" },
  { name: "libsodium", licence: "ISC" },
  { name: "Python, typing_extensions", licence: "Python Software Foundation" },
  { name: "zlib", licence: "zlib" },
];

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-3 text-quiet">
      <h2 id={id} className="m-0 scroll-mt-24 text-xl font-bold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function OpenSourcePage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-8 px-4 pt-8 sm:px-6">
      <header className="grid gap-3">
        <h1 className="m-0 text-[1.9rem] leading-tight font-bold sm:text-[2.3rem]">Open-source software</h1>
        <p className="m-0 text-lg text-quiet">
          The Full Mesh Labs app is built with open-source software. Thank you to the people who make it.
        </p>
      </header>

      <Part id="qemu" title="QEMU runs the routers">
        <p className="m-0">
          The Windows app comes with{" "}
          <a href="https://www.qemu.org/" className={LINK}>
            QEMU
          </a>
          , a separate program that runs each router. It is QEMU 11.1.1, changed by Full Mesh Labs on 21 September 2026
          to correct how it describes the processor to a router on the Windows Hypervisor Platform.
        </p>
        <p className="m-0">
          QEMU is free software under the{" "}
          <a href="https://www.gnu.org/licenses/old-licenses/gpl-2.0.html" className={LINK}>
            GNU General Public License, version 2
          </a>
          . You may use, study, change and share it under that licence. It comes with no warranty.
        </p>
      </Part>

      <Part id="source" title="Source code">
        <p className="m-0">
          <a href={ENGINE_SOURCE.file} className={LINK}>
            Download the source code
          </a>{" "}
          ({formatBytes(ENGINE_SOURCE.bytes)}) for app versions {ENGINE_SOURCE.versions}. It holds the original QEMU
          release, our changes, the build script, and the source of the libraries shipped with it. It also holds the
          source of paramiko and zeroconf, which the app uses under the GNU Lesser General Public License.
        </p>
        <p className="m-0">
          You don&apos;t need it to use the app. The checksum is on the{" "}
          <a href={ENGINE_SOURCE.page} className={LINK}>
            release page
          </a>
          . If a download fails, email{" "}
          <a href="mailto:feedback@fullmeshlabs.com" className={LINK}>
            feedback@fullmeshlabs.com
          </a>
          .
        </p>
      </Part>

      <Part id="parts" title="What the app includes">
        <table className="w-full border-collapse text-left text-[0.95rem]">
          <thead>
            <tr className="border-b border-line text-ink">
              <th scope="col" className="py-2 pr-4 font-semibold">
                Software
              </th>
              <th scope="col" className="py-2 font-semibold">
                Licence
              </th>
            </tr>
          </thead>
          <tbody>
            {PARTS.map((p) => (
              <tr key={p.name} className="border-b border-line align-top">
                <td className="py-2 pr-4">{p.name}</td>
                <td className="py-2">{p.licence}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="m-0 text-sm">
          QEMU is a trademark of Fabrice Bellard. Full Mesh Labs is not made, endorsed or supported by the QEMU project or
          by the makers of the other software listed here.
        </p>
      </Part>

      <Part id="fonts" title="Type on this site">
        <p className="m-0">
          Full Mesh Labs and Arcade use <a href="/fonts/inter-OFL.txt" className={LINK}>Inter</a> and{" "}
          <a href="/fonts/jetbrains-mono-OFL.txt" className={LINK}>JetBrains Mono</a>. The links open the
          copyright notices and SIL Open Font License for each family.
        </p>
      </Part>
    </div>
  );
}
