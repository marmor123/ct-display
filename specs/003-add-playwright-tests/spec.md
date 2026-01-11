# Feature Specification: Add Playwright End-to-End Testing

**Feature Branch**: `003-add-playwright-tests`
**Created**: 2026-01-06
**Status**: Draft
**Input**: User description: "Add Playwright to this project. When configuring Playwright make sure tour configuration is compatible to the project."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - E2E Testing Infrastructure (Priority: P1)

Enable developers to run end-to-end tests against the application to verify critical user flows.

**Why this priority**: Essential for ensuring application stability and catching regressions before deployment.

**Independent Test**: Can be tested by running the newly added npm scripts and observing the test runner output.

**Acceptance Scenarios**:

1. **Given** the repository is checked out and dependencies installed
   **When** a developer runs `npm run test:e2e`
   **Then** Playwright installs necessary browsers (if missing script logic allows) or assumes installed, starts the Vite dev server, runs the defined tests, and exits with a success code.

2. **Given** the tests are running
   **When** a test fails
   **Then** an HTML report is generated and can be opened to view details (screenshots/traces).

---

### User Story 2 - Interactive Test Debugging (Priority: P2)

Allow developers to write and debug tests visually using Playwright's UI mode.

**Why this priority**: Improves developer productivity when writing new tests or investigating failures.

**Independent Test**: Run `npm run test:e2e:ui` and interact with the GUI.

**Acceptance Scenarios**:

1. **Given** a developer is working on a new feature
   **When** they run `npm run test:e2e:ui`
   **Then** the Playwright UI opens, allowing specific tests to be run and inspected in real-time.

### Edge Cases

- What happens when port 5173 is already in use? (Playwright should fail or use a different port if configured, but default Vite behavior is try next port. Requirements should specify strict port or dynamic). *Assumption: Playwright `webServer` config will use `reuseExistingServer: true`.*
- What happens if the browser binary is missing? (Playwright throws a clear error instructing to run `npx playwright install`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST include Playwright and necessary browser drivers as development dependencies.
- **FR-002**: System MUST be configured to support TypeScript test files natively.
- **FR-003**: Playwright configuration MUST integrate with the existing Vite development server (using `webServer` config) to ensure the app is running during tests.
- **FR-004**: System MUST include a default "smoke test" that verifies the application loads and displays the main title ("Medical 3D Viewer").
- **FR-005**: System MUST support running tests in all three major engines: Chromium, Firefox, and WebKit.
- **FR-006**: System MUST capture screenshots and traces on test failure for debugging purposes.

### Success Criteria

- **SC-001**: `npm run test:e2e` completes the smoke test in under 30 seconds on a standard dev machine.
- **SC-002**: A developer can clone the repo, run `npm install`, and immediately run `npm run test:e2e` successfully (after standard `npx playwright install`).
- **SC-003**: Test configuration supports headless execution for future CI/CD integration.

### Integration Points

- **Vite Config**: Playwright needs to know the dev server port (default 5173).

### Assumptions

- The application runs on port 5173 by default.
- Users will handle browser binary installation (`npx playwright install`) separately or via a setup script.

## Dependencies

- **Vite**: Used to serve the application during testing.
