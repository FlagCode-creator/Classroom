# Convert the math worksheet .docx files to PDF (into build\pdf\<course>\) using Word.
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)   # ...\2-2569
$out  = Join-Path $PSScriptRoot 'pdf'
$jobs = @(
  @{ code = '20000-1401'; dir = 'PowerPoint คณิตศาสตร์พื้นฐานอาชีพ ปวช\ใบงาน' },
  @{ code = '30000-1407'; dir = 'PowerPoint คณิตศาสตร์อุตสาหกรรม ปวส\ใบงาน' }
)
$word = New-Object -ComObject Word.Application
$word.Visible = $false
try {
  foreach ($j in $jobs) {
    $dst = Join-Path $out $j.code
    New-Item -ItemType Directory -Force $dst | Out-Null
    Get-ChildItem (Join-Path $root $j.dir) -Filter 'ใบงานที่*.docx' | ForEach-Object {
      $pdf = Join-Path $dst ($_.BaseName + '.pdf')
      $doc = $word.Documents.Open($_.FullName, $false, $true)
      $doc.ExportAsFixedFormat([string]$pdf, 17)
      $doc.Close([ref]0)
      Write-Output "ok $($j.code) $($_.BaseName)"
    }
  }
} finally { $word.Quit() }
