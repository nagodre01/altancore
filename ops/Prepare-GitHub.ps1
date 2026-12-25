# Single-branch deployment preparation for Windows.
# This script never force-pushes, deletes remote branches, deploys production or reads credentials.
param(
 [Parameter(Mandatory=$true)][string]$RepoFolder,
 [switch]$Push
)
$ErrorActionPreference='Stop'
$PackageRoot=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Expected='https://github.com/nagodre01/altancore.git'
$Branch='restore/v13-'+(Get-Date -Format 'yyyyMMdd-HHmmss')
function Run-Git { & git @args; if($LASTEXITCODE -ne 0){throw "Git komutu basarisiz: $args"} }
if(-not (Get-Command git -ErrorAction SilentlyContinue)){throw 'Git veya GitHub Desktop kurulumu gerekli.'}
if(-not (Get-Command node -ErrorAction SilentlyContinue)){throw 'Node.js 24 LTS veya daha yeni surum gerekli.'}
$NodeMajor=[int]((& node -p "process.versions.node.split('.')[0]").Trim())
if($NodeMajor -lt 24){throw 'Node.js 24 LTS veya daha yeni surum gerekli.'}
Push-Location $PackageRoot
try {
 & node scripts/verify.mjs
 if($LASTEXITCODE -ne 0){throw 'V13 paket dogrulamasi basarisiz.'}
} finally {Pop-Location}
if(-not (Test-Path $RepoFolder)){
 Run-Git clone $Expected $RepoFolder
}
$Repo=(Resolve-Path $RepoFolder).Path
$Remote=(& git -C $Repo remote get-url origin)
if($LASTEXITCODE -ne 0 -or $Remote -notmatch '^(https://github\.com/|git@github\.com:)nagodre01/altancore(\.git)?$'){throw 'Bu klasor beklenen altancore deposu degil.'}
$Status=(& git -C $Repo status --porcelain)
if($LASTEXITCODE -ne 0 -or $Status){throw 'Depoda kaydedilmemis degisiklikler var. Once bunlari kaydedin veya yeni bir klasore klonlayin.'}
Run-Git -C $Repo switch -c $Branch
# All old tracked files remain recoverable in the previous commit.
# Preserve any pre-existing public tree outside this clone instead of deleting it.
$TargetPublic=Join-Path $Repo 'public'
if(Test-Path $TargetPublic){
 $Backup=Join-Path (Split-Path $Repo -Parent) ('ALTANCORE_previous_public_'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
 Move-Item -LiteralPath $TargetPublic -Destination $Backup
 Write-Host "Onceki public klasoru korundu: $Backup"
}
Copy-Item -LiteralPath (Join-Path $PackageRoot 'public') -Destination $TargetPublic -Recurse
foreach($folder in @('scripts','ops','docs','.github')){
 $source=Join-Path $PackageRoot $folder
 Get-ChildItem -LiteralPath $source -File -Recurse -Force | ForEach-Object {
  $rel=$_.FullName.Substring($PackageRoot.Length+1)
  $dest=Join-Path $Repo $rel
  $parent=Split-Path $dest -Parent
  if(-not(Test-Path $parent)){New-Item -ItemType Directory -Path $parent -Force|Out-Null}
  Copy-Item -LiteralPath $_.FullName -Destination $dest -Force
 }
}
foreach($name in @('package.json','wrangler.jsonc','release-manifest.json','v12-source-lock.json','README.md','.gitignore','.gitattributes','.node-version')){
 Copy-Item -LiteralPath (Join-Path $PackageRoot $name) -Destination (Join-Path $Repo $name) -Force
}
Push-Location $Repo
try {
 & node scripts/verify.mjs
 if($LASTEXITCODE -ne 0){throw 'Depo dogrulamasi basarisiz. Commit olusturulmadi.'}
 Run-Git add -- public scripts ops docs .github/workflows/altancore-v13-validate.yml package.json wrangler.jsonc release-manifest.json v12-source-lock.json README.md .gitignore .gitattributes .node-version
 Run-Git diff --cached --stat
 Run-Git commit -m 'AltanCore BC01 V13 restoration and release pipeline'
 if($Push){
  # Explicit opt-in; this is a new branch, not production.
  Run-Git push -u origin $Branch
  Write-Host "Onizleme dali gonderildi: $Branch"
 } else {
  Write-Host "Commit hazir. GitHub Desktop ile Publish branch tusuna basin: $Branch"
 }
 Write-Host 'Cloudflare public/ dizini icin onizleme ve testleri onaylamadan main dalina birlestirmeyin.'
} finally {Pop-Location}
