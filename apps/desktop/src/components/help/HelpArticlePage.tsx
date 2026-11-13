import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import HelpUnavailablePage from "./HelpUnavailablePage";
import { MarkdownHelpPanel } from "./MarkdownHelpPanel";
import MediaImage from "../media/MediaImage";

// HelpArticlePage — the single article renderer for every Help topic route.
//
// It resolves the route's topic slug against the real docs/help/{category}/*
// articles and renders them through MarkdownHelpPanel. When no article has
// been published for the requested topic it shows the explicit
// HelpUnavailablePage — the honest "planned, not yet published" state — so a
// menu entry never silently renders an empty screen and never pretends content
// exists when it does not.

export default function HelpArticlePage({ category }: { category: string }) {
  const { topic = "" } = useParams();
  const [missing, setMissing] = useState(false);

  // Reset the fallback whenever the route changes so a later navigation to a
  // real article is not stuck on the previous "missing" state.
  useEffect(() => {
    setMissing(false);
  }, [category, topic]);

  if (missing) return <HelpUnavailablePage />;

  return (
    <div className="help-article">
      <MediaImage id={`cover-${topic}`} className="zf-article-cover" />
      <MarkdownHelpPanel
        category={category}
        topic={topic}
        onNotFound={() => setMissing(true)}
      />
    </div>
  );
}
