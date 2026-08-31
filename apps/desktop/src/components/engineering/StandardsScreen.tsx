import { useState } from "react";

// Standards profiles — structured reference content for the standards an
// engineer actually meets: ISO 2768 general tolerances, ASME Y14.5 GD&T
// basics, ISO 10303 STEP, and representative ASTM/ISO material standards.

type StandardSection = {
  id: string;
  title: string;
  designation: string;
  summary: string;
  body: string;
  table?: { columns: string[]; rows: string[][] };
};

const ISO2768_TABLE: { columns: string[]; rows: string[][] } = {
  columns: ["Nominal range (mm)", "f (fine)", "m (medium)", "c (coarse)", "v (very coarse)"],
  rows: [
    ["0.5 – 3", "±0.05", "±0.1", "±0.2", "—"],
    ["3 – 6", "±0.05", "±0.1", "±0.3", "±0.5"],
    ["6 – 30", "±0.1", "±0.2", "±0.5", "±1.0"],
    ["30 – 120", "±0.15", "±0.3", "±0.8", "±1.5"],
    ["120 – 400", "±0.2", "±0.5", "±1.2", "±2.5"],
    ["400 – 1000", "±0.3", "±0.8", "±2.0", "±4.0"],
  ],
};

const STANDARDS: StandardSection[] = [
  {
    id: "iso-2768",
    title: "General tolerances",
    designation: "ISO 2768-1",
    summary: "General tolerances for linear and angular dimensions without individual tolerance indications.",
    body: "ISO 2768-1 defines four tolerance classes — f (fine), m (medium), c (coarse), v (very coarse) — applied to dimensions that carry no explicit tolerance. Selecting the class on the drawing (e.g. “ISO 2768-m”) communicates allowable deviation for every unmachined or machined feature without annotating each dimension. ISO 2768-2 covers geometrical tolerances for features without individual tolerance indications.",
    table: ISO2768_TABLE,
  },
  {
    id: "asme-y14-5",
    title: "GD&T basics",
    designation: "ASME Y14.5-2018",
    summary: "Geometric Dimensioning and Tolerancing — the language of form, orientation, location, and runout control.",
    body: "ASME Y14.5 defines the feature control frame (e.g. ⌀0.5Ⓜ | A | B | C), datum reference frames, and the tolerance zones for straightness, flatness, circularity, cylindricity, perpendicularity, parallelism, angularity, position, concentricity, symmetry, circular runout, and total runout. Position tolerance describes a cylindrical tolerance zone around true position; the Ⓜ modifier invokes maximum material condition (bonus tolerance when the feature departs from MMC).",
  },
  {
    id: "iso-10303-step",
    title: "STEP exchange",
    designation: "ISO 10303 (STEP)",
    summary: "Standard for the Exchange of Product Model Data — AP203/AP214 solid-model exchange.",
    body: "STEP (ISO 10303) is the exchange standard for CAD geometry. AP203 Configuration controlled 3D design and AP214 Core data for automotive mechanical design carry boundary-representation (B-rep) solids. A .step file is a clear-text ISO 10303-21 part-21 exchange structure. ZylForge parses STEP files in an isolated process and measures volume, area, bounds, and topology with OCCT.",
  },
  {
    id: "astm-steels",
    title: "Structural & alloy steels",
    designation: "ASTM A36 / A108 / A29",
    summary: "Common structural and carbon/alloy steel specifications.",
    body: "A36 (structural shapes/plates, ~250 MPa yield), A108 (cold-finished 1018 bars), and A29 (hot-rolled 1045/4140 bars) define the common mild, carbon, and alloy steels used in machine design. The Material Library cites these designations per material.",
  },
  {
    id: "astm-aluminum",
    title: "Wrought aluminum",
    designation: "ASTM B221 / B211 / B209",
    summary: "Temper designations for 6061, 7075, and 5052 wrought products.",
    body: "Wrought aluminum is specified by alloy (6xxx = Mg-Si, 7xxx = Zn, 5xxx = Mg) and temper (T6 = solution heat-treated and artificially aged, H32 = strain-hardened and stabilized). 6061-T6 (~276 MPa yield), 7075-T6 (~503 MPa yield), and 5052-H32 (~193 MPa yield) cover the structural and machinable grades in the Material Library.",
  },
  {
    id: "iso-tolerance-fit",
    title: "Tolerances & fits",
    designation: "ISO 286",
    summary: "Limits and fits for holes and shafts — the IT grade system.",
    body: "ISO 286 defines 18 IT grades (IT01…IT18) of tolerance magnitude and fundamental deviation letters (H7 hole, h6 shaft, etc.). A clearance/interference fit is expressed as a hole/shaft combination, e.g. H7/g6 for a close sliding fit or H7/p6 for a press fit. Grade selection depends on function: IT6–IT8 for precision fits, IT11–IT13 for general machining.",
  },
];

function StandardsScreen() {
  const [openId, setOpenId] = useState<string | null>(STANDARDS[0]?.id ?? null);

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">📏</span>
          <div>
            <h1 className="screen-title">Standards Profile</h1>
            <p className="screen-domain">ISO · ASME · ASTM reference content</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {STANDARDS.length} profiles · local reference
        </span>
      </header>

      <p className="screen-intro">
        Structured reference material for the standards engineers work with daily. These are
        reference summaries, not substitutes for the published standards.
      </p>

      <div className="standards-list">
        {STANDARDS.map((standard) => {
          const open = openId === standard.id;
          return (
            <div key={standard.id} className={`standard-card${open ? " open" : ""}`}>
              <button
                type="button"
                className="standard-card-head"
                onClick={() => setOpenId(open ? null : standard.id)}
                aria-expanded={open}
              >
                <span>
                  <h3 className="standard-card-title">{standard.title}</h3>
                  <span className="standard-card-designation">{standard.designation}</span>
                </span>
              </button>
              {open && (
                <div className="standard-body">
                  <p>{standard.summary}</p>
                  <p>{standard.body}</p>
                  {standard.table && (
                    <table className="standard-table">
                      <thead>
                        <tr>{standard.table.columns.map((column) => <th key={column}>{column}</th>)}</tr>
                      </thead>
                      <tbody>
                        {standard.table.rows.map((row, index) => (
                          <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default StandardsScreen;
