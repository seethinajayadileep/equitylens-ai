import { z } from 'zod';
import { getReasoningLLM, parseJSON } from '../../utils/llm.js';

const chiefSchema = z.object({
  verdict: z.enum(['INVEST', 'PASS']),
  overallScore: z.number().int().min(0).max(100),
  conviction: z.enum(['High', 'Medium', 'Low']),
  timeHorizon: z.enum(['Short-term (< 1yr)', 'Medium-term (1-3yr)', 'Long-term (3+ yr)']),
  analystScores: z.object({
    financial: z.number().int().min(0).max(10),
    market: z.number().int().min(0).max(10),
    news: z.number().int().min(0).max(10),
    moat: z.number().int().min(0).max(10),
    risk: z.number().int().min(0).max(10)
  }),
  topReasons: z.array(z.string().max(400)).max(4),
  topRisks: z.array(z.string().max(400)).max(4),
  committeeDivision: z.string().max(1000),
  executiveSummary: z.string().max(1500),
  priceTarget: z.string().nullable().optional()
});

export function normalizeChiefVerdict(input, scores) {
  const normalized = { ...input };

  const verdict = String(input?.verdict || '').toUpperCase();

  if (verdict.includes('INVEST') || verdict.includes('BUY')) {
    normalized.verdict = 'INVEST';
  } else {
    normalized.verdict = 'PASS';
  }

  normalized.overallScore = Math.round(
    Math.min(100, Math.max(0, Number(input?.overallScore) || 50))
  );

  const convictionMap = {
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  };

  normalized.conviction =
    convictionMap[String(input?.conviction || '').toLowerCase()] ||
    'Low';

  const horizon = String(input?.timeHorizon || '').toLowerCase();

  if (horizon.includes('short')) {
    normalized.timeHorizon = 'Short-term (< 1yr)';
  } else if (horizon.includes('long')) {
    normalized.timeHorizon = 'Long-term (3+ yr)';
  } else {
    normalized.timeHorizon = 'Medium-term (1-3yr)';
  }

  normalized.analystScores = {
    financial: Math.round(Math.min(10, Math.max(0, Number(input?.analystScores?.financial ?? scores.financial)))),
    market: Math.round(Math.min(10, Math.max(0, Number(input?.analystScores?.market ?? scores.market)))),
    news: Math.round(Math.min(10, Math.max(0, Number(input?.analystScores?.news ?? scores.news)))),
    moat: Math.round(Math.min(10, Math.max(0, Number(input?.analystScores?.moat ?? scores.moat)))),
    risk: Math.round(Math.min(10, Math.max(0, Number(input?.analystScores?.risk ?? scores.risk)))),
  };

  let reasons = input?.topReasons;
  if (typeof reasons === 'string') reasons = [reasons];
  normalized.topReasons = Array.isArray(reasons)
    ? reasons.slice(0, 4).map(String).map(s => s.slice(0, 400))
    : [];

  let risks = input?.topRisks;
  if (typeof risks === 'string') risks = [risks];
  normalized.topRisks = Array.isArray(risks)
    ? risks.slice(0, 4).map(String).map(s => s.slice(0, 400))
    : [];

  normalized.committeeDivision = String(
    input?.committeeDivision || 'Committee alignment unavailable.'
  ).slice(0, 1000);

  normalized.executiveSummary = String(
    input?.executiveSummary || 'Detailed synthesis unavailable.'
  ).slice(0, 1500);

  if (
    input?.priceTarget === null ||
    input?.priceTarget === undefined ||
    input?.priceTarget === ''
  ) {
    normalized.priceTarget = null;
  } else {
    normalized.priceTarget = String(input.priceTarget).slice(0, 200);
  }

  return normalized;
}

/**
 * CHIEF ANALYST NODE
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses DeepSeek V4 Pro to synthesize all 5 analyst reports
 * into a final INVEST / PASS verdict with conviction level and reasoning.
 *
 * This is the node reserved for the high-stakes final decision.
 */
export async function chiefAnalystNode(state, config) {
  const emitter = config?.configurable?.emitter;
  const { companyFullName, ticker, analyses, normalizedData } = state;

  emitter?.emit('event', {
    type: 'agent_start',
    agent: 'chief',
    agentName: 'Chief Analyst (DeepSeek V4 Pro)',
    message: '🧠 Chief Analyst synthesizing committee reports with deep reasoning...',
  });

  const { financial, market, news, moat, risk } = analyses;

  // Compute a simple weighted score preview for the prompt context
  const scores = {
    financial: financial?.score || 5,
    market: market?.score || 5,
    news: news?.score || 5,
    moat: moat?.score || 5,
    risk: risk?.score || 5,
  };

  const prompt = `You are the Chief Investment Officer chairing the investment committee.
Five specialist analysts have submitted their reports on ${companyFullName} (${ticker}).
Your job: synthesize their findings and deliver a final, definitive investment verdict.

═══════════════════════════════════════════════
ANALYST COMMITTEE REPORTS
═══════════════════════════════════════════════

📊 FINANCIAL ANALYST (Score: ${scores.financial}/10):
${JSON.stringify(financial, null, 2)}

📈 MARKET SENTINEL (Score: ${scores.market}/10):
${JSON.stringify(market, null, 2)}

📰 NEWS & SENTIMENT ANALYST (Score: ${scores.news}/10):
${JSON.stringify(news, null, 2)}

🏰 COMPETITIVE MOAT ANALYST (Score: ${scores.moat}/10):
${JSON.stringify(moat, null, 2)}

⚠️ RISK ASSESSOR (Score: ${scores.risk}/10):
${JSON.stringify(risk, null, 2)}

═══════════════════════════════════════════════
ADDITIONAL CONTEXT
═══════════════════════════════════════════════
Sector: ${normalizedData?.sector?.value}
Industry: ${normalizedData?.industry?.value}
Market Cap: ${normalizedData?.marketCap?.value}
Current Price: ${normalizedData?.currentPrice?.value}
Change Today: ${normalizedData?.changePercent?.value?.toFixed?.(2) || 'N/A'}%

═══════════════════════════════════════════════
YOUR TASK
═══════════════════════════════════════════════
Synthesize the 5 reports. Consider where analysts agree vs disagree.
Weight the moat and financial analyses more heavily for long-term decisions.
Weight the news and market analyses more heavily for short-term considerations.

Provide the definitive committee verdict. Be bold and decisive.

Respond ONLY with this JSON (no markdown, no preamble):
{
  "verdict": "INVEST" | "PASS",
  "overallScore": <integer 0-100>,
  "conviction": "High" | "Medium" | "Low",
  "timeHorizon": "Short-term (< 1yr)" | "Medium-term (1-3yr)" | "Long-term (3+ yr)",
  "analystScores": {
    "financial": ${scores.financial},
    "market": ${scores.market},
    "news": ${scores.news},
    "moat": ${scores.moat},
    "risk": ${scores.risk}
  },
  "topReasons": [
    "<top reason 1 — specific and data-backed>",
    "<top reason 2>",
    "<top reason 3>"
  ],
  "topRisks": [
    "<primary risk to monitor>",
    "<secondary risk>"
  ],
  "committeeDivision": "<Were analysts aligned or divided? Any dissenting views?>",
  "executiveSummary": "<4-5 sentence investment thesis. Be specific. Reference actual data points from the reports. End with a clear action statement.>",
  "priceTarget": "<if applicable, suggested entry/target range, otherwise null>"
}`;

  try {
    const timeoutSignal = AbortSignal.timeout(120000);
    const combinedSignal = config?.signal ? AbortSignal.any([config.signal, timeoutSignal]) : timeoutSignal;

    const response = await getReasoningLLM().invoke([
      {
        role: 'system',
        content: `You are the Chief Investment Officer of a top-tier investment fund. 
You have decades of experience. You synthesize multi-analyst reports into clear, decisive verdicts.
Your decisions move capital. Be rigorous, data-driven, and decisive.
Respond ONLY with valid JSON.`,
      },
      { role: 'user', content: prompt },
    ], { signal: combinedSignal });

    const rawVerdict = parseJSON(response.content);

    if (!rawVerdict) {
      throw new Error('Chief Analyst API return could not be parsed as JSON');
    }

    const normalizedVerdict = normalizeChiefVerdict(rawVerdict, scores);
    const validation = chiefSchema.safeParse(normalizedVerdict);

    if (!validation.success) {
      console.error(
        '[Chief Analyst] Validation failed:',
        validation.error.issues.map(issue => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
      );
      throw new Error('Chief Analyst response failed Zod validation');
    }

    const verdict = validation.data;
    verdict.fallbackUsed = false;

    emitter?.emit('event', {
      type: 'agent_complete',
      agent: 'chief',
      agentName: 'Chief Analyst',
      result: verdict,
    });

    emitter?.emit('event', {
      type: 'verdict',
      verdict,
      message: `🎯 Final Verdict: ${verdict.verdict} (Score: ${verdict.overallScore}/100)`,
    });

    return { finalVerdict: verdict };
  } catch (err) {
    console.error('[Chief Analyst] Execution Error:', err.message);

    // Emergency fallback verdict
    const avgScore = Object.values(scores).reduce((a, b) => a + b, 0) / 5;
    const fallbackVerdict = avgScore >= 6 ? 'INVEST' : 'PASS';
    const fallback = {
      verdict: fallbackVerdict,
      overallScore: Math.round(avgScore * 10),
      conviction: 'Low',
      timeHorizon: 'Medium-term (1-3yr)',
      analystScores: scores,
      topReasons: ['Based on aggregate analyst scores', 'Detailed reasoning unavailable'],
      topRisks: ['Analysis error — verify manually'],
      committeeDivision: 'Automated fallback — Chief Analyst encountered an error',
      executiveSummary: `Based on the committee scores (avg: ${avgScore.toFixed(1)}/10), the automated verdict is ${fallbackVerdict}. This is a fallback result — please re-run for a full analysis.`,
      priceTarget: null,
      fallbackUsed: true
    };

    emitter?.emit('event', { type: 'verdict', verdict: fallback });
    return { finalVerdict: fallback };
  }
}
