# Instalador do kit "Edicao com IA" (Windows). Pode rodar varias vezes: so instala o que falta.
# Uso:  powershell -ExecutionPolicy Bypass -File .\instalar.ps1
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
$env:PYTHONIOENCODING = 'utf-8'

function Atualizar-Path { $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') }
function Tem($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Passo($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }

Passo '1/6 Programas (winget)'
if (-not (Tem winget)) { Write-Host 'winget nao encontrado. Instale o "App Installer" pela Microsoft Store e rode de novo.' -ForegroundColor Red; exit 1 }
$pacotes = @(
  @{ cmd='python'; id='Python.Python.3.12'; nome='Python 3.12' },
  @{ cmd='ffmpeg'; id='Gyan.FFmpeg';        nome='FFmpeg' },
  @{ cmd='node';   id='OpenJS.NodeJS.LTS';  nome='Node.js LTS' },
  @{ cmd='git';    id='Git.Git';            nome='Git' }
)
foreach ($p in $pacotes) {
  $ok = Tem $p.cmd
  if ($p.cmd -eq 'python' -and $ok) { $v = (& python --version 2>&1) -join ''; if ($v -notmatch 'Python 3\.') { $ok = $false } }
  if ($ok) { Write-Host "ok: $($p.nome)" }
  else { Write-Host "instalando $($p.nome)..."; winget install --id $p.id -e --silent --accept-package-agreements --accept-source-agreements; Atualizar-Path }
}
$chrome = (Test-Path "$env:ProgramFiles\Google\Chrome\Application\chrome.exe") -or (Test-Path "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe") -or (Test-Path "$env:LocalAppData\Google\Chrome\Application\chrome.exe") -or (Test-Path "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe")
if (-not $chrome) { Write-Host 'instalando Google Chrome...'; winget install --id Google.Chrome -e --silent --accept-package-agreements --accept-source-agreements } else { Write-Host 'ok: navegador (Chrome/Edge)' }
Atualizar-Path

Passo '2/6 Pacotes Python (numpy, openai-whisper, torch)'
python -m pip install --upgrade pip
python -m pip install numpy openai-whisper torch

Passo '3/6 HyperFrames (motor das animacoes)'
npm install -g hyperframes@0.9.72
hyperframes --version

Passo '4/6 Kit 3D (npm install)'
if (Test-Path 'ferramentas\kit-video-3d\package.json') { Push-Location 'ferramentas\kit-video-3d'; npm install; Pop-Location }

Passo '5/6 Skills da HyperFrames (atalhos) e pastas de trabalho'
New-Item -ItemType Directory -Force '.claude\skills' | Out-Null
foreach ($s in Get-ChildItem '.agents\skills' -Directory) {
  $alvo = Join-Path '.claude\skills' $s.Name
  if (-not (Test-Path $alvo)) {
    try { New-Item -ItemType Junction -Path $alvo -Target $s.FullName -ErrorAction Stop | Out-Null }
    catch { Copy-Item $s.FullName $alvo -Recurse }
  }
}
foreach ($d in 'bruto','trabalho','final','trabalho\modelos-whisper') { New-Item -ItemType Directory -Force $d | Out-Null }

Passo '6/6 Modelo Whisper "small" (~460 MB, so na primeira vez)'
if (-not (Test-Path 'trabalho\modelos-whisper\small.pt')) {
  python -c "import whisper; whisper.load_model('small', download_root=r'trabalho/modelos-whisper')"
} else { Write-Host 'ok: modelo ja existe' }

Passo 'Conferencia'
foreach ($c in 'python','ffmpeg','node','git','hyperframes') { if (Tem $c) { Write-Host "ok   $c" -ForegroundColor Green } else { Write-Host "FALTA $c (feche e abra o terminal e rode de novo)" -ForegroundColor Red } }
python -c "import numpy, whisper, torch; print('ok   pacotes Python')"
Write-Host "`nPronto. Coloque um video em bruto\ e peca ao Claude: 'transcreva o video'." -ForegroundColor Green