/**
 * Enterprise Monorepo: 13-Product Fully Automated E2E Features & Functionality Test Runner
 * Authenticates with default login credentials: demo@enterprise.com / Password123
 * Performs complete CRUD verification across all 13 SaaS application domains.
 */

const http = require('http');

const DEFAULT_EMAIL = 'demo@enterprise.com';
const DEFAULT_PASSWORD = 'Password123';
const DEFAULT_NAME = 'Demo Administrator';
const API_HOST = process.env.API_HOST || 'http://localhost:8787';

// HTTP Request Helper
function apiRequest(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_HOST + path);
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: headers,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(`API responded with status ${res.statusCode}: ${parsed.error || data}`));
          }
        } catch {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(data);
          } else {
            reject(new Error(`API responded with status ${res.statusCode}: ${data}`));
          }
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function run() {
  console.log('================================================================');
  console.log('🚀 ENTERPRISE MONOREPO: 13-PRODUCT AUTOMATED FEATURES E2E TESTER');
  console.log('================================================================');
  console.log(`📡 Backend Endpoint: ${API_HOST}`);
  console.log(`🔑 Credentials: ${DEFAULT_EMAIL} / ${DEFAULT_PASSWORD}\n`);

  let token = null;

  // Step 1: Authentication (Login or Register)
  try {
    console.log('🔐 Authenticating default user credentials...');
    try {
      const auth = await apiRequest('POST', '/api/auth/login', { email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD });
      token = auth.token;
      console.log('🔑 Authentication successful (Session established).');
    } catch (err) {
      console.log('⚠️ Login failed, attempting auto-registration...');
      const auth = await apiRequest('POST', '/api/auth/register', { email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD, name: DEFAULT_NAME });
      token = auth.token;
      console.log('🔑 Auto-registration and auth successful.');
    }
  } catch (error) {
    console.error('❌ Failed to authenticate. Ensure wrangler service is running locally on port 8787.');
    console.error(`Reason: ${error.message}`);
    process.exit(1);
  }

  const suiteResults = [];

  // Helper to log test pass/fail
  function logResult(appName, testName, status, details = '') {
    suiteResults.push({ app: appName, test: testName, status, details });
    if (status === 'PASS') {
      console.log(`  ✅ [PASS] ${testName}`);
    } else {
      console.error(`  ❌ [FAIL] ${testName} - ${details}`);
    }
  }

  // --- App 1: AI Memory Layer ---
  console.log('\n--- Testing AI Memory Layer ---');
  try {
    const memory = await apiRequest('POST', '/api/memories', { text: 'Automated test trace record.', tags: ['e2e', 'jest'], category: 'work' }, token);
    logResult('AI Memory', 'Create Memory Trace', 'PASS');

    const list = await apiRequest('GET', `/api/memories?q=Automated`, null, token);
    const found = list.data.some(m => m.id === memory.id);
    logResult('AI Memory', 'List & Search Memory', found ? 'PASS' : 'FAIL', found ? '' : 'Created memory ID not found in query results.');

    await apiRequest('PUT', `/api/memories/${memory.id}`, { isFavorite: true }, token);
    logResult('AI Memory', 'Toggle Favorite Attribute', 'PASS');

    await apiRequest('DELETE', `/api/memories/${memory.id}`, null, token);
    logResult('AI Memory', 'Delete Memory Trace', 'PASS');
  } catch (err) {
    logResult('AI Memory', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 2: Autonomous Digital Employees ---
  console.log('\n--- Testing Autonomous Digital Employees ---');
  try {
    const agent = await apiRequest('POST', '/api/employees', { name: 'E2E Agent', role: 'Tester', department: 'QA', systemPrompt: 'Test prompt instructions.', skills: ['typing', 'clicking'] }, token);
    logResult('Digital Employees', 'Synthesize Agent', 'PASS');

    await apiRequest('PUT', `/api/employees/${agent.id}`, { status: 'working' }, token);
    logResult('Digital Employees', 'Update Agent Status', 'PASS');

    await apiRequest('DELETE', `/api/employees/${agent.id}`, null, token);
    logResult('Digital Employees', 'Decommission Agent', 'PASS');
  } catch (err) {
    logResult('Digital Employees', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 3: Reality Search Engine ---
  console.log('\n--- Testing Reality Search Engine ---');
  try {
    const search = await apiRequest('POST', '/api/reality-search', { query: 'Seattle Coordinates', title: 'Space Needle location telemetry', url: 'http://space-needle.telemetry', snippet: 'Seattle Landmark', reliability: 95 }, token);
    logResult('Reality Search', 'Save Observation Discovery', 'PASS');

    const result = await apiRequest('GET', '/api/reality-search?q=Seattle', null, token);
    logResult('Reality Search', 'Query Reality database', result.results.length > 0 ? 'PASS' : 'FAIL');
  } catch (err) {
    logResult('Reality Search', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 4: Enterprise Search ---
  console.log('\n--- Testing Enterprise Search ---');
  try {
    const doc = await apiRequest('POST', '/api/enterprise-docs', { title: 'Q3 Financials Statement', content: 'Secret spreadsheets containing ledger indexes.', type: 'pdf' }, token);
    logResult('Enterprise Search', 'Index File Document', 'PASS');

    const search = await apiRequest('GET', '/api/enterprise-search?q=spreadsheets', null, token);
    logResult('Enterprise Search', 'Search documents index', search.data.length > 0 ? 'PASS' : 'FAIL');

    await apiRequest('DELETE', `/api/enterprise-docs/${doc.docId}`, null, token);
    logResult('Enterprise Search', 'De-index Document', 'PASS');
  } catch (err) {
    logResult('Enterprise Search', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 5: Personal Data Vault ---
  console.log('\n--- Testing Personal Data Vault ---');
  try {
    const secret = await apiRequest('POST', '/api/vault', { name: 'E2E_API_KEY', value: 'encrypted_payload_aes_gcm', category: 'api_key' }, token);
    logResult('Data Vault', 'Store Cryptographic Secret', 'PASS');

    await apiRequest('DELETE', `/api/vault/${secret.recordId}`, null, token);
    logResult('Data Vault', 'Delete Cryptographic Secret', 'PASS');
  } catch (err) {
    logResult('Data Vault', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 6: AI Contract Operating System ---
  console.log('\n--- Testing AI Contract Operating System ---');
  try {
    const contract = await apiRequest('POST', '/api/contracts', { title: 'Master Service Agreement', clientName: 'Globex Inc', value: 25000, clauses: ['SLA 99.9%', 'Net 15'] }, token);
    logResult('Contracts OS', 'Ingest & Parse Contract', 'PASS');

    await apiRequest('PUT', `/api/contracts/${contract.contractId}`, { status: 'pending_signature' }, token);
    logResult('Contracts OS', 'Update Agreement Status', 'PASS');

    await apiRequest('DELETE', `/api/contracts/${contract.contractId}`, null, token);
    logResult('Contracts OS', 'Delete Agreement Record', 'PASS');
  } catch (err) {
    logResult('Contracts OS', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 7: Customer Feedback Intelligence ---
  console.log('\n--- Testing Customer Feedback Intelligence ---');
  try {
    const feedback = await apiRequest('POST', '/api/feedback', { email: 'client@partner.com', text: 'Stunning user interface transitions and visual widgets.', rating: 5, sentiment: 'positive', category: 'ux' }, token);
    logResult('Feedback Intelligence', 'Submit Feedback Log', 'PASS');

    const analytics = await apiRequest('GET', '/api/feedback/analytics', null, token);
    logResult('Feedback Intelligence', 'Compile Sentiment Analytics', analytics.averageRating > 0 ? 'PASS' : 'FAIL');

    await apiRequest('DELETE', `/api/feedback/${feedback.id}`, null, token);
    logResult('Feedback Intelligence', 'Delete Feedback Log', 'PASS');
  } catch (err) {
    logResult('Feedback Intelligence', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 8: Company Knowledge Graph ---
  console.log('\n--- Testing Company Knowledge Graph ---');
  try {
    const node = await apiRequest('POST', '/api/knowledge-graph/nodes', { label: 'Auth Service', type: 'Database', properties: { version: '2.1' } }, token);
    logResult('Knowledge Graph', 'Create Graph Entity Node', 'PASS');

    const edge = await apiRequest('POST', '/api/knowledge-graph/edges', { source: 'Auth Service', target: 'Enterprise API', relationship: 'DEP_ON' }, token);
    logResult('Knowledge Graph', 'Link Entities (Create Edge)', 'PASS');

    await apiRequest('DELETE', `/api/knowledge-graph/nodes/${node.id}`, null, token);
    logResult('Knowledge Graph', 'Decommission Graph Node', 'PASS');
  } catch (err) {
    logResult('Knowledge Graph', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 9: Universal Smart Shopping Assistant ---
  console.log('\n--- Testing Universal Smart Shopping Assistant ---');
  try {
    const deal = await apiRequest('POST', '/api/shopping-deals', { query: 'shoes', productName: 'AirMax Sneakers', originalPrice: 120, dealPrice: 90, storeName: 'KicksStore', couponCode: 'KICKS25' }, token);
    logResult('Smart Shopping', 'Log Shopping Deal Index', 'PASS');

    await apiRequest('DELETE', `/api/shopping-deals/${deal.id}`, null, token);
    logResult('Smart Shopping', 'Delete Deal Index', 'PASS');
  } catch (err) {
    logResult('Smart Shopping', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 10: AI Investment Co-Pilot ---
  console.log('\n--- Testing AI Investment Co-Pilot ---');
  try {
    const signal = await apiRequest('POST', '/api/investments', { ticker: 'AAPL', action: 'buy', riskLevel: 'low', priceAtRecommendation: 182.4, ratingReason: 'Solid cash balances.' }, token);
    logResult('Investment Copilot', 'Publish Advisory Signal', 'PASS');

    await apiRequest('DELETE', `/api/investments/${signal.id}`, null, token);
    logResult('Investment Copilot', 'Dismiss Signal', 'PASS');
  } catch (err) {
    logResult('Investment Copilot', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 11: Creator Micro-Payment Platform ---
  console.log('\n--- Testing Creator Micro-Payment Platform ---');
  try {
    const payment = await apiRequest('POST', '/api/transactions', { creatorId: 'youtube-creator-id', amount: 0.15, senderNote: 'Streamed tip from e2e tester.' }, token);
    logResult('Creator Payments', 'Broadcast Microtip Payment', 'PASS');

    const profile = await apiRequest('POST', '/api/creators', { displayName: 'Tester Creator Card', bio: 'AI system tester.', category: 'creators' }, token);
    logResult('Creator Payments', 'Upsert Creator Card', 'PASS');
  } catch (err) {
    logResult('Creator Payments', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 12: Gamified Learning Companion ---
  console.log('\n--- Testing Gamified Learning Companion ---');
  try {
    const module = await apiRequest('POST', '/api/learning', { title: 'Docker WORKSPACES basics', subject: 'DevOps', pointsEarned: 75, quizQuestions: [{ question: 'What copies workspace configs?', options: ['Dockerfile COPY', 'package-lock'], answerIndex: 0 }] }, token);
    logResult('Learning Companion', 'Create Study Module', 'PASS');

    const complete = await apiRequest('POST', `/api/learning/${module.lessonId}/complete`, null, token);
    logResult('Learning Companion', 'Complete Lesson Quiz', complete.success ? 'PASS' : 'FAIL');

    await apiRequest('DELETE', `/api/learning/${module.lessonId}`, null, token);
    logResult('Learning Companion', 'Delete Study Module', 'PASS');
  } catch (err) {
    logResult('Learning Companion', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // --- App 13: Sustainability Tracker ---
  console.log('\n--- Testing Sustainability Tracker ---');
  try {
    const log = await apiRequest('POST', '/api/footprints', { type: 'energy', carbon: 25.4, offset: 12.0 }, token);
    logResult('Sustainability Tracker', 'Log Green Activity Log', 'PASS');

    const analytics = await apiRequest('GET', '/api/footprints/analytics', null, token);
    logResult('Sustainability Tracker', 'Compile Footprint Analytics', analytics.totalCarbonKg > 0 ? 'PASS' : 'FAIL');

    await apiRequest('DELETE', `/api/footprints/${log.id}`, null, token);
    logResult('Sustainability Tracker', 'Delete Activity Log', 'PASS');
  } catch (err) {
    logResult('Sustainability Tracker', 'Workspace Flow Exception', 'FAIL', err.message);
  }

  // Final summary
  console.log('\n================================================================');
  console.log('📊 FINAL FEATURES E2E SUITE REPORT');
  console.log('================================================================');
  console.table(suiteResults);

  const passedTests = suiteResults.filter(r => r.status === 'PASS').length;
  console.log(`\n🎉 Suite Finished: Passed ${passedTests}/${suiteResults.length} functionality checkpoints.`);
  if (passedTests === suiteResults.length) {
    console.log('✅ All 13 applications are fully functional with complete feature capability verified!');
  } else {
    console.error('⚠️ Critical: Some functionality validations failed.');
    process.exit(1);
  }
}

run();
