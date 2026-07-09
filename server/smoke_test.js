import 'dotenv/config';
import { getFastLLM, getReasoningLLM } from './utils/llm.js';

async function runTests() {
  console.log('--- RUNNING PROVIDER SMOKE TESTS ---');
  
  try {
    const fastLLM = getFastLLM();
    const reasoningLLM = getReasoningLLM();

    // 1. Test fastLLM (deepseek-v4-flash)
    console.log(`\nTesting fastLLM (${process.env.QWENCLOUD_FAST_MODEL || 'deepseek-v4-flash'})...`);
    console.log('Prompt: Reply with exactly OK');
    const startFast = Date.now();
    const fastRes = await fastLLM.invoke('Reply with exactly OK');
    const endFast = Date.now();
    console.log(`Expected: OK`);
    console.log(`Received: ${fastRes.content}`);
    console.log(`Latency: ${endFast - startFast}ms`);
    if (!fastRes.content.includes('OK')) {
      throw new Error(`fastLLM test failed. Expected 'OK', got '${fastRes.content}'`);
    }

    // 2. Test reasoningLLM (deepseek-v4-pro)
    console.log(`\nTesting reasoningLLM (${process.env.QWENCLOUD_REASONING_MODEL || 'deepseek-v4-pro'})...`);
    console.log('Prompt: Return only this JSON:\\n{"status":"ok","modelType":"reasoning"}');
    const startReasoning = Date.now();
    const reasonRes = await reasoningLLM.invoke('Return only this JSON:\n{"status":"ok","modelType":"reasoning"}');
    const endReasoning = Date.now();
    
    console.log(`Received:\n${reasonRes.content}`);
    console.log(`Latency: ${endReasoning - startReasoning}ms`);
    
    let cleaned = reasonRes.content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    cleaned = cleaned.replace(/```(?:json)?\n?([\s\S]*?)\n?```/g, '$1').trim();
    
    const parsed = JSON.parse(cleaned);
    if (parsed.status !== 'ok' || parsed.modelType !== 'reasoning') {
      throw new Error('reasoningLLM test failed. Parsed JSON does not match expected output.');
    }
    
    console.log('\n✅ ALL SMOKE TESTS PASSED!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ SMOKE TEST FAILED:', error.message || error);
    process.exit(1);
  }
}

runTests();
