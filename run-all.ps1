# claude-remote autostart: start the CloudCLI server + (optional) Cloudflare tunnel at logon.
# Put a shortcut to this script in the Windows Startup folder (shell:startup).
# All settings come from the .env file next to this script.
# ASCII-only + guards against duplicate processes (Windows PowerShell 5.1 safe).
$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# --- load .env into a hashtable ---
$cfg = @{}
$envPath = Join-Path $root '.env'
if (Test-Path $envPath) {
  foreach ($line in Get-Content $envPath) {
    if ($line -match '^\s*#') { continue }
    if ($line -match '^\s*([^=\s]+)\s*=\s*(.*)$') { $cfg[$matches[1]] = $matches[2].Trim() }
  }
}
function Cfg($key, $default) {
  if ($cfg.ContainsKey($key) -and $cfg[$key]) { return $cfg[$key] }
  return $default
}

$port        = Cfg 'CLOUDCLI_PORT' '3001'
$bindHost    = Cfg 'HOST' '0.0.0.0'
$cliDir      = Cfg 'CLOUDCLI_DIR' ''
$claudePath  = Cfg 'CLAUDE_CLI_PATH' ''
$tunnelToken = Cfg 'TUNNEL_TOKEN' ''
$cloudflared = Cfg 'CLOUDFLARED' (Join-Path $root 'cloudflared.exe')

$node = 'C:\Program Files\nodejs\node.exe'
if (-not (Test-Path $node)) { $node = 'node' }

# 1) CloudCLI server on $port (skip if something is already listening)
if (-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) {
  $env:SERVER_PORT = $port
  $env:HOST = $bindHost
  if ($claudePath) { $env:CLAUDE_CLI_PATH = $claudePath }
  if ($cliDir) {
    # Mode B - custom / forked checkout
    Start-Process -WindowStyle Hidden -FilePath $node -ArgumentList 'dist-server\server\index.js' -WorkingDirectory $cliDir
  } else {
    # Mode A - official package installed globally (npm i -g cloudcli)
    Start-Process -WindowStyle Hidden -FilePath 'cmd' -ArgumentList '/c', 'cloudcli'
  }
}

# 2) Cloudflare tunnel (only if a named-tunnel token is set)
if ($tunnelToken -and -not (Get-Process cloudflared -ErrorAction SilentlyContinue)) {
  Start-Process -WindowStyle Hidden -FilePath $cloudflared -ArgumentList @('tunnel', 'run', '--token', $tunnelToken)
}
