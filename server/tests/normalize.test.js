import { describe, it, expect } from 'vitest';
import { normalizePercentage } from '../utils/normalizeFinancialData.js';
import { normalizeRiskLevel } from '../agents/nodes/research.js';

describe('normalizeFinancialData', () => {
  it('should format percentage correctly for Alpha Vantage', () => {
    expect(normalizePercentage(1.5, 'Alpha Vantage')).toBe(150.0);
    expect(normalizePercentage(0.25, 'Alpha Vantage')).toBe(25.0);
    expect(normalizePercentage(-0.1, 'Alpha Vantage')).toBe(-10.0);
    expect(normalizePercentage(5, 'Alpha Vantage')).toBe(500.0); // 500%
  });

  it('should not alter large numbers for Alpha Vantage', () => {
    expect(normalizePercentage(15.5, 'Alpha Vantage')).toBe(15.5);
  });

  it('should not multiply for Finnhub', () => {
    expect(normalizePercentage(1.5, 'Finnhub')).toBe(1.5);
    expect(normalizePercentage(15.5, 'Finnhub')).toBe(15.5);
  });

  it('should handle null/undefined', () => {
    expect(normalizePercentage(null)).toBeNull();
    expect(normalizePercentage(undefined)).toBeNull();
  });
});

describe('normalizeRiskLevel', () => {
  it('should map scores to correct risk levels', () => {
    expect(normalizeRiskLevel(10)).toBe('Very Low');
    expect(normalizeRiskLevel(8)).toBe('Very Low');
    expect(normalizeRiskLevel(7)).toBe('Low');
    expect(normalizeRiskLevel(6)).toBe('Low');
    expect(normalizeRiskLevel(5)).toBe('Medium');
    expect(normalizeRiskLevel(4)).toBe('Medium');
    expect(normalizeRiskLevel(3)).toBe('High');
    expect(normalizeRiskLevel(2)).toBe('High');
    expect(normalizeRiskLevel(1)).toBe('Very High');
    expect(normalizeRiskLevel(0)).toBe('Very High');
  });
});
