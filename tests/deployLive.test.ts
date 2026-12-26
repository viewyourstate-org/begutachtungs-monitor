/**
 * `deploy/live.sh` may be allowed once because it cannot write: every
 * subcommand is a fixed remote command, and nothing a caller passes
 * reaches the server unchecked. This holds that promise: the exact
 * command a subcommand sends, that each attempt to get a second command
 * through is refused before ssh is called, and that a search pattern
 * stays on this side. Runs the script itself, with a stand-in for ssh
 * first on PATH that records the remote command it was handed.
 */
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = 'deploy/live.sh'
const STATE = '/var/lib/begutachtungs-monitor'

const bin = mkdtempSync(join(tmpdir(), 'bm-live-'))
const record = join(bin, 'called')
// The stand-in: its last argument is the remote command; it answers with one line.
writeFileSync(join(bin, 'ssh'), [
  '#!/bin/sh',
  'for a in "$@"; do last=$a; done',
  'printf \'%s\\n\' "$last" > "$RECORD"',
  'echo "${SSH_SAYS-}"',
  '',
].join('\n'))
chmodSync(join(bin, 'ssh'), 0o755)

function live(args: string[], env: Record<string, string | undefined> = {}) {
  const r = spawnSync('bash', [SCRIPT, ...args], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SERVER: 'root@server.invalid', RECORD: record, ...env },
  })
  return {
    status: r.status,
    out: r.stdout,
    err: r.stderr,
    /** The remote command ssh was handed, or null when ssh was never called. */
    sent: existsSync(record) ? readFileSync(record, 'utf8').trimEnd() : null,
  }
}

beforeEach(() => rmSync(record, { force: true }))
afterAll(() => rmSync(bin, { recursive: true, force: true }))

describe('deploy/live.sh', () => {
  it.each([
    [['revision'], 'cat /srv/begutachtungs-monitor/REVISION'],
    [['timers'], 'systemctl list-timers \'begutachtungs-monitor-*\' --no-pager'],
    [['log'], 'journalctl -u begutachtungs-monitor --no-pager -o short-iso --since \'-1h\' -n 200'],
    [['log', 'watchdog', '--since', '-7d', '--lines', '50'], 'journalctl -u begutachtungs-monitor-watchdog --no-pager -o short-iso --since \'-7d\' -n 50'],
    [['log', 'caddy', '--since', '2026-12-09 10:00'], 'journalctl -u caddy --no-pager -o short-iso --since \'2026-12-09 10:00\' -n 200'],
    [['ls', 'zaehlung'], `ls -la --time-style=long-iso ${STATE}/zaehlung/`],
    [['ls', 'laender/lists'], `ls -la --time-style=long-iso ${STATE}/laender/lists/`],
    [['disk'], `df -h /; du -sh ${STATE}/*`],
  ])('%j sends one fixed command', (args, command) => {
    const r = live(args)
    expect(r.status).toBe(0)
    expect(r.sent).toBe(command)
  })

  it('counts the feedback inbox and never reads it', () => {
    const { sent } = live(['feedback'])
    expect(sent).toContain(`ls ${STATE}/site-feedback/inbox/ | wc -l`)
    expect(sent).not.toMatch(/(cat|head|tail|less|grep)[^;|]*site-feedback\/inbox/)
  })

  it.each([
    [['log', 'x; rm -rf /']],
    [['log', '../x']],
    [['log', 'watchdog', 'prewarm']],
    [['log', '--since', 'x\'; id; \'']],
    [['log', '--since', '$(reboot)']],
    [['log', '--lines', '5; id']],
    [['log', '--lines', '123456']],
    [['log', '--follow']],
    [['ls', '../../etc']],
    [['ls', 'site-feedback/inbox']],
    [['ls', 'reports; id']],
    [['revision', 'extra']],
    [['reboot']],
  ])('refuses %j before ssh is called', (args) => {
    const r = live(args)
    expect(r.status).toBe(2)
    expect(r.sent).toBeNull()
  })

  it('refuses a SERVER that ssh would read as an option, and a missing one', () => {
    for (const SERVER of ['-oProxyCommand=id', 'root@host; id', undefined]) {
      const r = live(['revision'], { SERVER })
      expect(r.status, String(SERVER)).toBe(2)
      expect(r.sent, String(SERVER)).toBeNull()
    }
  })

  it('keeps a search pattern on this side', () => {
    const r = live(['log', '--grep', 'HANG\'; id; $(reboot)|CONFIRMED'], { SSH_SAYS: 'watchdog: HANG CONFIRMED (pid 1)' })
    expect(r.status).toBe(0)
    expect(r.out).toContain('HANG CONFIRMED')
    expect(r.sent).toBe('journalctl -u begutachtungs-monitor --no-pager -o short-iso --since \'-1h\' -n 20000')
  })

  it('says what was searched when nothing matched', () => {
    // An unknown unit answers like an empty window: no claim about matches.
    const empty = live(['log', 'watchdgo', '--grep', 'HANG'], { SSH_SAYS: '-- No entries --' })
    expect(empty.status).toBe(0)
    expect(empty.out).toContain('no entries of begutachtungs-monitor-watchdgo')
    expect(empty.out).not.toContain('matched')
    const none = live(['log', '--grep', 'HANG'], { SSH_SAYS: 'a line without it' })
    expect(none.out).toContain('no line of the ones read')
  })
})
