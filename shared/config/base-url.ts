// Hosts this workspace must never run against: shared by other teams, and the suites place orders.
export const FORBIDDEN_HOSTS = ['qa.kms-velox.com', 'staging.kms-velox.com'] as const;

/** Throws when a base URL points at a forbidden shared host. */
export function assertAllowedHost(baseUrl: string): void {
  const host = new URL(baseUrl).hostname;
  if (FORBIDDEN_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    throw new Error(`BASE_URL ${baseUrl} is a shared host this workspace must not run against`);
  }
}
