import tsconfigPaths from 'vite-tsconfig-paths'
import { configDefaults, defineConfig } from 'vitest/config'
import WebSnapshotSequencer from './scripts/web-snapshot-sequencer.ts'
import { webSnapshotProjects } from './scripts/web-snapshot-projects.ts'
import { ciResultsReporters } from './scripts/ci-results/vitest-reporter.ts'
import { standardDecoratorPlugin, vitestExecArgv } from './vitest.shared.ts'

// Web browser lane: real host entry points, built-client interaction snapshots,
// and replayed keyless e2e scenarios outside the unit/e2e includes. Linux PR CI
// pins DSH_SNAPSHOT=replay and compares committed goldens; record/refresh remain
// explicit local workflows. Real-model cases self-skip without DEEPSEEK_API_KEY.
try {
  // Node >= 21.7 native; throws when the file does not exist.
  process.loadEnvFile(new URL('.env', import.meta.url).pathname)
} catch (_missingEnvFile) {
  // Without a root .env, tests read credentials from the process environment.
}

// Scenarios of features this fork does not ship (see app-boot `outbound-policy.ts`). The files stay so upstream
// merges apply cleanly.
const REMOVED_VENDOR_FEATURES = [
  'apps/web/tests/deepseek-chat-import.e2e.ts',
  'apps/web/tests/deepseek-chat-import-account.e2e.ts',
  'apps/web/tests/feedback-command.e2e.ts',
  'apps/web/tests/feedback-release.e2e.ts',
  'apps/web/tests/message-feedback.e2e.ts',
  'apps/web/tests/message-feedback-protocol.snapshot.ts',
  'apps/web/tests/session-log-upload.e2e.ts',
  'apps/web/tests/web-search-round.e2e.ts',
  'apps/web/tests/bonus-notice.e2e.ts',
]

export default defineConfig({
  // Same resolution note as vitest.config.ts: the tsconfig.base.json paths
  // facade has no include (match-all), so apps/web/tests resolves bare
  // workspace imports to source like every other lane.
  plugins: [
    tsconfigPaths({ projects: ['./tsconfig.base.json'] }),
    standardDecoratorPlugin(),
  ],
  test: {
    ...ciResultsReporters('web'),
    execArgv: vitestExecArgv,
    // Serial, main, and sliced long-file projects; see scripts/web-snapshot-projects.ts.
    projects: webSnapshotProjects([
      'apps/web/tests/**/*.e2e.ts',
      'apps/web/tests/**/*.snapshot.ts',
      'packages/experimental/inspector/tests/client-browser.e2e.ts',
      'packages/client/ui-device-info/tests/built-lib.e2e.ts',
    ], [...configDefaults.exclude, ...REMOVED_VENDOR_FEATURES]),
    // Local and record runs stay serial. CI runs workspace-mutating HMR and
    // dynamic Cordis lifecycle coverage before parallelizing the remaining files.
    testTimeout: 180_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    // `--shard` splits CI's two web snapshot machines by file weight, not file count.
    sequence: { sequencer: WebSnapshotSequencer },
  },
})
