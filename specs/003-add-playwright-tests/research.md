# Research: Playwright Integration with Vite & TypeScript

**Date**: 2026-01-06
**Feature**: 003-add-playwright-tests

## 1. Integration Strategy

### Decision: Native Playwright + Vite Configuration
Use the standard Playwright test runner with native TypeScript support, integrating directly with Vite's development server.

### Rationale
- **TypeScript Support**: Playwright supports TypeScript out of the box (`.ts` test files), requiring no extra compilation step for tests.
- **Vite Integration**: Playwright's `webServer` config allows it to spin up the Vite dev server (`npm run dev`) before running tests, ensuring interaction with the latest code.
- **Performance**: Vite's HMR and fast startup combined with Playwright's parallel execution provides a quick feedback loop.

### Alternatives Considered
- **Cypress**: Slower execution, historically harder to integrate with modern Vite setups compared to Playwright's first-class support.
- **Vitest Browser Mode**: Still experimental/evolving. Playwright is the industry standard for robust E2E.

## 2. Directory Structure

### Decision: Root-level `e2e` directory
Place end-to-end tests in a dedicated `e2e` folder at the project root, keeping them separate from unit tests (`src/test` or `src/**/*.test.tsx`).

```text
ct-display/
├── e2e/
│   ├── example.spec.ts
│   └── setup/
├── playwright.config.ts
├── package.json
└── ...
```

### Rationale
- **Separation of Concerns**: clearly distinguishes "black box" full-stack tests from "white box" unit/integration tests.
- **Configuration Clarity**: `playwright.config.ts` naturally resides at the root and defaults to looking for tests in root directories or specific folders.

## 3. Configuration Details

### Best Practices
- **Port**: Match Vite's default (5173).
- **WebServer**: Use `command: 'npm run dev'`, `port: 5173`, `reuseExistingServer: !process.env.CI`.
- **Browsers**: Configure `projects` for Chromium, Firefox, WebKit.
- **Reports**: Use `html` reporter for detailed debugging.
