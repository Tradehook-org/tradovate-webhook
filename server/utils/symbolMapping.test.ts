/**
 * Unit Tests for Symbol Mapping Utility
 * 
 * Run with: npx vitest run server/utils/symbolMapping.test.ts
 * Or: npm test -- --grep symbolMapping
 */

import { describe, it, expect, beforeAll } from 'vitest';
import {
  convertToNinjaTraderSymbol,
  convertToTradingViewSymbol,
  convertToContinuousSymbol,
  extractRootSymbol,
  getSymbolInfo,
  isSymbolSupported,
  getSupportedSymbols,
  getSymbolsByExchange,
  getFrontMonthContract,
  validateSymbolMatch,
  parseNinjaTraderSymbol,
  SYMBOL_SPECS,
  MONTH_CODES,
} from './symbolMapping';

describe('Symbol Mapping Utility', () => {
  
  // ============================================================================
  // extractRootSymbol Tests
  // ============================================================================
  
  describe('extractRootSymbol', () => {
    it('should extract root from continuous contract format', () => {
      expect(extractRootSymbol('ES1!')).toBe('ES');
      expect(extractRootSymbol('NQ1!')).toBe('NQ');
      expect(extractRootSymbol('CL2!')).toBe('CL');
      expect(extractRootSymbol('MES1!')).toBe('MES');
    });
    
    it('should extract root from NinjaTrader format', () => {
      expect(extractRootSymbol('ES 03-26')).toBe('ES');
      expect(extractRootSymbol('NQ 06-25')).toBe('NQ');
      expect(extractRootSymbol('CL 01-26')).toBe('CL');
    });
    
    it('should extract root from specific contract format', () => {
      expect(extractRootSymbol('ESH26')).toBe('ES');
      expect(extractRootSymbol('NQM25')).toBe('NQ');
      expect(extractRootSymbol('CLF6')).toBe('CL');
      expect(extractRootSymbol('GCZ26')).toBe('GC');
    });
    
    it('should handle exchange prefixes', () => {
      expect(extractRootSymbol('CME_MINI:ES1!')).toBe('ES');
      expect(extractRootSymbol('NYMEX:CL1!')).toBe('CL');
      expect(extractRootSymbol('COMEX:GC1!')).toBe('GC');
    });
    
    it('should handle plain symbols', () => {
      expect(extractRootSymbol('ES')).toBe('ES');
      expect(extractRootSymbol('NQ')).toBe('NQ');
      expect(extractRootSymbol('MES')).toBe('MES');
    });
    
    it('should handle edge cases', () => {
      expect(extractRootSymbol('')).toBe('');
      expect(extractRootSymbol('  ES  ')).toBe('ES');
      expect(extractRootSymbol('es1!')).toBe('ES'); // lowercase
    });
  });
  
  // ============================================================================
  // convertToNinjaTraderSymbol Tests
  // ============================================================================
  
  describe('convertToNinjaTraderSymbol', () => {
    it('should convert continuous contract format', () => {
      const result = convertToNinjaTraderSymbol('ES1!');
      expect(result).toMatch(/^ES \d{2}-\d{2}$/);
    });
    
    it('should convert specific contract format', () => {
      expect(convertToNinjaTraderSymbol('ESH26')).toBe('ES 03-26');
      expect(convertToNinjaTraderSymbol('NQM25')).toBe('NQ 06-25');
      expect(convertToNinjaTraderSymbol('CLF26')).toBe('CL 01-26');
      expect(convertToNinjaTraderSymbol('GCZ26')).toBe('GC 12-26');
    });
    
    it('should handle single-digit year', () => {
      expect(convertToNinjaTraderSymbol('ESH6')).toBe('ES 03-26');
      expect(convertToNinjaTraderSymbol('NQM5')).toBe('NQ 06-25');
    });
    
    it('should handle exchange prefixes', () => {
      const result = convertToNinjaTraderSymbol('CME_MINI:ES1!');
      expect(result).toMatch(/^ES \d{2}-\d{2}$/);
    });
    
    it('should pass through already-converted symbols', () => {
      expect(convertToNinjaTraderSymbol('ES 03-26')).toBe('ES 03-26');
      expect(convertToNinjaTraderSymbol('NQ 06-25')).toBe('NQ 06-25');
    });
    
    it('should handle plain symbols', () => {
      const result = convertToNinjaTraderSymbol('ES');
      expect(result).toMatch(/^ES \d{2}-\d{2}$/);
    });
    
    it('should handle all month codes', () => {
      const monthTests = [
        { code: 'F', month: '01' }, // January
        { code: 'G', month: '02' }, // February
        { code: 'H', month: '03' }, // March
        { code: 'J', month: '04' }, // April
        { code: 'K', month: '05' }, // May
        { code: 'M', month: '06' }, // June
        { code: 'N', month: '07' }, // July
        { code: 'Q', month: '08' }, // August
        { code: 'U', month: '09' }, // September
        { code: 'V', month: '10' }, // October
        { code: 'X', month: '11' }, // November
        { code: 'Z', month: '12' }, // December
      ];
      
      for (const { code, month } of monthTests) {
        const result = convertToNinjaTraderSymbol(`ES${code}26`);
        expect(result).toBe(`ES ${month}-26`);
      }
    });
    
    it('should handle edge cases', () => {
      expect(convertToNinjaTraderSymbol('')).toBe('');
      expect(convertToNinjaTraderSymbol(null as any)).toBe(null);
      expect(convertToNinjaTraderSymbol(undefined as any)).toBe(undefined);
    });
  });
  
  // ============================================================================
  // convertToTradingViewSymbol Tests
  // ============================================================================
  
  describe('convertToTradingViewSymbol', () => {
    it('should convert NinjaTrader format to TradingView', () => {
      expect(convertToTradingViewSymbol('ES 03-26')).toBe('ESH26');
      expect(convertToTradingViewSymbol('NQ 06-25')).toBe('NQM25');
      expect(convertToTradingViewSymbol('CL 01-26')).toBe('CLF26');
      expect(convertToTradingViewSymbol('GC 12-26')).toBe('GCZ26');
    });
    
    it('should handle all months', () => {
      expect(convertToTradingViewSymbol('ES 01-26')).toBe('ESF26');
      expect(convertToTradingViewSymbol('ES 02-26')).toBe('ESG26');
      expect(convertToTradingViewSymbol('ES 03-26')).toBe('ESH26');
      expect(convertToTradingViewSymbol('ES 04-26')).toBe('ESJ26');
      expect(convertToTradingViewSymbol('ES 05-26')).toBe('ESK26');
      expect(convertToTradingViewSymbol('ES 06-26')).toBe('ESM26');
      expect(convertToTradingViewSymbol('ES 07-26')).toBe('ESN26');
      expect(convertToTradingViewSymbol('ES 08-26')).toBe('ESQ26');
      expect(convertToTradingViewSymbol('ES 09-26')).toBe('ESU26');
      expect(convertToTradingViewSymbol('ES 10-26')).toBe('ESV26');
      expect(convertToTradingViewSymbol('ES 11-26')).toBe('ESX26');
      expect(convertToTradingViewSymbol('ES 12-26')).toBe('ESZ26');
    });
    
    it('should pass through non-NinjaTrader formats', () => {
      expect(convertToTradingViewSymbol('ES1!')).toBe('ES1!');
      expect(convertToTradingViewSymbol('ESH26')).toBe('ESH26');
    });
    
    it('should handle edge cases', () => {
      expect(convertToTradingViewSymbol('')).toBe('');
      expect(convertToTradingViewSymbol(null as any)).toBe(null);
    });
  });
  
  // ============================================================================
  // convertToContinuousSymbol Tests
  // ============================================================================
  
  describe('convertToContinuousSymbol', () => {
    it('should convert any format to continuous', () => {
      expect(convertToContinuousSymbol('ES')).toBe('ES1!');
      expect(convertToContinuousSymbol('ES1!')).toBe('ES1!');
      expect(convertToContinuousSymbol('ESH26')).toBe('ES1!');
      expect(convertToContinuousSymbol('ES 03-26')).toBe('ES1!');
      expect(convertToContinuousSymbol('CME_MINI:ES1!')).toBe('ES1!');
    });
  });
  
  // ============================================================================
  // getSymbolInfo Tests
  // ============================================================================
  
  describe('getSymbolInfo', () => {
    it('should return info for supported symbols', () => {
      const esInfo = getSymbolInfo('ES');
      expect(esInfo).not.toBeNull();
      expect(esInfo?.root).toBe('ES');
      expect(esInfo?.exchange).toBe('CME');
      expect(esInfo?.tickSize).toBe(0.25);
      expect(esInfo?.tickValue).toBe(12.50);
      expect(esInfo?.pointValue).toBe(50);
    });
    
    it('should handle various input formats', () => {
      expect(getSymbolInfo('ES1!')?.root).toBe('ES');
      expect(getSymbolInfo('ESH26')?.root).toBe('ES');
      expect(getSymbolInfo('ES 03-26')?.root).toBe('ES');
    });
    
    it('should return null for unsupported symbols', () => {
      expect(getSymbolInfo('UNKNOWN')).toBeNull();
      expect(getSymbolInfo('XYZ1!')).toBeNull();
    });
    
    it('should have correct info for major contracts', () => {
      // E-mini S&P 500
      const es = getSymbolInfo('ES');
      expect(es?.tickSize).toBe(0.25);
      expect(es?.tickValue).toBe(12.50);
      
      // Micro E-mini S&P 500
      const mes = getSymbolInfo('MES');
      expect(mes?.tickSize).toBe(0.25);
      expect(mes?.tickValue).toBe(1.25);
      
      // Crude Oil
      const cl = getSymbolInfo('CL');
      expect(cl?.exchange).toBe('NYMEX');
      expect(cl?.tickSize).toBe(0.01);
      
      // Gold
      const gc = getSymbolInfo('GC');
      expect(gc?.exchange).toBe('COMEX');
      expect(gc?.tickSize).toBe(0.10);
    });
  });
  
  // ============================================================================
  // isSymbolSupported Tests
  // ============================================================================
  
  describe('isSymbolSupported', () => {
    it('should return true for supported symbols', () => {
      expect(isSymbolSupported('ES')).toBe(true);
      expect(isSymbolSupported('NQ')).toBe(true);
      expect(isSymbolSupported('CL')).toBe(true);
      expect(isSymbolSupported('GC')).toBe(true);
      expect(isSymbolSupported('ES1!')).toBe(true);
      expect(isSymbolSupported('ESH26')).toBe(true);
    });
    
    it('should return false for unsupported symbols', () => {
      expect(isSymbolSupported('UNKNOWN')).toBe(false);
      expect(isSymbolSupported('XYZ')).toBe(false);
      expect(isSymbolSupported('FAKE1!')).toBe(false);
    });
  });
  
  // ============================================================================
  // getSupportedSymbols Tests
  // ============================================================================
  
  describe('getSupportedSymbols', () => {
    it('should return array of symbols', () => {
      const symbols = getSupportedSymbols();
      expect(Array.isArray(symbols)).toBe(true);
      expect(symbols.length).toBeGreaterThan(0);
    });
    
    it('should include major contracts', () => {
      const symbols = getSupportedSymbols();
      expect(symbols).toContain('ES');
      expect(symbols).toContain('NQ');
      expect(symbols).toContain('CL');
      expect(symbols).toContain('GC');
    });
  });
  
  // ============================================================================
  // getSymbolsByExchange Tests
  // ============================================================================
  
  describe('getSymbolsByExchange', () => {
    it('should return CME symbols', () => {
      const cmeSymbols = getSymbolsByExchange('CME');
      expect(cmeSymbols).toContain('ES');
      expect(cmeSymbols).toContain('NQ');
      expect(cmeSymbols).toContain('MES');
      expect(cmeSymbols).toContain('MNQ');
    });
    
    it('should return NYMEX symbols', () => {
      const nymexSymbols = getSymbolsByExchange('NYMEX');
      expect(nymexSymbols).toContain('CL');
      expect(nymexSymbols).toContain('NG');
    });
    
    it('should return COMEX symbols', () => {
      const comexSymbols = getSymbolsByExchange('COMEX');
      expect(comexSymbols).toContain('GC');
      expect(comexSymbols).toContain('SI');
    });
    
    it('should handle case insensitivity', () => {
      const cme1 = getSymbolsByExchange('CME');
      const cme2 = getSymbolsByExchange('cme');
      expect(cme1).toEqual(cme2);
    });
  });
  
  // ============================================================================
  // getFrontMonthContract Tests
  // ============================================================================
  
  describe('getFrontMonthContract', () => {
    it('should return valid month and year', () => {
      const { month, year } = getFrontMonthContract('ES');
      expect(month).toBeGreaterThanOrEqual(1);
      expect(month).toBeLessThanOrEqual(12);
      expect(year).toBeGreaterThanOrEqual(0);
      expect(year).toBeLessThanOrEqual(99);
    });
    
    it('should return quarterly months for index futures', () => {
      const { month } = getFrontMonthContract('ES');
      expect([3, 6, 9, 12]).toContain(month);
    });
    
    it('should return any month for monthly products', () => {
      // CL is monthly - any month is valid
      const { month } = getFrontMonthContract('CL');
      expect(month).toBeGreaterThanOrEqual(1);
      expect(month).toBeLessThanOrEqual(12);
    });
  });
  
  // ============================================================================
  // validateSymbolMatch Tests
  // ============================================================================
  
  describe('validateSymbolMatch', () => {
    it('should return true for matching symbols', () => {
      expect(validateSymbolMatch('ES1!', 'ES 03-26')).toBe(true);
      expect(validateSymbolMatch('ESH26', 'ES 03-26')).toBe(true);
      expect(validateSymbolMatch('CME_MINI:ES1!', 'ES 06-26')).toBe(true);
    });
    
    it('should return false for non-matching symbols', () => {
      expect(validateSymbolMatch('ES1!', 'NQ 03-26')).toBe(false);
      expect(validateSymbolMatch('CL1!', 'GC 03-26')).toBe(false);
    });
  });
  
  // ============================================================================
  // parseNinjaTraderSymbol Tests
  // ============================================================================
  
  describe('parseNinjaTraderSymbol', () => {
    it('should parse valid NinjaTrader symbols', () => {
      const result = parseNinjaTraderSymbol('ES 03-26');
      expect(result).not.toBeNull();
      expect(result?.root).toBe('ES');
      expect(result?.month).toBe(3);
      expect(result?.year).toBe(26);
    });
    
    it('should return null for invalid formats', () => {
      expect(parseNinjaTraderSymbol('ES1!')).toBeNull();
      expect(parseNinjaTraderSymbol('ESH26')).toBeNull();
      expect(parseNinjaTraderSymbol('invalid')).toBeNull();
    });
  });
  
  // ============================================================================
  // MONTH_CODES Tests
  // ============================================================================
  
  describe('MONTH_CODES', () => {
    it('should have all 12 months', () => {
      expect(Object.keys(MONTH_CODES).length).toBe(12);
    });
    
    it('should map correctly', () => {
      expect(MONTH_CODES['F']).toBe(1);  // January
      expect(MONTH_CODES['H']).toBe(3);  // March
      expect(MONTH_CODES['M']).toBe(6);  // June
      expect(MONTH_CODES['U']).toBe(9);  // September
      expect(MONTH_CODES['Z']).toBe(12); // December
    });
  });
  
  // ============================================================================
  // SYMBOL_SPECS Tests
  // ============================================================================
  
  describe('SYMBOL_SPECS', () => {
    it('should have required fields for all symbols', () => {
      for (const [symbol, spec] of Object.entries(SYMBOL_SPECS)) {
        expect(spec.root).toBe(symbol);
        expect(spec.exchange).toBeTruthy();
        expect(typeof spec.tickSize).toBe('number');
        expect(typeof spec.tickValue).toBe('number');
        expect(typeof spec.pointValue).toBe('number');
        expect(['quarterly', 'monthly', 'all']).toContain(spec.contractMonths);
        expect(spec.description).toBeTruthy();
      }
    });
    
    it('should have major index futures', () => {
      expect(SYMBOL_SPECS['ES']).toBeDefined();
      expect(SYMBOL_SPECS['NQ']).toBeDefined();
      expect(SYMBOL_SPECS['YM']).toBeDefined();
      expect(SYMBOL_SPECS['RTY']).toBeDefined();
    });
    
    it('should have micro contracts', () => {
      expect(SYMBOL_SPECS['MES']).toBeDefined();
      expect(SYMBOL_SPECS['MNQ']).toBeDefined();
      expect(SYMBOL_SPECS['MYM']).toBeDefined();
      expect(SYMBOL_SPECS['M2K']).toBeDefined();
    });
    
    it('should have energy futures', () => {
      expect(SYMBOL_SPECS['CL']).toBeDefined();
      expect(SYMBOL_SPECS['NG']).toBeDefined();
    });
    
    it('should have metals futures', () => {
      expect(SYMBOL_SPECS['GC']).toBeDefined();
      expect(SYMBOL_SPECS['SI']).toBeDefined();
    });
    
    it('should have currency futures', () => {
      expect(SYMBOL_SPECS['6E']).toBeDefined();
      expect(SYMBOL_SPECS['6J']).toBeDefined();
      expect(SYMBOL_SPECS['6B']).toBeDefined();
    });
    
    it('should have crypto futures', () => {
      expect(SYMBOL_SPECS['BTC']).toBeDefined();
      expect(SYMBOL_SPECS['ETH']).toBeDefined();
    });
  });
  
  // ============================================================================
  // Integration Tests
  // ============================================================================
  
  describe('Integration Tests', () => {
    it('should round-trip convert symbols', () => {
      // TradingView -> NinjaTrader -> TradingView
      const tvSymbol = 'ESH26';
      const ntSymbol = convertToNinjaTraderSymbol(tvSymbol);
      const backToTv = convertToTradingViewSymbol(ntSymbol);
      expect(backToTv).toBe(tvSymbol);
    });
    
    it('should handle real-world TradingView alert symbols', () => {
      // Common TradingView alert formats
      const testCases = [
        { input: 'ES1!', expectedRoot: 'ES' },
        { input: 'CME_MINI:ES1!', expectedRoot: 'ES' },
        { input: 'NYMEX:CL1!', expectedRoot: 'CL' },
        { input: 'COMEX:GC1!', expectedRoot: 'GC' },
        { input: 'ESH26', expectedRoot: 'ES' },
        { input: 'NQM25', expectedRoot: 'NQ' },
      ];
      
      for (const { input, expectedRoot } of testCases) {
        const ntSymbol = convertToNinjaTraderSymbol(input);
        expect(ntSymbol.startsWith(expectedRoot)).toBe(true);
        expect(ntSymbol).toMatch(/^[A-Z0-9]+ \d{2}-\d{2}$/);
      }
    });
  });
});
