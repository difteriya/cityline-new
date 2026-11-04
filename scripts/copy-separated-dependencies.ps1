$ErrorActionPreference='Stop'
$sourceRoot=Split-Path $PSScriptRoot -Parent
$parentRoot=Split-Path $sourceRoot -Parent
$maps=@(@{product='DifIntel';folder='apps/platform-api'},@{product='DifIntel';folder='apps/platform-admin'},@{product='DifCMS';folder='apps/cms-api'},@{product='DifCMS';folder='apps/cms-admin'},@{product='DifCMS';folder='packages/page-builder'})
foreach($map in $maps){
  $sourcePath=[IO.Path]::GetFullPath((Join-Path $sourceRoot ($map.folder+'/node_modules')))
  $productRoot=[IO.Path]::GetFullPath((Join-Path $parentRoot $map.product))
  $targetPath=[IO.Path]::GetFullPath((Join-Path $productRoot ($map.folder+'/node_modules')))
  if(-not $sourcePath.StartsWith($sourceRoot+[IO.Path]::DirectorySeparatorChar)-or -not $targetPath.StartsWith($productRoot+[IO.Path]::DirectorySeparatorChar)){throw 'Unexpected dependency path'}
  & robocopy $sourcePath $targetPath /E /MT:24 /R:0 /W:0 /XJ /XD (Join-Path $sourcePath '@cityline') /XF .package-lock.json /NFL /NDL /NJH /NJS /NP
  if($LASTEXITCODE -ge 8){throw "Dependency copy failed: $($map.product)/$($map.folder)"}
  Write-Output "$($map.product)/$($map.folder): dependency files copied; local links excluded"
}
$env:VERIFY_ONLY='1'
node (Join-Path $PSScriptRoot 'recover-separated-dependencies.mjs')
if($LASTEXITCODE -ne 0){throw 'Dependency version verification failed'}
