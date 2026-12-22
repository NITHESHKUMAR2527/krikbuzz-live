/**
 * KRIKBUZZ LIVE — 50-Client WebSocket Load & Zero-Loss Reconnect Test
 *
 * Uses Node.js 24 native WebSocket + fetch (zero external deps required!).
 *
 * Usage:
 *   node loadtest/ws-load-test.mjs [httpBase] [wsBase] [clients] [ballsToSimulate]
 */

const HTTP_BASE = process.argv[2] || 'http://localhost:8080';
const WS_BASE = process.argv[3] || HTTP_BASE.replace(/^http/, 'ws');
const CLIENT_COUNT = Number(process.argv[4] || 50);
const WAIT_BALLS = Number(process.argv[5] || 4);

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  console.log(`\n=== KRIKBUZZ LIVE 50-Client WebSocket Load Test ===`);
  console.log(`Target HTTP : ${HTTP_BASE}`);
  console.log(`Target WS   : ${WS_BASE}`);
  console.log(`Clients     : ${CLIENT_COUNT}`);

  // 1. Check health & baseline seq
  const healthRes = await fetch(`${HTTP_BASE}/api/health`);
  if (!healthRes.ok) throw new Error(`Health check failed: ${healthRes.status}`);
  const baselineRes = await fetch(`${HTTP_BASE}/api/matches/demo/balls?since=0`);
  const baselineData = await baselineRes.json();
  const baselineSeq = baselineData.balls.length > 0
    ? baselineData.balls[baselineData.balls.length - 1].seq
    : 0;
  console.log(`Baseline seq: ${baselineSeq} (connecting all clients with since=${baselineSeq})`);

  const clients = [];
  let errorCount = 0;

  // 2. Open CLIENT_COUNT concurrent WebSockets
  const connectPromises = Array.from({ length: CLIENT_COUNT }, (_, idx) => {
    return new Promise((resolve) => {
      const state = {
        id: idx,
        seqs: [],
        duplicates: 0,
        outOfOrder: 0,
        latencies: [],
        connected: false,
      };
      clients.push(state);
      const ws = new WebSocket(`${WS_BASE}/ws?matchId=demo&since=${baselineSeq}`);
      state.ws = ws;

      const timer = setTimeout(() => resolve(), 8000);
      ws.addEventListener('open', () => {
        state.connected = true;
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('message', (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'ball') {
            if (state.seqs.includes(msg.seq)) {
              state.duplicates++;
            } else {
              if (state.seqs.length > 0 && msg.seq <= state.seqs[state.seqs.length - 1]) {
                state.outOfOrder++;
              }
              state.seqs.push(msg.seq);
            }
            if (msg.publishedAt) {
              const lat = Date.now() - Date.parse(msg.publishedAt);
              if (Number.isFinite(lat) && lat >= 0) state.latencies.push(lat);
            }
          }
        } catch {
          errorCount++;
        }
      });
      ws.addEventListener('error', () => {
        errorCount++;
        clearTimeout(timer);
        resolve();
      });
    });
  });

  await Promise.all(connectPromises);
  const connectedCount = clients.filter((c) => c.connected).length;
  console.log(`Connected   : ${connectedCount}/${CLIENT_COUNT}`);

  // 3. Disconnect client #0 mid-stream to verify zero-loss reconnect!
  const reconnectClient = clients[0];
  let reconnectTargetSince = baselineSeq;
  console.log(`Waiting for ${WAIT_BALLS} live ball deliveries...`);

  const maxWaitMs = Math.max(20000, WAIT_BALLS * 5000);
  const startWait = Date.now();
  let disconnectedMid = false;
  while (Date.now() - startWait < maxWaitMs) {
    const minReceived = Math.min(...clients.slice(1).map((c) => c.seqs.length));
    if (!disconnectedMid && minReceived >= 1 && reconnectClient.seqs.length >= 1) {
      reconnectTargetSince = reconnectClient.seqs[reconnectClient.seqs.length - 1];
      reconnectClient.ws.close();
      disconnectedMid = true;
      console.log(`Client #0 intentionally disconnected at seq=${reconnectTargetSince}`);
    }
    if (minReceived >= WAIT_BALLS) break;
    await sleep(400);
  }

  // Reconnect client #0 from its last processed seq
  const replayedSeqs = [...reconnectClient.seqs];
  await new Promise((resolve) => {
    const ws2 = new WebSocket(`${WS_BASE}/ws?matchId=demo&since=${reconnectTargetSince}`);
    const timeout = setTimeout(resolve, 6000);
    ws2.addEventListener('message', (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'ball') {
          if (replayedSeqs.includes(msg.seq)) {
            reconnectClient.duplicates++;
          } else {
            replayedSeqs.push(msg.seq);
          }
          if (replayedSeqs.length >= clients[1].seqs.length) {
            clearTimeout(timeout);
            ws2.close();
            resolve();
          }
        }
      } catch {
        errorCount++;
      }
    });
    ws2.addEventListener('error', () => {
      errorCount++;
      clearTimeout(timeout);
      resolve();
    });
  });

  // Close all remaining sockets
  for (const c of clients) {
    try { c.ws?.close(); } catch {}
  }

  const refSeqs = clients[1].seqs;
  const allMatch = clients.slice(1).every((c) => c.seqs.length === refSeqs.length && c.duplicates === 0 && c.outOfOrder === 0);
  const allLat = clients.slice(1).flatMap((c) => c.latencies).sort((a, b) => a - b);
  const avgLat = allLat.length ? (allLat.reduce((a, b) => a + b, 0) / allLat.length).toFixed(1) : 'n/a';
  const p95Lat = allLat.length ? allLat[Math.floor(allLat.length * 0.95)] : 'n/a';
  const maxLat = allLat.length ? allLat[allLat.length - 1] : 'n/a';
  const reconnectOk = replayedSeqs.length >= refSeqs.length &&
    refSeqs.every((s) => replayedSeqs.includes(s));

  console.log(`\n--- Results ---`);
  console.log(`Connected clients    : ${connectedCount}/${CLIENT_COUNT}`);
  console.log(`Deliveries observed  : ${refSeqs.length} (seqs: ${refSeqs.join(', ')})`);
  console.log(`All clients exact    : ${allMatch ? 'PASS' : 'FAIL'}`);
  console.log(`Zero-loss reconnect  : ${reconnectOk ? 'PASS' : 'FAIL'} (client #0 total=${replayedSeqs.length}, dupes=${reconnectClient.duplicates})`);
  console.log(`Latency avg/p95/max  : ${avgLat}ms / ${p95Lat}ms / ${maxLat}ms`);
  console.log(`Errors               : ${errorCount}`);

  if (connectedCount !== CLIENT_COUNT || !allMatch || !reconnectOk || errorCount > 0) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
