import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import SectionBanner from "./SectionBanner";
import HeroMedia from "./HeroMedia";
import CoverCard from "./CoverCard";
import Figure from "./Figure";

type MotionStub = {
  matches: boolean;
  listeners: Set<() => void>;
};

let motion: MotionStub;

function stubMatchMedia(matches: boolean) {
  motion = { matches, listeners: new Set() };
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? motion.matches : false,
    media: query,
    addEventListener: (_: string, cb: () => void) => motion.listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => motion.listeners.delete(cb),
  }));
}

function setInAppReducedMotion(value: boolean) {
  if (value) {
    document.documentElement.dataset.reducedMotion = "true";
  } else {
    delete document.documentElement.dataset.reducedMotion;
  }
}

beforeEach(() => {
  stubMatchMedia(false);
  setInAppReducedMotion(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.reducedMotion;
});

describe("SectionBanner", () => {
  it("renders a lazy image with alt text for a shipped slot", () => {
    render(<SectionBanner id="section-tutorials" />);
    const img = screen.getByRole("img");
    expect(img.getAttribute("src")).toBe("/media/sections/tutorials-banner.webp");
    expect(img.getAttribute("alt")).toContain("Tutorials");
    expect(img.getAttribute("loading")).toBe("lazy");
  });

  it("returns null for an unknown id", () => {
    const { container } = render(<SectionBanner id="no-such-slot" />);
    expect(container.firstChild).toBeNull();
  });

  it("renders the awaiting panel (not an img) for missing slots", () => {
    render(<SectionBanner id="shot-workbench-overview" />);
    const img = screen.queryByRole("img", { name: /workbench/i });
    expect(img).not.toBeNull();
    expect(img?.getAttribute("aria-label")).toContain("awaiting capture");
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("HeroMedia reduced-motion fallback", () => {
  it("does not autoplay when the OS prefers reduced motion; poster stays", () => {
    stubMatchMedia(true);
    render(<HeroMedia id="video-hero-loop" autoPlay />);
    const video = document.querySelector("video") as HTMLVideoElement;
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute("poster")).toBe("/media/video/hero-loop-poster.webp");
    expect(screen.getByRole("note").textContent).toMatch(/reduced/i);
    // Nothing can move, so no pause/play control is offered.
    expect(screen.queryByRole("button", { name: /pause video|play video/i })).toBeNull();
  });

  it("honours the in-app reduced-motion flag even when the OS says no", () => {
    setInAppReducedMotion(true);
    render(<HeroMedia id="video-hero-loop" autoPlay />);
    const video = document.querySelector("video") as HTMLVideoElement;
    expect(video.autoplay).toBe(false);
    expect(screen.getByRole("note").textContent).toMatch(/reduced/i);
  });

  it("autoplays and offers a pause control when motion is allowed", () => {
    render(<HeroMedia id="video-hero-loop" autoPlay />);
    const video = document.querySelector("video") as HTMLVideoElement;
    // React sets media flags as DOM properties (muted is not a reflected attribute).
    expect(video.autoplay).toBe(true);
    expect(video.muted).toBe(true);
    // jsdom never starts playback, so the control reads "Play video" until played.
    expect(screen.getByRole("button", { name: /play video/i })).not.toBeNull();
  });

  it("uses preload=none by default and preload=metadata when asked", () => {
    const { unmount } = render(<HeroMedia id="video-splash-intro" preload="metadata" />);
    expect(document.querySelector("video")?.getAttribute("preload")).toBe("metadata");
    unmount();
    render(<HeroMedia id="video-hero-loop" />);
    expect(document.querySelector("video")?.getAttribute("preload")).toBe("none");
  });
});

describe("CoverCard", () => {
  it("renders one link with a lazy cover image and title", () => {
    render(
      <MemoryRouter>
        <CoverCard id="cover-first-project" title="First Project" to="/help/tutorials/first-project" />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: /first project/i });
    expect(link.getAttribute("href")).toBe("/help/tutorials/first-project");
    const img = link.querySelector("img");
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(img?.getAttribute("alt")).toContain("first project");
  });

  it("renders the pending panel instead of a broken img for an unknown cover", () => {
    render(
      <MemoryRouter>
        <CoverCard id="cover-not-a-real-slug" title="Ghost" to="/nowhere" />
      </MemoryRouter>,
    );
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText(/cover pending/i)).not.toBeNull();
  });
});

describe("Figure", () => {
  it("shows the honest awaiting-capture panel for a real-screenshot slot", () => {
    render(<Figure id="shot-workbench-overview" caption="Workbench overview" />);
    const pending = screen.getByRole("img", { name: /workbench/i });
    expect(pending.getAttribute("aria-label")).toContain("awaiting capture");
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText(/screenshot pending/i)).not.toBeNull();
    expect(screen.getByText("Workbench overview")).not.toBeNull();
  });

  it("opens a labelled dialog from the trigger and closes on Escape", () => {
    // A shipped slot exercises the lightbox path end to end.
    render(<Figure id="brand-about-banner" caption="About banner" />);
    const trigger = screen.getByRole("button", { name: /open full-size view/i });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-label")).toBe("About banner");
    // Focus moved into the dialog (Close button).
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Close full-size view");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    // Focus returned to the trigger.
    expect(document.activeElement).toBe(trigger);
  });
});
