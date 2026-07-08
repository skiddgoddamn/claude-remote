// claude-remote — launcher: starts CloudCLI (Claude Code UI) and, on demand, a
// Cloudflare Tunnel, then prints the local and public URLs as phone-scannable QR codes.
// Run: node --env-file=.env remote.mjs   (or start.cmd on Windows)

import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import QRCode from 'qrcode';

const PORT = Number(process.env.CLOUDCLI_PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';
const CLOUDCLI = process.env.CLOUDCLI ?? 'cloudcli';
const CLOUDCLI_DIR = process.env.CLOUDCLI_DIR ?? '';
const CLAUDE_CLI_PATH = process.env.CLAUDE_CLI_PATH ?? '';
const PUBLIC_URL = process.env.PUBLIC_URL ?? '';
const TUNNEL_TOKEN = process.env.TUNNEL_TOKEN ?? '';
const CLOUDFLARED = process.env.CLOUDFLARED ?? 'cloudflared';

const children = [];
function spawnChild(cmd, args, extraEnv = {}, cwd) {
  const c = spawn(cmd, args, {
    stdio: 'inherit',
    shell: true,
    cwd: cwd || undefined,
    env: { ...process.env, ...extraEnv },
  });
  children.push(c);
  return c;
}
function portUp(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });
}
async function waitPort(port, tries = 40) {
  for (let i = 0; i < tries; i++) { if (await portUp(port)) return true; await new Promise((r) => setTimeout(r, 500)); }
  return false;
}

// Pick the LAN IP: filter out virtual adapters (Docker/WSL/VPN), prefer Wi-Fi / 192.168.*
const VIRTUAL_RE = /docker|wsl|hyper-?v|virtual|vmware|virtualbox|vethernet|loopback|bluetooth|tailscale|zerotier|vpn|\btap\b|\btun\b|radmin/i;
function scoreCandidate(c) {
  let s = 0;
  if (VIRTUAL_RE.test(c.name)) s -= 100;
  if (/wi-?fi|wireless|wlan/i.test(c.name)) s += 30;
  else if (/ethernet/i.test(c.name)) s += 20;
  if (c.address.startsWith('192.168.')) s += 15;
  else if (/^172\.(1[6-9]|2\d|3[01])\./.test(c.address)) s -= 30;
  else if (c.address.startsWith('10.')) s += 5;
  return s;
}
function lanIP() {
  const cands = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces()))
    for (const a of addrs) if (a.family === 'IPv4' && !a.internal) cands.push({ name, address: a.address });
  if (!cands.length) return 'localhost';
  return cands.map((c) => ({ ...c, s: scoreCandidate(c) })).sort((a, b) => b.s - a.s)[0].address;
}
async function printQR(label, url) {
  console.log(`\n   ${label}\n        ${url}\n`);
  try { console.log(await QRCode.toString(url, { type: 'terminal', small: true })); } catch { /* QR is non-critical */ }
}

function startCloudCli() {
  const env = { SERVER_PORT: String(PORT), HOST };
  if (CLAUDE_CLI_PATH) env.CLAUDE_CLI_PATH = CLAUDE_CLI_PATH;
  if (CLOUDCLI_DIR) {
    // Mode B — custom / forked checkout: run its built server directly.
    const entry = path.join(CLOUDCLI_DIR, 'dist-server', 'server', 'index.js');
    console.log(`Starting CloudCLI from ${CLOUDCLI_DIR} ...`);
    spawnChild('node', [entry], env, CLOUDCLI_DIR);
  } else {
    // Mode A — official package on PATH (npm i -g cloudcli).
    console.log(`Starting CloudCLI (${CLOUDCLI}) ...`);
    spawnChild(CLOUDCLI, [], env);
  }
}

async function main() {
  // 1) CloudCLI server
  if (!(await portUp(PORT))) {
    startCloudCli();
    if (!(await waitPort(PORT))) console.error(`CloudCLI did not come up on :${PORT}`);
  } else {
    console.log(`CloudCLI already listening on :${PORT}`);
  }

  // 2) Local access (same Wi-Fi)
  await printQR('Local (same Wi-Fi):', `http://${lanIP()}:${PORT}`);

  // 3) Remote access — only when a tunnel token is provided
  if (TUNNEL_TOKEN && PUBLIC_URL) {
    console.log('Starting Cloudflare Tunnel ...');
    spawnChild(CLOUDFLARED, ['tunnel', 'run', '--token', TUNNEL_TOKEN]);
    await printQR('Remote (Cloudflare Access may ask for an OTP):', PUBLIC_URL);
  } else {
    console.log('\nTUNNEL_TOKEN not set — local access only. Set it in .env to enable remote access.');
  }

  console.log('\n   CloudCLI asks for its password on login. Stop everything: Ctrl+C\n');
}

function killTree(child) {
  try {
    if (process.platform === 'win32') execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch { /* already dead */ }
}
function shutdown() { console.log('\nStopping...'); for (const c of children) killTree(c); process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main();
