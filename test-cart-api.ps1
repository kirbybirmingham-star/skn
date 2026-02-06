$requestData = @{
    customer_id = '6f56dd2f-63b8-49d5-beef-b2376acfddaa'
    product_id = '550e8400-e29b-41d4-a716-446655440000'
    product_name = 'Test Product'
    quantity = 2
    price_cents = 2999
} | ConvertTo-Json

Write-Host "Testing POST /api/cart/item/add..."
Write-Host "Request body: $requestData"
Write-Host ""

try {
    $response = Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/cart/item/add' `
        -Method POST `
        -ContentType 'application/json' `
        -Body $requestData `
        -Verbose
    
    Write-Host "✅ Response received!"
    Write-Host "Status: Success"
    Write-Host "Response: $($response | ConvertTo-Json)"
} catch {
    Write-Host "❌ Error:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    Write-Host $_.Exception.Response.StatusCode
}
