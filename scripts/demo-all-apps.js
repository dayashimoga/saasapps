const { execSync } = require('child_process');
const http = require('http');

const PRODUCTS = [
  'memory',
  'employees',
  'reality',
  'enterprise-search',
  'vault',
  'contract',
  'feedback',
  'knowledge-graph',
  'shopping',
  'investment',
  'creators',
  'learning',
  'sustainability'
];

const PRODUCT_PORTS = {
  'memory': 3000,
  'employees': 3001,
  'reality': 3002,
  'enterprise-search': 3003,
  'vault': 3004,
  'contract': 3005,
  'feedback': 3006,
  'knowledge-graph': 3007,
  'shopping': 3008,
  'investment': 3009,
  'creators': 3010,
  'learning': 3011,
  'sustainability': 3012
};

// Helper to check if a URL is responding with a valid HTTP status
function pingUrl(url, timeoutMs = 30000) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      if (Date.now() - startTime > timeoutMs) {
        clearInterval(interval);
        resolve(false);
        return;
      }

      http.get(url, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          clearInterval(interval);
          resolve(true);
        }
      }).on('error', () => {
        // Suppress connection errors during startup polling
      });
    }, 1000);
  });
}

async function run() {
  console.log('================================================================');
  console.log('🚀 ENTERPRISE MONOREPO: 13-PRODUCT AUTOMATED DEMO & TEST RUNNER');
  console.log('================================================================');
  console.log('🔑 Local Auto-Login Active: demo@enterprise.com / Password123\n');

  try {
    // 1. Start the API Worker Backend service
    console.log('⚡ Starting Wrangler API Worker backend service container...');
    execSync('docker compose up -d dev-worker', { stdio: 'inherit' });
    
    console.log('⏳ Polling API Worker health status on port 8787...');
    const apiHealthy = await pingUrl('http://localhost:8787/api/health');
    if (!apiHealthy) {
      console.error('❌ Failed to connect to API worker backend service on http://localhost:8787.');
      process.exit(1);
    }
    console.log('✅ API Worker Backend is online and responding!\n');

    // 2. Iterate and test all 13 SaaS applications
    const results = [];
    for (const product of PRODUCTS) {
      const port = PRODUCT_PORTS[product];
      console.log(`----------------------------------------------------------------`);
      console.log(`📦 Testing SaaS Product: "${product.toUpperCase()}" (Port ${port})`);
      console.log(`----------------------------------------------------------------`);
      
      console.log(`🔄 Restarting dev-web container with PRODUCT_ID=${product}...`);
      
      // Execute docker compose up for the web client with explicit environment mapping
      execSync(`docker compose up -d dev-web`, {
        env: {
          ...process.env,
          PRODUCT_ID: product
        },
        stdio: 'inherit'
      });

      console.log(`⏳ Waiting for Next.js to compile and render "${product}" on port ${port}...`);
      const webHealthy = await pingUrl(`http://localhost:${port}`);
      
      if (webHealthy) {
        console.log(`✅ Success! "${product}" dashboard compiled cleanly at http://localhost:${port}`);
        results.push({ product, port, status: 'PASS' });
      } else {
        console.error(`❌ Timeout! "${product}" failed to respond on port ${port}.`);
        results.push({ product, port, status: 'FAIL' });
      }
      
      // Let it run for 3 seconds before switching so developers can inspect
      console.log('💤 Pausing briefly before loading next application...\n');
      await new Promise(r => setTimeout(r, 3000));
    }

    // 3. Final Summary Report
    console.log('================================================================');
    console.log('📊 FINAL DEMO & TEST VERIFICATION REPORT');
    console.log('================================================================');
    console.table(results);
    
    const passed = results.filter(r => r.status === 'PASS').length;
    console.log(`\n🎉 Verification Completed: ${passed}/${PRODUCTS.length} Apps passed!`);
    
    if (passed === PRODUCTS.length) {
      console.log('✅ All 13 enterprise SaaS applications compile and render successfully!');
    } else {
      console.error('⚠ Some applications encountered loading timeouts.');
    }

  } catch (error) {
    console.error('❌ An unexpected error occurred during demo execution:', error.message);
    process.exit(1);
  }
}

run();
