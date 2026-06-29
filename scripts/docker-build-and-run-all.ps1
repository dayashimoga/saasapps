# Enterprise Monorepo: Build & Run All 13 SaaS Applications + API Backend Locally via Docker
# Automates Docker image build, orchestration, container launch, and server polling.

$ProgressPreference = "SilentlyContinue"

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " 🚀 ENTERPRISE MONOREPO: DOCKER ORCHESTRATOR & BUILDER " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan

# 1. Halt existing containers to release ports
Write-Host "[1/4] Stopping existing compose containers to free network ports..." -ForegroundColor Yellow
docker compose down

# 2. Build docker images locally
Write-Host "`n[2/4] Executing local Docker image compilation for all packages..." -ForegroundColor Yellow
docker compose build all-apps

if ($LASTEXITCODE -ne 0) {
    Write-Error "❌ Docker build failed. Please resolve compile errors or check system resources."
    exit 1
}
Write-Host "✅ Docker compilation finished successfully." -ForegroundColor Green

# 3. Boot container services
Write-Host "`n[3/4] Starting unified monorepo container (all-apps) on ports 8787 and 3000-3012..." -ForegroundColor Yellow
docker compose up -d all-apps

# 4. Verification & Polling
Write-Host "`n[4/4] Polling local ports to confirm servers are responding..." -ForegroundColor Yellow

$products = @(
  @{ name = "Wrangler Backend"; url = "http://localhost:8787/api/health" },
  @{ name = "AI Memory Layer";  url = "http://localhost:3000" },
  @{ name = "Digital Employees"; url = "http://localhost:3001" },
  @{ name = "Reality Search";    url = "http://localhost:3002" },
  @{ name = "Enterprise Search"; url = "http://localhost:3003" },
  @{ name = "Personal Data Vault"; url = "http://localhost:3004" },
  @{ name = "Contracts OS";      url = "http://localhost:3005" },
  @{ name = "Feedback Intelligence"; url = "http://localhost:3006" },
  @{ name = "Knowledge Graph";   url = "http://localhost:3007" },
  @{ name = "Smart Shopping";    url = "http://localhost:3008" },
  @{ name = "Investment Copilot"; url = "http://localhost:3009" },
  @{ name = "Creator Payments";  url = "http://localhost:3010" },
  @{ name = "Learning Companion"; url = "http://localhost:3011" },
  @{ name = "Sustainability Tracker"; url = "http://localhost:3012" }
)

Write-Host "Polling URLs (allowing up to 45 seconds for Next.js to start)..." -ForegroundColor Gray
$allOnline = $true
$results = @()

foreach ($prod in $products) {
    $url = $prod.url
    $name = $prod.name
    $healthy = $false
    $startTime = Get-Date
    
    # Poll up to 45 seconds per app
    while (((Get-Date) - $startTime).TotalSeconds -lt 45) {
        try {
            $res = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
            if ($res.StatusCode -ge 200 -and $res.StatusCode -lt 400) {
                $healthy = $true
                break
            }
        }
        catch {
            # Suppress to keep polling
        }
        Start-Sleep -Seconds 1
    }
    
    if ($healthy) {
        Write-Host "  [ONLINE] $name is responding at $url" -ForegroundColor Green
        $results += [PSCustomObject]@{ Service = $name; Status = "ONLINE"; URL = $url }
    } else {
        Write-Warning "  [OFFLINE] $name failed to respond at $url"
        $results += [PSCustomObject]@{ Service = $name; Status = "OFFLINE"; URL = $url }
        $allOnline = $false
    }
}

Write-Host "`n================================================================" -ForegroundColor Cyan
Write-Host " LOCAL MONOREPO PORTS WORKSPACE REPORT " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
$results | Format-Table -AutoSize

if ($allOnline) {
    Write-Host "🎉 SUCCESS: All 13 SaaS portals and the API backend are online in Docker!" -ForegroundColor Green
    Write-Host "Default login active: demo@enterprise.com / Password123" -ForegroundColor Yellow
} else {
    Write-Warning "⚠️ Some services did not respond within the time limit. Check logs with: docker compose logs all-apps"
}
Write-Host ""
