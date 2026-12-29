/** Spell checking that never contacts Chromium's dictionary server. */
import type { App } from 'electron'

/**
 * Stop every browser session from downloading spell-check dictionaries.
 *
 * On Windows and Linux Chromium starts the download as soon as a session exists, before the ready
 * handler can reach it, and `setSpellCheckerEnabled(false)` alone does not cancel it. Clearing the
 * languages while the session is being created does. macOS uses the system spell checker instead.
 * @param app - application whose sessions are configured; call before it is ready.
 * @param platform - operating system the application runs on.
 */
export function disableDictionaryDownloads(app: Pick<App, 'on'>, platform: NodeJS.Platform = process.platform): void {
  if (platform === 'darwin') return
  app.on('session-created', (session) => {
    session.setSpellCheckerLanguages([])
    session.setSpellCheckerEnabled(false)
  })
}
