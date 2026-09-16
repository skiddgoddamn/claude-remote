<div align="center">

# claude-remote

**Use [Claude Code](https://docs.anthropic.com/en/docs/claude-code) from your phone — scan a QR code and you're in your terminal, whether you're on the couch or across the world.**

![license](https://img.shields.io/badge/license-MIT-blue)
![node](https://img.shields.io/badge/node-%E2%89%A520.6-339933?logo=node.js&logoColor=white)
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

1. **Node ≥ 20.6** (the launcher uses `node --env-file`) and the **[Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code)** installed.
2. **CloudCLI**, in one of two forms (see [Running CloudCLI](#running-cloudcli)):
   - the official package: `npm i -g cloudcli`, **or**
   - a local `claudecodeui` checkout you've built.
3. *(Remote access only)* a **Cloudflare account** and a **domain whose nameservers point at Cloudflare** — see [Remote access](#remote-access-cloudflare-tunnel).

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

The Local QR only works on the same Wi-Fi. To reach your machine from anywhere — `https://cc.example.com` on mobile data, in another country, whatever — put a Cloudflare **named tunnel** in front of it. No port forwarding, no public IP, no inbound firewall rule: `cloudflared` dials *out* to Cloudflare and traffic comes back through that connection.

**You need:** a free Cloudflare account, and a domain added to Cloudflare (its nameservers pointing at Cloudflare). The subdomain itself (`cc.`) is created for you in step 3.

> The whole setup is done once, in the browser. This repo ships **no tokens** — yours lives only in your local `.env`, which is git-ignored.

### 1. Get `cloudflared`

| OS | Command |
|----|---------|
| Windows | [download `cloudflared-windows-amd64.exe`](https://github.com/cloudflare/cloudflared/releases/latest), rename it `cloudflared.exe`, drop it next to `remote.mjs` — or `winget install --id Cloudflare.cloudflared` |
| macOS | `brew install cloudflared` |
| Linux | [`.deb` / `.rpm` from releases](https://github.com/cloudflare/cloudflared/releases/latest), or see [Cloudflare's install docs](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/) |

If it's on your `PATH`, leave `CLOUDFLARED=cloudflared`. If you dropped the binary in this folder, point `.env` at it (e.g. `CLOUDFLARED=./cloudflared.exe`).

### 2. Create the tunnel and copy the token

1. Open the [Cloudflare Zero Trust dashboard](https://one.dash.cloudflare.com/) → **Networking** → **Tunnels** → **Create a tunnel** → **Cloudflared**.
2. Name it (`claude-remote`) and save.
3. Cloudflare shows an install command for your OS. **You don't need to run it** — the launcher starts `cloudflared` for you. Just copy the long `eyJ…` string out of that command: that is your **tunnel token**.

The tunnel shows as `Inactive`/`Down` until something connects with that token — that's expected until step 5.

### 3. Route your hostname to the local port

In the tunnel's **Routes** tab → **Add route** → **Published application**:

| Field | Value |
|-------|-------|
| Subdomain | `cc` |
| Domain | `example.com` (pick yours from the dropdown) |
| Type | `HTTP` |
| URL | `localhost:3001` |

Save. Cloudflare creates the `cc.example.com` DNS record itself — don't add one by hand.

### 4. Put it in `.env`

```ini
PUBLIC_URL=https://cc.example.com
TUNNEL_TOKEN=eyJhIjoi…            # the token from step 2 — never commit this
CLOUDFLARED=./cloudflared.exe     # or just `cloudflared` if it's on PATH
```

### 5. Start

```bash
npm start
```

You now get two QR codes: **Local** (same Wi-Fi) and **Remote** (anywhere). The tunnel should flip to **Healthy** in the dashboard within a few seconds.

### 6. Lock the door 🔒

**Anyone who knows the URL can reach your terminal.** Before you scan anything, put the hostname behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/) so a login is required *before* CloudCLI is even reached:

Zero Trust → **Access controls** → **Applications** → **Create new application** → **Self-hosted and private** → **Add public hostname** (`cc.example.com`) → under **Access policies** add an *Allow* policy — e.g. **Emails** → your own address, with **One-time PIN** as the login method. Access is deny-by-default, so everyone else just gets a login page they can't pass.

Keep CloudCLI's own password on as well. Two doors, both locked.

### Troubleshooting

| Symptom | Cause |
|---------|-------|
| Remote URL → Cloudflare **error 502** | CloudCLI isn't listening on the port. Check the Local URL first. |
| Remote URL → **error 1033** | `cloudflared` isn't connected — wrong/rotated token, or the process died. |
| Tunnel stays **Inactive** | Token mismatch: re-copy it from the tunnel's **Configure** screen. |
| Hostname doesn't resolve | The route was added under a domain that isn't on Cloudflare's nameservers. |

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
