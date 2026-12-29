import { EventEmitter } from 'node:events'
import type { App } from 'electron'
import { describe, expect, it, vi } from 'vitest'
import { disableDictionaryDownloads } from '../src/spell-check.ts'

function createSession(platform: NodeJS.Platform) {
  const app = new EventEmitter()
  disableDictionaryDownloads(app as unknown as App, platform)
  const session = { setSpellCheckerLanguages: vi.fn(), setSpellCheckerEnabled: vi.fn() }
  app.emit('session-created', session)
  return session
}

describe('disableDictionaryDownloads', () => {
  it.each(['win32', 'linux'] as const)('leaves no language to download for a new session on %s', (platform) => {
    const session = createSession(platform)
    expect(session.setSpellCheckerLanguages).toHaveBeenCalledWith([])
    expect(session.setSpellCheckerEnabled).toHaveBeenCalledWith(false)
  })

  it('keeps the system spell checker on macOS', () => {
    const session = createSession('darwin')
    expect(session.setSpellCheckerLanguages).not.toHaveBeenCalled()
    expect(session.setSpellCheckerEnabled).not.toHaveBeenCalled()
  })
})
