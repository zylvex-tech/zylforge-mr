import { useEffect, useRef, useState } from "react";
import { THEME_IDS, THEME_REGISTRY } from "../theme/themeRegistry";
import darkLogo from "../../public/media/brand/zylforge-logo-full-dark.svg?raw";
import lightLogo from "../../public/media/brand/zylforge-logo-full-light.svg?raw";

const productLinks: [string, string, string][] = [
  [
    "/products/zylforge-engineering/",
    "ZylForge Engineering",
    "In development · UNVERIFIED",
  ],
  ["/products/zylcode/", "ZylCode", "Planned · PLANNED"],
  ["/products/zylforge-learn/", "ZylForge Learn", "Preview · PREVIEW"],
  ["/products/platform/", "Platform & MCP", "Planned · PLANNED"],
];
const resourceLinks: [string, string][] = [
  ["/learn/android/", "Android learning"],
  ["/learn/ios/", "iOS learning"],
  ["/releases/", "Releases"],
  ["/roadmap/", "Roadmap"],
];
const primaryLinks: [string, string][] = [
  ["/solutions/", "Solutions"],
  ["/services/", "Services"],
  ["/learn/", "Learn"],
  ["/developers/", "Developers"],
  ["/resources/", "Resources"],
  ["/company/", "Company"],
];
function Identity() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let mounted = true;
    Promise.all([
      document.fonts.load("900 28px Inter"),
      document.fonts.load('600 9px "JetBrains Mono"'),
    ])
      .then((results) => {
        if (mounted) setReady(results.every((r) => r.length > 0));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  return (
    <a className="identity" href="/" aria-label="ZylForge home">
      {ready ? (
        <>
          <span
            className="logo-dark"
            dangerouslySetInnerHTML={{ __html: darkLogo }}
          />
          <span
            className="logo-light"
            dangerouslySetInnerHTML={{ __html: lightLogo }}
          />
        </>
      ) : (
        <span className="identity-fallback">
          ZylForge <small>Engineering OS by Zylvex Technologies</small>
        </span>
      )}
    </a>
  );
}
function ThemeSelect() {
  const [value, setValue] = useState("zylforge");
  const explicit = useRef(false);
  useEffect(() => {
    setValue(document.documentElement.dataset.theme || "zylforge");
    try {
      explicit.current = THEME_IDS.includes(
        localStorage.getItem("zf-theme") as (typeof THEME_IDS)[number],
      );
    } catch {
      /* System preference still works without storage. */
    }
    const system = matchMedia("(prefers-color-scheme: light)");
    const update = () => {
      if (explicit.current) return;
      const theme = system.matches ? "precision" : "zylforge";
      setValue(theme);
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = system.matches
        ? "light"
        : "dark";
    };
    system.addEventListener("change", update);
    return () => system.removeEventListener("change", update);
  }, []);
  return (
    <label className="theme-label">
      Theme
      <select
        aria-label="Website theme"
        value={value}
        onChange={(e) => {
          const t = e.target.value;
          explicit.current = true;
          setValue(t);
          document.documentElement.dataset.theme = t;
          document.documentElement.style.colorScheme =
            t === "precision" ? "light" : "dark";
          try {
            localStorage.setItem("zf-theme", t);
          } catch {
            /* Browsing remains usable without storage. */
          }
        }}
      >
        {THEME_IDS.map((id) => (
          <option key={id} value={id}>
            {THEME_REGISTRY[id].label}
          </option>
        ))}
      </select>
    </label>
  );
}
function closeMenu(menu: React.RefObject<HTMLDetailsElement | null>) {
  if (menu.current?.open) menu.current.open = false;
}
export function Header() {
  const mega = useRef<HTMLDetailsElement>(null);
  const mobile = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (mega.current?.open && !mega.current.contains(e.target as Node)) {
        mega.current.open = false;
      }
      if (mobile.current?.open && !mobile.current.contains(e.target as Node)) {
        mobile.current.open = false;
      }
    };
    document.addEventListener("click", onPointer);
    return () => document.removeEventListener("click", onPointer);
  }, []);
  const menuKeydown =
    (menu: React.RefObject<HTMLDetailsElement | null>) =>
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu(menu);
        menu.current?.querySelector("summary")?.focus();
      }
    };
  return (
    <header className="site-header">
      <div className="header-inner">
        <Identity />
        <nav className="primary-nav" aria-label="Primary">
          <details className="mega" ref={mega} onKeyDown={menuKeydown(mega)}>
            <summary>Products</summary>
            <div className="mega-panel">
              <div>
                <p className="mega-heading">Products</p>
                {productLinks.map(([path, label, status]) => (
                  <a key={path} href={path} onClick={() => closeMenu(mega)}>
                    {label}
                    <small>{status}</small>
                  </a>
                ))}
              </div>
              <div>
                <p className="mega-heading">Resources</p>
                {resourceLinks.map(([path, label]) => (
                  <a key={path} href={path} onClick={() => closeMenu(mega)}>
                    {label}
                  </a>
                ))}
              </div>
            </div>
          </details>
          {primaryLinks.map(([path, label]) => (
            <a key={path} href={path}>
              {label}
            </a>
          ))}
        </nav>
        <details
          className="navigation"
          ref={mobile}
          onKeyDown={menuKeydown(mobile)}
        >
          <summary>
            Menu <span aria-hidden="true">+</span>
          </summary>
          <nav aria-label="Primary, compact">
            {productLinks.map(([path, label, status]) => (
              <a key={path} href={path}>
                {label} <small>{status}</small>
              </a>
            ))}
            {resourceLinks.map(([path, label]) => (
              <a key={path} href={path}>
                {label}
              </a>
            ))}
            {primaryLinks.map(([path, label]) => (
              <a key={path} href={path}>
                {label}
              </a>
            ))}
            <a href="/evidence/">Evidence</a>
            <a href="/trust/">Trust</a>
            <a href="/limitations/">Limitations</a>
            <a href="/faq/">FAQ</a>
          </nav>
        </details>
        <div className="nav-actions">
          <a
            className="button secondary"
            href="/services/fabrication-job-pack/"
          >
            Request a Job Pack
          </a>
          <a className="button" href="/releases/">
            Get ZylForge
          </a>
          <a
            className="nav-search"
            href="/search/"
            aria-label="Search the site"
          >
            Search
          </a>
          <a className="nav-search" href="/assistant/">
            AI Assistant
          </a>
        </div>
        <ThemeSelect />
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="footer-top">
        <div>
          <img
            src="/media/brand/zylforge-mark-compact.svg"
            alt=""
            width="40"
            height="40"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
          <h2>
            From intent to
            <br />
            engineered reality.
          </h2>
          <p>ZylForge — Engineering OS by Zylvex Technologies.</p>
          <p>
            Origin: engineered in Nigeria, built for the world. Zylvex
            Technologies Limited — a verified registered address is published
            only after owner approval.
          </p>
        </div>
        <nav className="footer-columns" aria-label="Footer">
          <div>
            <h3>Products</h3>
            {productLinks.map(([path, label]) => (
              <a href={path} key={path}>
                {label}
              </a>
            ))}
          </div>
          <div>
            <h3>Services</h3>
            <a href="/services/">Services</a>
            <a href="/services/fabrication-job-pack/">Fabrication Job Pack</a>
            <a href="/services/bom-cut-list/">BOM & cut list</a>
            <a href="/request-quote/">Request scope & quote</a>
          </div>
          <div>
            <h3>Company</h3>
            <a href="/company/">Company</a>
            <a href="/company/zylvex-technologies/">Zylvex Technologies</a>
            <a href="/contact/">Contact</a>
            <a href="/evidence/">Evidence</a>
            <a href="/trust/">Trust</a>
            <a href="/limitations/">Limitations</a>
          </div>
          <div>
            <h3>Explore</h3>
            <a href="/solutions/">Solutions</a>
            <a href="/developers/">Developers</a>
            <a href="/gallery/">Gallery</a>
            <a href="/search/">Search</a>
            <a href="/docs/">Documentation</a>
            <a href="/aeri/">AERI</a>
            <a href="/faq/">FAQ</a>
            <a href="/releases/">Releases</a>
            <a href="/roadmap/">Roadmap</a>
            <a href="/legal/privacy/">Privacy</a>
            <a href="/legal/terms/">Terms</a>
            <a href="/legal/eula/">EULA</a>
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Zylvex Technologies Limited.</span>
        <span>ZylForge is a product of Zylvex Technologies Limited.</span>
      </div>
    </footer>
  );
}
