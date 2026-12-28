param([string]$State, [string]$Blender, [switch]$Cpu)
$ErrorActionPreference = 'Stop'
if (-not $Blender) {
    $cmd = Get-Command blender.exe -ErrorAction SilentlyContinue
    if ($cmd) { $Blender = $cmd.Source }
    else {
        $Blender = Get-ChildItem "$env:ProgramFiles\Blender Foundation\Blender 4.*\blender.exe" -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
    }
}
if (-not $Blender) { throw 'Please specify -Blender with the full path to Blender 4.3.' }
$out = Join-Path $PSScriptRoot ("Watch-" + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$parameters = @('--background','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',(Join-Path $PSScriptRoot 'render.py'),'--','--out',$out,'--samples','96')
if ($State) { $parameters += @('--state',(Resolve-Path -LiteralPath $State).Path) }
if (-not $Cpu) { $parameters += '--gpu' }
& $Blender @parameters
if ($LASTEXITCODE -ne 0) { throw 'Render failed. Review Blender output or retry with -Cpu.' }
Write-Output $out
