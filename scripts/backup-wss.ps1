[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]+\.pooler\.supabase\.com$')][string]$PoolerHost,
    [string]$BackupRoot = (Join-Path $env:LOCALAPPDATA 'WSS-Backups')
)
$ErrorActionPreference = 'Stop'
foreach ($tool in 'pg_dump','pg_restore','psql') { Get-Command $tool -ErrorAction Stop | Out-Null }
$project = 'blpnxcnapirdhjtujimo'
$connection = @('-h',$PoolerHost,'-p','5432','-U',"postgres.$project",'-d','postgres')
$dir = Join-Path $BackupRoot ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$dump = Join-Path $dir 'database.dump'
$previousSSL = $env:PGSSLMODE
$previousPassword = $env:PGPASSWORD
$password = Read-Host 'Hasło bazy WSS (Database password)' -AsSecureString
try {
    $env:PGPASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
    $env:PGSSLMODE = 'require'
    & pg_dump @connection -w -Fc -f $dump
    if ($LASTEXITCODE) { throw 'Eksport bazy nie powiódł się.' }
    & pg_restore -l $dump | Out-Null
    if ($LASTEXITCODE) { throw 'Nie można odczytać spisu archiwum bazy.' }
    $query = "SELECT coalesce(json_agg(t),'[]') FROM (SELECT o.bucket_id AS bucket, o.name, (o.metadata->>'size')::bigint AS bytes, b.public FROM storage.objects o JOIN storage.buckets b ON b.id=o.bucket_id ORDER BY o.bucket_id,o.name) t"
    $json = & psql @connection -w -XAt -v ON_ERROR_STOP=1 -c $query
    if ($LASTEXITCODE) { throw 'Nie można pobrać spisu obiektów.' }
    $objects = @((($json -join '') | ConvertFrom-Json) | Where-Object { $_ })
    $media = Join-Path $dir 'objects'
    New-Item -ItemType Directory -Path $media | Out-Null
    $index = 0
    $manifest = @(foreach ($object in $objects) {
        if (!$object.public) { throw 'Wykryto prywatny zasobnik. Wymaga osobnego eksportu.' }
        $parts = @($object.bucket) + @($object.name.Split('/'))
        $key = ($parts | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
        $index++
        $file = "$index.bin"
        $path = Join-Path $media $file
        Invoke-WebRequest -UseBasicParsing -Uri "https://$project.supabase.co/storage/v1/object/public/$key" -OutFile $path
        if ((Get-Item $path).Length -ne $object.bytes) { throw "Niezgodny rozmiar obiektu $index." }
        [ordered]@{ bucket=$object.bucket; name=$object.name; file=$file; bytes=$object.bytes; sha256=(Get-FileHash $path).Hash }
    })
    $record = [ordered]@{ project=$project; commit='874b6fb7be726c5b7191ceb988228e06af9db553'; databaseSha256=(Get-FileHash $dump).Hash; objects=$manifest }
    $record | ConvertTo-Json -Depth 5 | Set-Content -Encoding UTF8 (Join-Path $dir 'manifest.json')
    Write-Output "Zapisano bazę i $index plików w $dir"
} finally {
    $env:PGPASSWORD = $previousPassword
    $env:PGSSLMODE = $previousSSL
    $password.Dispose()
}
