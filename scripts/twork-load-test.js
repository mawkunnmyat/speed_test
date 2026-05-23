import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * TWork Engagement API — k6 Load Test
 *
 * Simulates realistic user flows against the WordPress REST API:
 *   1. Feed read   — GET  /engagement/feed/{user_id}
 *   2. Interaction — POST /engagement/interact
 *   3. History     — GET  /points/transactions/{user_id}
 *
 * Override at runtime:
 *   k6 run -e BASE_URL=https://example.com/wp-json/twork/v1 -e USER_ID=1 scripts/twork-load-test.js
 */

const BASE_URL = __ENV.BASE_URL || 'https://mingalarbuy.com/wp-json/twork/v1';
const USER_ID = __ENV.USER_ID || '1';

export const options = {
  stages: [
    { duration: '30s', target: 20 },  // Warm-up
    { duration: '1m', target: 100 },  // Ramp-up
    { duration: '30s', target: 0 },   // Cool-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],
  },
  tags: {
    testid: 'twork-engagement-load',
  },
};

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export default function () {
  // Scenario 1: App launch — fetch engagement feed (read)
  const feedRes = http.get(`${BASE_URL}/engagement/feed/${USER_ID}`, {
    headers: JSON_HEADERS,
    tags: { name: 'engagement_feed' },
  });

  check(feedRes, {
    'feed: status is 200': (r) => r.status === 200,
    'feed: response time < 1s': (r) => r.timings.duration < 1000,
  });

  sleep(1);

  // Scenario 2: Quiz/poll interaction (write)
  const interactPayload = JSON.stringify({
    user_id: Number(USER_ID),
    item_id: 1,
    answer: '0',
  });

  const interactRes = http.post(`${BASE_URL}/engagement/interact`, interactPayload, {
    headers: JSON_HEADERS,
    tags: { name: 'engagement_interact' },
  });

  check(interactRes, {
    'interact: status is 200': (r) => r.status === 200,
    'interact: response time < 2s': (r) => r.timings.duration < 2000,
  });

  sleep(2);

  // Scenario 3: Point transaction history (read, heavier query)
  const historyRes = http.get(
    `${BASE_URL}/points/transactions/${USER_ID}?per_page=10`,
    {
      headers: JSON_HEADERS,
      tags: { name: 'points_transactions' },
    },
  );

  check(historyRes, {
    'history: status is 200': (r) => r.status === 200,
    'history: response time < 1.5s': (r) => r.timings.duration < 1500,
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, opts) {
  const { metrics } = data;
  const lines = [
    '',
    '══════════════════════════════════════════',
    '  TWork Load Test — Summary',
    '══════════════════════════════════════════',
    `  Total requests : ${metrics.http_reqs?.values?.count ?? 'N/A'}`,
    `  Failed requests: ${metrics.http_req_failed?.values?.rate != null ? (metrics.http_req_failed.values.rate * 100).toFixed(2) + '%' : 'N/A'}`,
    `  p(95) duration : ${metrics.http_req_duration?.values?.['p(95)'] != null ? metrics.http_req_duration.values['p(95)'].toFixed(2) + 'ms' : 'N/A'}`,
    `  Check pass rate: ${metrics.checks?.values?.rate != null ? (metrics.checks.values.rate * 100).toFixed(2) + '%' : 'N/A'}`,
    '══════════════════════════════════════════',
    '',
  ];
  return lines.join('\n');
}
