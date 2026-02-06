import http from 'http';

const requestData = JSON.stringify({
  customer_id: '6f56dd2f-63b8-49d5-beef-b2376acfddaa',
  product_id: '550e8400-e29b-41d4-a716-446655440000',
  product_name: 'Test Product',
  quantity: 2,
  price_cents: 2999
});

const options = {
  hostname: '127.0.0.1',
  port: 3001,
  path: '/api/cart/item/add',
  method: 'POST',
  family: 4,  // Force IPv4 only
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(requestData)
  }
};

console.log('Testing POST /api/cart/item/add...');
console.log('Request data:', requestData);

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('RESPONSE:', data);
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error('ERROR:', error.message);
  console.error('Full Error:', error);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

// Write data to request body
req.write(requestData);
req.end();
