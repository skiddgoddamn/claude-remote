<div align="center">

# claude-remote

**Работайте с [Claude Code](https://docs.anthropic.com/en/docs/claude-code) с телефона — сканируете QR и оказываетесь в своём терминале: хоть с дивана, хоть с другого конца света.**

![license](https://img.shields.io/badge/license-MIT-blue)
![node](https://img.shields.io/badge/node-%E2%89%A518-339933?logo=node.js&logoColor=white)
![platform](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-lightgrey)
![Claude Code](https://img.shields.io/badge/Claude_Code-remote-6E56CF)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-34c759)

[English](./README.md) · **Русский**

</div>

## Зачем

[CloudCLI (Claude Code UI)](https://github.com/siteboon/claudecodeui) уже даёт Claude Code браузерный интерфейс. `claude-remote` — тонкая обвязка, которая превращает это в запуск одной командой «под телефон»: поднимает сервер, находит реальный LAN-адрес и — если нужен доступ за пределами Wi-Fi — поднимает **именованный Cloudflare-туннель**, печатая оба URL как **сканируемые QR-коды** прямо в терминале.

- 📱 **Телефон в один скан** — LAN-QR для той же Wi-Fi, QR туннеля — откуда угодно
- 🌐 **Безопасный удалённый доступ** — именованный Cloudflare-туннель (заводится за Cloudflare Access: OTP/SSO)
- 🧩 **Два режима** — официальный пакет `cloudcli` или ваш собранный чекаут `claudecodeui`
- 🪶 **Мало и скучно** — один Node-скрипт, одна зависимость (`qrcode`), MIT, без секретов в репозитории
- 🪟 **Автозапуск на Windows** — опциональный скрипт при входе в систему

> `claude-remote` **не** содержит CloudCLI/claudecodeui — он лишь *запускает* тот сервер, что слушает выбранный порт. CloudCLI — отдельный проект под [AGPL-3.0](https://github.com/siteboon/claudecodeui/blob/main/LICENSE).

## Как это работает

```
📱 телефон
   │  скан QR
   ├──────────────▶  http://<ваш-lan-ip>:3001          ← та же Wi-Fi
   └──────────────▶  https://cc.example.com            ← откуда угодно (Cloudflare Tunnel)
                            │
                     CloudCLI / claudecodeui  (:3001)
                            │
                     Claude Code CLI  →  ваши проекты
```

`claude-remote` запускает сервер (если он ещё не поднят), печатает LAN-URL как QR и — когда задан токен туннеля — стартует `cloudflared` и печатает публичный URL вторым QR.

## Требования

1. **Node ≥ 18** и установленный **[Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code)**.
2. **CloudCLI** в одном из двух видов (см. [Запуск CloudCLI](#запуск-cloudcli)):
   - официальный пакет: `npm i -g cloudcli`, **или**
   - локальный собранный чекаут `claudecodeui`.
3. *(Только для удалёнки)* **аккаунт Cloudflare** с [именованным туннелем](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) и `cloudflared`.

## Настройка

```bash
git clone https://github.com/skiddgoddamn/claude-remote.git
cd claude-remote
npm install
cp .env.example .env      # отредактируйте при необходимости (см. Конфигурацию)
npm start                 # запустит CloudCLI + напечатает локальный QR
```

Отсканируйте **Local** QR с телефона в той же Wi-Fi — готово.

## Запуск CloudCLI

Режим выбирается по вашему `.env`:

**Режим A — официальный пакет (проще всего)**
```bash
npm i -g cloudcli
# .env: оставьте CLOUDCLI_DIR пустым
npm start
```

**Режим B — свой / форкнутый чекаут**
```bash
# один раз соберите свой чекаут claudecodeui:
#   cd /путь/к/claudecodeui && npm install && npm run build
# затем укажите путь claude-remote:
# .env: CLOUDCLI_DIR=/путь/к/claudecodeui
npm start
```
Режим B запускает `dist-server/server/index.js` из чекаута напрямую — поэтому на телефоне вы видите именно свои правки форка.

## Удалённый доступ (Cloudflare Tunnel)

Локальный QR требует той же Wi-Fi. Чтобы достучаться до машины откуда угодно, используйте **именованный** Cloudflare-туннель:

1. В [панели Cloudflare Zero Trust](https://one.dash.cloudflare.com/) создайте туннель и направьте хостнейм (например, `cc.example.com`) на `http://localhost:3001`.
2. Скопируйте **токен** туннеля и публичный **URL** в `.env`:
   ```
   PUBLIC_URL=https://cc.example.com
   TUNNEL_TOKEN=<токен-вашего-туннеля>
   ```
3. Теперь `npm start` дополнительно поднимает `cloudflared` и печатает **Remote** QR.

**Защитите доступ.** Любой, у кого есть URL, попадёт в ваш терминал. Заведите хостнейм за [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/) (email-OTP, Google/GitHub SSO и т.п.), чтобы вход требовался ещё до CloudCLI — и не отключайте собственный пароль CloudCLI.

## Автозапуск на Windows

Чтобы всё стартовало при входе без окна терминала:

1. Пропишите настройки в `.env` (включая `TUNNEL_TOKEN`, если нужен туннель).
2. Нажмите `Win+R`, выполните `shell:startup` и положите туда ярлык на **`run-all.ps1`**
   (объект: `powershell -ExecutionPolicy Bypass -File "D:\путь\к\claude-remote\run-all.ps1"`).

`run-all.ps1` читает тот же `.env`, пропускает уже запущенное и стартует скрыто.

## Конфигурация

Вся конфигурация — в `.env` (копируется из `.env.example`):

| Переменная | По умолчанию | Назначение |
|------------|--------------|-----------|
| `CLOUDCLI_PORT` | `3001` | Порт, который слушает CloudCLI / который экспонируется. |
| `HOST` | `0.0.0.0` | Интерфейс бинда. `0.0.0.0` = доступно в вашей LAN. |
| `CLOUDCLI` | `cloudcli` | Команда для режима A (официальный пакет). |
| `CLOUDCLI_DIR` | — | Путь к собранному чекауту `claudecodeui` (режим B). Приоритетнее `CLOUDCLI`. |
| `CLAUDE_CLI_PATH` | — | Путь к бинарю `claude`, который CloudCLI запускает для сессий. |
| `PUBLIC_URL` | — | Публичный URL вашего Cloudflare-туннеля. |
| `TUNNEL_TOKEN` | — | Токен именованного туннеля. Пусто = только локалка. **Не коммитить.** |
| `CLOUDFLARED` | `cloudflared` | Путь/команда для `cloudflared`. |

## Безопасность

- **Секреты — только локально.** `.env`, `*.token` и бинарь `cloudflared` в `.gitignore` — токены туннеля никогда не коммитятся.
- **Две двери, обе на замок.** Не отключайте пароль CloudCLI и заведите хостнейм туннеля за Cloudflare Access.
- **`0.0.0.0` открывает порт в вашей LAN.** Это ожидаемо (так подключается телефон) — просто помните об этом в недоверенных сетях.

## Лицензия

MIT — см. [LICENSE](./LICENSE). CloudCLI / claudecodeui — отдельный проект под лицензией AGPL-3.0.
