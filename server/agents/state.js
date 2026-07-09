import { Annotation } from '@langchain/langgraph';

/**
 * Central state object that flows through the entire LangGraph investment pipeline.
 * Uses reducers to handle parallel node merges (analyses from the 5 sub-agents).
 */
export const InvestmentState = Annotation.Root({
  // Input
  companyName: Annotation({
    reducer: (_, b) => b,
    default: () => '',
  }),

  // After resolver: resolved ticker and company info
  ticker: Annotation({
    reducer: (_, b) => b,
    default: () => '',
  }),
  companyFullName: Annotation({
    reducer: (_, b) => b,
    default: () => '',
  }),

  // Raw data fetched from APIs (populated by resolver)
  rawData: Annotation({
    reducer: (a, b) => ({ ...(a || {}), ...b }),
    default: () => ({}),
  }),

  // Normalized unified financial data
  normalizedData: Annotation({
    reducer: (_, b) => b,
    default: () => null,
  }),

  // Analyses from 5 parallel sub-agents — merged by spread reducer
  // Each agent writes { analyses: { [agentKey]: { ... } } }
  analyses: Annotation({
    reducer: (a, b) => ({ ...(a || {}), ...b }),
    default: () => ({}),
  }),

  // Final verdict from Chief Analyst
  finalVerdict: Annotation({
    reducer: (_, b) => b,
    default: () => null,
  }),

  // Error tracking
  error: Annotation({
    reducer: (_, b) => b,
    default: () => null,
  }),
});
