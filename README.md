# EquityLens AI — AI Investment Research Agent

## Overview

EquityLens AI is an autonomous, AI-powered investment research agent. Given any US stock ticker or company name, it conducts a comprehensive multi-dimensional analysis using live financial data, market sentiment, and macroeconomic indicators, culminating in a definitive **INVEST** or **PASS** verdict. 

Built as a take-home assignment for the InsideIIM × Altuni AI Labs AI Product Development Engineer Intern role, this project leverages a multi-agent architectural pattern where multiple specialist LLM agents gather insights simultaneously before a "Chief Analyst" model synthesizes the final investment thesis.

## How It Works (Architecture & Pipeline)

The core orchestration is handled using **LangGraph.js**, which defines a stateful, directed acyclic graph (DAG) of the workflow:

1. **Resolution Stage**: A lightweight LLM call matches the user's input (e.g., "Apple") to its official primary US ticker ("AAPL") and full company name.
2. **Data Fetching Stage**: The backend connects to **Alpha Vantage** and **Finnhub** to pull real-time data, including balance sheets, income statements, news sentiment, price targets, and company profiles.
3. **Parallel Specialist Analysis**:
   The raw data is fed into **five specialist AI analysts**. The five analysts run in controlled batches to reduce provider rate-limit risk while still keeping the report fast:
   - **Financial Analyst**: Evaluates margins, growth, ROE, and debt.
   - **Market Analyst**: Examines valuations (P/E, PEG) and technical momentum.
   - **News Analyst**: Assesses recent headlines, sentiment, and near-term catalysts.
   - **Moat Analyst**: Identifies competitive advantages and barrier-to-entry strength.
   - **Risk Analyst**: Flags potential regulatory, macroeconomic, and operational risks.
4. **Chief Synthesis**: 
   The outputs from the five specialists are handed to the **Chief Analyst**—a heavier reasoning model—which deliberates on the conflicting signals, aligns them with a time horizon, and issues the final **INVEST / PASS** verdict along with a comprehensive executive summary.

During execution, the backend emits Server-Sent Events (SSE) to the React frontend, populating a live terminal console so users can watch the agents "think" in real time.

## How to Run It

### Prerequisites
- Node.js (v18+)
- `npm` or `yarn`

### Environment Setup

You need to provide API keys for the data sources and the LLM provider.

1. Navigate to the `server/` directory and create a `.env` file based on `.env.example`:
   ```bash
   cd server
   cp .env.example .env
   ```
2. Fill in the following keys in `server/.env`:
   ```env
   PORT=3001
   NODE_ENV=development

   # Qwen Cloud configuration (LLM Provider)
   QWENCLOUD_API_KEY=your_qwen_cloud_key
   QWENCLOUD_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode/v1
   QWENCLOUD_FAST_MODEL=deepseek-v4-flash
   QWENCLOUD_REASONING_MODEL=deepseek-v4-pro

   # Data APIs
   ALPHA_VANTAGE_API_KEY=your_alphavantage_key
   FINNHUB_API_KEY=your_finnhub_key

   CLIENT_URL=http://localhost:5173
   ```

   > **Note on TLS Errors (Local Troubleshooting Only):**
   > If you encounter self-signed certificate issues on corporate networks during local development, you may theoretically bypass them with `NODE_TLS_REJECT_UNAUTHORIZED=0`. However, **this is fundamentally unsafe as it disables TLS verification globally.** Do not commit this to any `.env` file, and never use this in production.
3. In the `client/` directory, create a `.env` file based on `.env.example`:
   ```bash
   cd ../client
   cp .env.example .env
   ```
   *Ensure `VITE_API_URL=http://localhost:3001` is set for local development.*

### Running the Application

1. **Start the backend server:**
   ```bash
   cd server
   npm install
   npm run dev
   ```
2. **Start the frontend client:**
   ```bash
   cd client
   npm install
   npm run dev
   ```
3. **Access the application:**
   Open [http://localhost:5173](http://localhost:5173) in your browser.

## Deployment Readiness

When deploying this application to production (e.g., Vercel, Render, or Heroku), ensure the following:

1. **Client Environment Variables:**
   - `VITE_API_URL` (Must point to your production backend URL, e.g., `https://your-api.com`)
2. **Server Environment Variables:**
   - `QWENCLOUD_API_KEY`
   - `ALPHA_VANTAGE_API_KEY`
   - `FINNHUB_API_KEY`
   - `NODE_ENV=production`
   - `CLIENT_URL` (Must point to your production frontend URL to configure CORS properly)
   
   > **⚠️ CRITICAL WARNING:** Your `.env` files and real API keys must remain strictly local and ignored by git. Never commit real API keys to version control. Set them securely via your hosting provider's dashboard.

3. **Building the Client:**
   The frontend is a Vite React app. Build it for production with:
   ```bash
   cd client
   npm run build
   ```
   *Note: You may see a chunk size warning due to `@react-pdf/renderer`. This is expected and mitigated by dynamic imports.*

4. **Running Server Tests:**
   Ensure everything is passing before deployment:
   ```bash
   cd server
   npm test
   ```

## Key Decisions & Trade-offs

- **Qwen Cloud vs. Direct DeepSeek Integration:** We migrated to Qwen Cloud's OpenAI-compatible endpoint to access the DeepSeek V4 models reliably. This abstracted away provider-specific SDK logic, allowing us to use standard `@langchain/openai` wrappers.
- **Model Selection:** We use `deepseek-v4-flash` for the specialist agents to prioritize speed and reduce parallel execution time. The synthesis node requires deep, contextual reasoning, so we use `deepseek-v4-pro` (the Chief Analyst) for the final deliberation.
- **Controlled Batch Execution:** Running the 5 specialists in controlled batches drastically cuts down the overall response time from ~60 seconds to ~25 seconds while avoiding rate-limit bottlenecks. If one analyst fails due to a schema parsing issue, the others succeed, and the Chief Analyst gracefully handles the missing perspective.
- **INVEST / PASS Binary:** We intentionally removed the "HOLD" designation to force the Chief Analyst to make a highly opinionated, actionable decision with high conviction.
- **Server-Sent Events (SSE):** Instead of WebSockets, we chose SSE for the streaming progress console because the communication is strictly one-way (server to client) and it is significantly simpler to scale and deploy.

## Example Runs

The agent has successfully analyzed several high-profile companies. Below are summarized examples of the verdicts generated:

1. **Apple (AAPL)**
   - **Verdict:** INVEST
   - **Summary:** The Chief Analyst noted that despite a premium valuation (high P/E and PEG ratios), Apple's exceptional ROE (~141%), impenetrable ecosystem moat, and strong services revenue growth justify long-term accumulation. The recent AI pipeline catalysts offset near-term regulatory risks.
2. **Tesla (TSLA)**
   - **Verdict:** PASS
   - **Summary:** While the Moat Analyst highlighted autonomous driving and battery technology advantages, the Financial and Risk Analysts heavily weighed shrinking automotive margins, aggressive valuation multiples, and macroeconomic sensitivity, leading the Chief Analyst to recommend avoiding entry at current levels.
3. **NVIDIA (NVDA)**
   - **Verdict:** INVEST
   - **Summary:** A nearly unanimous decision from the committee. Unprecedented top-line growth, hardware monopolies in the datacenter space, and stellar net margins dwarfed the valuation concerns raised by the Market Analyst.

## What I Would Improve With More Time

1. **Retrieval-Augmented Generation (RAG):** I would integrate a vector database to search through the latest 10-K and 10-Q SEC filings. Relying purely on API data endpoints limits the qualitative depth of the fundamental analysis.
2. **User Authentication & Portfolios:** Allow users to log in, save their generated reports, and track a hypothetical portfolio of their "INVEST" verdicts over time to measure the agent's accuracy.
3. **Dynamic Agent Routing:** Currently, all 5 analysts run for every query. A more advanced "Supervisor" node could route tasks dynamically (e.g., deciding not to run a Moat Analyst if the company is a highly speculative penny stock with no moat).
4. **Enhanced PDF Export:** The current PDF export using React-PDF is functional, but generating the PDF server-side using Puppeteer would allow for richer formatting, interactive charts, and exact visual parity with the React UI.

## AI Development Logs (Bonus Requirement)

As mandated by the assignment guidelines, this project was built from scratch while chatting iteratively with an LLM (Claude/DeepSeek). The AI acted as a pair-programming partner to help architect the LangGraph pipeline, structure the UI, and implement the API integrations. 

To give you complete insight into the thought process, architectural pivots, and debugging approach used to build this, **all LLM chat session transcripts and logs have been included in this repository**. 

Please view the `ai-development-logs/` folder to see exactly how the LLM was prompted and utilized to construct the final agentic pipeline.

## Testing

The backend includes a suite of automated unit tests focusing on data normalization and LLM fallback logic. 
To run the tests:
```bash
cd server
npm test
```
The frontend build has also been verified to compile cleanly:
```bash
cd client
npm run build
```
