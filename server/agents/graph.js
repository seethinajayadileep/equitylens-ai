import { StateGraph, START, END } from '@langchain/langgraph';
import { InvestmentState } from './state.js';
import { resolverNode } from './nodes/resolver.js';
import { researchNode } from './nodes/research.js';
import { chiefAnalystNode } from './nodes/chief.js';

/**
 * INVESTMENT COMMITTEE GRAPH
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  [START]
 *     │
 *     ▼
 *  [resolver]     ← Resolves ticker + fetches all raw data (API calls)
 *     │
 *     ▼
 *  [research]     ← 5 analysts run in parallel (Promise.allSettled)
 *     │             Financial | Market | News | Moat | Risk
 *     ▼
 *  [chief]        ← DeepSeek V4 Pro synthesizes → INVEST/PASS verdict
 *     │
 *     ▼
 *  [END]
 *
 * The emitter (EventEmitter) is passed via config.configurable.emitter
 * and used by each node to stream progress events via SSE.
 */
let compiledGraph = null;

export function getGraph() {
  if (compiledGraph) return compiledGraph;

  const workflow = new StateGraph(InvestmentState)
    .addNode('resolver', resolverNode)
    .addNode('research', researchNode)
    .addNode('chief', chiefAnalystNode)
    .addEdge(START, 'resolver')
    .addEdge('resolver', 'research')
    .addEdge('research', 'chief')
    .addEdge('chief', END);

  compiledGraph = workflow.compile();
  return compiledGraph;
}

/**
 * Run the full investment research pipeline.
 * @param {string} companyName - The company name to research
 * @param {EventEmitter} emitter - For SSE event streaming
 * @param {AbortSignal} signal - Signal to abort the pipeline
 * @returns {Promise<object>} Final state with analyses and verdict
 */
export async function runInvestmentResearch(companyName, emitter, signal) {
  const graph = getGraph();
  const result = await graph.invoke(
    { companyName },
    { configurable: { emitter }, signal }
  );
  return result;
}
