# Development Prompts & Transcripts

Below is a curated log of the major prompts and architectural decisions made during the development of EquityLens AI.

## 1. Initial Project Planning & Architecture
**Prompt:** "I am building an AI investment research agent for an assignment. It needs to have a React frontend and a Node backend. The core feature is a multi-agent pipeline that analyzes fundamental, market, news, moat, and risk data for a given company to produce a final INVEST/PASS verdict."

*Decision:* We decided to use Vite for the React frontend, Express for the Node backend, and LangGraph.js to orchestrate the multi-agent pipeline. We defined 5 specialist agents feeding into 1 Chief Analyst.

## 2. Multi-Agent Pipeline (LangGraph.js)
**Prompt:** "How should we structure the LangGraph pipeline? I want the 5 analysts (Financial, Market, News, Moat, Risk) to run in controlled batches. Once they all finish, a Chief Analyst node should read their outputs and make a final decision."

*Action:* Built a stateful directed acyclic graph (DAG) where the state holds `company`, `data`, and a `reports` dictionary. A `researchNode` executes the specialist agents in controlled batches to avoid rate limits, and a `chiefNode` consumes their outputs for the final synthesis.

## 3. Qwen Cloud Migration & DeepSeek Integration
**Prompt:** "Update the project to use DeepSeek models through Qwen Cloud instead of OpenRouter. We need the deepseek-v4-flash model for the 5 fast analysts and the deepseek-v4-pro model for the Chief Analyst."

*Action:* Updated `.env` to use the `QWENCLOUD_BASE_URL` (https://dashscope-intl.aliyuncs.com/compatible-mode/v1) and modified the LLM instantiation logic to lazily load `getFastLLM` and `getReasoningLLM`. Fixed a self-signed certificate error on Node by enabling `NODE_TLS_REJECT_UNAUTHORIZED=0` for local dev.

## 4. SSE (Server-Sent Events) & Live Progress
**Prompt:** "I want the frontend to show a live progress console as the LangGraph agents run. How do we stream this?"

*Action:* Implemented `EventEmitter` on the backend inside `runInvestmentResearch`. As each node starts and finishes, it emits JSON payloads. The Express route `/api/research/stream` opens an SSE connection and pipes these events to the React frontend, which updates the UI incrementally.

## 5. PDF Export Debugging
**Prompt:** "The PDF download is unreliable. The browser sometimes doesn't fire the download event, or it leaves multiple stale files."

*Action:* Refactored the `PDFDownloadButton.jsx` to dynamically generate a Blob using `@react-pdf/renderer`'s `pdf()`, create a clean `URL.createObjectURL`, append a hidden anchor link, trigger `click()`, and safely clean up with a timeout using `URL.revokeObjectURL`.

## 6. Final Submission & Cleanup
**Prompt:** "Please do a final submission cleanup. Polish the README, remove stale terms (like OpenRouter, old app names), and ensure all tests and builds pass."

*Action:* Scoured the repository to replace outdated naming conventions, updated `index.html` metadata, verified the `npm run build` production bundle, and executed `npm test` successfully.
