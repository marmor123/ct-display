# Tasks: Feature 003 - Add Playwright End-to-End Testing

**Status**: In Progress
**Branch**: `003-add-playwright-tests`

## Phase 1: Setup

- [x] T001 Install Playwright dependencies (`@playwright/test`) and browser binaries [package.json]

## Phase 2: Foundational (Blocking)

- [x] T002 Create `playwright.config.ts` with Vite integration and TypeScript support [playwright.config.ts]
- [x] T003 Update `package.json` with Playwright scripts (`test:e2e`, `test:e2e:ui`, `test:e2e:report`) [package.json]
- [x] T004 Update `.gitignore` to exclude `playwright-report` and `test-results` [.gitignore]

## Phase 3: User Story 1 - E2E Testing Infrastructure

**Goal**: Enable running E2E tests against the local Vite server.
**Independent Test**: Run `npm run test:e2e` and verify the smoke test passes.

- [x] T005 [US1] Create `e2e` directory and layout [e2e/]
- [x] T006 [US1] Create `e2e/smoke.spec.ts` verifying application title and mount [e2e/smoke.spec.ts]

## Phase 4: User Story 2 - Interactive Test Debugging

**Goal**: Enable visual debugging and trace analysis.
**Independent Test**: Run `npm run test:e2e:ui` and inspect traces.

- [x] T007 [US2] Configure `use` block in `playwright.config.ts` for traces, screenshots, and video on failure [playwright.config.ts]
- [x] T008 [US2] Create `e2e/interaction.spec.ts` testing basic interaction (e.g., drag-and-drop zone visibility) [e2e/interaction.spec.ts]

## Phase 5: Polish & Cross-Cutting

- [x] T009 Verify CI configuration details (headless by default, `reuseExistingServer`) [playwright.config.ts]

## Dependencies

- Phase 2 blocks Phase 3 and 4.
- US1 provides the basic runner checks.
- US2 enhances the runner for developer experience.

## Parallel Execution Examples

- **Developer A**: Works on T002/T003 (Config).
- **Developer B**: Writes T006/T008 tests (once config is settled or using mock config).

## Implementation Strategy

1.  **Install & Config**: Get the runner installed and recognizing config.
2.  **Scripts**: exposE commands to ID.
3.  **Smoke Test**: Prove Vite integration works.
4.  **Debug Features**: Enable traces and screenshots.
