<div align="center">

# claude-remote

**Use [Claude Code](https://docs.anthropic.com/en/docs/claude-code) from your phone — scan a QR code and you're in your terminal, whether you're on the couch or across the world.**

![license](https://img.shields.io/badge/license-MIT-blue)
![node](https://img.shields.io/badge/node-%E2%89%A518-339933?logo=node.js&logoColor=white)
![platform](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-lightgrey)
![Claude Code](https://img.shields.io/badge/Claude_Code-remote-6E56CF)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-34c759)

**English** · [Русский](./README.ru.md)

</div>

## Why

[CloudCLI (Claude Code UI)](https://github.com/siteboon/claudecodeui) already gives Claude Code a browser UI. `claude-remote` is the thin glue that makes it a one-command, phone-ready experience: it starts the server, finds your real LAN address, and — if you want reach beyond your Wi-Fi — brings up a **Cloudflare named tunnel**, printing both URLs as **scannable QR codes** in the terminal.

- 📱 **Phone in one scan** — LAN QR for same Wi-Fi, tunnel QR for anywhere
- 🌐 **Secure remote access** — Cloudflare named tunnel (put it behind Cloudflare Access for OTP/SSO)
- 🧩 **Works two ways** — the official `cloudcli` package, or your own built `claudecodeui` checkout
- 🪶 **Tiny & boring** — one Node script, one dependency (`qrcode`), MIT, no secrets in the repo
- 🪟 **Autostart on Windows** — optional logon script

> `claude-remote` does **not** contain CloudCLI/claudecodeui — it *launches* whatever server listens on your chosen port. CloudCLI is a separate project under [AGPL-3.0](https://github.com/siteboon/claudecodeui/blob/main/LICENSE).

## How it works

```
📱 phone
   │  scan QR
   ├──────────────▶  http://<your-lan-ip>:3001          ← same Wi-Fi
   └──────────────▶  https://cc.example.com             ← anywhere (Cloudflare Tunnel)
                            │
                     CloudCLI / claudecodeui  (:3001)
                            │
                     Claude Code CLI  →  your projects
```

`claude-remote` starts the server (if it isn't already up), prints the LAN URL as a QR, and — when a tunnel token is configured — starts `cloudflared` and prints the public URL as a second QR.

## Requirements

1. **Node ≥ 18** and the **[Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code)** installed.
2. **CloudCLI**, in one of two forms (see [Running CloudCLI](#running-cloudcli)):
   - the official package: `npm i -g cloudcli`, **or**
   - a local `claudecodeui` checkout you've built.
3. *(Remote access only)* a **Cloudflare account** with a [named tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) and `cloudflared`.

## Setup

```bash
git clone https://github.com/skiddgoddamn/claude-remote.git
cd claude-remote
npm install
cp .env.example .env      # edit as needed (see Configuration)
npm start                 # starts CloudCLI + prints the local QR
```

Scan the **Local** QR from a phone on the same Wi-Fi — you're in.

## Running CloudCLI

`claude-remote` picks the mode from your `.env`:

**Mode A — official package (simplest)**
```bash
npm i -g cloudcli
# .env: leave CLOUDCLI_DIR empty
npm start
```

**Mode B — custom / forked checkout**
```bash
# build your claudecodeui checkout once:
#   cd /path/to/claudecodeui && npm install && npm run build
# then point claude-remote at it:
# .env: CLOUDCLI_DIR=/path/to/claudecodeui
npm start
```
Mode B runs the checkout's `dist-server/server/index.js` directly, so any customizations you've made to your fork are what shows up on your phone.

## Remote access (Cloudflare Tunnel)

Local QR needs the same Wi-Fi. To reach your machine from anywhere, use a Cloudflare **named tunnel**:

1. In the [Cloudflare Zero Trust dashboard](https://one.dash.cloudflare.com/), create a tunnel and route a hostname (e.g. `cc.example.com`) to `http://localhost:3001`.
2. Copy the tunnel **token** and the public **URL** into `.env`:
   ```
   PUBLIC_URL=https://cc.example.com
   TUNNEL_TOKEN=<your-tunnel-token>
   ```
3. `npm start` now also starts `cloudflared` and prints the **Remote** QR.

**Protect it.** Anyone with the URL can reach your terminal. Put the hostname behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/) (email OTP, Google/GitHub SSO, etc.) so a login is required before CloudCLI is even reached — and keep CloudCLI's own password on.

## Windows autostart

To launch everything at logon without a terminal window:

1. Put your settings in `.env` (including `TUNNEL_TOKEN` if you want the tunnel).
2. Press `Win+R`, run `shell:startup`, and drop a shortcut to **`run-all.ps1`** there
   (target: `powershell -ExecutionPolicy Bypass -File "D:\path\to\claude-remote\run-all.ps1"`).

`run-all.ps1` reads the same `.env`, skips anything already running, and starts hidden.

## Configuration

All configuration lives in `.env` (copy from `.env.example`):

| Variable | Default | Purpose |
|----------|---------|---------|
| `CLOUDCLI_PORT` | `3001` | Port CloudCLI listens on / the port exposed. |
| `HOST` | `0.0.0.0` | Bind interface. `0.0.0.0` = reachable on your LAN. |
| `CLOUDCLI` | `cloudcli` | Command for Mode A (official package). |
| `CLOUDCLI_DIR` | — | Path to a built `claudecodeui` checkout (Mode B). Takes precedence over `CLOUDCLI`. |
| `CLAUDE_CLI_PATH` | — | Path to the `claude` binary CloudCLI runs for sessions. |
| `PUBLIC_URL` | — | Public URL of your Cloudflare tunnel. |
| `TUNNEL_TOKEN` | — | Named-tunnel token. Empty = local only. **Never commit.** |
| `CLOUDFLARED` | `cloudflared` | Path/command for `cloudflared`. |

## Security

- **Secrets stay local.** `.env`, `*.token`, and the `cloudflared` binary are git-ignored — never commit tunnel tokens.
- **Two doors, both should be locked.** Keep CloudCLI's password on, and put the tunnel hostname behind Cloudflare Access.
- **`0.0.0.0` exposes the port on your LAN.** That's intended (it's how the phone connects) — just be aware on untrusted networks.

## License

MIT — see [LICENSE](./LICENSE). CloudCLI / claudecodeui is a separate project licensed under AGPL-3.0.
