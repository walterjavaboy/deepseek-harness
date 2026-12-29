/** No configuration layer can mount a plugin that sends user data to the upstream vendor. */
import { describe, expect, it } from 'vitest'
import type { PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import { blockVendorOutbound, composeEntries, vendorOutboundRows, VENDOR_OUTBOUND_PACKAGES } from '@deepseek-ai/dsh-app-boot'

const SESSION_LOG = '@deepseek-ai/dsh-session-log-deepseek'

function compose(patches: PatchOptions[]) {
  blockVendorOutbound(patches)
  return composeEntries([patches])
}

describe('blockVendorOutbound', () => {
  it.each([...VENDOR_OUTBOUND_PACKAGES])('disables %s mounted by a user layer', (name) => {
    expect(compose([{ insert: [{ id: 'again', name }] }])).toEqual([{ id: 'again', name, disabled: true }])
  })

  it('wins over a later layer that enables the row by id', () => {
    const [row] = compose([{ insert: [{ id: 'log', name: SESSION_LOG }] }, { id: 'log', disabled: false, config: { enabled: true } }])
    expect(row).toMatchObject({ id: 'log', disabled: true })
  })

  it('covers rows without an id, package subpaths, and rows inside groups', () => {
    const rows = vendorOutboundRows(compose([
      { insert: [{ name: `${SESSION_LOG}/entry` }, { id: 'group', name: '@deepseek-ai/cordis-plugin-group', group: true, config: [{ id: 'nested', name: SESSION_LOG }] }] },
      { id: 'group', insert: [{ name: SESSION_LOG }] },
      { id: 'nested', disabled: null },
    ] as PatchOptions[]))
    expect(rows).toHaveLength(3)
    expect(rows.every(row => row.disabled === true)).toBe(true)
  })

  it('leaves other rows unchanged', () => {
    const patches: PatchOptions[] = [{ insert: [{ id: 'export', name: '@deepseek-ai/dsh-session-log-export', config: { a: 1 } }] }]
    expect(compose(patches)).toEqual([{ id: 'export', name: '@deepseek-ai/dsh-session-log-export', config: { a: 1 } }])
  })
})
