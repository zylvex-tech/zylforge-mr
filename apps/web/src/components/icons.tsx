import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({
  size = 24,
  children,
  ...rest
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ---- Pillars ---- */
export const IconGeometry = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 2.5 21 7v10l-9 4.5L3 17V7z" />
    <path d="M3 7l9 4.5L21 7" />
    <path d="M12 11.5V21.5" />
    <path d="M7.5 4.75 16.5 9.25" opacity="0.6" />
  </Base>
);

export const IconGovernance = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 2.5 4 6v6c0 5 3.5 7.7 8 9.5 4.5-1.8 8-4.5 8-9.5V6z" />
    <path d="m8.75 12 2.25 2.25L15.5 9.5" />
  </Base>
);

export const IconSovereign = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="4" width="18" height="6" rx="1.5" />
    <rect x="3" y="14" width="18" height="6" rx="1.5" />
    <path d="M7 7h.01M7 17h.01" />
    <path d="M15 15.5v-1a2 2 0 0 1 4 0v1" />
    <rect
      x="14"
      y="15.5"
      width="6"
      height="4"
      rx="1"
      fill="currentColor"
      stroke="none"
      opacity="0.18"
    />
  </Base>
);

export const IconPipeline = (p: IconProps) => (
  <Base {...p}>
    <circle cx="5" cy="6" r="2.25" />
    <circle cx="19" cy="18" r="2.25" />
    <path d="M7.25 6H14a4 4 0 0 1 4 4v5.75" />
    <path d="M5 8.25V16a2 2 0 0 0 2 2h3" opacity="0.55" />
  </Base>
);

/* ---- Pipeline steps ---- */
export const IconModel = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3l7 3.5v7L12 17l-7-3.5v-7z" />
    <path d="M5 6.5 12 10l7-3.5M12 10v7" />
  </Base>
);

export const IconAnalyse = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 12h3l2.5 6 3-13 3 9 2-4h3.5" />
  </Base>
);

export const IconDocument = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 2.5h7l5 5v14H6z" />
    <path d="M13 2.5V7.5h5" />
    <path d="M9 12h6M9 15.5h6M9 8.5h2" />
  </Base>
);

export const IconMachine = (p: IconProps) => (
  <Base {...p}>
    <path d="M14.5 5.5a3.5 3.5 0 0 0-4.9 4.3l-6 6 2.3 2.3 6-6a3.5 3.5 0 0 0 4.9-4.3l-2.3 2.3-1.9-1.9z" />
    <path d="M15.5 15.5l4 4" />
  </Base>
);

export const IconRelease = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-1 2.8 1 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8L3.4 15l1-2.8-1-2.8 2.4-1.7.9-2.8 2.9.2z" />
    <path d="m9.5 12 1.9 1.9 3.3-3.6" />
  </Base>
);

/* ---- Governance / AI ---- */
export const IconCpu = (p: IconProps) => (
  <Base {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
    <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1" />
    <path d="M9.5 3.5v2M14.5 3.5v2M9.5 18.5v2M14.5 18.5v2M3.5 9.5h2M3.5 14.5h2M18.5 9.5h2M18.5 14.5h2" />
  </Base>
);

export const IconApprove = (p: IconProps) => (
  <Base {...p}>
    <path d="M9 11.5 11 13.5l4.5-4.75" />
    <path d="M12 2.5 4 6v6c0 5 3.5 7.7 8 9.5 4.5-1.8 8-4.5 8-9.5V6z" />
  </Base>
);

export const IconSeal = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="10" r="6.5" />
    <path d="m9.5 10 1.8 1.8 3.4-3.6" />
    <path d="M8.5 15.5 7 22l5-2.2L17 22l-1.5-6.5" />
  </Base>
);

/* ---- Universities ---- */
export const IconCampus = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3 2.5 8 12 13l9.5-5z" />
    <path d="M6.5 10.5V15c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.5" />
    <path d="M21.5 8v5" />
  </Base>
);

export const IconOffline = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 12.5a9 9 0 0 1 14 0" opacity="0.5" />
    <path d="M8 15.5a5 5 0 0 1 8 0" />
    <path d="M11 18.3a1.4 1.4 0 0 1 2 0" />
    <path d="M4 4l16 16" />
  </Base>
);

export const IconUsers = (p: IconProps) => (
  <Base {...p}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <path d="M16 5.5a3 3 0 0 1 0 5.5" opacity="0.7" />
    <path d="M17 14.2a5.5 5.5 0 0 1 3.5 4.8" opacity="0.7" />
  </Base>
);

export const IconKeys = (p: IconProps) => (
  <Base {...p}>
    <circle cx="7.5" cy="9" r="3.5" />
    <path d="M10 11.5 20 21.5M16.5 18l2-2M14 15.5l2-2" />
  </Base>
);

/* ---- Family ---- */
export const IconForge = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3c1.5 2.5 1 4.2-.2 5.6C10.3 10.3 9 11.8 9 14a3 3 0 0 0 6 0c0-1-.3-1.8-.7-2.6 1.6.8 2.7 2.4 2.7 4.6a5 5 0 0 1-10 0c0-3.2 2.4-4.8 3.4-7C10.9 6.5 11 4.7 12 3z" />
  </Base>
);

export const IconRocket = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3c3 1 6 4.5 6 8.5 0 2-.7 3.7-1.5 4.9H7.5C6.7 15.2 6 13.5 6 11.5 6 7.5 9 4 12 3z" />
    <circle cx="12" cy="9.5" r="1.8" />
    <path d="M7.5 16.4c-1 .8-1.6 2.2-1.5 4.1 1.9.1 3.3-.5 4.1-1.5M16.5 16.4c1 .8 1.6 2.2 1.5 4.1-1.9.1-3.3-.5-4.1-1.5" />
  </Base>
);

export const IconLab = (p: IconProps) => (
  <Base {...p}>
    <path d="M9.5 3v6.2L4.8 18a2 2 0 0 0 1.8 3h10.8a2 2 0 0 0 1.8-3l-4.7-8.8V3" />
    <path d="M8.5 3h7" />
    <path d="M7.5 14h9" opacity="0.6" />
  </Base>
);

/* ---- Utility ---- */
export const IconArrow = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);

export const IconMail = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3.5 6.5 8.5 6 8.5-6" />
  </Base>
);

export const IconPin = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 21s7-5.2 7-11a7 7 0 0 0-14 0c0 5.8 7 11 7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Base>
);

export const IconPhone = (p: IconProps) => (
  <Base {...p}>
    <path d="M6.5 3.5 9 4l1 4-2 1.5a11 11 0 0 0 5 5L14.5 16l4 1 .5 2.5c0 1-.8 1.8-1.8 1.7C9.6 20.5 3.5 14.4 3 6.3 2.9 5.3 3.7 4.5 4.7 4.5z" />
  </Base>
);
