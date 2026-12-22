import { useEffect, useRef, useState } from "react";
import { THEME_IDS, THEME_REGISTRY } from "../theme/themeRegistry";
import { useMotionPreference } from "./motionPreference";

const productLinks: [string, string, string][] = [
  ["/products/zylforge-engineering/", "ZylForge Engineering", "In development"],
  ["/products/zylcode/", "ZylCode", "Coming later"],
  ["/products/zylforge-learn/", "ZylForge Learn", "Educational preview"],
  ["/products/platform/", "Platform & MCP", "Coming later"],
];
const resourceLinks: [string, string][] = [
  ["/learn/android/", "Android learning"],
  ["/learn/ios/", "iOS learning"],
  ["/releases/", "Releases"],
  ["/roadmap/", "Roadmap"],
];
/**
 * Primary navigation, organised around the journeys a visitor actually takes.
 *
 * `Fabrication` leads because it is the one thing a visitor can commission
 * today. `Platform` and `Capabilities` replace the previous `Solutions` and
 * `Services` entries in the bar: the service directory is still one click away
 * from `/fabrication/`, and `/solutions/` remains reachable from the footer and
 * from every service page, so nothing was orphaned by the swap.
 */
const primaryLinks: [string, string][] = [
  ["/fabrication/", "Fabrication"],
  ["/platform/", "Platform"],
  ["/capabilities/", "Capabilities"],
  ["/learn/", "Learn"],
  ["/resources/", "Resources"],
  ["/company/", "Company"],
];
/**
 * The ZylForge wordmark, in the two grounds the supplied artwork supports.
 *
 * The owner-supplied logo is drawn on a dark blueprint ground, and its metallic
 * wordmark is a mid-tone that cannot be keyed off that ground without carrying
 * a dark residue onto a light surface. On the seven dark themes the keyed
 * wordmark is used; on the single light theme (precision) the artwork is shown
 * on its own ground, rounded into a plate. Both files are derived from the
 * owner source by scripts/derive-brand-logos.py — neither is redrawn.
 */
function ZylForgeWordmark({
  className,
  imgRef,
  onError,
}: {
  className: string;
  imgRef?: React.RefObject<HTMLImageElement>;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}) {
  return (
    <>
      <img
        ref={imgRef}
        className={`${className} wordmark-on-dark`}
        src="/media/brand/zylforge-wordmark.webp"
        alt="ZylForge"
        width="900"
        height="150"
        onError={onError}
      />
      {/* Decorative: the identity link already carries the accessible name, so
          the alternate-ground copy must not be announced a second time. */}
      <img
        className={`${className} wordmark-on-light`}
        src="/media/brand/zylforge-wordmark-plate.webp"
        alt=""
        aria-hidden="true"
        width="900"
        height="150"
        onError={onError}
      />
    </>
  );
}
function Identity() {
  const [failed, setFailed] = useState(false);
  const wordmark = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // The wordmark is prerendered, so it can fail before hydration attaches
    // onError and the event is then never delivered — which left the header
    // with no identity at all rather than the plain-text fallback. Re-check
    // the already-settled image state on mount.
    const img = wordmark.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  return (
    <a className="identity" href="/" aria-label="ZylForge home">
      {failed ? (
        <span className="identity-fallback">
          ZylForge <small>Engineering OS by Zylvex Technologies</small>
        </span>
      ) : (
        <ZylForgeWordmark
          className="official-wordmark"
          imgRef={wordmark}
          onError={() => setFailed(true)}
        />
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

/**
 * Visible, persisted control for decorative motion.
 *
 * The label states what pressing the button will do, and `aria-pressed`
 * carries the current state, so the control is unambiguous to a screen reader
 * and to anyone who cannot see the background moving.
 */
function MotionToggle() {
  const { motionEnabled, reason, setPreference } = useMotionPreference();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <button
      type="button"
      className="motion-toggle"
      aria-pressed={!motionEnabled}
      title={reason || "Background motion is running."}
      onClick={() => setPreference(motionEnabled ? "reduce" : "allow")}
    >
      <span aria-hidden="true" className="motion-toggle-dot" />
      {ready ? (motionEnabled ? "Reduce motion" : "Enable motion") : "Motion"}
    </button>
  );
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
          <a className="button secondary" href="/request-job-pack/">
            Request a Job Pack
          </a>
          {/*
            This slot previously read "Get ZylForge" and pointed at `/releases/`,
            which reads as a download invitation for a product that has no
            distributable release. The brief's rule is that software download is
            not the primary call to action unless a release genuinely exists, so
            the label now says what the destination actually offers.
          */}
          <a className="button" href="/releases/">
            Check release status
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
        <MotionToggle />
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="footer-top">
        <div>
          <ZylForgeWordmark
            className="footer-wordmark"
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
            Technologies Limited is the parent company. Visit{" "}
            <a href="https://www.zylvex.tech" target="_blank" rel="noreferrer">
              zylvex.tech
            </a>{" "}
            to explore the wider company and its products. A verified registered
            address is published only after owner approval.
          </p>
          <div className="parent-brand">
            <img
              className="parent-brand-mark"
              src="/media/brand/zylvex-mark.png"
              alt="Zylvex Technologies Limited"
              width="256"
              height="256"
            />
            <span>
              <strong>Zylvex Technologies Limited</strong>
              <small>Parent company</small>
            </span>
          </div>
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
            <h3>Fabrication</h3>
            <a href="/fabrication/">Fabrication services</a>
            <a href="/services/fabrication-job-pack/">Fabrication Job Pack</a>
            <a href="/services/bom-cut-list/">BOM & cut list</a>
            <a href="/fabrication/material-estimation/">Material estimation</a>
            <a href="/fabrication/qa-documentation/">Quality documentation</a>
            <a href="/services/">All services</a>
            <a href="/request-quote/">Request scope & quote</a>
          </div>
          <div>
            <h3>Company</h3>
            <a href="/company/">Company</a>
            <a href="/company/zylvex-technologies/">Zylvex Technologies</a>
            <a href="https://www.zylvex.tech" target="_blank" rel="noreferrer">
              Parent company — zylvex.tech
            </a>
            <a href="/contact/">Contact</a>
            <a href="/evidence/">Evidence</a>
            <a href="/trust/">Trust</a>
            <a href="/limitations/">Limitations</a>
          </div>
          <div>
            <h3>Explore</h3>
            <a href="/platform/">Platform architecture</a>
            <a href="/capabilities/">Capabilities</a>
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
