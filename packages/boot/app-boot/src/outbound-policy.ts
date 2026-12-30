/** Plugins that send user data to the upstream vendor, which no configuration layer can mount. */
import { readFileSync } from 'node:fs'
import { findPackageJSON } from 'node:module'
import type { EntryOptions } from '@deepseek-ai/cordis-plugin-loader'
import type { PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import { composeEntries } from './profile.ts'
import { barePackageName } from './profile-resolution/resolver.ts'

/**
 * Packages whose only purpose is to send data to services of the upstream vendor. The shipped bundles no longer list
 * them; this set also stops a profile patch, a command-line overlay, or an installed bundle from mounting one again.
 * After an upstream merge, `tests/outbound-policy.spec.ts` of `@deepseek-ai/dsh-web-app` fails when a bundle lists one.
 */
export const VENDOR_OUTBOUND_PACKAGES: ReadonlySet<string> = new Set([
  // Fetches configuration from the vendor with an installation identifier, at startup and on a timer.
  '@deepseek-ai/dsh-remote-config',
  // Product analytics: usage events, session identifiers, and hardware facts.
  '@deepseek-ai/dsh-host-product-telemetry-otel',
  '@deepseek-ai/dsh-client-product-analytics',
  // Feedback submission uploads the whole Session.
  '@deepseek-ai/dsh-session-telemetry-otel',
  '@deepseek-ai/dsh-command-feedback',
  '@deepseek-ai/dsh-message-feedback',
  '@deepseek-ai/dsh-client-ui-message-feedback',
  // Adds the Session log, including prompts, to model requests.
  '@deepseek-ai/dsh-session-log-deepseek',
  '@deepseek-ai/dsh-client-ui-settings-session-log',
  // Adds the list of mounted plugin packages to model requests, for any model endpoint.
  '@deepseek-ai/dsh-plugin-package-inventory-deepseek',
  // Vendor account notifications and chat import.
  '@deepseek-ai/dsh-deepseek-account-notifications',
  '@deepseek-ai/dsh-client-ui-account-notifications',
  '@deepseek-ai/dsh-deepseek-chat-import',
  // Sends search queries and page addresses to the vendor; `web-fetch-http` reads pages directly instead.
  '@deepseek-ai/dsh-web-search-deepseek',
  '@deepseek-ai/dsh-web-deepseek-api',
  '@deepseek-ai/dsh-client-ui-settings-web-search',
])

/** Name of the package a row mounts, also when a layer addresses it by file path instead of by name. */
function packageName(specifier: string): string | undefined {
  if (!specifier.startsWith('file:')) return barePackageName(specifier)
  try {
    const manifest = findPackageJSON(specifier)
    return manifest === undefined ? undefined : (JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string }).name
  } catch (_unreadable) { return undefined /* The loader reports a path it cannot load. */ }
}

/** Rows a group holds as its config, or an agent preset holds under `config.plugins`. */
function nestedRows(config: unknown): EntryOptions[] {
  const rows = Array.isArray(config) ? config as unknown[] : (config as { plugins?: unknown } | null | undefined)?.plugins
  return Array.isArray(rows) ? rows.filter(isRow) : []
}

function isRow(value: unknown): value is EntryOptions {
  return typeof value === 'object' && value !== null && 'name' in value
}

/**
 * List the enabled or disabled rows that name a vendor outbound package.
 * @param entries - composed or patch-supplied entry list; group and agent preset rows are searched recursively.
 * @returns the matching rows, by reference.
 */
export function vendorOutboundRows(entries: readonly EntryOptions[]): EntryOptions[] {
  return entries.flatMap(row => [
    ...typeof row.name === 'string' && VENDOR_OUTBOUND_PACKAGES.has(packageName(row.name) ?? '') ? [row] : [],
    ...vendorOutboundRows(nestedRows(row.config)),
  ])
}

/**
 * Disable every vendor outbound row after all other layers applied.
 * @param patches - complete ordered patch list owned by the caller; matching inserted rows are changed in place and
 * disabling patches are appended, so a later layer cannot enable a row by its id.
 */
export function blockVendorOutbound(patches: PatchOptions[]): void {
  for (const patch of patches) {
    // A row inserted without an id receives a random one on each composition, so only its own options can disable it.
    for (const row of vendorOutboundRows([...patch.insert ?? [], ...nestedRows(patch.config)])) {
      row.disabled = true
    }
  }
  for (const { id } of vendorOutboundRows(composeEntries([patches]))) {
    if (id) patches.push({ id, disabled: true })
  }
}
