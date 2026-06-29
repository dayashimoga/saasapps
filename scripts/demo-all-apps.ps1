# Automated Demo & Test Script for 13 SaaS apps in PowerShell (ASCII Encoding Safe)

$ProgressPreference = "SilentlyContinue"

$products = @(
  "memory",
  "employees",
  "reality",
  "enterprise-search",
  "vault",
  "contract",
  "feedback",
  "knowledge-graph",
  "shopping",
  "investment",
  "creators",
  "learning",
  "sustainability"
)

# Associate each product to its dedicated dev port
$productPorts = @{
  "memory"            = 3000;
  "employees"         = 3001;
  "reality"           = 3002;
  "enterprise-search" = 3003;
  "vault"             = 3004;
  "contract"          = 3005;
  "feedback"          = 3006;
  "knowledge-graph"   = 3007;
  "shopping"          = 3008;
  "investment"        = 3009;
  "creators"          = 3010;
  "learning"          = 3011;
  "sustainability"    = 3012
}

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " ENTERPRISE MONOREPO: 13-PRODUCT AUTOMATED DEMO (POWERSHELL) " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "[LOGIN] Local Auto-Login Active: demo@enterprise.com / Password123" -ForegroundColor Yellow
Write-Host ""

# Helper function to ping URL
function Test-UrlConnection {
    param (
        [string]$url,
        [int]$timeoutSeconds = 30
    )
    $startTime = Get-Date
    while (((Get-Date) - $startTime).TotalSeconds -lt $timeoutSeconds) {
        try {
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 400) {
                return $true
            }
        }
        catch {
            # Suppress exception to continue polling
        }
        Start-Sleep -Seconds 1
    }
    return $false
}

try {
    # 1. Start the API Worker Backend
    Write-Host "[START] Starting Wrangler API Worker backend service container..." -ForegroundColor Yellow
    docker compose up -d dev-worker

    Write-Host "[POLL] Polling API Worker health status on port 8787..." -ForegroundColor Yellow
    $apiHealthy = Test-UrlConnection -url "http://localhost:8787/api/health" -timeoutSeconds 20
    if (-not $apiHealthy) {
        Write-Error "ERROR: Failed to connect to API worker backend service on http://localhost:8787."
        exit 1
    }
    Write-Host "[OK] API Worker Backend is online and responding!" -ForegroundColor Green
    Write-Host ""

    # 2. Iterate and test all 13 SaaS applications
    $results = @()
    foreach ($product in $products) {
        $port = $productPorts[$product]
        Write-Host "----------------------------------------------------------------" -ForegroundColor Gray
        Write-Host "Testing SaaS Product: $($product.ToUpper()) (Port $port)" -ForegroundColor Cyan
        Write-Host "----------------------------------------------------------------" -ForegroundColor Gray
        
        Write-Host "[RESTART] Restarting dev-web container with PRODUCT_ID=$product..." -ForegroundColor Yellow
        $env:PRODUCT_ID = $product
        docker compose up -d dev-web

        Write-Host "[WAIT] Waiting for Next.js to compile and render $($product) on port $port..." -ForegroundColor Yellow
        $webHealthy = Test-UrlConnection -url "http://localhost:$port" -timeoutSeconds 30
        
        if ($webHealthy) {
            Write-Host "[PASS] Success: $($product) dashboard compiled cleanly at http://localhost:$port" -ForegroundColor Green
            $results += [PSCustomObject]@{ Product = $product; Port = $port; Status = "PASS" }
        } else {
            Write-Warning "[FAIL] Timeout: $($product) failed to respond on port $port."
            $results += [PSCustomObject]@{ Product = $product; Port = $port; Status = "FAIL" }
        }
        
        Write-Host "[SLEEP] Pausing briefly before loading next application..." -ForegroundColor Gray
        Write-Host ""
        Start-Sleep -Seconds 3
    }

    # 3. Final Summary Report
    Write-Host "================================================================" -ForegroundColor Cyan
    Write-Host " FINAL DEMO & TEST VERIFICATION REPORT " -ForegroundColor Cyan
    Write-Host "================================================================" -ForegroundColor Cyan
    $results | Format-Table -AutoSize
    
    $passed = ($results | Where-Object { $_.Status -eq "PASS" }).Count
    Write-Host ""
    if ($passed -eq $products.Count) {
        Write-Host "Success: All $passed/$($products.Count) enterprise SaaS applications compile and render successfully!" -ForegroundColor Green
    } else {
        Write-Warning "Warnings: Only $passed/$($products.Count) applications successfully loaded."
    }

}
catch {
    Write-Error "An unexpected error occurred: $_"
    exit 1
}
