import { useEffect, useRef, useState } from "react";
import { THEME_IDS, THEME_REGISTRY } from "../theme/themeRegistry";
import darkLogo from "../../public/media/brand/zylforge-logo-full-dark.svg?raw";
import lightLogo from "../../public/media/brand/zylforge-logo-full-light.svg?raw";
const nav = [
  ["Engineering", "/products/zylforge-engineering/"],
  ["ZylCode", "/products/zylcode/"],
  ["Learn", "/products/zylforge-learn/"],
  ["Services", "/services/"],
  ["Evidence", "/evidence/"],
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
export function Header() {
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Identity />
        <details
          className="navigation"
          ref={menu}
          onKeyDown={(e) => {
            if (e.key === "Escape" && menu.current) {
              menu.current.open = false;
              menu.current.querySelector("summary")?.focus();
            }
          }}
        >
          <summary>
            Explore <span aria-hidden="true">+</span>
          </summary>
          <nav aria-label="Primary">
            {nav.map(([label, path]) => (
              <a key={path} href={path}>
                {label}
              </a>
            ))}
            <a href="/request-quote/">Request a quote ↗</a>
          </nav>
        </details>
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
          <p>Engineered in Nigeria. Built for the world.</p>
        </div>
        <nav aria-label="Footer">
          {[
            ["Company", "/company/"],
            ["Solutions", "/solutions/"],
            ["Developers", "/developers/"],
            ["Releases", "/releases/"],
            ["Roadmap", "/roadmap/"],
            ["Trust", "/trust/"],
            ["Limitations", "/limitations/"],
            ["Contact", "/contact/"],
            ["Privacy", "/legal/privacy/"],
            ["Terms", "/legal/terms/"],
            ["EULA", "/legal/eula/"],
          ].map(([n, p]) => (
            <a href={p} key={p}>
              {n}
            </a>
          ))}
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Zylvex Technologies Limited.</span>
        <span>ZylForge is a product of Zylvex Technologies Limited.</span>
      </div>
    </footer>
  );
}
