#!/usr/bin/env node
// LessHead installer + project scaffolder. Zero dependencies, single file.
// This is the free, MIT-licensed front door to LessHead. The engine itself is a separate
// licensed distribution; this tool scaffolds a project and launches the engine when present.

import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const VERSION = '0.1.0'
const SITE = 'https://lesshead.com'
const BLUE = process.stdout.isTTY ? '\x1b[38;2;97;153;246m' : ''
const DIM = process.stdout.isTTY ? '\x1b[2m' : ''
const OFF = process.stdout.isTTY ? '\x1b[0m' : ''

function say(s = '') { process.stdout.write(s + '\n') }

function banner() {
  say(`${BLUE}lesshead${OFF} ${DIM}v${VERSION}${OFF}  -  the headless CMS with less overhead`)
}

function help() {
  banner()
  say()
  say('Usage: lesshead <command> [options]')
  say()
  say('Commands:')
  say('  init [dir]     Scaffold a new LessHead project (config + starter)')
  say('  dev            Run the engine in development (requires the engine)')
  say('  start          Run the engine in production (requires the engine)')
  say('  version        Print the CLI version')
  say('  help           Show this help')
  say()
  say(`Docs: ${SITE}`)
}

function writeIfAbsent(path, content) {
  if (existsSync(path)) { say(`${DIM}skip${OFF} ${path} (exists)`); return false }
  writeFileSync(path, content)
  say(`${BLUE}create${OFF} ${path}`)
  return true
}

function init(args) {
  const dir = resolve(args[0] || '.')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  banner()
  say()
  const config = {
    $schema: 'https://lesshead.com/schema/config.json',
    port: 3320,
    store: { driver: 'sqlite', filename: './lesshead.db' },
    admin: { enabled: true, path: '/admin' },
    mcp: { enabled: true },
    // Mount an existing ClickHouse table as a collection - content on SQLite, analytics on ClickHouse.
    mounts: []
  }
  writeIfAbsent(join(dir, 'lesshead.config.json'), JSON.stringify(config, null, 2) + '\n')
  writeIfAbsent(join(dir, '.gitignore'), 'node_modules/\nlesshead.db*\n.env\n')
  writeIfAbsent(join(dir, 'README.md'),
    `# LessHead project\n\nRun the engine:\n\n    lesshead dev\n\nDocs: ${SITE}\n`)
  say()
  say('Next:')
  say(`  ${DIM}cd ${args[0] || '.'}${OFF}`)
  say(`  ${DIM}lesshead dev${OFF}`)
  say()
  say(`Get the engine and a free license at ${SITE}`)
}

// The engine ships as a separate package/binary. Try the common entry points; if none is
// found, point the user at the install docs rather than failing cryptically.
function run(mode) {
  const candidates = [
    ['npx', ['--no-install', '@lesshead/engine', mode]],
    ['lesshead-engine', [mode]]
  ]
  for (const [cmd, cmdArgs] of candidates) {
    const probe = spawnSync(cmd, cmdArgs, { stdio: 'inherit' })
    if (probe.status === 0 || probe.status === null) return probe.status || 0
    if (probe.error === undefined && probe.status !== 127) return probe.status
  }
  banner()
  say()
  say(`The LessHead engine is not installed in this project.`)
  say(`Install it and claim a free self-host license at ${SITE}`)
  return 1
}

const [cmd, ...rest] = process.argv.slice(2)
switch (cmd) {
  case 'init': init(rest); break
  case 'dev': process.exit(run('dev')); break
  case 'start': process.exit(run('start')); break
  case 'version': case '--version': case '-v': say(VERSION); break
  case undefined: case 'help': case '--help': case '-h': help(); break
  default: say(`Unknown command: ${cmd}`); help(); process.exit(1)
}
