# Export the teacher's own slide decks (.pptx) to build/pdf/<code>/slides/<unit>.pdf through PowerPoint.
# Only decks made for this site are listed. Publisher decks must never be added here.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$term = Split-Path -Parent (Split-Path -Parent $here)
$decks = @{
  '20000-1401' = 'PowerPoint คณิตศาสตร์พื้นฐานอาชีพ ปวช'
  '30000-1407' = 'PowerPoint คณิตศาสตร์อุตสาหกรรม ปวส'
}
$app = New-Object -ComObject PowerPoint.Application
$wasOpen = $app.Presentations.Count
try {
  foreach ($code in $decks.Keys) {
    $out = Join-Path $here "pdf\$code\slides"
    New-Item -ItemType Directory -Force $out | Out-Null
    foreach ($f in Get-ChildItem (Join-Path $term $decks[$code]) -Filter *.pptx | Where-Object { $_.Name -notlike '~$*' }) {
      if ($f.BaseName -notmatch '(\d+)') { continue }
      $p = $app.Presentations.Open($f.FullName, -1, 0, 0)
      $p.SaveAs((Join-Path $out "$([int]$Matches[1]).pdf"), 32)
      $p.Close()
      Write-Output "$code $($f.Name)"
    }
  }
} finally { if ($wasOpen -eq 0) { $app.Quit() } }
