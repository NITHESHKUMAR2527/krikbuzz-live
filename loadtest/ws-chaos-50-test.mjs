/**
 * KRIKBUZZ LIVE — Distributed Systems 50-Client WebSocket Chaos & Reconnect Verifier
 *
 * Tests 50 simultaneous clients with:
 * - Wave A (10 clients): disconnect early, miss multiple live + burst deliveries, reconnect
 * - Wave B (8 clients) : disconnect mid-stream, reconnect DURING a rapid back-to-back burst
 * - Wave C (5 clients) : double-flap disconnect (2 outages each)
 * - Wave D (27 clients): steady ground-truth control group
 *
 * Measures: missing seqs, duplicate seqs, out-of-order frames, latency (min/avg/p50/p95/p99/max),
 * non-blocking commentary timing, and error count.
 */

const HTTP_BASE = process.argv[2] || 'http://localhost:8080';
const WS_BASE = process.argv[3] || HTTP_BASE.replace(/^http/, 'ws');
const ADMIN_EMAIL = process.argv[4] || 'admin@krikbuzz.live';
const ADMIN_PASSWORD = process.argv[5] || 'AdminKrikbuzz2026!';
const CLIENT_COUNT = 50;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

function createClientState(id, group) {
  return {
    id,
    group,
    ws: null,
    seenSeqs: [],       // in exact arrival order (for ordering checks)
    seenSet: new Set(),
    duplicates: [],
    outOfOrder: [],
    latencies: [],
    commentarySeqs: new Set(),
    ballArrivalTs: new Map(),
    commentaryAfterBallMs: [],
    reconnectCount: 0,
    reconnectDurationsMs: [],
    errors: 0,
    open: false,
  };
}

function attachSocket(state, sinceSeq, onBallCallback) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let settled = false;
    const ws = new WebSocket(`${WS_BASE}/ws?matchId=demo&since=${sinceSeq}`);
    state.ws = ws;

    const timer = setTimeout(() => {
      if (!settled) { settled = true; resolve(false); }
    }, 8000);

    ws.addEventListener('open', () => {
      state.open = true;
      if (state.reconnectCount > 0) {
        state.reconnectDurationsMs.push(Date.now() - t0);
      }
      if (!settled) { settled = true; clearTimeout(timer); resolve(true); }
    });

    ws.addEventListener('message', (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        const now = Date.now();
        if (msg.type === 'ball') {
          const seq = msg.seq;
          if (state.seenSet.has(seq)) {
            state.duplicates.push(seq);
          } else {
            if (state.seenSeqs.length > 0 && seq <= state.seenSeqs[state.seenSeqs.length - 1]) {
              state.outOfOrder.push({ prev: state.seenSeqs[state.seenSeqs.length - 1], curr: seq });
            }
            state.seenSet.add(seq);
            state.seenSeqs.push(seq);
            state.ballArrivalTs.set(seq, now);
          }
          if (msg.publishedAt) {
            const lat = now - Date.parse(msg.publishedAt);
            if (Number.isFinite(lat) && lat >= 0) state.latencies.push(lat);
          }
          onBallCallback?.(state, seq);
        } else if (msg.type === 'commentary') {
          state.commentarySeqs.add(msg.seq);
          const ballTs = state.ballArrivalTs.get(msg.seq);
          if (ballTs !== undefined) {
            state.commentaryAfterBallMs.push(now - ballTs);
          }
        }
      } catch {
        state.errors++;
      }
    });

    ws.addEventListener('close', () => {
      state.open = false;
    });

    ws.addEventListener('error', () => {
      state.errors++;
      if (!settled) { settled = true; clearTimeout(timer); resolve(false); }
    });
  });
}

function forceClose(state) {
  try {
    state.ws?.close();
  } catch {}
  state.open = false;
}

async function adminLogin() {
  const res = await fetch(`${HTTP_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!res.ok) throw new Error(`Admin login failed: ${res.status}`);
  const data = await res.json();
  return data.token;
}

async function adminSimulateBurst(token, count, action = 'AUTO') {
  const res = await fetch(`${HTTP_BASE}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, count }),
  });
  if (!res.ok) throw new Error(`Simulate burst failed: ${res.status}`);
  return await res.json();
}

async function main() {
  console.log('\n=== KRIKBUZZ LIVE — 50-Client Distributed Systems Chaos & Reconnect Test ===');
  const health = await fetch(`${HTTP_BASE}/api/health`).then((r) => r.json());
  if (health.status !== 'ok') throw new Error('Backend unhealthy');

  const adminToken = await adminLogin();
  const baseData = await fetch(`${HTTP_BASE}/api/matches/demo/balls?since=0`).then((r) => r.json());
  const baselineSeq = baseData.balls.length ? baseData.balls[baseData.balls.length - 1].seq : 0;
  console.log(`Baseline seq : ${baselineSeq}`);

  // Partition 50 clients into 4 realistic chaos cohorts
  const clients = [];
  for (let i = 0; i < CLIENT_COUNT; i++) {
    const group =
      i < 10 ? 'WaveA-EarlyDrop' :
      i < 18 ? 'WaveB-MidBurstReconnect' :
      i < 23 ? 'WaveC-DoubleFlap' :
               'WaveD-SteadyControl';
    clients.push(createClientState(i, group));
  }

  // Open all 50 WebSockets concurrently
  const openResults = await Promise.all(clients.map((c) => attachSocket(c, baselineSeq)));
  const initialConnected = openResults.filter(Boolean).length;
  console.log(`Initial connected : ${initialConnected}/${CLIENT_COUNT}`);

  // Phase 1: Emit 3 balls cleanly
  await adminSimulateBurst(adminToken, 3, 'FOUR');
  await sleep(600);

  // Disconnect Wave A (10 clients) and Wave C first outage (5 clients)
  const waveACursors = new Map();
  const waveCCursors1 = new Map();
  for (const c of clients) {
    if (c.group === 'WaveA-EarlyDrop') {
      const last = c.seenSeqs.length ? c.seenSeqs[c.seenSeqs.length - 1] : baselineSeq;
      waveACursors.set(c.id, last);
      forceClose(c);
    } else if (c.group === 'WaveC-DoubleFlap') {
      const last = c.seenSeqs.length ? c.seenSeqs[c.seenSeqs.length - 1] : baselineSeq;
      waveCCursors1.set(c.id, last);
      forceClose(c);
    }
  }
  console.log(`Phase 1: Dropped Wave A (10) & Wave C outage #1 (5)`);

  // Phase 2: Emit 4 balls while Wave A & C are offline
  await adminSimulateBurst(adminToken, 4, 'SIX');
  await sleep(500);

  // Disconnect Wave B (8 clients) BEFORE rapid burst
  const waveBCursors = new Map();
  for (const c of clients) {
    if (c.group === 'WaveB-MidBurstReconnect') {
      const last = c.seenSeqs.length ? c.seenSeqs[c.seenSeqs.length - 1] : baselineSeq;
      waveBCursors.set(c.id, last);
      forceClose(c);
    }
  }
  console.log(`Phase 2: Dropped Wave B (8); reconnecting Wave C #1 right before rapid burst...`);

  // Reconnect Wave C for first recovery
  await Promise.all(
    clients
      .filter((c) => c.group === 'WaveC-DoubleFlap')
      .map((c) => {
        c.reconnectCount++;
        return attachSocket(c, waveCCursors1.get(c.id));
      })
  );
  await sleep(400);

  // Wave C second outage!
  const waveCCursors2 = new Map();
  for (const c of clients) {
    if (c.group === 'WaveC-DoubleFlap') {
      const last = c.seenSeqs.length ? c.seenSeqs[c.seenSeqs.length - 1] : baselineSeq;
      waveCCursors2.set(c.id, last);
      forceClose(c);
    }
  }
  console.log(`Phase 3: Wave C outage #2 dropped; firing 6-ball rapid burst + SIMULTANEOUS Wave B reconnect!`);

  // Fire a 6-ball burst CONCURRENTLY with Wave B reconnecting (tests buffer+replay race condition!)
  const burstPromise = adminSimulateBurst(adminToken, 6, 'AUTO');
  const waveBReconnect = Promise.all(
    clients
      .filter((c) => c.group === 'WaveB-MidBurstReconnect')
      .map((c) => {
        c.reconnectCount++;
        return attachSocket(c, waveBCursors.get(c.id));
      })
  );
  await Promise.all([burstPromise, waveBReconnect]);
  await sleep(500);

  // Reconnect Wave A (10) & Wave C (5)
  console.log(`Phase 4: Reconnecting Wave A (10) & Wave C #2 (5)...`);
  await Promise.all([
    ...clients
      .filter((c) => c.group === 'WaveA-EarlyDrop')
      .map((c) => {
        c.reconnectCount++;
        return attachSocket(c, waveACursors.get(c.id));
      }),
    ...clients
      .filter((c) => c.group === 'WaveC-DoubleFlap')
      .map((c) => {
        c.reconnectCount++;
        return attachSocket(c, waveCCursors2.get(c.id));
      }),
  ]);

  // Phase 5: Emit 3 final live balls while ALL 50 clients are connected again
  await sleep(400);
  const finalBurst = await adminSimulateBurst(adminToken, 3, 'WICKET');
  const finalSeq = finalBurst.latestSeq;

  // Wait up to 4s for every client to receive finalSeq & async commentary
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    const allDone = clients.every((c) => c.seenSet.has(finalSeq));
    if (allDone) break;
    await sleep(100);
  }
  await sleep(800); // allow async commentary frames to settle

  // Verify REST ground truth
  const truthData = await fetch(`${HTTP_BASE}/api/matches/demo/balls?since=${baselineSeq}`).then((r) => r.json());
  const expectedSeqs = truthData.balls.map((b) => b.seq);

  // Cleanly close all sockets
  for (const c of clients) forceClose(c);

  // Analyze every single client
  let clientsWithMissing = 0;
  let clientsWithDupes = 0;
  let clientsWithOrdering = 0;
  let totalMissing = 0;
  let totalDupes = 0;
  let totalOrdering = 0;
  let totalErrors = 0;
  let allLatencies = [];
  let allCommentDeltas = [];
  let allReconnectDurs = [];
  const anomalies = [];

  for (const c of clients) {
    const missing = expectedSeqs.filter((s) => !c.seenSet.has(s));
    if (missing.length > 0) {
      clientsWithMissing++;
      totalMissing += missing.length;
      anomalies.push(`Client #${c.id} (${c.group}): MISSING seqs [${missing.join(', ')}]`);
    }
    if (c.duplicates.length > 0) {
      clientsWithDupes++;
      totalDupes += c.duplicates.length;
      anomalies.push(`Client #${c.id} (${c.group}): DUPLICATES [${c.duplicates.join(', ')}]`);
    }
    if (c.outOfOrder.length > 0) {
      clientsWithOrdering++;
      totalOrdering += c.outOfOrder.length;
      anomalies.push(`Client #${c.id} (${c.group}): OUT_OF_ORDER ${JSON.stringify(c.outOfOrder)}`);
    }
    totalErrors += c.errors;
    allLatencies.push(...c.latencies);
    allCommentDeltas.push(...c.commentaryAfterBallMs);
    allReconnectDurs.push(...c.reconnectDurationsMs);
  }

  allLatencies.sort((a, b) => a - b);
  allCommentDeltas.sort((a, b) => a - b);
  allReconnectDurs.sort((a, b) => a - b);

  const avgLat = allLatencies.length ? (allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length).toFixed(1) : 'n/a';
  const avgComment = allCommentDeltas.length ? (allCommentDeltas.reduce((a, b) => a + b, 0) / allCommentDeltas.length).toFixed(1) : 'n/a';

  console.log('\n--- Chaos Verification Summary ---');
  console.log(`Ground-truth balls   : ${expectedSeqs.length} (seqs ${expectedSeqs[0]}..${expectedSeqs[expectedSeqs.length - 1]})`);
  console.log(`Initial connected    : ${initialConnected}/${CLIENT_COUNT}`);
  console.log(`Clients w/ missing   : ${clientsWithMissing} (total missing: ${totalMissing})`);
  console.log(`Clients w/ dupes     : ${clientsWithDupes} (total duplicates: ${totalDupes})`);
  console.log(`Clients w/ OOO       : ${clientsWithOrdering} (total out-of-order: ${totalOrdering})`);
  console.log(`Socket/parse errors  : ${totalErrors}`);
  console.log(`Ball latency (ms)    : min=${allLatencies[0] ?? 'n/a'} avg=${avgLat} p50=${percentile(allLatencies, 0.5)} p95=${percentile(allLatencies, 0.95)} p99=${percentile(allLatencies, 0.99)} max=${allLatencies[allLatencies.length - 1] ?? 'n/a'}`);
  console.log(`Reconnect handshake  : p50=${percentile(allReconnectDurs, 0.5)}ms p95=${percentile(allReconnectDurs, 0.95)}ms max=${allReconnectDurs[allReconnectDurs.length - 1] ?? 'n/a'}ms`);
  console.log(`Commentary delta(ms) : avg=${avgComment} p95=${percentile(allCommentDeltas, 0.95)} (samples=${allCommentDeltas.length})`);

  if (anomalies.length > 0) {
    console.log('\nAnomalies detected:');
    for (const a of anomalies.slice(0, 20)) console.log('  - ' + a);
    process.exitCode = 1;
  } else {
    console.log('\nVERDICT: PASS — 50/50 clients achieved exact zero-loss, zero-duplicate, strictly ordered replay across all chaos waves!');
  }
}

main().catch((err) => {
  console.error('Chaos test error:', err);
  process.exit(1);
});
