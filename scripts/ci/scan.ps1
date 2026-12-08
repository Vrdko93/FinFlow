$ErrorActionPreference = 'Stop'
$services = @('gateway', 'financial-core', 'transfer', 'fraud', 'notification')
$reports = New-Item -ItemType Directory -Force 'ci-reports'
$scanDir = New-Item -ItemType Directory -Force 'ci-scan-temp'
$failed = $false
try {
    foreach ($service in $services) {
        $image = "$($env:COMPOSE_PROJECT_NAME)-${service}:ci"
        $tar = Join-Path $scanDir.FullName 'image.tar'
        docker save -o $tar $image
        if ($LASTEXITCODE -ne 0) { throw "docker save failed: $image" }
        docker run --rm --mount "type=bind,source=$($scanDir.FullName),target=/scan,readonly" --mount "type=bind,source=$($reports.FullName),target=/reports" --mount 'type=volume,source=finflow-ci-trivy-cache,target=/root/.cache/trivy' $env:TRIVY_IMAGE image --input /scan/image.tar --scanners vuln --severity HIGH,CRITICAL --format json --output "/reports/$service.json" --exit-code 1
        if ($LASTEXITCODE -ne 0) { $failed = $true }
        Remove-Item $tar -Force
    }
    if ($failed) { throw 'Trivy reported HIGH/CRITICAL vulnerabilities or a scanner error. Inspect reports and console.' }
} finally {
    Remove-Item $scanDir.FullName -Recurse -Force
}
