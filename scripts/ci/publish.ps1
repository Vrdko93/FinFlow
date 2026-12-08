$ErrorActionPreference = 'Stop'
$services = @('gateway', 'financial-core', 'transfer', 'fraud', 'notification')
$sha = (git rev-parse --short=12 HEAD).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Cannot resolve Git commit' }
$context = (docker context show).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Cannot resolve Docker context' }
$endpoint = (docker context inspect $context --format '{{.Endpoints.docker.Host}}').Trim()
if ($LASTEXITCODE -ne 0) { throw 'Cannot resolve Docker endpoint' }
$config = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
try {
    $env:DOCKERHUB_TOKEN | docker --config $config.FullName login --username $env:DOCKERHUB_USERNAME --password-stdin
    if ($LASTEXITCODE -ne 0) { throw 'Docker Hub login failed' }
    foreach ($service in $services) {
        $source = "$($env:COMPOSE_PROJECT_NAME)-${service}:ci"
        $repository = "$($env:DOCKERHUB_USERNAME.ToLowerInvariant())/finflow-$service"
        foreach ($tag in @("sha-$sha", "build-$($env:BUILD_NUMBER)")) {
            $target = "${repository}:$tag"
            docker tag $source $target
            if ($LASTEXITCODE -ne 0) { throw "Tag failed: $target" }
            try {
                docker --config $config.FullName --host $endpoint push $target
                if ($LASTEXITCODE -ne 0) { throw "Push failed: $target" }
            } finally {
                docker image rm $target
            }
        }
    }
} finally {
    docker --config $config.FullName logout
    Remove-Item $config.FullName -Recurse -Force
}
