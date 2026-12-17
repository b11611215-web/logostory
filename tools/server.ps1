# 로고스토리용 작은 웹 서버 (윈도우 PowerShell, 설치 필요 없음)
$root = Split-Path -Parent $PSScriptRoot
$port = 8000
$listener = $null
for ($p = 8000; $p -le 8020; $p++) {
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://localhost:$p/")
    $l.Start()
    $listener = $l; $port = $p; break
  } catch { }
}
if (-not $listener) { Write-Host "빈 포트를 찾지 못했어요."; Read-Host; exit }

$url = "http://localhost:$port/"
Write-Host ""
Write-Host "  로고스토리 서버가 켜졌어요: $url"
Write-Host "  퀴즈 검사 도구: ${url}tools/quiz-check.html"
Write-Host "  게임을 하는 동안 이 창을 닫지 마세요."
Write-Host ""
Start-Process $url

$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8';
           '.css'='text/css; charset=utf-8'; '.png'='image/png'; '.woff2'='font/woff2'; '.txt'='text/plain; charset=utf-8'; '.md'='text/plain; charset=utf-8' }

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
  if ($path.EndsWith('/')) { $path += 'index.html' }
  $file = Join-Path $root ($path.TrimStart('/'))
  $res = $ctx.Response
  if ($path.Contains('..') -or -not (Test-Path $file -PathType Leaf)) {
    $res.StatusCode = 404
  } else {
    $bytes = [System.IO.File]::ReadAllBytes($file)
    $ext = [System.IO.Path]::GetExtension($file).ToLower()
    if ($mime.ContainsKey($ext)) { $res.ContentType = $mime[$ext] }
    $res.Headers.Add('Cache-Control', 'no-store')
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  }
  $res.Close()
}
