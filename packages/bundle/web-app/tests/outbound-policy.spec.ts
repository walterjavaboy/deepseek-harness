/** No shipped bundle or application lists a plugin that sends user data to the upstream vendor. */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import { loadOverlayPatches, vendorOutboundRows, VENDOR_OUTBOUND_PACKAGES } from '@deepseek-ai/dsh-app-boot'

const ROOT = fileURLToPath(new URL('../../../..', import.meta.url))
const SHIPPED = ['packages/bundle/*', 'apps/desktop-host', 'apps/desktop', 'apps/cli']
const files = (name: string) => globSync(SHIPPED.map(dir => `${dir}/${name}`), { cwd: ROOT }).sort()

type Manifest = Partial<Record<'dependencies' | 'peerDependencies', Record<string, string>>>

describe('shipped composition', () => {
  it.each(files('*.patch.yml'))('%s mounts no vendor outbound plugin', (file) => {
    const patches: PatchOptions[] = loadOverlayPatches('outbound', join(ROOT, file))
    expect(vendorOutboundRows(patches.flatMap(patch => patch.insert ?? [])).map(row => row.name)).toEqual([])
  })

  it.each(files('package.json'))('%s installs no vendor outbound plugin', (file) => {
    const manifest = JSON.parse(readFileSync(join(ROOT, file), 'utf8')) as Manifest
    const installed = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })
    expect(installed.filter(name => VENDOR_OUTBOUND_PACKAGES.has(name))).toEqual([])
  })
})
