@echo off
setlocal EnableExtensions
chcp 65001 >nul

rem ============================================================
rem Universal Normalized Project Structure Exporter - v3
rem
rem Supports:
rem Next.js, NestJS, Vite, React, Vue, Nuxt, Svelte/SvelteKit,
rem Angular, Astro, Remix, Express, Fastify, Expo, React Native,
rem Laravel, Symfony, CodeIgniter, WordPress, generic PHP,
rem Django, FastAPI, Flask, Rails, Go, Rust, .NET, Maven, Gradle,
rem and unknown/generic projects.
rem
rem Put this BAT in the root of the workspace and run it.
rem Output: PROJECT-STRUCTURE-NORMALIZED.txt
rem ============================================================

set "MAX_DEPTH=12"

for %%I in ("%~dp0.") do set "ROOT=%%~fI"

set "OUT=%ROOT%\PROJECT-STRUCTURE-NORMALIZED.txt"
set "TMP_PS1=%TEMP%\project_structure_%RANDOM%_%RANDOM%.ps1"

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$self = Get-Content -LiteralPath '%~f0';" ^
  "$marker = [Array]::IndexOf($self, '#__POWERSHELL__');" ^
  "if ($marker -lt 0) { exit 2 };" ^
  "$self[($marker + 1)..($self.Length - 1)] | Set-Content -LiteralPath '%TMP_PS1%' -Encoding UTF8"

if errorlevel 1 (
    echo.
    echo [ERROR] Could not prepare PowerShell scanner.
    pause
    exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%TMP_PS1%" ^
  -Root "%ROOT%" ^
  -Output "%OUT%" ^
  -MaxDepth %MAX_DEPTH%

set "EXITCODE=%ERRORLEVEL%"
del /q "%TMP_PS1%" >nul 2>&1

if not "%EXITCODE%"=="0" (
    echo.
    echo [ERROR] Structure export failed. Exit code: %EXITCODE%
    pause
    exit /b %EXITCODE%
)

echo.
echo ============================================================
echo DONE
echo %OUT%
echo ============================================================
echo.
pause
exit /b 0

#__POWERSHELL__
param(
    [Parameter(Mandatory = $true)]
    [string]$Root,

    [Parameter(Mandatory = $true)]
    [string]$Output,

    [int]$MaxDepth = 12
)

$ErrorActionPreference = 'Stop'

try {
    $Root = [System.IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
    $Output = [System.IO.Path]::GetFullPath($Output)

    $IgnoreDirs = @(
        '.git', '.svn', '.hg',
        'node_modules', 'vendor',
        '.next', '.nuxt', '.output',
        '.svelte-kit', '.angular', '.vite',
        '.turbo', '.cache', '.parcel-cache',
        '.vercel', '.netlify',
        'dist', 'build', 'out', 'coverage',
        'tmp', 'temp',
        '__pycache__', '.pytest_cache', '.mypy_cache',
        '.ruff_cache', '.tox', '.venv', 'venv', 'env',
        'Pods', 'DerivedData',
        '.gradle', '.idea',
        'obj', 'target'
    )

    $IgnoreFiles = @(
        '.DS_Store',
        'Thumbs.db',
        'desktop.ini',
        'PROJECT-STRUCTURE-NORMALIZED.txt'
    )

    function Get-RelativePathSafe {
        param([string]$FullPath)

        if ([string]::IsNullOrWhiteSpace($FullPath)) {
            return ''
        }

        if ($FullPath.Length -le $Root.Length) {
            return ''
        }

        return $FullPath.Substring($Root.Length).TrimStart('\', '/')
    }

    function Test-Ignored {
        param($Item)

        if ($null -eq $Item) {
            return $true
        }

        if ($Item.PSIsContainer) {
            if ($IgnoreDirs -contains $Item.Name) {
                return $true
            }
        }
        else {
            if ($IgnoreFiles -contains $Item.Name) {
                return $true
            }

            if ($Item.Extension -ieq '.log') {
                return $true
            }
        }

        $rel = (Get-RelativePathSafe -FullPath $Item.FullName).Replace('\', '/')

        $pathPatterns = @(
            '(^|/)storage/framework(/|$)',
            '(^|/)storage/logs(/|$)',
            '(^|/)bootstrap/cache(/|$)',
            '(^|/)wp-content/cache(/|$)',
            '(^|/)wp-content/upgrade(/|$)',
            '(^|/)wp-content/uploads(/|$)',
            '(^|/)android/\.gradle(/|$)',
            '(^|/)android/app/build(/|$)',
            '(^|/)ios/Pods(/|$)'
        )

        foreach ($pattern in $pathPatterns) {
            if ($rel -match $pattern) {
                return $true
            }
        }

        return $false
    }

    function Read-TextSafe {
        param([string]$Path)

        try {
            if (Test-Path -LiteralPath $Path -PathType Leaf) {
                return [string](Get-Content -LiteralPath $Path -Raw -ErrorAction Stop)
            }
        }
        catch {}

        return ''
    }

    function Read-JsonSafe {
        param([string]$Path)

        try {
            if (Test-Path -LiteralPath $Path -PathType Leaf) {
                return (Get-Content -LiteralPath $Path -Raw -ErrorAction Stop | ConvertFrom-Json)
            }
        }
        catch {}

        return $null
    }

    function Test-Package {
        param(
            $PackageJson,
            [string]$Name
        )

        if ($null -eq $PackageJson) {
            return $false
        }

        foreach ($sectionName in @(
            'dependencies',
            'devDependencies',
            'peerDependencies',
            'optionalDependencies'
        )) {
            $section = $PackageJson.$sectionName

            if ($null -eq $section) {
                continue
            }

            $names = @($section.PSObject.Properties.Name)

            if ($names -contains $Name) {
                return $true
            }
        }

        return $false
    }

    function Test-PackagePrefix {
        param(
            $PackageJson,
            [string]$Prefix
        )

        if ($null -eq $PackageJson) {
            return $false
        }

        foreach ($sectionName in @(
            'dependencies',
            'devDependencies',
            'peerDependencies',
            'optionalDependencies'
        )) {
            $section = $PackageJson.$sectionName

            if ($null -eq $section) {
                continue
            }

            foreach ($name in @($section.PSObject.Properties.Name)) {
                if ([string]$name -like ($Prefix + '*')) {
                    return $true
                }
            }
        }

        return $false
    }

    function Test-AnyTopFile {
        param(
            [string]$Path,
            [string[]]$Patterns
        )

        foreach ($pattern in @($Patterns)) {
            $match = @(
                Get-ChildItem -LiteralPath $Path `
                    -Filter $pattern `
                    -File `
                    -ErrorAction SilentlyContinue
            )

            if ($match.Count -gt 0) {
                return $true
            }
        }

        return $false
    }

    function Add-Label {
        param(
            [System.Collections.ArrayList]$List,
            [string]$Value
        )

        if (-not ($List -contains $Value)) {
            [void]$List.Add($Value)
        }
    }

    function Get-Frameworks {
        param([string]$Path)

        $labels = [System.Collections.ArrayList]::new()
        $pkg = Read-JsonSafe -Path (Join-Path $Path 'package.json')

        # JavaScript / TypeScript
        if (
            (Test-Package $pkg 'next') -or
            (Test-AnyTopFile $Path @(
                'next.config.js',
                'next.config.mjs',
                'next.config.cjs',
                'next.config.ts'
            ))
        ) {
            Add-Label $labels 'Next.js'
        }

        if (
            (Test-Package $pkg '@nestjs/core') -or
            (Test-Path -LiteralPath (Join-Path $Path 'nest-cli.json'))
        ) {
            Add-Label $labels 'NestJS'
        }

        if (
            (Test-Package $pkg 'vite') -or
            (Test-AnyTopFile $Path @(
                'vite.config.js',
                'vite.config.mjs',
                'vite.config.cjs',
                'vite.config.ts'
            ))
        ) {
            Add-Label $labels 'Vite'
        }

        if (
            (Test-Package $pkg 'nuxt') -or
            (Test-AnyTopFile $Path @(
                'nuxt.config.js',
                'nuxt.config.ts',
                'nuxt.config.mjs'
            ))
        ) {
            Add-Label $labels 'Nuxt'
        }

        if (
            (Test-Package $pkg '@sveltejs/kit') -or
            (Test-AnyTopFile $Path @(
                'svelte.config.js',
                'svelte.config.ts'
            ))
        ) {
            Add-Label $labels 'SvelteKit'
        }

        if (
            (Test-Package $pkg '@angular/core') -or
            (Test-Path -LiteralPath (Join-Path $Path 'angular.json'))
        ) {
            Add-Label $labels 'Angular'
        }

        if (
            (Test-Package $pkg 'astro') -or
            (Test-AnyTopFile $Path @(
                'astro.config.js',
                'astro.config.mjs',
                'astro.config.ts'
            ))
        ) {
            Add-Label $labels 'Astro'
        }

        if (
            (Test-PackagePrefix $pkg '@remix-run/') -or
            (Test-AnyTopFile $Path @(
                'remix.config.js',
                'remix.config.mjs'
            ))
        ) {
            Add-Label $labels 'Remix'
        }

        if (Test-Package $pkg 'react') {
            Add-Label $labels 'React'
        }

        if (Test-Package $pkg 'vue') {
            Add-Label $labels 'Vue'
        }

        if (Test-Package $pkg 'svelte') {
            Add-Label $labels 'Svelte'
        }

        if (Test-Package $pkg 'solid-js') {
            Add-Label $labels 'SolidJS'
        }

        if (Test-Package $pkg 'preact') {
            Add-Label $labels 'Preact'
        }

        if (Test-Package $pkg 'electron') {
            Add-Label $labels 'Electron'
        }

        if (Test-Package $pkg 'expo') {
            Add-Label $labels 'Expo'
        }

        if (Test-Package $pkg 'react-native') {
            Add-Label $labels 'React Native'
        }

        if (Test-Package $pkg 'express') {
            Add-Label $labels 'Express'
        }

        if (Test-Package $pkg 'fastify') {
            Add-Label $labels 'Fastify'
        }

        if (Test-Package $pkg 'koa') {
            Add-Label $labels 'Koa'
        }

        if (Test-Package $pkg 'hono') {
            Add-Label $labels 'Hono'
        }

        if (Test-Package $pkg '@adonisjs/core') {
            Add-Label $labels 'AdonisJS'
        }

        if ($null -ne $pkg -and $labels.Count -eq 0) {
            Add-Label $labels 'Node.js / JavaScript'
        }

        # PHP / Composer
        $composerPath = Join-Path $Path 'composer.json'
        $composer = Read-TextSafe -Path $composerPath

        if (
            (Test-Path -LiteralPath (Join-Path $Path 'artisan')) -or
            ($composer -match '"laravel/framework"')
        ) {
            Add-Label $labels 'Laravel'
        }

        if ($composer -match '"symfony/framework-bundle"') {
            Add-Label $labels 'Symfony'
        }

        if (
            (Test-Path -LiteralPath (Join-Path $Path 'spark')) -or
            ($composer -match '"codeigniter4/framework"')
        ) {
            Add-Label $labels 'CodeIgniter'
        }

        # WordPress
        if (Test-Path -LiteralPath (Join-Path $Path 'wp-config.php')) {
            Add-Label $labels 'WordPress'
        }
        else {
            foreach ($phpFile in @(
                Get-ChildItem -LiteralPath $Path `
                    -Filter '*.php' `
                    -File `
                    -ErrorAction SilentlyContinue
            )) {
                $head = ''

                try {
                    $head = @(
                        Get-Content -LiteralPath $phpFile.FullName `
                            -TotalCount 80 `
                            -ErrorAction Stop
                    ) -join "`n"
                }
                catch {}

                if ($head -match '(?im)^\s*\*?\s*Plugin Name\s*:') {
                    Add-Label $labels 'WordPress Plugin'
                    break
                }
            }

            $styleCss = Join-Path $Path 'style.css'

            if (Test-Path -LiteralPath $styleCss) {
                $styleHead = ''

                try {
                    $styleHead = @(
                        Get-Content -LiteralPath $styleCss `
                            -TotalCount 80 `
                            -ErrorAction Stop
                    ) -join "`n"
                }
                catch {}

                if ($styleHead -match '(?im)^\s*\*?\s*Theme Name\s*:') {
                    Add-Label $labels 'WordPress Theme'
                }
            }
        }

        if (
            (Test-Path -LiteralPath $composerPath) -and
            -not ($labels -contains 'Laravel') -and
            -not ($labels -contains 'Symfony') -and
            -not ($labels -contains 'CodeIgniter')
        ) {
            Add-Label $labels 'PHP / Composer'
        }
        elseif (
            (Test-AnyTopFile $Path @('*.php')) -and
            $labels.Count -eq 0
        ) {
            Add-Label $labels 'PHP'
        }

        # Python
        $requirements = Read-TextSafe -Path (Join-Path $Path 'requirements.txt')
        $pyproject = Read-TextSafe -Path (Join-Path $Path 'pyproject.toml')

        if (
            (Test-Path -LiteralPath (Join-Path $Path 'manage.py')) -or
            ($requirements -match '(?im)^\s*django([=<>~! ]|$)') -or
            ($pyproject -match '(?im)django')
        ) {
            Add-Label $labels 'Django'
        }

        if (
            ($requirements -match '(?im)^\s*fastapi([=<>~! ]|$)') -or
            ($pyproject -match '(?im)fastapi')
        ) {
            Add-Label $labels 'FastAPI'
        }

        if (
            ($requirements -match '(?im)^\s*flask([=<>~! ]|$)') -or
            ($pyproject -match '(?im)flask')
        ) {
            Add-Label $labels 'Flask'
        }

        # Ruby
        $gemfile = Read-TextSafe -Path (Join-Path $Path 'Gemfile')

        if ($gemfile -match '(?im)^\s*gem\s+[''"]rails[''"]') {
            Add-Label $labels 'Ruby on Rails'
        }

        # Go / Rust / .NET / JVM
        if (Test-Path -LiteralPath (Join-Path $Path 'go.mod')) {
            Add-Label $labels 'Go'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'Cargo.toml')) {
            Add-Label $labels 'Rust'
        }

        if (
            @(
                Get-ChildItem -LiteralPath $Path `
                    -Filter '*.csproj' `
                    -File `
                    -ErrorAction SilentlyContinue
            ).Count -gt 0
        ) {
            Add-Label $labels '.NET'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'pom.xml')) {
            Add-Label $labels 'Maven / JVM'
        }

        if (
            (Test-Path -LiteralPath (Join-Path $Path 'build.gradle')) -or
            (Test-Path -LiteralPath (Join-Path $Path 'build.gradle.kts'))
        ) {
            Add-Label $labels 'Gradle / JVM'
        }

        if ($labels.Count -eq 0) {
            $topFiles = @(
                Get-ChildItem -LiteralPath $Path `
                    -File `
                    -ErrorAction SilentlyContinue
            )

            if ($topFiles.Count -gt 0) {
                $nonDocs = @(
                    $topFiles | Where-Object {
                        $_.Extension -notin @(
                            '.md', '.mdx', '.txt', '.pdf', '.docx'
                        )
                    }
                )

                if ($nonDocs.Count -eq 0) {
                    Add-Label $labels 'Documentation'
                }
            }
        }

        if ($labels.Count -eq 0) {
            Add-Label $labels 'Generic / Unknown'
        }

        return (@($labels) -join ' + ')
    }

    function Get-PackageManager {
        param([string]$Path)

        if (Test-Path -LiteralPath (Join-Path $Path 'pnpm-lock.yaml')) {
            return 'pnpm'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'yarn.lock')) {
            return 'Yarn'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'package-lock.json')) {
            return 'npm'
        }

        if (
            (Test-Path -LiteralPath (Join-Path $Path 'bun.lockb')) -or
            (Test-Path -LiteralPath (Join-Path $Path 'bun.lock'))
        ) {
            return 'Bun'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'composer.lock')) {
            return 'Composer'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'poetry.lock')) {
            return 'Poetry'
        }

        if (Test-Path -LiteralPath (Join-Path $Path 'Pipfile.lock')) {
            return 'Pipenv'
        }

        return '-'
    }

    function Write-Tree {
        param(
            [string]$Path,
            [string]$Prefix = '',
            [int]$Depth = 0
        )

        if ($MaxDepth -gt 0 -and $Depth -ge $MaxDepth) {
            Add-Content -LiteralPath $Output `
                -Value ($Prefix + '\-- ... [max depth reached]') `
                -Encoding UTF8
            return
        }

        $items = @(
            Get-ChildItem -LiteralPath $Path `
                -Force `
                -ErrorAction SilentlyContinue |
            Where-Object {
                -not (Test-Ignored -Item $_)
            } |
            Sort-Object `
                @{ Expression = { -not $_.PSIsContainer } }, `
                Name
        )

        for ($i = 0; $i -lt $items.Count; $i++) {
            $item = $items[$i]
            $isLast = ($i -eq ($items.Count - 1))

            if ($isLast) {
                $branch = '\-- '
            }
            else {
                $branch = '+-- '
            }

            if ($item.PSIsContainer) {
                $suffix = '/'
            }
            else {
                $suffix = ''
            }

            Add-Content -LiteralPath $Output `
                -Value ($Prefix + $branch + $item.Name + $suffix) `
                -Encoding UTF8

            if ($item.PSIsContainer) {
                if ($isLast) {
                    $childPrefix = $Prefix + '    '
                }
                else {
                    $childPrefix = $Prefix + '|   '
                }

                Write-Tree `
                    -Path $item.FullName `
                    -Prefix $childPrefix `
                    -Depth ($Depth + 1)
            }
        }
    }

    if (Test-Path -LiteralPath $Output) {
        Remove-Item -LiteralPath $Output -Force
    }

    $now = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    $rootName = Split-Path -Leaf $Root
    $rootFramework = Get-Frameworks -Path $Root
    $rootPackageManager = Get-PackageManager -Path $Root

    @(
        '============================================================'
        'NORMALIZED PROJECT STRUCTURE'
        '============================================================'
        "Generated : $now"
        "Root      : $Root"
        "Max depth : $MaxDepth"
        ''
        'Generated/dependency folders are excluded automatically.'
        ''
        '============================================================'
        "WORKSPACE : $rootName"
        "DETECTED  : $rootFramework"
        "PACKAGE   : $rootPackageManager"
        '============================================================'
        ''
    ) | Set-Content -LiteralPath $Output -Encoding UTF8

    $topDirs = @(
        Get-ChildItem -LiteralPath $Root `
            -Directory `
            -Force `
            -ErrorAction SilentlyContinue |
        Where-Object {
            -not (Test-Ignored -Item $_)
        } |
        Sort-Object Name
    )

    foreach ($dir in $topDirs) {
        $framework = Get-Frameworks -Path $dir.FullName
        $packageManager = Get-PackageManager -Path $dir.FullName

        @(
            '------------------------------------------------------------'
            ('PROJECT  : ' + $dir.Name)
            ('PATH     : .\' + $dir.Name)
            ('DETECTED : ' + $framework)
            ('PACKAGE  : ' + $packageManager)
            '------------------------------------------------------------'
            ($dir.Name + '/')
        ) | Add-Content -LiteralPath $Output -Encoding UTF8

        Write-Tree -Path $dir.FullName

        Add-Content -LiteralPath $Output -Value '' -Encoding UTF8
    }

    $rootFiles = @(
        Get-ChildItem -LiteralPath $Root `
            -File `
            -Force `
            -ErrorAction SilentlyContinue |
        Where-Object {
            -not (Test-Ignored -Item $_) -and
            $_.FullName -ne $Output -and
            $_.FullName -ne $PSCommandPath
        } |
        Sort-Object Name
    )

    if ($rootFiles.Count -gt 0) {
        @(
            '------------------------------------------------------------'
            'ROOT FILES'
            '------------------------------------------------------------'
        ) | Add-Content -LiteralPath $Output -Encoding UTF8

        foreach ($file in $rootFiles) {
            Add-Content -LiteralPath $Output `
                -Value ('- ' + $file.Name) `
                -Encoding UTF8
        }

        Add-Content -LiteralPath $Output -Value '' -Encoding UTF8
    }

    @(
        '============================================================'
        'END OF NORMALIZED STRUCTURE'
        '============================================================'
    ) | Add-Content -LiteralPath $Output -Encoding UTF8

    Write-Host ''
    Write-Host '[OK] Normalized project structure generated:'
    Write-Host $Output
    Write-Host ''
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
