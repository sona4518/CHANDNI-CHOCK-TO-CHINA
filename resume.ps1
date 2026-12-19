$vault=Join-Path $env:LOCALAPPDATA 'CCTC';$credential=Join-Path $vault 'oa-credential.xml';
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if (!(Test-Path -LiteralPath $credential)) { throw "Activate an OpenAlex credential on this Windows profile first." }
try {
 $env:OPENALEX_API_KEY=[Net.NetworkCredential]::new('',(Import-Clixml -LiteralPath $credential)).Password
 node scholarly.mjs --history
 if ($LASTEXITCODE) {throw 'Collector stopped. Inspect catalogue checks before resuming.'}
} finally {
 Remove-Item Env:OPENALEX_API_KEY -ErrorAction SilentlyContinue
}
