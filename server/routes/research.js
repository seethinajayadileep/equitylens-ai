import { Router } from 'express';
import { EventEmitter } from 'events';
import { runInvestmentResearch } from '../agents/graph.js';

const router = Router();

/**
 * Helper to write a typed SSE event to the response stream.
 */
function sendSSE(res, eventType, data) {
  if (res.destroyed || res.writableEnded) return false;

  res.write(`event: ${eventType}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
  return true;
}

/**
 * GET /api/research/stream?company=Apple
 *
 * Server-Sent Events (SSE) endpoint.
 * Streams real-time progress from the LangGraph investment pipeline.
 *
 * Event types emitted:
 *   - connected       : SSE channel open
 *   - stage           : Progress message
 *   - ticker_resolved : Ticker + company name resolved
 *   - data_ready      : Raw API data fetched
 *   - agent_start     : An analyst has started work
 *   - agent_complete  : An analyst has submitted their report
 *   - verdict         : Final INVEST/PASS verdict
 *   - done            : Pipeline complete
 *   - error           : Fatal error
 */
// Basic in-memory concurrency tracking to prevent abuse
const activeRequests = new Set();

router.get('/research/stream', async (req, res) => {
  let { company } = req.query;
  const clientIp = req.ip || req.connection.remoteAddress;

  if (!company || !company.trim()) {
    return res.status(400).json({ error: 'Query parameter "company" is required.' });
  }
  
  company = company.trim();
  if (company.length < 2 || company.length > 100) {
    return res.status(400).json({ error: 'Company name must be between 2 and 100 characters.' });
  }

  if (/[\x00-\x1F\x7F]/.test(company)) {
    return res.status(400).json({ error: 'Invalid characters in company name.' });
  }

  if (activeRequests.has(clientIp)) {
    return res.status(429).json({ error: 'Too many requests. Please wait for your previous analysis to complete.' });
  }
  
  activeRequests.add(clientIp);

  // ── SSE headers ──────────────────────────────────────────────────
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  res.flushHeaders();

  // ── Setup abort controller ───────────────────────────────────────
  const abortController = new AbortController();
  const emitter = new EventEmitter();
  emitter.setMaxListeners(20);

  let cleanedUp = false;
  let pipelineCompleted = false;

  const cleanup = ({ abort = false } = {}) => {
    if (cleanedUp) return;
    cleanedUp = true;

    clearInterval(heartbeatInterval);
    emitter.removeAllListeners();
    activeRequests.delete(clientIp);

    if (abort && !abortController.signal.aborted) {
      abortController.abort();
    }
  };

  // ── Setup heartbeat interval ─────────────────────────────────────
  const heartbeatInterval = setInterval(() => {
    if (res.destroyed || res.writableEnded) {
      clearInterval(heartbeatInterval);
      return;
    }
    res.write(': heartbeat\n\n');
  }, 15000);

  // ── EventEmitter bridges LangGraph → SSE ────────────────────────
  emitter.on('event', data => {
    if (
      abortController.signal.aborted ||
      res.destroyed ||
      res.writableEnded
    ) {
      return;
    }

    const { type, ...payload } = data;
    sendSSE(res, type || 'message', payload);
  });

  // ── Handle client disconnect ─────────────────────────────────────
  res.on('close', () => {
    if (!pipelineCompleted) {
      cleanup({ abort: true });
    }
  });

  req.on('aborted', () => {
    cleanup({ abort: true });
  });

  // ── Announce connection ──────────────────────────────────────────
  sendSSE(res, 'connected', {
    message: `🚀 Investment Research Agent activated for "${company}"`,
    timestamp: new Date().toISOString(),
  });

  // ── Run the pipeline ─────────────────────────────────────────────
  try {
    const result = await runInvestmentResearch(company.trim(), emitter, abortController.signal);

    if (!abortController.signal.aborted) {
      sendSSE(res, 'done', {
        message: 'Research complete.',
        finalState: {
          ticker: result.ticker,
          companyFullName: result.companyFullName,
          verdict: result.finalVerdict?.verdict,
          score: result.finalVerdict?.overallScore,
        },
      });
    }
  } catch (err) {
    console.error('[Research Route] Pipeline error:', err);
    sendSSE(res, 'error', {
      message: err.message || 'An unexpected error occurred in the research pipeline.',
    });
  } finally {
    pipelineCompleted = true;
    cleanup();

    if (!res.destroyed && !res.writableEnded) {
      res.end();
    }
  }
});

/**
 * GET /api/research/health
 * Quick sanity check for the research service.
 */
router.get('/research/health', (_req, res) => {
  res.json({
    status: 'ready',
    provider: 'Qwen Cloud',
    models: {
      fastAgent: process.env.QWENCLOUD_FAST_MODEL || 'deepseek-chat',
      chiefAnalyst: process.env.QWENCLOUD_REASONING_MODEL || 'deepseek-v4-pro',
    },
    dataSources: ['Alpha Vantage', 'Finnhub'],
  });
});

export default router;
