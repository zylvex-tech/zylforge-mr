# SDK

This document covers the ZylForge SDK: TypeScript/JavaScript interface for
programmatic access.

## Overview

The ZylForge SDK provides a high-level TypeScript/JavaScript interface for
interacting with ZylForge programmatically.

## Installation

```bash
npm install @zylforge/sdk
```

## Basic Usage

```typescript
import { ZylForgeClient } from "@zylforge/sdk";

const client = new ZylForgeClient();

// Create a box
await client.createBox({ width: 100, height: 50, depth: 25 });

// Validate
const report = await client.validate({ watertight: true, volume_min: 1000 });
console.log(report);

// Export
await client.exportStep("output.stp");
```

## API Reference

### Geometry Operations

```typescript
// Create a box
await client.createBox({ width, height, depth });

// Create a cylinder
await client.createCylinder({ radius, height });

// Extrude a profile
await client.extrudeProfile({ profile, direction, distance });

// Boolean subtract
await client.booleanSubtract({ toolFeature });

// Boolean union
await client.booleanUnion({ toolFeature });

// Fillet edges
await client.filletEdges({ radius, edges });

// Chamfer edges
await client.chamferEdges({ distance, edges });

// Translate
await client.translate({ dx, dy, dz });

// Loft
await client.loft({ sections });

// Sweep
await client.sweep({ profile, spine });

// Revolve
await client.revolve({ profile, axisOrigin, axisDirection, angleRad });
```

### Validation

```typescript
// Validate with constraints
const report = await client.validate({
  watertight: true,
  volume_min: 1000,
  volume_max: 200000,
});

// Get engineering facts
const facts = await client.getEngineeringFacts();

// Get topology digest
const digest = await client.getTopologyDigest();
```

### Export

```typescript
// Export STEP
await client.exportStep("output.stp");

// Export STL
await client.exportStl("output.stl", { quality: "fine" });

// Create release certificate
await client.createReleaseCertificate("output.stp", {
  partNumber: "BRACKET-001",
  revision: "A",
  author: "Jane Doe",
  approver: "John Smith",
});
```

### Import

```typescript
// Import STEP
await client.importStep("input.stp");
```

## Error Handling

```typescript
try {
  await client.createBox({ width: 100, height: 50, depth: 25 });
} catch (error) {
  console.error(`Operation failed: ${error.message}`);
}
```

## TypeScript Types

The SDK exports all types:

```typescript
import type {
  ModellingOperation,
  ValidationReport,
  EngineeringFacts,
  ReleaseMetadata,
} from "@zylforge/sdk";
```

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [Frontend APIs](/help/api/frontend-apis)
- [Automation APIs](/help/api/automation-apis)

## Media Placeholders

- `sdk-installation.png` — SDK installation
- `sdk-usage.png` — SDK usage examples
- `sdk-types.png` — TypeScript types
