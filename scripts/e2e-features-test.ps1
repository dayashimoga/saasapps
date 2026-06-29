# Automated PowerShell E2E Features Validation Suite for 13 Apps
# Executes CRUD workflows using local Wrangler API mapped on http://localhost:8787

$ProgressPreference = "SilentlyContinue"
$apiHost = "http://localhost:8787"
$email = "demo@enterprise.com"
$password = "Password123"
$name = "Demo Administrator"

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " AUTOMATED FEATURES E2E SUITE (POWERSHELL) " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "API Host: $apiHost" -ForegroundColor Yellow
Write-Host "User: $email" -ForegroundColor Yellow
Write-Host ""

# Get JWT Token
$token = $null
try {
    Write-Host "Authenticating default user credentials..." -ForegroundColor Yellow
    $body = @{ email = $email; password = $password } | ConvertTo-Json
    try {
        $auth = Invoke-RestMethod -Uri "$apiHost/api/auth/login" -Method Post -ContentType "application/json" -Body $body
        $token = $auth.token
        Write-Host "Authentication successful (Session established)." -ForegroundColor Green
    }
    catch {
        Write-Host "Login failed, attempting auto-registration..." -ForegroundColor Gray
        $regBody = @{ email = $email; password = $password; name = $name } | ConvertTo-Json
        $auth = Invoke-RestMethod -Uri "$apiHost/api/auth/register" -Method Post -ContentType "application/json" -Body $regBody
        $token = $auth.token
        Write-Host "Auto-registration and auth successful." -ForegroundColor Green
    }
}
catch {
    Write-Error "Failed to connect to backend on $apiHost. Make sure docker compose up -d dev-worker is running."
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $token"
}

$results = @()

function Log-Check {
    param (
        [string]$app,
        [string]$test,
        [bool]$success,
        [string]$details = ""
    )
    if ($success) {
        Write-Host "  [PASS] $test" -ForegroundColor Green
        $status = "PASS"
        $details = ""
    } else {
        Write-Host "  [FAIL] $test - $details" -ForegroundColor Red
        $status = "FAIL"
    }
    $global:results += [PSCustomObject]@{
        Application = $app
        Checkpoint  = $test
        Status      = $status
        Details     = $details
    }
}

# --- App 1: AI Memory Layer ---
Write-Host "`n[1] Testing AI Memory Layer..." -ForegroundColor Cyan
try {
    $body = @{ text = "Automated PS trace record."; tags = @("e2e", "powershell"); category = "work" } | ConvertTo-Json
    $memory = Invoke-RestMethod -Uri "$apiHost/api/memories" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "AI Memory" "Create Memory Trace" $true

    $list = Invoke-RestMethod -Uri "$apiHost/api/memories?q=Automated" -Method Get -Headers $headers
    $found = ($list.data | Where-Object { $_.id -eq $memory.id }) -ne $null
    Log-Check "AI Memory" "List and Search Memory" $found "Created memory ID was not located in search results."

    $favBody = @{ isFavorite = $true } | ConvertTo-Json
    Invoke-RestMethod -Uri "$apiHost/api/memories/$($memory.id)" -Method Put -ContentType "application/json" -Headers $headers -Body $favBody
    Log-Check "AI Memory" "Toggle Favorite Attribute" $true

    Invoke-RestMethod -Uri "$apiHost/api/memories/$($memory.id)" -Method Delete -Headers $headers
    Log-Check "AI Memory" "Delete Memory Trace" $true
}
catch {
    Log-Check "AI Memory" "Workflow Execution" $false $_.Exception.Message
}

# --- App 2: Autonomous Digital Employees ---
Write-Host "`n[2] Testing Autonomous Digital Employees..." -ForegroundColor Cyan
try {
    $body = @{ name = "PS Agent"; role = "Automation Tester"; department = "QA"; systemPrompt = "Script tests."; skills = @("scripts", "execution") } | ConvertTo-Json
    $agent = Invoke-RestMethod -Uri "$apiHost/api/employees" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Digital Employees" "Synthesize Agent" $true

    $statusBody = @{ status = "working" } | ConvertTo-Json
    Invoke-RestMethod -Uri "$apiHost/api/employees/$($agent.id)" -Method Put -ContentType "application/json" -Headers $headers -Body $statusBody
    Log-Check "Digital Employees" "Update Agent Status" $true

    Invoke-RestMethod -Uri "$apiHost/api/employees/$($agent.id)" -Method Delete -Headers $headers
    Log-Check "Digital Employees" "Decommission Agent" $true
}
catch {
    Log-Check "Digital Employees" "Workflow Execution" $false $_.Exception.Message
}

# --- App 3: Reality Search Engine ---
Write-Host "`n[3] Testing Reality Search Engine..." -ForegroundColor Cyan
try {
    $body = @{ query = "Portland Sensors"; title = "Water level telemetry Portland"; url = "http://portland-sensors.local"; snippet = "Willamette River telemetry"; reliability = 91 } | ConvertTo-Json
    $search = Invoke-RestMethod -Uri "$apiHost/api/reality-search" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Reality Search" "Save Observation Discovery" $true

    $list = Invoke-RestMethod -Uri "$apiHost/api/reality-search?q=Portland" -Method Get -Headers $headers
    Log-Check "Reality Search" "Query Reality Database" ($list.results.Count -gt 0) "No search results returned."
}
catch {
    Log-Check "Reality Search" "Workflow Execution" $false $_.Exception.Message
}

# --- App 4: Enterprise Search ---
Write-Host "`n[4] Testing Enterprise Search..." -ForegroundColor Cyan
try {
    $body = @{ title = "Onboarding Wiki Page"; content = "Welcome guide referencing D1 bindings."; type = "notion" } | ConvertTo-Json
    $doc = Invoke-RestMethod -Uri "$apiHost/api/enterprise-docs" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Enterprise Search" "Index Document" $true

    $search = Invoke-RestMethod -Uri "$apiHost/api/enterprise-search?q=bindings" -Method Get -Headers $headers
    Log-Check "Enterprise Search" "Search index" ($search.data.Count -gt 0) "No matching documents returned."

    Invoke-RestMethod -Uri "$apiHost/api/enterprise-docs/$($doc.docId)" -Method Delete -Headers $headers
    Log-Check "Enterprise Search" "De-index Document" $true
}
catch {
    Log-Check "Enterprise Search" "Workflow Execution" $false $_.Exception.Message
}

# --- App 5: Personal Data Vault ---
Write-Host "`n[5] Testing Personal Data Vault..." -ForegroundColor Cyan
try {
    $body = @{ name = "SECURE_CREDENTIALS"; value = "ps_aes_gcm_payload"; category = "password" } | ConvertTo-Json
    $secret = Invoke-RestMethod -Uri "$apiHost/api/vault" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Data Vault" "Store Secret" $true

    Invoke-RestMethod -Uri "$apiHost/api/vault/$($secret.recordId)" -Method Delete -Headers $headers
    Log-Check "Data Vault" "Delete Secret" $true
}
catch {
    Log-Check "Data Vault" "Workflow Execution" $false $_.Exception.Message
}

# --- App 6: AI Contract Operating System ---
Write-Host "`n[6] Testing AI Contract Operating System..." -ForegroundColor Cyan
try {
    $body = @{ title = "Confidentiality Agreement"; clientName = "Weyland Corp"; value = 15000; clauses = @("SLA 99%", "Net 45") } | ConvertTo-Json
    $contract = Invoke-RestMethod -Uri "$apiHost/api/contracts" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Contracts OS" "Ingest Contract" $true

    $stateBody = @{ status = "pending_signature" } | ConvertTo-Json
    Invoke-RestMethod -Uri "$apiHost/api/contracts/$($contract.contractId)" -Method Put -ContentType "application/json" -Headers $headers -Body $stateBody
    Log-Check "Contracts OS" "Update Contract Status" $true

    Invoke-RestMethod -Uri "$apiHost/api/contracts/$($contract.contractId)" -Method Delete -Headers $headers
    Log-Check "Contracts OS" "Delete Contract" $true
}
catch {
    Log-Check "Contracts OS" "Workflow Execution" $false $_.Exception.Message
}

# --- App 7: Customer Feedback Intelligence ---
Write-Host "`n[7] Testing Customer Feedback Intelligence..." -ForegroundColor Cyan
try {
    $body = @{ email = "tester@automation.com"; text = "Clean animations and dark mode responsive dock layout."; rating = 5; sentiment = "positive"; category = "ux" } | ConvertTo-Json
    $feedback = Invoke-RestMethod -Uri "$apiHost/api/feedback" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Feedback Intelligence" "Submit Feedback" $true

    $analytics = Invoke-RestMethod -Uri "$apiHost/api/feedback/analytics" -Method Get -Headers $headers
    Log-Check "Feedback Intelligence" "Compile Analytics" ($analytics.averageRating -gt 0) "Average rating calculation failed."

    Invoke-RestMethod -Uri "$apiHost/api/feedback/$($feedback.id)" -Method Delete -Headers $headers
    Log-Check "Feedback Intelligence" "Delete Feedback Entry" $true
}
catch {
    Log-Check "Feedback Intelligence" "Workflow Execution" $false $_.Exception.Message
}

# --- App 8: Company Knowledge Graph ---
Write-Host "`n[8] Testing Company Knowledge Graph..." -ForegroundColor Cyan
try {
    $body = @{ label = "User Auth DB"; type = "Database"; properties = @{ engine = "SQLite" } } | ConvertTo-Json
    $node = Invoke-RestMethod -Uri "$apiHost/api/knowledge-graph/nodes" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Knowledge Graph" "Create Graph Node" $true

    $edgeBody = @{ source = "User Auth DB"; target = "Gateway API"; relationship = "DEP_ON" } | ConvertTo-Json
    $edge = Invoke-RestMethod -Uri "$apiHost/api/knowledge-graph/edges" -Method Post -ContentType "application/json" -Headers $headers -Body $edgeBody
    Log-Check "Knowledge Graph" "Link Node Entities" $true

    Invoke-RestMethod -Uri "$apiHost/api/knowledge-graph/nodes/$($node.id)" -Method Delete -Headers $headers
    Log-Check "Knowledge Graph" "Delete Graph Node" $true
}
catch {
    Log-Check "Knowledge Graph" "Workflow Execution" $false $_.Exception.Message
}

# --- App 9: Universal Smart Shopping Assistant ---
Write-Host "`n[9] Testing Smart Shopping Assistant..." -ForegroundColor Cyan
try {
    $body = @{ query = "laptop"; productName = "ProBook Laptop"; originalPrice = 1200; dealPrice = 999; storeName = "ElectroHub"; couponCode = "ELECTRO10" } | ConvertTo-Json
    $deal = Invoke-RestMethod -Uri "$apiHost/api/shopping-deals" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Smart Shopping" "Log Deal Index" $true

    Invoke-RestMethod -Uri "$apiHost/api/shopping-deals/$($deal.id)" -Method Delete -Headers $headers
    Log-Check "Smart Shopping" "Delete Deal" $true
}
catch {
    Log-Check "Smart Shopping" "Workflow Execution" $false $_.Exception.Message
}

# --- App 10: AI Investment Co-Pilot ---
Write-Host "`n[10] Testing AI Investment Co-Pilot..." -ForegroundColor Cyan
try {
    $body = @{ ticker = "MSFT"; action = "buy"; riskLevel = "low"; priceAtRecommendation = 412.5; ratingReason = "High corporate cloud demands." } | ConvertTo-Json
    $signal = Invoke-RestMethod -Uri "$apiHost/api/investments" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Investment Copilot" "Publish Stock Signal" $true

    Invoke-RestMethod -Uri "$apiHost/api/investments/$($signal.id)" -Method Delete -Headers $headers
    Log-Check "Investment Copilot" "Dismiss Stock Signal" $true
}
catch {
    Log-Check "Investment Copilot" "Workflow Execution" $false $_.Exception.Message
}

# --- App 11: Creator Micro-Payment Platform ---
Write-Host "`n[11] Testing Creator Micro-Payment Platform..." -ForegroundColor Cyan
try {
    $body = @{ creatorId = "twitch-gamer-uuid"; amount = 0.50; senderNote = "Tip tip from PS script." } | ConvertTo-Json
    $payment = Invoke-RestMethod -Uri "$apiHost/api/transactions" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Creator Payments" "Broadcast Tip Stream" $true

    $profBody = @{ displayName = "Gaming Studio Card"; bio = "Open source developer."; category = "developers" } | ConvertTo-Json
    $profile = Invoke-RestMethod -Uri "$apiHost/api/creators" -Method Post -ContentType "application/json" -Headers $headers -Body $profBody
    Log-Check "Creator Payments" "Upsert Creator Card" $true
}
catch {
    Log-Check "Creator Payments" "Workflow Execution" $false $_.Exception.Message
}

# --- App 12: Gamified Learning Companion ---
Write-Host "`n[12] Testing Gamified Learning Companion..." -ForegroundColor Cyan
try {
    $body = @{ title = "Typescript Decorators Guide"; subject = "Coding"; pointsEarned = 100; quizQuestions = @( @{ question = "Are decorators experimental?"; options = @("Yes", "No"); answerIndex = 0 } ) } | ConvertTo-Json
    $module = Invoke-RestMethod -Uri "$apiHost/api/learning" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Learning Companion" "Create Study Module" $true

    $complete = Invoke-RestMethod -Uri "$apiHost/api/learning/$($module.lessonId)/complete" -Method Post -ContentType "application/json" -Headers $headers
    Log-Check "Learning Companion" "Complete Lesson Quiz" ($complete.success -eq $true) "Quiz completion failed."

    Invoke-RestMethod -Uri "$apiHost/api/learning/$($module.lessonId)" -Method Delete -Headers $headers
    Log-Check "Learning Companion" "Delete Study Module" $true
}
catch {
    Log-Check "Learning Companion" "Workflow Execution" $false $_.Exception.Message
}

# --- App 13: Sustainability Tracker ---
Write-Host "`n[13] Testing Sustainability Tracker..." -ForegroundColor Cyan
try {
    $body = @{ type = "transport"; carbon = 14.5; offset = 5.2 } | ConvertTo-Json
    $log = Invoke-RestMethod -Uri "$apiHost/api/footprints" -Method Post -ContentType "application/json" -Headers $headers -Body $body
    Log-Check "Sustainability Tracker" "Log Footprint Activity" $true

    $analytics = Invoke-RestMethod -Uri "$apiHost/api/footprints/analytics" -Method Get -Headers $headers
    Log-Check "Sustainability Tracker" "Compile Carbon Analytics" ($analytics.totalCarbonKg -gt 0) "Analytics failed."

    Invoke-RestMethod -Uri "$apiHost/api/footprints/$($log.id)" -Method Delete -Headers $headers
    Log-Check "Sustainability Tracker" "Delete Footprint Entry" $true
}
catch {
    Log-Check "Sustainability Tracker" "Workflow Execution" $false $_.Exception.Message
}

# Final Verification Summary
Write-Host "`n================================================================" -ForegroundColor Cyan
Write-Host " FINAL E2E CHECKPOINT SUMMARY " -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
$results | Format-Table -AutoSize

$passed = ($results | Where-Object { $_.Status -eq "PASS" }).Count
Write-Host ""
if ($passed -eq $results.Count) {
    Write-Host "SUCCESS: All $passed/$($results.Count) functionality checkpoints passed successfully!" -ForegroundColor Green
} else {
    Write-Warning "WARNING: Only $passed/$($results.Count) checkpoints passed."
}
Write-Host ""
