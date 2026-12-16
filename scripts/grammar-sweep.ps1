# Corpus-wide grammar quality sweep — Windows-native counterpart of
# grammar-sweep.sh. Parses every PL/SQL file under -Root with the grammar in
# -Grammar and reports clean-parse rate + ranked residual ERROR/MISSING
# construct clusters (shared backend: grammar_sweep_report.py).
#
# Usage:
#   .\scripts\grammar-sweep.ps1 -Root C:\git [-Grammar DIR]
#       [-Ext pkb,tpb,pks,tps] [-Limit N] [-Top N] [-Report FILE]
#
# Requires: tree-sitter CLI on PATH (npm i -g tree-sitter-cli), Python 3,
# and a C compiler for the CLI's one-time parser build per grammar.
# PowerShell 5.1 compatible.

param(
    [Parameter(Mandatory = $true)][string]$Root,
    [string]$Grammar = (Split-Path -Parent $PSScriptRoot),
    [string[]]$Ext = @("pkb", "tpb", "pks", "tps"),
    [int]$Limit = 0,
    [int]$Top = 30,
    [string]$Report = ""
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $Root))    { throw "corpus root not found: $Root" }
if (-not (Test-Path $Grammar)) { throw "grammar dir not found: $Grammar" }
if (-not (Get-Command tree-sitter -ErrorAction SilentlyContinue)) {
    throw "tree-sitter CLI not on PATH (npm i -g tree-sitter-cli)"
}
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) { $python = Get-Command py -ErrorAction SilentlyContinue }
if (-not $python) { throw "Python 3 not on PATH" }
$reportScript = Join-Path $PSScriptRoot "grammar_sweep_report.py"

Write-Host "root   : $Root"
Write-Host "grammar: $Grammar"
Write-Host "exts   : $($Ext -join ' ')"
Write-Host "limit  : $(if ($Limit -gt 0) { $Limit } else { 'none' })"

# Same skip-dirs as both LSP walkers + fixture/test/example dirs of the tool
# repos, so build copies and sample files don't pollute the corpus.
$excludeRe = '\\(target|bin|build|out|node_modules|\.git|fixtures|example)\\|\\test\\corpus\\'

$files = @()
foreach ($e in $Ext) {
    $files += Get-ChildItem -Path $Root -Recurse -File -Filter "*.$e" -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -notmatch $excludeRe } |
        ForEach-Object { $_.FullName }
}
$files = $files | Sort-Object -Unique
if ($Limit -gt 0) { $files = $files | Select-Object -First $Limit }
$total = $files.Count
Write-Host "files  : $total"
if ($total -eq 0) { throw "no files found" }
Write-Host "parsing... (first run per grammar compiles the parser once)"

$errFile = [System.IO.Path]::GetTempFileName()
$batchSize = 80
Push-Location $Grammar   # the CLI resolves the grammar from the cwd
try {
    $errLines = New-Object System.Collections.Generic.List[string]
    for ($i = 0; $i -lt $total; $i += $batchSize) {
        $end = [Math]::Min($i + $batchSize, $total) - 1
        $batch = $files[$i..$end]
        # -q prints one summary line only for files that fail to parse clean
        $out = & tree-sitter parse -q @batch 2>$null
        foreach ($line in @($out)) {
            if ($line -match '\((ERROR|MISSING) ') { $errLines.Add($line) }
        }
        Write-Progress -Activity "grammar sweep" -Status "$([Math]::Min($i + $batchSize, $total)) / $total" `
            -PercentComplete ((100 * ($i + $batchSize)) / [Math]::Max($total, 1))
    }
    Write-Progress -Activity "grammar sweep" -Completed
    [System.IO.File]::WriteAllLines($errFile, $errLines)
}
finally {
    Pop-Location
}

$result = & $python.Source $reportScript $errFile $total $Top
Remove-Item $errFile -ErrorAction SilentlyContinue

$result | ForEach-Object { $_ }
if ($Report) {
    $result | Set-Content -Path $Report -Encoding UTF8
    Write-Host "(report written to $Report)"
}
