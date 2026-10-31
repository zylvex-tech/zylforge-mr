#!/usr/bin/env python3
"""cdp.py — drive the real ZylForge WebView2 app through the Chrome DevTools
Protocol (Input.dispatchMouseEvent / Input.insertText / Page.captureScreenshot).

Why: synthetic OS clicks and UIA both proved unreliable against the WebView2
renderer in this automation environment (hover CSS reacts, handlers never
fire). CDP injects input through the SAME browser input pipeline a human's
events take, and screenshots come from the true page surface. The UI reactions
on film are the application's real responses to real input events.
"""
import base64
import json
import sys
import time
import urllib.request

import os

import websocket

# Cosmetic cursor sync: CDP input does not move the OS pointer, so the film
# would show UI reacting with a frozen cursor. When CDP_ORIGIN_X/Y and
# CDP_SCALE are set, every CDP click/move also glides the real cursor to the
# matching physical position (physical = origin + css * scale).
CT = None
if os.environ.get("CDP_SCALE"):
    import ctypes

    class _USER32:
        SetCursorPos = ctypes.windll.user32.SetCursorPos

    def _cursor_to(css_x, css_y):
        ox = float(os.environ.get("CDP_ORIGIN_X", "0"))
        oy = float(os.environ.get("CDP_ORIGIN_Y", "0"))
        sc = float(os.environ["CDP_SCALE"])
        _USER32.SetCursorPos(int(ox + css_x * sc), int(oy + css_y * sc))

else:

    def _cursor_to(css_x, css_y):
        pass


DEBUG_HOST = "http://127.0.0.1:9222"
_ws = None
_msg_id = 0


def targets():
    with urllib.request.urlopen(f"{DEBUG_HOST}/json", timeout=5) as r:
        return json.loads(r.read().decode())


def connect():
    global _ws
    for t in targets():
        if t.get("type") == "page" and "ZylForge" in t.get("title", ""):
            _ws = websocket.create_connection(t["webSocketDebuggerUrl"], timeout=30)
            return t
    raise SystemExit("no ZylForge page target; is the app running with --remote-debugging-port=9222?")


def cmd(method, **params):
    global _msg_id
    _msg_id += 1
    _ws.send(json.dumps({"id": _msg_id, "method": method, "params": params}))
    deadline = time.time() + 30
    while time.time() < deadline:
        msg = json.loads(_ws.recv())
        if msg.get("id") == _msg_id:
            if "error" in msg:
                raise RuntimeError(f"{method}: {msg['error']}")
            return msg.get("result", {})
        # ignore events
    raise RuntimeError(f"{method}: timeout")


def evaluate(expr):
    r = cmd("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
    return r.get("result", {}).get("value")


def center(selector_text):
    """Center (CSS px, viewport-relative) of the first element matching the
    selector, scrolled fully into view first. selector_text may be a CSS
    selector or text:TEXT to match a button by visible text."""
    if selector_text.startswith("text:"):
        needle = selector_text[5:].replace("'", "\\'")
        expr = f"""
(() => {{
  const els = [...document.querySelectorAll('button, [role=button], summary, a')];
  const el = els.find(e => (e.textContent || '').trim().toLowerCase().includes('{needle.lower()}')) ||
             [...document.querySelectorAll('*')].find(e => e.children.length === 0 && (e.textContent || '').trim().toLowerCase().includes('{needle.lower()}'));
  if (!el) return null;
  el.scrollIntoView({{ block: 'center', behavior: 'instant' }});
  const r = el.getBoundingClientRect();
  return {{ x: r.x + r.width / 2, y: r.y + r.height / 2, label: (el.textContent || '').trim().slice(0, 40) }};
}})()
"""
    else:
        expr = f"""
(() => {{
  const el = document.querySelector('{selector_text}');
  if (!el) return null;
  el.scrollIntoView({{ block: 'center', behavior: 'instant' }});
  const r = el.getBoundingClientRect();
  return {{ x: r.x + r.width / 2, y: r.y + r.height / 2, label: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40) }};
}})()
"""
    return evaluate(expr)


def move(x, y):
    _cursor_to(x, y)
    cmd("Input.dispatchMouseEvent", type="mouseMoved", x=x, y=y)


def click(x, y, dwell=0.12):
    move(x, y)
    time.sleep(0.08)
    cmd("Input.dispatchMouseEvent", type="mousePressed", x=x, y=y, button="left", buttons=1, clickCount=1)
    time.sleep(dwell)
    cmd("Input.dispatchMouseEvent", type="mouseReleased", x=x, y=y, button="left", buttons=1, clickCount=1)


def wheel(x, y, delta):
    cmd("Input.dispatchMouseEvent", type="mouseWheel", x=x, y=y, deltaX=0, deltaY=delta)


def type_text(text):
    cmd("Input.insertText", text=text)


def screenshot(path):
    r = cmd("Page.captureScreenshot", format="png")
    with open(path, "wb") as f:
        f.write(base64.b64decode(r["data"]))


def scroll_to(selector_or_text, vy=0.35):
    """Animated scroll bringing the element to a comfortable viewport height."""
    if selector_or_text.startswith("text:"):
        needle = selector_or_text[5:].replace("'", "\\'")
        cond = f"(e.textContent || '').trim().toLowerCase().includes('{needle.lower()}')"
        pool = "'button, [role=button], summary, a, h4, span, div'"
    else:
        cond = "true"
        pool = f"'{selector_or_text}'"
    expr = f"""
(() => new Promise((resolve) => {{
  const el = [...document.querySelectorAll({pool})].find(e => {cond} && e.getBoundingClientRect().height > 0);
  if (!el) {{ resolve(null); return; }}
  const target = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * {vy};
  const start = window.scrollY, t0 = performance.now(), dur = 700;
  const step = (t) => {{
    const k = Math.min(1, (t - t0) / dur);
    const ease = 0.5 - Math.cos(k * Math.PI) / 2;
    window.scrollTo(0, start + (target - start) * ease);
    if (k < 1) requestAnimationFrame(step); else resolve(el.getBoundingClientRect().top);
  }};
  requestAnimationFrame(step);
}}))()
"""
    return evaluate(expr)


if __name__ == "__main__":
    action = sys.argv[1]
    connect()
    if action == "click":
        pos = center(sys.argv[2])
        if not pos:
            print(f"NOT-FOUND {sys.argv[2]}")
        else:
            click(pos["x"], pos["y"])
            print(f"CLICKED {pos['label']!r} at ({pos['x']:.0f},{pos['y']:.0f})")
    elif action == "type":
        sel, text = sys.argv[2], sys.argv[3]
        pos = center(sel)
        if not pos:
            print(f"NOT-FOUND {sel}")
        else:
            click(pos["x"], pos["y"])
            time.sleep(0.2)
            type_text(text)
            print(f"TYPED into {sel}: {text!r}")
    elif action == "scroll":
        y = scroll_to(sys.argv[2])
        print(f"SCROLLED to {sys.argv[2]} -> top={y}")
    elif action == "shot":
        screenshot(sys.argv[2])
        print(f"SHOT {sys.argv[2]}")
    elif action == "eval":
        print(json.dumps(evaluate(sys.argv[2])))
    elif action == "jsclick":
        # JS-dispatched click on a real element (the path proven to fire
        # React handlers in this environment), scrolled into view first.
        sel = sys.argv[2]
        if sel.startswith("testid:"):
            expr = f"(() => {{ const el = document.querySelector('[data-testid={sel[7:]}]'); if (!el) return 'not-found'; el.scrollIntoView({{ block: 'center', behavior: 'smooth' }}); setTimeout(() => el.click(), 750); return 'ok'; }})()"
        elif sel.startswith("text:"):
            needle = sel[5:].lower().replace("'", "\\'")
            expr = f"(() => {{ const el = [...document.querySelectorAll('button, summary, [role=button]')].find(b => (b.textContent || '').toLowerCase().includes('{needle}')); if (!el) return 'not-found'; el.scrollIntoView({{ block: 'center', behavior: 'smooth' }}); setTimeout(() => el.click(), 750); return 'ok'; }})()"
        else:
            expr = f"(() => {{ const el = document.querySelector('{sel}'); if (!el) return 'not-found'; el.scrollIntoView({{ block: 'center', behavior: 'smooth' }}); setTimeout(() => el.click(), 750); return 'ok'; }})()"
        print("JSCLICK", evaluate(expr))
    elif action == "pan":
        # Smooth cinematic scroll to a selector/text target.
        sel = sys.argv[2]
        if sel.startswith("text:"):
            needle = sel[5:].lower().replace("'", "\\'")
            expr = f"(() => {{ const el = [...document.querySelectorAll('h1,h2,h3,h4,section,summary,span,div')].find(b => (b.textContent || '').toLowerCase().includes('{needle}')); if (!el) return 'not-found'; el.scrollIntoView({{ block: 'center', behavior: 'smooth' }}); return 'ok'; }})()"
        else:
            expr = f"(() => {{ const el = document.querySelector('{sel}'); if (!el) return 'not-found'; el.scrollIntoView({{ block: 'center', behavior: 'smooth' }}); return 'ok'; }})()"
        print("PAN", evaluate(expr))
    elif action == "close-tree":
        # Close the persisted model-tree overlay (its X button).
        r = evaluate("""
(() => {
  const groups = [...document.querySelectorAll('div,aside,section')].filter(d => /MODEL TREE/.test(d.textContent || '') && d.textContent.length < 4000);
  for (const g of groups) {
    const btns = [...g.querySelectorAll('button')];
    if (btns.length) { const b = btns[btns.length - 1]; b.click(); return 'clicked: ' + (b.textContent || '').trim(); }
  }
  const t = [...document.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'Tree');
  if (t) { t.click(); return 'toggled Tree'; }
  return 'not-found';
})()
""")
        print(f"CLOSE-TREE {r}")
    else:
        raise SystemExit(f"unknown action {action}")
