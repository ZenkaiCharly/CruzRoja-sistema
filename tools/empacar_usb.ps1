#requires -Version 5.1
[CmdletBinding()]
param([ValidatePattern('^(_v[2-9][0-9]*)?$')][string]$Revision = '')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$name = 'CruzRoja_Instalacion_Limpia_2026-11-08'
$bundle = Join-Path $root "output\usb\$name"
$archiveName = $name + $Revision + '.zip'
$zipPath = Join-Path $root "output\usb\$archiveName"
$installers = Join-Path $bundle 'Instaladores'
if (Test-Path -LiteralPath $zipPath) { throw 'El ZIP final ya existe; no se sobrescribe.' }
$report = Get-Content -LiteralPath (Join-Path $bundle 'VERIFICACION_BD.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($report.restauracion_aislada -ne 'OK' -or $report.datos_operativos_vacios -ne 'OK') { throw 'No se verifico la BD limpia.' }

# Refresh only the deployment helpers; never copy the live .env or uploaded data.
Get-ChildItem -LiteralPath (Join-Path $root 'deploy\usb') -File | Where-Object {
    $_.Extension -eq '.ps1' -or $_.Name -eq 'LEEME_PRIMERO.txt'
} | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $bundle $_.Name) }

Write-Output 'Copiando instaladores verificados desde Descargas...'
[void](New-Item -ItemType Directory -Path $installers -Force)
foreach ($installer in @('Docker Desktop Installer.exe', 'postgresql-17.10-2-windows-x64.exe')) {
    $destination = Join-Path $installers $installer
    if (-not (Test-Path -LiteralPath $destination)) {
        Copy-Item -LiteralPath (Join-Path 'C:\Users\carlo\Downloads' $installer) -Destination $destination
    }
}
$expected = @(
    @{ File = 'Docker Desktop Installer.exe'; Signer = 'O=Docker Inc'; Version = '4.78.0.229452'; Source = 'https://docs.docker.com/desktop/setup/install/windows-install/'; Origin = 'Instalador firmado ya disponible en Descargas' },
    @{ File = 'postgresql-17.10-2-windows-x64.exe'; Signer = 'O=EnterpriseDB Corporation'; Version = '17.10-2'; Source = 'https://www.postgresql.org/download/windows/'; Origin = 'Instalador firmado ya disponible en Descargas' },
    @{ File = 'wsl.3.0.3.0.x64.msi'; Signer = 'O=Microsoft Corporation'; Version = '3.0.3.0'; Source = 'https://github.com/microsoft/WSL/releases/download/3.0.3/wsl.3.0.3.0.x64.msi'; Origin = 'Microsoft/WSL: firma y digest oficial de GitHub comprobados' }
)
$details = @()
foreach ($entry in $expected) {
    $file = Join-Path $installers $entry.File
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Falta instalador: $($entry.File)" }
    Write-Output "Revisando firma: $($entry.File)"
    $signature = Get-AuthenticodeSignature -LiteralPath $file
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notlike "*$($entry.Signer)*") { throw "Firma no valida: $($entry.File)" }
    $hash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($entry.File -eq 'wsl.3.0.3.0.x64.msi' -and $hash -cne 'ae977286974255bd26bf925f00f40f5692c6b2084155cbc0563c09aea091f211') { throw 'WSL no coincide con el digest oficial.' }
    $details += [pscustomobject]@{ archivo = $entry.File; version = $entry.Version; bytes = (Get-Item -LiteralPath $file).Length; sha256 = $hash; firma = 'Valid'; firmante = $signature.SignerCertificate.Subject; fuente = $entry.Source; procedencia = $entry.Origin }
}
[System.IO.File]::WriteAllText((Join-Path $bundle 'INSTALADORES.json'), ($details | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))

$files = @(Get-ChildItem -LiteralPath $bundle -Recurse -File -Force | Where-Object { $_.Name -ne 'ARCHIVOS_SHA256.json' })
if (@($files | Where-Object { $_.Name -eq '.env' -or $_.Name -like '.env.*' }).Count -gt 0) { throw 'El paquete contiene un archivo .env; no se permite empaquetarlo.' }
if (@($files | Where-Object { $_.FullName -match '[\\/]node_modules[\\/]|[\\/]dist[\\/]|[\\/]uploads[\\/]' }).Count -gt 0) { throw 'Se detectaron dependencias compiladas o documentos privados.' }
$checksums = @()
$base = $bundle.TrimEnd('\') + '\'
foreach ($file in $files) {
    $relative = $file.FullName.Substring($base.Length).Replace('\','/')
    $checksums += [pscustomobject]@{ archivo = $relative; bytes = $file.Length; sha256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant() }
}
$checksums = @($checksums | Sort-Object archivo)
[System.IO.File]::WriteAllText((Join-Path $bundle 'ARCHIVOS_SHA256.json'), ($checksums | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))

Write-Output "Comprimiendo $($files.Count) archivos y los instaladores. Esto puede tardar..."
$archive = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($file in (Get-ChildItem -LiteralPath $bundle -Recurse -File -Force)) {
        $relative = $file.FullName.Substring($base.Length).Replace('\','/')
        # Vendor installers are compressed already; avoid another expensive pass.
        $level = [System.IO.Compression.CompressionLevel]::Optimal
        if ($relative.StartsWith('Instaladores/')) { $level = [System.IO.Compression.CompressionLevel]::NoCompression }
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, ($name + '/' + $relative), $level)
    }
    [void]$archive.CreateEntry($name + '/Sistema/cruz-roja-backend/src/uploads/')
} finally { $archive.Dispose() }
Write-Output 'Verificando cada archivo DENTRO del ZIP contra SHA-256...'
$archive = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    $byName = @{}
    foreach ($entry in $archive.Entries) {
        if ($byName.ContainsKey($entry.FullName)) { throw 'El ZIP contiene nombres duplicados.' }
        if ($entry.FullName.Contains('../') -or $entry.FullName.StartsWith('/')) { throw 'Ruta no valida dentro del ZIP.' }
        $byName[$entry.FullName] = $entry
    }
    foreach ($file in $checksums) {
        $entry = $byName[($name + '/' + $file.archivo)]
        if (-not $entry -or $entry.Length -ne $file.bytes) { throw "Falta o tamano incorrecto en ZIP: $($file.archivo)" }
        $stream = $entry.Open()
        $sha = [System.Security.Cryptography.SHA256]::Create()
        try { $actual = ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-','').ToLowerInvariant() }
        finally { $stream.Dispose(); $sha.Dispose() }
        if ($actual -cne $file.sha256) { throw "Hash diferente dentro del ZIP: $($file.archivo)" }
    }
    $archivedFiles = @($archive.Entries | Where-Object { $_.Name -ne '' }).Count
    if ($archivedFiles -ne $checksums.Count + 1) { throw 'El ZIP tiene archivos extra no registrados.' }
} finally { $archive.Dispose() }
$zipHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
[System.IO.File]::WriteAllText(($zipPath + '.sha256'), ($zipHash + '  ' + $archiveName + "`n"), (New-Object System.Text.UTF8Encoding($false)))
[pscustomobject]@{ zip = $zipPath; bytes = (Get-Item -LiteralPath $zipPath).Length; megabytes = [math]::Round((Get-Item -LiteralPath $zipPath).Length / 1MB, 1); archivos_verificados = $checksums.Count; sha256 = $zipHash } | ConvertTo-Json
