import type { ReactNode } from "react";
function PendingCapture({
  platform,
  children,
}: {
  platform: string;
  children: ReactNode;
}) {
  return (
    <figure className="capture-placeholder">
      <div
        className="device-outline"
        role="img"
        aria-label={
          platform +
          " runtime capture pending; no app screenshot is represented"
        }
      >
        <span>{platform}</span>
        <strong>
          Runtime capture
          <br />
          pending
        </strong>
        <span>Preview frame</span>
      </div>
      <figcaption>{children}</figcaption>
    </figure>
  );
}
/**
 * Editorial concept imagery published after a content review of each image.
 *
 * Every entry is registered in `src/content/media-manifest.ts` with its source
 * file, the claim it supports and the genuine evidence that must replace it.
 * The caption is deliberately explicit: a generated scene may set the context
 * of a page, but it can never stand in for a product capture or a delivered
 * result.
 */
const conceptByPath: Record<
  string,
  {
    src: string;
    alt: string;
    caption: string;
    w?: number;
    h?: number;
    kind?: string;
    identity?: boolean;
    identityLabel?: string;
    /**
     * The ground the supplied artwork is drawn on. The white-ground marks
     * (Zylvex, ZylCode) are only clean over a light surface; the dark-ground
     * ZylForge artwork is only clean over a dark one. See
     * scripts/derive-brand-logos.py for the measurement behind this.
     */
    ground?: "light" | "dark";
    /** A square mark rather than a wide lockup: keep the panel narrow. */
    compact?: boolean;
  }
> = {
  "/products/": {
    src: "/media/hero/engineering-team-robotics.webp",
    alt: "Illustration of a group examining a tracked robot on a terrace at sunset",
    caption:
      "Generated editorial scene introducing the product family. It does not depict a released ZylForge product.",
  },
  "/products/zylforge-engineering/cad/": {
    src: "/media/engineering/lattice-structure-study.webp",
    alt: "Illustration of a machined lattice structure with a cyan interior glow",
    caption:
      "Generated editorial artwork standing in for the geometry sequence. It is not a ZylForge modelling capture, file export or validated model.",
  },
  "/products/zylforge-engineering/cam/": {
    src: "/media/engineering/robotic-welding-cell.webp",
    alt: "Illustration of two robotic arms welding a steel chassis with sparks",
    caption:
      "Generated editorial scene of a generic industrial process. It is not a ZylForge toolpath, post-processed output or machine verification.",
  },
  "/products/zylforge-engineering/drawings/": {
    src: "/media/engineering/part-lifecycle-stages.webp",
    alt: "Three-panel illustration of a metal block, a partly machined block and a finished component",
    caption:
      "Generated editorial triptych. It does not show a ZylForge drawing, revision register, BOM or cut list.",
    // Cropped source: wider than the other derivatives, so state its real size.
    w: 1600,
    h: 814,
  },
  "/products/zylforge-learn/": {
    src: "/media/generated/learn-workshop-editorial-v2.webp",
    alt: "Editorial concept of two learners measuring a metal fixture at a workshop bench",
    caption: "Concept illustration",
  },
  "/products/zylforge-engineering/": {
    src: "/media/brand/zylforge-lockup.webp",
    alt: "ZylForge logo: a blue and orange ZF chevron above the ZylForge wordmark",
    caption: "",
    w: 560,
    h: 466,
    identity: true,
    identityLabel: "ZylForge logo",
    ground: "dark",
  },
  "/products/zylcode/": {
    src: "/media/brand/zylcode-lockup.webp",
    alt: "ZylCode logo: a circuit-etched C monogram above the ZylCode wordmark",
    caption: "",
    w: 560,
    h: 506,
    identity: true,
    identityLabel: "ZylCode logo",
    ground: "light",
  },
  // The three ZylCode directions carry the product's compact mark so the
  // cluster reads as one product. The mark is saturated artwork keyed off a
  // white ground, so it needs no panel of its own.
  "/products/zylcode/workflow/": {
    src: "/media/brand/zylcode-mark.png",
    alt: "ZylCode compact mark: a circuit-etched C monogram",
    caption: "",
    w: 256,
    h: 256,
    identity: true,
    identityLabel: "ZylCode mark",
    compact: true,
  },
  "/products/zylcode/repository-intelligence/": {
    src: "/media/brand/zylcode-mark.png",
    alt: "ZylCode compact mark: a circuit-etched C monogram",
    caption: "",
    w: 256,
    h: 256,
    identity: true,
    identityLabel: "ZylCode mark",
    compact: true,
  },
  "/products/zylcode/agents/": {
    src: "/media/brand/zylcode-mark.png",
    alt: "ZylCode compact mark: a circuit-etched C monogram",
    caption: "",
    w: 256,
    h: 256,
    identity: true,
    identityLabel: "ZylCode mark",
    compact: true,
  },
  "/company/zylvex-technologies/": {
    src: "/media/brand/zylvex-lockup.webp",
    alt: "Zylvex logo: a circular Z monogram above the Zylvex wordmark",
    caption: "",
    w: 560,
    h: 535,
    identity: true,
    identityLabel: "Zylvex Technologies Limited logo",
    ground: "light",
  },
  "/learn/institutions/": {
    src: "/media/learn/students-ar-workshop.webp",
    alt: "Illustration of students examining a machine while wearing AR visors",
    caption:
      "Generated editorial scene. No institution, pilot or deployment is represented.",
  },
  "/solutions/universities/": {
    src: "/media/learn/students-ar-workshop.webp",
    alt: "Illustration of students examining a machine while wearing AR visors",
    caption:
      "Generated editorial scene. It does not document a real teaching deployment or learning outcome.",
  },
  "/solutions/students/": {
    src: "/media/learn/students-ar-workshop.webp",
    alt: "Illustration of students examining a machine while wearing AR visors",
    caption:
      "Generated editorial scene. The published lessons are text and diagram based; no app screen is depicted.",
  },
  "/solutions/engineers/": {
    src: "/media/hero/engineering-pair-review.webp",
    alt: "Illustration of two engineers reviewing a structure overlaid with a wireframe",
    caption:
      "Generated editorial artwork. The overlay is decorative and is not a ZylForge analysis or verified result.",
  },
  "/solutions/manufacturers/": {
    src: "/media/services/cleanroom-assembly.webp",
    alt: "Illustration of technicians in protective clothing assembling a large instrument in a cleanroom",
    caption:
      "Generated editorial scene of a generic precision-assembly environment. It is not a ZylForge project or customer handoff.",
  },
  "/solutions/workshops/": {
    src: "/media/services/cnc-machining-coolant.webp",
    alt: "Illustration of a milling cutter cutting a bladed component under coolant",
    caption:
      "Generated editorial scene. It is not a delivered job pack, approved drawing or fabrication record.",
  },
  "/services/bom-cut-list/": {
    src: "/media/services/cnc-machining-coolant.webp",
    alt: "Illustration of a milling cutter cutting a bladed component under coolant",
    caption:
      "Generated editorial scene. No approved quantities, stock allowances or procurement document is represented.",
  },
  "/services/fabrication-planning/": {
    src: "/media/services/institute-campus-prototyping.webp",
    alt: "Illustration of people working on a drone and robotic equipment on a campus at sunset",
    caption:
      "Generated editorial scene. It does not represent a planned sequence, tooling decision or inspection record.",
  },
  "/aeri/programmes/": {
    src: "/media/services/institute-campus-prototyping.webp",
    alt: "Illustration of people working on a drone and robotic equipment on a campus at sunset",
    caption:
      "Generated editorial scene. It is not a record of an AERI programme, its location, its format or its participants.",
  },
  "/aeri/partners/": {
    src: "/media/services/institute-campus-prototyping.webp",
    alt: "Illustration of people working on a drone and robotic equipment on a campus at sunset",
    caption:
      "Generated editorial scene. No partner, institution or government body is depicted or implied.",
  },
  "/company/": {
    src: "/media/hero/engineering-laboratory-sunset.webp",
    alt: "Illustration of an engineer standing before a glazed laboratory wall at sunset",
    caption:
      "Generated editorial artwork. It is not a photograph of a ZylForge or Zylvex workplace, or of a real team member.",
  },
};
export function PageMedia({ path }: { path: string }) {
  const concept = conceptByPath[path];
  if (concept?.identity)
    return (
      <>
        <div
          className={[
            "product-logo",
            concept.ground ? `identity-on-${concept.ground}` : "",
            concept.compact ? "identity-compact" : "",
            path === "/company/zylvex-technologies/" ? "company-logo" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={concept.identityLabel || concept.alt}
        >
          <img
            src={concept.src}
            alt={concept.identityLabel || concept.alt}
            width={concept.w ?? 1162}
            height={concept.h ?? 408}
          />
        </div>
        {path === "/products/zylcode/" && (
          <figure className="page-concept">
            <img
              src="/media/generated/zylcode-workspace-editorial-v2.webp"
              alt="Editorial concept of a dark software engineering workspace with a dependency map and verification panels"
              width="1672"
              height="941"
              loading="lazy"
            />
            <figcaption>Concept illustration</figcaption>
          </figure>
        )}
      </>
    );
  if (concept)
    return (
      <figure className="page-concept">
        <img
          src={concept.src}
          alt={concept.alt}
          width={concept.w ?? 1600}
          height={concept.h ?? 894}
          loading="lazy"
        />
        <figcaption>
          <span className="media-kind">
            {concept.kind || "Concept illustration"}
          </span>
          Concept illustration
        </figcaption>
      </figure>
    );
  if (path === "/services/fabrication-job-pack/")
    return (
      <figure className="page-concept">
        <img
          src="/media/generated/job-pack-hero-editorial-v2.webp"
          alt="Concept illustration of a steel bracket, caliper and fabrication drawings on a workshop table"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>Concept illustration</figcaption>
      </figure>
    );
  if (path === "/aeri/")
    return (
      <figure className="page-concept">
        <img
          src="/media/editorial/aeri-workbench-concept.png"
          alt="Concept scene of an unoccupied engineering learning workbench with tools and a small assembly"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>Concept illustration</figcaption>
      </figure>
    );
  if (
    path === "/products/zylforge-engineering/" ||
    path === "/products/zylforge-engineering/cad/"
  )
    return (
      <figure className="page-concept">
        <img
          src="/media/generated/engineering-workspace-editorial-v2.webp"
          alt="Editorial concept of a machined bracket with a cyan geometry overlay in an engineering workspace"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>Concept illustration</figcaption>
      </figure>
    );
  // `/trust/` and `/evidence/` used to render bespoke blocks here. Both now
  // carry a `PageFigure` instead, which is the systematic mechanism and gives
  // each page a figure specific to its own content. Leaving the old branches in
  // put two diagrams saying the same thing on one page.
  if (path === "/learn/android/" || path === "/learn/ios/")
    return (
      <PendingCapture platform={path.includes("android") ? "Android" : "iOS"}>
        Device screens will be added when a public release is available. This
        illustration is not an application screen or store listing.
      </PendingCapture>
    );
  return null;
}
