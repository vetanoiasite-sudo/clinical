<#
  Restores database\GarasClinicalDemo.bak into SQL Server LocalDB as
  "GarasClinicalDemo" - the database the API's appsettings.json points at:
    Server=(localdb)\MSSQLLocalDB;Database=GarasClinicalDemo;Trusted_Connection=True;...

  Usage: double-click restore-db.cmd (or run this script in PowerShell).
    -Force   overwrite an existing GarasClinicalDemo without asking
             (a safety backup of it is still taken first).
#>
param(
    [string]$Server     = '(localdb)\MSSQLLocalDB',
    [string]$Database   = 'GarasClinicalDemo',
    [string]$BackupFile = '',
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
if (-not $BackupFile) { $BackupFile = Join-Path $PSScriptRoot 'GarasClinicalDemo.bak' }
Add-Type -AssemblyName System.Data

function Q([string]$s) { "N'" + $s.Replace("'", "''") + "'" }     # T-SQL string literal
function B([string]$s) { '[' + $s.Replace(']', ']]') + ']' }       # T-SQL identifier

function Invoke-Sql([string]$sql) {
    $cmd = $script:conn.CreateCommand()
    $cmd.CommandText = $sql
    $cmd.CommandTimeout = 0
    $table = New-Object System.Data.DataTable
    $reader = $cmd.ExecuteReader()
    try { $table.Load($reader) } finally { $reader.Close() }
    return ,$table
}

function Invoke-SqlExec([string]$sql) {
    $cmd = $script:conn.CreateCommand()
    $cmd.CommandText = $sql
    $cmd.CommandTimeout = 0
    [void]$cmd.ExecuteNonQuery()
}

function Invoke-SqlScalar([string]$sql) {
    $cmd = $script:conn.CreateCommand()
    $cmd.CommandText = $sql
    $cmd.CommandTimeout = 0
    return $cmd.ExecuteScalar()
}

Write-Host ''
Write-Host "== Restore $Database ==" -ForegroundColor Cyan
Write-Host "Backup : $BackupFile"
Write-Host "Server : $Server"
Write-Host ''

if (-not (Test-Path -LiteralPath $BackupFile)) {
    throw "Backup file not found: $BackupFile"
}
$BackupFile = (Resolve-Path -LiteralPath $BackupFile).ProviderPath

# 1) Make sure the LocalDB instance exists and is running.
if ($Server -like '(localdb)\*') {
    $instance = $Server.Substring('(localdb)\'.Length)
    $sqlLocalDb = Get-Command SqlLocalDB.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Path -First 1
    if (-not $sqlLocalDb) {
        $sqlLocalDb = Get-ChildItem 'C:\Program Files\Microsoft SQL Server\*\Tools\Binn\SqlLocalDB.exe' -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending | Select-Object -ExpandProperty FullName -First 1
    }
    if ($sqlLocalDb) {
        & $sqlLocalDb start $instance | Out-Host
    } else {
        Write-Host 'SqlLocalDB.exe not found - is SQL Server Express LocalDB installed?' -ForegroundColor Yellow
        Write-Host 'Trying to connect anyway...' -ForegroundColor Yellow
    }
}

# 2) Connect to master.
$script:conn = New-Object System.Data.SqlClient.SqlConnection "Server=$Server;Database=master;Integrated Security=True;Connect Timeout=60"
$script:conn.Open()
try {
    $ver = Invoke-SqlScalar "SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(50)) + N' ' + CAST(SERVERPROPERTY('Edition') AS nvarchar(100))"
    Write-Host "Connected: SQL Server $ver" -ForegroundColor Green

    # 3) Read the logical file names stored in the backup.
    $files = Invoke-Sql "RESTORE FILELISTONLY FROM DISK = $(Q $BackupFile)"
    $dataLogical = ($files | Where-Object { $_.Type -eq 'D' } | Select-Object -First 1).LogicalName
    $logLogical  = ($files | Where-Object { $_.Type -eq 'L' } | Select-Object -First 1).LogicalName
    if (-not $dataLogical -or -not $logLogical) { throw 'Could not read the data/log file names from the backup.' }

    $exists = [bool](Invoke-SqlScalar "SELECT CASE WHEN DB_ID($(Q $Database)) IS NULL THEN 0 ELSE 1 END")

    if ($exists) {
        # Restore over the existing database, keeping its current file locations.
        $dataPath = Invoke-SqlScalar "SELECT TOP 1 physical_name FROM sys.master_files WHERE database_id = DB_ID($(Q $Database)) AND type = 0 ORDER BY file_id"
        $logPath  = Invoke-SqlScalar "SELECT TOP 1 physical_name FROM sys.master_files WHERE database_id = DB_ID($(Q $Database)) AND type = 1 ORDER BY file_id"

        Write-Host ''
        Write-Host "Database '$Database' already exists on this server." -ForegroundColor Yellow
        Write-Host 'Its current contents will be REPLACED by the backup.'
        if (-not $Force) {
            $answer = Read-Host 'Type Y to continue (a safety backup is taken first)'
            if ($answer -notmatch '^[Yy]') { Write-Host 'Cancelled - nothing was changed.'; return }
        }

        $safetyDir = Join-Path $PSScriptRoot 'backups'
        New-Item -ItemType Directory -Force -Path $safetyDir | Out-Null
        $safety = Join-Path $safetyDir ("{0}_before_restore_{1}.bak" -f $Database, (Get-Date -Format 'yyyyMMdd_HHmmss'))
        Write-Host "Safety backup -> $safety"
        Invoke-SqlExec "BACKUP DATABASE $(B $Database) TO DISK = $(Q $safety) WITH COPY_ONLY, INIT"

        # Kick out open connections (e.g. a running API) before overwriting.
        Invoke-SqlExec "ALTER DATABASE $(B $Database) SET OFFLINE WITH ROLLBACK IMMEDIATE"
        try {
            Invoke-SqlExec ("RESTORE DATABASE $(B $Database) FROM DISK = $(Q $BackupFile) WITH REPLACE, " +
                        "MOVE $(Q $dataLogical) TO $(Q $dataPath), MOVE $(Q $logLogical) TO $(Q $logPath)")
        } catch {
            try { Invoke-SqlExec "ALTER DATABASE $(B $Database) SET ONLINE" } catch {}
            throw
        }
    }
    else {
        # Fresh restore into the instance's default data folder.
        $dataDir = Invoke-SqlScalar "SELECT CAST(SERVERPROPERTY('InstanceDefaultDataPath') AS nvarchar(4000))"
        $logDir  = Invoke-SqlScalar "SELECT CAST(SERVERPROPERTY('InstanceDefaultLogPath') AS nvarchar(4000))"
        if ($dataDir -is [DBNull] -or -not $dataDir) { $dataDir = $env:USERPROFILE }
        if ($logDir  -is [DBNull] -or -not $logDir)  { $logDir  = $dataDir }

        $dataPath = Join-Path $dataDir "$Database.mdf"
        $logPath  = Join-Path $logDir  "${Database}_log.ldf"
        # Never overwrite stray .mdf/.ldf files that some other instance may own.
        if ((Test-Path -LiteralPath $dataPath) -or (Test-Path -LiteralPath $logPath)) {
            $stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
            $dataPath = Join-Path $dataDir "${Database}_$stamp.mdf"
            $logPath  = Join-Path $logDir  "${Database}_${stamp}_log.ldf"
        }

        Invoke-SqlExec ("RESTORE DATABASE $(B $Database) FROM DISK = $(Q $BackupFile) WITH " +
                    "MOVE $(Q $dataLogical) TO $(Q $dataPath), MOVE $(Q $logLogical) TO $(Q $logPath)")
    }

    # 4) The backup came from another PC - make the current Windows user the owner.
    try {
        Invoke-SqlExec ("DECLARE @s nvarchar(max) = N'ALTER AUTHORIZATION ON DATABASE::' + QUOTENAME($(Q $Database)) + N' TO ' + QUOTENAME(SUSER_SNAME()); EXEC(@s);")
    } catch { Write-Host "Note: could not change the database owner ($($_.Exception.Message))" -ForegroundColor Yellow }

    # 5) Quick check.
    $users      = Invoke-SqlScalar "SELECT COUNT(*) FROM $(B $Database).dbo.Users"
    $migration  = Invoke-SqlScalar "SELECT TOP 1 MigrationId FROM $(B $Database).dbo.__EFMigrationsHistory ORDER BY MigrationId DESC"

    Write-Host ''
    Write-Host "Done. '$Database' restored." -ForegroundColor Green
    Write-Host "  Data file : $dataPath"
    Write-Host "  Log file  : $logPath"
    Write-Host "  Users     : $users"
    Write-Host "  Migration : $migration"
}
finally {
    $script:conn.Close()
}
