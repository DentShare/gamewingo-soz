param([int]$StartIndex=0)
$ErrorActionPreference='Stop'
$series=Get-Content -Raw 'output/wingo-cover-series.json' | ConvertFrom-Json
$position=0
foreach($game in $series.games){
 $position++
 if($position -le $StartIndex){Write-Output ('SKIP already completed '+$game.slug);continue}
 $submitPath='output/wingo-kling-'+$game.slug+'-submission.json'
 $resultPath='output/wingo-kling-'+$game.slug+'-result.json'
 if(Test-Path -LiteralPath $submitPath){
  throw ('Submission already exists; resolve that generation by a separate read-only query and skip it explicitly: '+$game.slug)
 }else{
  $balance=npm exec --yes --registry=https://registry.npmjs.org --package=@klingai/cli-global@0.2.1 -- kling account --skill-name kling-ai-cli --skill-version 1.1.2 --quiet | ConvertFrom-Json
  if($LASTEXITCODE -ne 0 -or !$balance.ok -or $balance.body.availableRemainCredits -lt 2){throw 'Balance check failed'}
  $prompt=$series.style+$game.subject
  npm exec --yes --registry=https://registry.npmjs.org --package=@klingai/cli-global@0.2.1 -- kling text_to_image --model $series.model --img_resolution $series.resolution --aspect_ratio $series.ratio --imageCount 1 --task-trace-id $series.trace --poll 0 --skill-name kling-ai-cli --skill-version 1.1.2 --quiet $prompt 1> $submitPath
  if($LASTEXITCODE -ne 0){throw ('Submission failed or uncertain: '+$game.slug)}
  $accepted=Get-Content -Raw -LiteralPath $submitPath | ConvertFrom-Json
  if(!$accepted.ok -or !$accepted.body.generationId){throw ('Submission status unknown: '+$game.slug)}
 }
 Write-Output ('TASK '+$position+'/'+$series.games.Count+' '+$game.slug+' '+$accepted.body.generationId)
 do{
  npm exec --yes --registry=https://registry.npmjs.org --package=@klingai/cli-global@0.2.1 -- kling query_tasks $accepted.body.generationId --poll 30 --skill-name kling-ai-cli --skill-version 1.1.2 --quiet 1> $resultPath
  $queryExit=$LASTEXITCODE
  $response=Get-Content -Raw -LiteralPath $resultPath | ConvertFrom-Json
  $generation=$response.body.generations[0]
  $waiting=$response.status -eq 200 -and $response.body.timedOut -eq $true -and $generation.generationId -eq $accepted.body.generationId -and $generation.status -in @('QUEUING','RUNNING')
  if(($queryExit -ne 0 -or !$response.ok) -and !$waiting){throw ('Query failed: '+$game.slug)}
  if(!$generation.status){throw ('Missing task state: '+$game.slug)}
  Write-Output ('STATE '+$game.slug+' '+$generation.status)
  if($generation.status -notin @('QUEUING','RUNNING','COMPLETED')){throw ('Generation stopped: '+$game.slug+' '+$generation.status)}
 }while($generation.status -ne 'COMPLETED')
 node scripts/prepare-kling-hub-assets.mjs $game.slug
 if($LASTEXITCODE -ne 0){throw ('Asset preparation failed: '+$game.slug)}
 Write-Output ('READY '+$position+'/'+$series.games.Count+' '+$game.slug)
}
Write-Output 'SERIES COMPLETE'
