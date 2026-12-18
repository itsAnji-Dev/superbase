// An explicit release-only check. Normal pushes and pull requests stay offline.
// The relay-test trailer contains only the throwaway QA player's public ID.
// No private room codes, account information or tokens are shared with CI.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { probe } from './remote.mjs'

const env = process.env
if (
  env.GITHUB_EVENT_NAME === 'push' &&
  env.GITHUB_REF === 'refs/heads/lifehub-v2' &&
  env.GITHUB_RUN_ATTEMPT === '1' &&
  env.GITHUB_EVENT_PATH
) {
  const push = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'))
  const peer = push.head_commit?.message?.match(
    /^Relay-test: ([0-9A-F]{10})$/m,
  )?.[1]
  if (
    peer &&
    Math.abs(Date.now() - Date.parse(push.head_commit.timestamp)) < 420000
  ) {
    test(
      'release smoke check against temporary external QA host',
      { timeout: 100000 },
      async () => probe(peer, 90000),
    )
  }
}
