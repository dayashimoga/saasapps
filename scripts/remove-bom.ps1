$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
Get-ChildItem -Path . -Filter "package.json" -Recurse | ForEach-Object {
    $path = $_.FullName
    $content = [System.IO.File]::ReadAllText($path)
    [System.IO.File]::WriteAllText($path, $content, $utf8NoBom)
    Write-Host "Cleaned BOM from: $path"
}
