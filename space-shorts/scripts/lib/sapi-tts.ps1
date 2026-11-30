param(
  [Parameter(Mandatory = $true)][string]$TextFile,
  [Parameter(Mandatory = $true)][string]$OutFile,
  [string]$Voice = "",
  [int]$Rate = 0
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
if ($Voice -ne "") {
  try { $s.SelectVoice($Voice) } catch {
    Write-Host "WARN: voice '$Voice' not found; using default '$($s.Voice.Name)'"
  }
}
$s.Rate = $Rate
$text = [System.IO.File]::ReadAllText($TextFile)
$s.SetOutputToWaveFile($OutFile)
$s.Speak($text)
$s.Dispose()
Write-Host "wrote $OutFile"
