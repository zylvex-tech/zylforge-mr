/**
 * ZylForge Canonical Route Definitions
 * Defines all 23 Release 1 production routes.
 */

export interface RouteDefinition {
  path: string
  title: string
  description: string
  section: 'main' | 'products' | 'services' | 'learn' | 'developers' | 'trust' | 'company' | 'legal'
}

export const ROUTES: Record<string, RouteDefinition> = {
  home: {
    path: '/',
    title: 'ZylForge — Build software. Engineer the physical world.',
    description: 'ZylForge connects engineering design, software development, manufacturing intelligence and technical learning—supported by evidence at every stage.',
    section: 'main',
  },
  engineering: {
    path: '/products/zylforge-engineering/',
    title: 'ZylForge Engineering — CAD / CAM / FEA Operating System',
    description: 'Parametric solid modeling on real OCCT 8.0.0, sparse CG FEA simulation, and ISO G-code generation in a sovereign, local-first workspace.',
    section: 'products',
  },
  zylcode: {
    path: '/products/zylcode/',
    title: 'ZylCode — AI Engineering Agent for Codebases',
    description: 'From an unfamiliar codebase to tested evidence. Autonomous understanding, planning, execution, inspection, and verification.',
    section: 'products',
  },
  learn: {
    path: '/products/zylforge-learn/',
    title: 'ZylForge Learn — Multi-Platform Engineering Education',
    description: 'Interactive CAD/CAM education across mobile and desktop. 9 modules, 104 knowledge cards, and guided engineering tutorials.',
    section: 'learn',
  },
  learnAndroid: {
    path: '/learn/android/',
    title: 'ZylForge Learn for Android — Jetpack Compose Technical Preview',
    description: 'Native Android engineering learning application with 6 geometry preview operations, offline lesson viewer, and quiz engine.',
    section: 'learn',
  },
  learnIos: {
    path: '/learn/ios/',
    title: 'ZylForge Learn for iOS — Native SwiftUI Development',
    description: 'In development: Native iOS CAD/CAM curriculum application built with SwiftUI, Apple design tokens, and local persistence.',
    section: 'learn',
  },
  services: {
    path: '/services/',
    title: 'ZylForge Engineering Services — Professional Fabrication & Consulting',
    description: 'Human-delivered engineering design, drafting, cut lists, and job pack compilation powered by ZylForge intelligence.',
    section: 'services',
  },
  fabricationJobPack: {
    path: '/services/fabrication-job-pack/',
    title: 'ZylForge 48-Hour Fabrication Job Pack — Ready-to-Manufacture Packages',
    description: 'Professional engineering deliverables in 48 hours: verified 2D drawings, bill of materials, cut lists, material schedule, and sequence notes.',
    section: 'services',
  },
  bomCutList: {
    path: '/services/bom-cut-list/',
    title: 'BOM & Precision Cut List Service — Material Optimization',
    description: 'Turn mechanical models into optimized stock cutting lists, material schedules, and costing worksheets.',
    section: 'services',
  },
  solutions: {
    path: '/solutions/',
    title: 'ZylForge Solutions — Industry & Academic Workflows',
    description: 'Purpose-built engineering solutions for machine shops, aerospace research, hardware startups, and technical universities.',
    section: 'main',
  },
  developers: {
    path: '/developers/',
    title: 'ZylForge Developers — Kernel APIs, IPC & MCP Tooling',
    description: 'Local loopback daemon endpoints, 27 AI tool schemas, 70+ IPC commands, and Model Context Protocol (MCP) server integration.',
    section: 'developers',
  },
  releases: {
    path: '/releases/',
    title: 'ZylForge Releases — Changelog & Cryptographic Verification',
    description: 'Production release notes, build provenance, Ed25519 signature verification, and platform distribution status.',
    section: 'trust',
  },
  roadmap: {
    path: '/roadmap/',
    title: 'ZylForge Strategic Roadmap — From Pre-Alpha to General Availability',
    description: 'Transparent readiness roadmap covering CAD operations, advanced FEA solvers, CAM kinematics, and mobile releases.',
    section: 'trust',
  },
  evidence: {
    path: '/evidence/',
    title: 'ZylForge Evidence — Test Suites, Benchmarks & Physical Validations',
    description: '543 kernel tests, 24 FEA analytical benchmarks, and verifiable data records proving engineering intelligence.',
    section: 'trust',
  },
  trust: {
    path: '/trust/',
    title: 'Trust & Data Sovereignty — Air-Gapped Local-First Architecture',
    description: 'Why sovereign engineering matters: zero telemetry by default, zero cloud IP leakage, and human-approved AI execution.',
    section: 'trust',
  },
  limitations: {
    path: '/limitations/',
    title: 'Known Technical Limitations — Honest Engineering Boundaries',
    description: 'Full disclosure of current system boundaries: linear static FEA only, discrete meshing, IGES export prebuilt constraints, and mobile scopes.',
    section: 'trust',
  },
  company: {
    path: '/company/',
    title: 'Company — Zylvex Technologies Limited',
    description: 'Building software. Engineering the physical world. Pan-African engineering headquarters designing sovereign tools for global industry.',
    section: 'company',
  },
  zylvexTech: {
    path: '/company/zylvex-technologies/',
    title: 'Zylvex Technologies Limited — Corporate Entity & Governance',
    description: 'Corporate registry RC 9864490, governance foundations, and the technology ecosystem connecting AI with physical reality.',
    section: 'company',
  },
  contact: {
    path: '/contact/',
    title: 'Contact ZylForge — Inquiries, Support & Security Routing',
    description: 'Direct communication channels for general inquiries, technical support, security reports, and privacy requests.',
    section: 'main',
  },
  requestQuote: {
    path: '/request-quote/',
    title: 'Request a Quote — 48-Hour Fabrication Job Pack & Services',
    description: 'Submit project requirements, CAD models, or sketches for professional engineering review and fabrication package quotes.',
    section: 'services',
  },
  privacy: {
    path: '/legal/privacy/',
    title: 'Privacy Policy — ZylForge & Zylvex Technologies',
    description: 'Our commitment to data sovereignty: local project files stay on your machine, with zero unauthorized telemetry.',
    section: 'legal',
  },
  terms: {
    path: '/legal/terms/',
    title: 'Terms of Service — ZylForge Platform & Services',
    description: 'Governing terms for software usage, commercial engineering consulting, and fabrication deliverables.',
    section: 'legal',
  },
  eula: {
    path: '/legal/eula/',
    title: 'End User License Agreement (EULA) — ZylForge Software',
    description: 'Desktop and mobile license agreement, local execution rights, and engineering liability disclaimers.',
    section: 'legal',
  },
  notFound: {
    path: '/404/',
    title: '404 — Topological Boundary Not Found | ZylForge',
    description: 'The requested route does not map to a valid topological surface in the ZylForge workspace.',
    section: 'main',
  },
}

export const ALL_PATHS = Object.values(ROUTES).map((r) => r.path)
