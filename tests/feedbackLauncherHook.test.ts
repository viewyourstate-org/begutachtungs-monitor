/**
 * The hook that keeps a session from starting the reading of „Feedback zum
 * Monitor" (`.claude/hooks/no-feedback-launcher.sh`, 04.12.2026): what it
 * blocks, and that reading, grepping and committing the files stay
 * allowed. Runs the script itself, as Claude Code does, with the tool
 * call on stdin.
 */
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

const HOOK = '.claude/hooks/no-feedback-launcher.sh'

function verdict(command: string): number | null {
  const r = spawnSync('bash', [HOOK], { input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }), encoding: 'utf8' })
  return r.status
}

describe('no-feedback-launcher', () => {
  it.each([
    'open "scripts/feedback/Feedback lesen.app"',
    'open scripts/feedback/Feedback\\ lesen.command',
    '/usr/bin/open -a Terminal "/x/scripts/feedback/Feedback lesen.command"',
    'cd scripts/feedback && open "Feedback lesen.app"',
    'git status; open "scripts/feedback/Feedback lesen.app"',
    '"scripts/feedback/Feedback lesen.command"',
    './scripts/feedback/Feedback\\ lesen.command',
    'zsh "scripts/feedback/Feedback lesen.command"',
    'exec bash -x \'scripts/feedback/Feedback lesen.command\'',
    '"scripts/feedback/Feedback lesen.app/Contents/MacOS/feedback-lesen"',
    'if true; then "scripts/feedback/Feedback lesen.command"; fi',
    'osascript -e \'tell app "Terminal" to do script "/x/Feedback lesen.command"\'',
    'bash -c \'open "scripts/feedback/Feedback lesen.app"\'',
    'sh -c "open scripts/feedback/Feedback\\ lesen.app"',
    'zsh -lc \'"scripts/feedback/Feedback lesen.command"\'',
    'cd "scripts/feedback/Feedback lesen.app/Contents/MacOS" && ./feedback-lesen',
    'open scripts/feedback/Feedback*.app',
    'open scripts/feedback/*.command',
    'open -b org.viewyourstate.feedback-lesen',
  ])('blocks %s', (command) => {
    expect(verdict(command)).toBe(2)
  })

  it.each([
    'git add "scripts/feedback/Feedback lesen.app"',
    'git commit -m "Feedback lesen opens in the Dock" -- "scripts/feedback/Feedback lesen.command"',
    'git grep -n "Feedback lesen"',
    'cat "scripts/feedback/Feedback lesen.command"',
    'sed -n 1,20p scripts/feedback/Feedback\\ lesen.command',
    'ls "scripts/feedback/Feedback lesen.app/Contents/MacOS/"',
    'plutil -lint "scripts/feedback/Feedback lesen.app/Contents/Info.plist"',
    'cat "scripts/feedback/Feedback lesen.app/Contents/MacOS/feedback-lesen"',
    'git add scripts/feedback/feedback-lesen-icon.svg',
    'open https://begutachtungs-monitor.at',
    'pnpm test',
  ])('allows %s', (command) => {
    expect(verdict(command)).toBe(0)
  })

  it('blocks a call that names a launcher when jq is missing, and lets others through', () => {
    const withoutJq = (command: string) => spawnSync('/bin/bash', [HOOK], {
      input: JSON.stringify({ tool_input: { command } }),
      encoding: 'utf8',
      env: { PATH: '/nonexistent' },
    }).status
    expect(withoutJq('open "scripts/feedback/Feedback lesen.app"')).toBe(2)
    expect(withoutJq('pnpm test')).toBe(0)
  })

  it('lets a call through that carries no command', () => {
    const r = spawnSync('bash', [HOOK], { input: JSON.stringify({ tool_name: 'Bash', tool_input: {} }), encoding: 'utf8' })
    expect(r.status).toBe(0)
  })
})
