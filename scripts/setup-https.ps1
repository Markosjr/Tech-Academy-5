# Setup HTTPS local com mkcert para agendafacil.local
# Requer: mkcert instalado (https://github.com/FiloSottile/mkcert)
# Instalar via Chocolatey: choco install mkcert
# ou via Scoop: scoop install mkcert

$hostname = "agendafacil.local"
$certsDir = "$PSScriptRoot\..\nginx\certs"

Write-Host "Criando diretorio de certificados..."
New-Item -ItemType Directory -Force -Path $certsDir | Out-Null

Write-Host "Instalando CA raiz do mkcert no sistema..."
mkcert -install

Write-Host "Gerando certificado para $hostname ..."
Push-Location $certsDir
mkcert $hostname
Pop-Location

Write-Host ""
Write-Host "Certificados gerados em: $certsDir"
Write-Host ""
Write-Host "Adicione a seguinte linha ao arquivo C:\Windows\System32\drivers\etc\hosts:"
Write-Host "  127.0.0.1   $hostname"
Write-Host ""
Write-Host "Depois execute: docker compose up --build"
Write-Host "Acesse: https://$hostname"
