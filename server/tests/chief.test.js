import { describe, it, expect } from 'vitest';
import { normalizeChiefVerdict } from '../agents/nodes/chief.js';

describe('normalizeChiefVerdict', () => {
  it('should fix invalid overallScore if it is not a number', () => {
    const raw = {
      overallScore: '85',
      analystScores: { financial: '8', market: '9', news: '8', moat: '8', risk: '8' },
      verdict: 'INVEST',
      conviction: 'High',
      timeHorizon: 'Long-term',
      priceTarget: '$250',
      executiveSummary: 'Test summary',
      topReasons: ['1', '2', '3'],
      topRisks: ['1', '2', '3'],
      committeeDivision: 'Aligned'
    };
    const scores = { financial: 8, market: 9, news: 8, moat: 8, risk: 8 };
    const normalized = normalizeChiefVerdict(raw, scores);
    expect(normalized.overallScore).toBe(85);
  });

  it('should clamp overallScore between 0 and 100', () => {
    const raw = {
      overallScore: 120,
      analystScores: { financial: '8', market: '9', news: '8', moat: '8', risk: '8' },
      verdict: 'INVEST',
      conviction: 'High',
      timeHorizon: 'Long-term',
      priceTarget: '$250',
      executiveSummary: 'Test summary',
      topReasons: ['1', '2', '3'],
      topRisks: ['1', '2', '3'],
      committeeDivision: 'Aligned'
    };
    const scores = { financial: 8, market: 9, news: 8, moat: 8, risk: 8 };
    const normalized = normalizeChiefVerdict(raw, scores);
    expect(normalized.overallScore).toBe(100);
  });

  it('should format arrays correctly', () => {
    const raw = {
      overallScore: 70,
      analystScores: { financial: '8', market: '9', news: '8', moat: '8', risk: '8' },
      verdict: 'PASS',
      conviction: 'Medium',
      timeHorizon: 'Medium-term',
      priceTarget: '$200',
      executiveSummary: 'Test summary',
      topReasons: 'Reason 1, Reason 2',
      topRisks: 'Risk 1',
      committeeDivision: 'Split'
    };
    const scores = { financial: 8, market: 9, news: 8, moat: 8, risk: 8 };
    const normalized = normalizeChiefVerdict(raw, scores);
    expect(Array.isArray(normalized.topReasons)).toBe(true);
    expect(normalized.topReasons.length).toBe(1); // 'Reason 1, Reason 2' as one string element because it's wrapped
    expect(Array.isArray(normalized.topRisks)).toBe(true);
  });
});
