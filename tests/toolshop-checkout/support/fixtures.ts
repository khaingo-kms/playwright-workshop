// Test fixture for the SCRUM-102 suite: records API calls that failed at the network level or
// returned a server error, so a failure on the shared environment (ENV-01) can be told apart
// from an application defect without re-running the test.
import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    const problems: string[] = [];
    page.on('requestfailed', (request) => {
      const error = request.failure()?.errorText ?? '';
      // Requests cancelled by a navigation (ERR_ABORTED / NS_BINDING_ABORTED) are not problems.
      if (request.url().includes('/api/') && !/ABORTED/.test(error)) {
        problems.push(`${request.method()} ${new URL(request.url()).pathname} failed: ${request.failure()?.errorText}`);
      }
    });
    page.on('response', (response) => {
      if (response.url().includes('/api/') && response.status() >= 500) {
        problems.push(`${response.request().method()} ${new URL(response.url()).pathname} -> ${response.status()}`);
      }
    });
    await use(page);
    if (problems.length > 0) {
      testInfo.annotations.push({ type: 'environment', description: `API problems: ${problems.join(' | ')}` });
    }
  },
});

export { expect };
