@echo off
setlocal EnableExtensions
chcp 65001 >nul

rem ============================================================
rem WooCaPlus Plugin ZIP Distributor - v5
rem
rem Fixes v4 argument quoting for folder names containing spaces.
rem Uses Windows bsdtar directly from PowerShell with the call
rem operator (&), not Start-Process -ArgumentList.
rem
rem Put this file in:
rem   woocaplus full Project\
rem ============================================================

for %%I in ("%~dp0.") do set "ROOT=%%~fI"

set "PLUGIN_DIR_NAME=Woocaplus WP Plugin"
set "PLUGIN_SOURCE=%ROOT%\%PLUGIN_DIR_NAME%"
set "TMP_PS1=%TEMP%\woocaplus_zip_sync_%RANDOM%_%RANDOM%.ps1"

if not exist "%PLUGIN_SOURCE%\woocaplus-crm-connector.php" (
    echo.
    echo [ERROR] Plugin source was not found:
    echo %PLUGIN_SOURCE%
    echo.
    pause
    exit /b 1
)

where tar.exe >nul 2>&1
if errorlevel 1 (
    echo.
    echo [ERROR] Windows tar.exe ^(bsdtar^) was not found.
    echo.
    pause
    exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$self = Get-Content -LiteralPath '%~f0';" ^
  "$marker = [Array]::IndexOf($self, '#__POWERSHELL__');" ^
  "if ($marker -lt 0) { exit 2 };" ^
  "$self[($marker + 1)..($self.Length - 1)] | Set-Content -LiteralPath '%TMP_PS1%' -Encoding UTF8"

if errorlevel 1 (
    echo.
    echo [ERROR] Could not prepare PowerShell helper.
    pause
    exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%TMP_PS1%" ^
  -Root "%ROOT%" ^
  -PluginDirName "%PLUGIN_DIR_NAME%"

set "EXITCODE=%ERRORLEVEL%"
del /q "%TMP_PS1%" >nul 2>&1

if not "%EXITCODE%"=="0" (
    echo.
    echo [ERROR] Plugin ZIP distribution failed. Exit code: %EXITCODE%
    pause
    exit /b %EXITCODE%
)

echo.
echo ============================================================
echo DONE - plugin ZIPs rebuilt and replaced successfully.
echo ============================================================
echo.
pause
exit /b 0

#__POWERSHELL__
param(
    [Parameter(Mandatory = $true)]
    [string]$Root,

    [Parameter(Mandatory = $true)]
    [string]$PluginDirName
)

$ErrorActionPreference = 'Stop'
$tempZip = $null

try {
    $Root = [System.IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
    $PluginSource = Join-Path $Root $PluginDirName
    $mainFile = Join-Path $PluginSource 'woocaplus-crm-connector.php'

    if (-not (Test-Path -LiteralPath $mainFile -PathType Leaf)) {
        throw "Plugin main file not found: $mainFile"
    }

    $tar = (Get-Command tar.exe -ErrorAction Stop).Source
    if ([string]::IsNullOrWhiteSpace($tar)) {
        throw 'tar.exe was not found.'
    }

    $targets = @(
        Get-ChildItem -LiteralPath $Root `
            -Recurse `
            -File `
            -Filter 'woocaplus-plugin.zip' `
            -ErrorAction Stop |
        Where-Object {
            $_.FullName -notlike "$PluginSource\*"
        } |
        Sort-Object FullName
    )

    if ($targets.Count -eq 0) {
        throw "No woocaplus-plugin.zip files found under: $Root"
    }

    Write-Host ''
    Write-Host 'WooCaPlus Plugin ZIP Distributor v5'
    Write-Host '==================================='
    Write-Host ('Workspace : ' + $Root)
    Write-Host ('Source    : ' + $PluginSource)
    Write-Host ('Archiver  : ' + $tar)
    Write-Host ('Targets   : ' + $targets.Count)
    Write-Host ''

    foreach ($target in $targets) {
        $relative = $target.FullName.Substring($Root.Length).TrimStart('\', '/')
        Write-Host ('  - ' + $relative)
    }

    Write-Host ''

    $tempZip = Join-Path $env:TEMP (
        'woocaplus-plugin-' + [guid]::NewGuid().ToString('N') + '.zip'
    )

    # IMPORTANT:
    # Run bsdtar directly while current directory is the workspace root.
    # The call operator preserves "Woocaplus WP Plugin" as ONE argument.
    Push-Location -LiteralPath $Root
    try {
        & $tar `
            -a `
            -c `
            -f $tempZip `
            '--exclude=.git' `
            '--exclude=.github' `
            '--exclude=.idea' `
            '--exclude=.vscode' `
            '--exclude=node_modules' `
            '--exclude=vendor' `
            '--' `
            $PluginDirName

        $tarExitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }

    if ($tarExitCode -ne 0) {
        throw "tar.exe failed with exit code $tarExitCode."
    }

    if (-not (Test-Path -LiteralPath $tempZip -PathType Leaf)) {
        throw 'Plugin ZIP was not created.'
    }

    $zipInfo = Get-Item -LiteralPath $tempZip
    if ($zipInfo.Length -le 0) {
        throw 'Plugin ZIP is empty.'
    }

    Add-Type -AssemblyName System.IO.Compression.FileSystem

    $archive = [System.IO.Compression.ZipFile]::OpenRead($tempZip)
    try {
        $entries = @($archive.Entries)

        if ($entries.Count -eq 0) {
            throw 'Plugin ZIP contains no entries.'
        }

        $normalizedNames = @(
            $entries | ForEach-Object {
                $_.FullName.Replace('\', '/')
            }
        )

        $rootPrefix = $PluginDirName + '/'
        $expectedMain = $rootPrefix + 'woocaplus-crm-connector.php'

        if ($normalizedNames -notcontains $expectedMain) {
            throw (
                'ZIP layout validation failed. Missing: ' +
                $expectedMain
            )
        }

        $badEntries = @(
            $normalizedNames | Where-Object {
                $_ -and
                $_ -ne $PluginDirName -and
                $_ -ne ($PluginDirName + '/') -and
                -not $_.StartsWith(
                    $rootPrefix,
                    [System.StringComparison]::OrdinalIgnoreCase
                )
            }
        )

        if ($badEntries.Count -gt 0) {
            throw (
                'ZIP layout validation failed. Entry outside plugin root: ' +
                $badEntries[0]
            )
        }

        $badTor = @(
            $normalizedNames | Where-Object {
                $_.StartsWith(
                    'tor/',
                    [System.StringComparison]::OrdinalIgnoreCase
                )
            }
        )

        if ($badTor.Count -gt 0) {
            throw 'Malformed tor/ root detected.'
        }
    }
    finally {
        $archive.Dispose()
    }

    $hash = (
        Get-FileHash -LiteralPath $tempZip -Algorithm SHA256
    ).Hash

    Write-Host 'ZIP layout verified.'
    Write-Host ('Root   : ' + $PluginDirName + '/')
    Write-Host ('Main   : ' + $expectedMain)
    Write-Host ('Size   : ' + $zipInfo.Length + ' bytes')
    Write-Host ('SHA256 : ' + $hash)
    Write-Host ''

    $replaced = 0

    foreach ($target in $targets) {
        Copy-Item `
            -LiteralPath $tempZip `
            -Destination $target.FullName `
            -Force

        $targetHash = (
            Get-FileHash -LiteralPath $target.FullName -Algorithm SHA256
        ).Hash

        if ($targetHash -ne $hash) {
            throw "SHA256 verification failed: $($target.FullName)"
        }

        $relative = $target.FullName.Substring($Root.Length).TrimStart('\', '/')
        Write-Host ('[OK] ' + $relative)
        $replaced++
    }

    Write-Host ''
    Write-Host ('Replaced : ' + $replaced)
    Write-Host ('SHA256   : ' + $hash)
    Write-Host ''

    exit 0
}
catch {
    Write-Host ''
    Write-Host '[POWERSHELL ERROR]'
    Write-Host $_.Exception.Message

    if ($null -ne $_.InvocationInfo) {
        Write-Host $_.InvocationInfo.PositionMessage
    }

    exit 1
}
finally {
    if ($null -ne $tempZip -and (Test-Path -LiteralPath $tempZip)) {
        Remove-Item `
            -LiteralPath $tempZip `
            -Force `
            -ErrorAction SilentlyContinue
    }
}
