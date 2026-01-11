# Quickstart: Running E2E Tests

## Prerequisites

Ensure all dependencies are installed:

```bash
npm install
npx playwright install
```

## Running Tests

### Headless Mode (CLI)

Run all E2E tests in headless mode (perfect for quick checks or CI):

```bash
npm run test:e2e
```

### UI Mode (Interactive)

Launch the interactive test runner to debug, watch, and explore tests:

```bash
npm run test:e2e:ui
```

### Report Viewing

If a test fails, or to view the last run's report:

```bash
npm run test:e2e:report
```

## Writing Tests

Tests are located in the `e2e/` directory.

Example `e2e/basic.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Medical 3D Viewer/);
});
```
