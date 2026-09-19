# ZylForge Media Governance

## Media Categories

| Category | Description | Examples |
|----------|-------------|----------|
| **REAL_PRODUCT** | Screenshots/video of actual running ZylForge Desktop performing real operations | App screenshots, workflow recordings |
| **ENGINEERING_OUTPUT** | Exports, renders, analyses produced by ZylForge | STEP files, FEA results, CAM output |
| **CONCEPT** | Generated art, mockups, future vision illustrations | Brand illustrations, future vision |

## Directory Structure

```
media/
├── README.md (this file)
├── REAL_PRODUCT/
│   ├── desktop/ (screenshots of running app)
│   ├── workflow/ (short videos of workflows)
│   └── CAPTURE_LOG.md (metadata for each capture)
├── ENGINEERING_OUTPUT/
│   ├── cad/ (STEP/IGES exports, renders)
│   ├── simulation/ (FEA, CFD results)
│   └── manufacturing/ (CAM output, toolpaths)
├── CONCEPT/
│   ├── brand/ (brand illustrations)
│   └── future/ (future vision)
└── GOVERNANCE.md (rules for what goes where)
```

## Governance Rules

1. **REAL_PRODUCT slot on homepage must never be filled with CONCEPT art**
2. **Every REAL_PRODUCT capture must include:** commit hash, app version, platform, date, journey ID
3. **Gallery must visually distinguish all three categories**
4. **REAL_PRODUCT appears first in any gallery listing**
5. **No padding REAL_PRODUCT with ENGINEERING_OUTPUT or CONCEPT**
6. **Captures must be from actual runtime**, not staged/edited to imply functionality that doesn't exist

## Adding Media

1. Place files in the correct category directory
2. Update `CAPTURE_LOG.md` for REAL_PRODUCT items
3. Ensure governance rules are followed
4. When in doubt, check `GOVERNANCE.md`
