$ErrorActionPreference = 'Stop'
$services = @('gateway', 'financial-core', 'transfer', 'fraud', 'notification')
$sha = (git rev-parse --short=12 HEAD).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Cannot resolve Git commit' }
foreach ($service in $services) {
    $source = "$($env:COMPOSE_PROJECT_NAME)-${service}:ci"
    $repository = "$($env:DOCKERHUB_USERNAME.ToLowerInvariant())/finflow-$service"
    foreach ($tag in @("sha-$sha", "build-$($env:BUILD_NUMBER)")) {
        $target = "${repository}:$tag"
        docker tag $source $target
        if ($LASTEXITCODE -ne 0) { throw "Tag failed: $target" }
        try {
            docker push $target
            if ($LASTEXITCODE -ne 0) { throw "Push failed: $target" }
        } finally {
            docker image rm $target
        }
    }
}
