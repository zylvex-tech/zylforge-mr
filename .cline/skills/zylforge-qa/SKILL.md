# ZylForge QA Skill

**Purpose:** Implement and maintain ZylForge quality assurance processes, testing strategies, and quality gates.

## QA Principles

**Quality-First:**
- Never claim success without testing
- Test at all levels (unit, integration, E2E)
- Automate testing where possible
- Continuous quality monitoring

**Evidence-Driven:**
- Verify all claims through testing
- Document test results
- Provide evidence for quality assessments
- Distinguish VERIFIED from INFERRED

## Testing Strategy

**Rust Testing:**
- Unit tests for kernel modules
- Integration tests for STEP parsing
- Property-based tests for geometry calculations
- Current: 20/20 tests passing

**Frontend Testing:**
- Unit tests for components (Vitest)
- Component tests (React Testing Library)
- E2E tests (Playwright)
- Visual regression tests (Playwright + Percy)
- Current: No frontend tests

**Accessibility Testing:**
- Automated accessibility tests (axe-core)
- Manual accessibility reviews
- Screen reader testing
- Keyboard navigation testing
- Current: Partial (manual ARIA attributes only)

**Performance Testing:**
- Load tests
- Performance benchmarks
- Memory leak detection
- Bundle size optimization
- Current: No performance tests

## Quality Gates

**Code Quality:**
- Linting (ESLint, Rust clippy)
- Type checking (TypeScript, Rust)
- Code formatting (Prettier, rustfmt)
- Static analysis

**Test Coverage:**
- Rust: 80%+ code coverage
- Frontend: 90%+ code coverage
- Critical paths: 100% coverage

**Accessibility:**
- WCAG 2.1 AA compliance
- Screen reader support
- Keyboard navigation
- High contrast support

**Performance:**
- Bundle size targets
- Load time targets
- Memory usage targets
- Frame rate targets (for 3D viewport)

## QA Processes

**Pre-Commit:**
- Run linters
- Run type checkers
- Run unit tests
- Format code

**Pre-Merge:**
- Run full test suite
- Run accessibility tests
- Run performance tests
- Code review

**Pre-Release:**
- Full regression testing
- E2E testing
- Visual regression testing
- Security scanning
- Performance benchmarking

## Quality Metrics

**Test Coverage:**
- Rust: 80%+
- Frontend: 90%+
- Critical paths: 100%

**Accessibility:**
- WCAG 2.1 AA: 100%
- Keyboard navigation: 100%
- Screen reader support: 100%

**Performance:**
- Bundle size: < 5MB
- Load time: < 3s
- Memory usage: < 500MB
- Frame rate: > 30fps (3D viewport)

## Usage

This skill should be invoked for:
- Test strategy development
- Test implementation
- Quality gate enforcement
- Accessibility testing
- Performance testing
- Quality metrics tracking

## Dependencies

- zylforge-core (for evidence-driven development)
- Testing frameworks (Vitest, Playwright, axe-core)
- CI/CD system (future implementation)

## Examples

**Test Implementation:**
1. Write unit test
2. Run test to verify
3. Document test results
4. Add to test suite
5. Monitor coverage

**Quality Gate Enforcement:**
1. Define quality criteria
2. Implement quality checks
3. Enforce gates in CI/CD
4. Monitor quality metrics
5. Address quality issues
