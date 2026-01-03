/**
 * Symbol Mapping Utility v2.0
 * 
 * Comprehensive symbol conversion between TradingView and NinjaTrader formats.
 * Supports futures, forex, stocks, and cryptocurrencies.
 * 
 * TradingView formats:
 * - Continuous: ES1!, NQ1!, CL1!
 * - Specific: ESH26, NQM25, CLF26
 * - With exchange: CME_MINI:ES1!, NYMEX:CL1!
 * 
 * NinjaTrader formats:
 * - Futures: ES 03-26, NQ 06-25, CL 01-26
 * - Forex: EUR/USD, GBP/USD
 * - Stocks: AAPL, MSFT
 */

// ============================================================================
// MONTH CODES
// ============================================================================

/** Futures contract month codes (letter to month number) */
export const MONTH_CODES: { [key: string]: number } = {
  'F': 1,  // January
  'G': 2,  // February
  'H': 3,  // March
  'J': 4,  // April
  'K': 5,  // May
  'M': 6,  // June
  'N': 7,  // July
  'Q': 8,  // August
  'U': 9,  // September
  'V': 10, // October
  'X': 11, // November
  'Z': 12, // December
};

/** Reverse month codes (month number to letter) */
export const REVERSE_MONTH_CODES: { [key: number]: string } = {
  1: 'F', 2: 'G', 3: 'H', 4: 'J', 5: 'K', 6: 'M',
  7: 'N', 8: 'Q', 9: 'U', 10: 'V', 11: 'X', 12: 'Z',
};

// ============================================================================
// SYMBOL DEFINITIONS
// ============================================================================

/** Symbol information including exchange, tick size, and contract specifications */
interface SymbolSpec {
  root: string;
  exchange: string;
  tickSize: number;
  tickValue: number;
  pointValue: number;
  contractMonths: 'quarterly' | 'monthly' | 'all';
  description: string;
}

/** Comprehensive symbol specifications */
export const SYMBOL_SPECS: { [key: string]: SymbolSpec } = {
  // ============================================================================
  // EQUITY INDEX FUTURES
  // ============================================================================
  
  // E-mini S&P 500
  'ES': { root: 'ES', exchange: 'CME', tickSize: 0.25, tickValue: 12.50, pointValue: 50, contractMonths: 'quarterly', description: 'E-mini S&P 500' },
  
  // Micro E-mini S&P 500
  'MES': { root: 'MES', exchange: 'CME', tickSize: 0.25, tickValue: 1.25, pointValue: 5, contractMonths: 'quarterly', description: 'Micro E-mini S&P 500' },
  
  // E-mini NASDAQ-100
  'NQ': { root: 'NQ', exchange: 'CME', tickSize: 0.25, tickValue: 5.00, pointValue: 20, contractMonths: 'quarterly', description: 'E-mini NASDAQ-100' },
  
  // Micro E-mini NASDAQ-100
  'MNQ': { root: 'MNQ', exchange: 'CME', tickSize: 0.25, tickValue: 0.50, pointValue: 2, contractMonths: 'quarterly', description: 'Micro E-mini NASDAQ-100' },
  
  // E-mini Dow Jones
  'YM': { root: 'YM', exchange: 'CBOT', tickSize: 1, tickValue: 5.00, pointValue: 5, contractMonths: 'quarterly', description: 'E-mini Dow Jones' },
  
  // Micro E-mini Dow Jones
  'MYM': { root: 'MYM', exchange: 'CBOT', tickSize: 1, tickValue: 0.50, pointValue: 0.50, contractMonths: 'quarterly', description: 'Micro E-mini Dow Jones' },
  
  // E-mini Russell 2000
  'RTY': { root: 'RTY', exchange: 'CME', tickSize: 0.10, tickValue: 5.00, pointValue: 50, contractMonths: 'quarterly', description: 'E-mini Russell 2000' },
  
  // Micro E-mini Russell 2000
  'M2K': { root: 'M2K', exchange: 'CME', tickSize: 0.10, tickValue: 0.50, pointValue: 5, contractMonths: 'quarterly', description: 'Micro E-mini Russell 2000' },
  
  // E-mini S&P MidCap 400
  'EMD': { root: 'EMD', exchange: 'CME', tickSize: 0.10, tickValue: 10.00, pointValue: 100, contractMonths: 'quarterly', description: 'E-mini S&P MidCap 400' },
  
  // Nikkei 225 (Dollar)
  'NKD': { root: 'NKD', exchange: 'CME', tickSize: 5, tickValue: 25.00, pointValue: 5, contractMonths: 'quarterly', description: 'Nikkei 225 (Dollar)' },

  // ============================================================================
  // ENERGY FUTURES
  // ============================================================================
  
  // Crude Oil WTI
  'CL': { root: 'CL', exchange: 'NYMEX', tickSize: 0.01, tickValue: 10.00, pointValue: 1000, contractMonths: 'monthly', description: 'Crude Oil WTI' },
  
  // Micro Crude Oil WTI
  'MCL': { root: 'MCL', exchange: 'NYMEX', tickSize: 0.01, tickValue: 1.00, pointValue: 100, contractMonths: 'monthly', description: 'Micro Crude Oil WTI' },
  
  // Brent Crude Oil
  'BZ': { root: 'BZ', exchange: 'NYMEX', tickSize: 0.01, tickValue: 10.00, pointValue: 1000, contractMonths: 'monthly', description: 'Brent Crude Oil' },
  
  // Natural Gas
  'NG': { root: 'NG', exchange: 'NYMEX', tickSize: 0.001, tickValue: 10.00, pointValue: 10000, contractMonths: 'monthly', description: 'Natural Gas' },
  
  // RBOB Gasoline
  'RB': { root: 'RB', exchange: 'NYMEX', tickSize: 0.0001, tickValue: 4.20, pointValue: 42000, contractMonths: 'monthly', description: 'RBOB Gasoline' },
  
  // Heating Oil
  'HO': { root: 'HO', exchange: 'NYMEX', tickSize: 0.0001, tickValue: 4.20, pointValue: 42000, contractMonths: 'monthly', description: 'Heating Oil' },

  // ============================================================================
  // METALS FUTURES
  // ============================================================================
  
  // Gold
  'GC': { root: 'GC', exchange: 'COMEX', tickSize: 0.10, tickValue: 10.00, pointValue: 100, contractMonths: 'monthly', description: 'Gold' },
  
  // Micro Gold
  'MGC': { root: 'MGC', exchange: 'COMEX', tickSize: 0.10, tickValue: 1.00, pointValue: 10, contractMonths: 'monthly', description: 'Micro Gold' },
  
  // Silver
  'SI': { root: 'SI', exchange: 'COMEX', tickSize: 0.005, tickValue: 25.00, pointValue: 5000, contractMonths: 'monthly', description: 'Silver' },
  
  // Micro Silver
  'SIL': { root: 'SIL', exchange: 'COMEX', tickSize: 0.005, tickValue: 2.50, pointValue: 500, contractMonths: 'monthly', description: 'Micro Silver' },
  
  // Copper
  'HG': { root: 'HG', exchange: 'COMEX', tickSize: 0.0005, tickValue: 12.50, pointValue: 25000, contractMonths: 'monthly', description: 'Copper' },
  
  // Platinum
  'PL': { root: 'PL', exchange: 'NYMEX', tickSize: 0.10, tickValue: 5.00, pointValue: 50, contractMonths: 'quarterly', description: 'Platinum' },
  
  // Palladium
  'PA': { root: 'PA', exchange: 'NYMEX', tickSize: 0.05, tickValue: 5.00, pointValue: 100, contractMonths: 'quarterly', description: 'Palladium' },

  // ============================================================================
  // CURRENCY FUTURES (CME)
  // ============================================================================
  
  // Euro FX
  '6E': { root: '6E', exchange: 'CME', tickSize: 0.00005, tickValue: 6.25, pointValue: 125000, contractMonths: 'quarterly', description: 'Euro FX' },
  
  // Micro Euro FX
  'M6E': { root: 'M6E', exchange: 'CME', tickSize: 0.0001, tickValue: 1.25, pointValue: 12500, contractMonths: 'quarterly', description: 'Micro Euro FX' },
  
  // Japanese Yen
  '6J': { root: '6J', exchange: 'CME', tickSize: 0.0000005, tickValue: 6.25, pointValue: 12500000, contractMonths: 'quarterly', description: 'Japanese Yen' },
  
  // British Pound
  '6B': { root: '6B', exchange: 'CME', tickSize: 0.0001, tickValue: 6.25, pointValue: 62500, contractMonths: 'quarterly', description: 'British Pound' },
  
  // Australian Dollar
  '6A': { root: '6A', exchange: 'CME', tickSize: 0.0001, tickValue: 10.00, pointValue: 100000, contractMonths: 'quarterly', description: 'Australian Dollar' },
  
  // Canadian Dollar
  '6C': { root: '6C', exchange: 'CME', tickSize: 0.00005, tickValue: 5.00, pointValue: 100000, contractMonths: 'quarterly', description: 'Canadian Dollar' },
  
  // Swiss Franc
  '6S': { root: '6S', exchange: 'CME', tickSize: 0.0001, tickValue: 12.50, pointValue: 125000, contractMonths: 'quarterly', description: 'Swiss Franc' },
  
  // New Zealand Dollar
  '6N': { root: '6N', exchange: 'CME', tickSize: 0.0001, tickValue: 10.00, pointValue: 100000, contractMonths: 'quarterly', description: 'New Zealand Dollar' },
  
  // Mexican Peso
  '6M': { root: '6M', exchange: 'CME', tickSize: 0.00001, tickValue: 5.00, pointValue: 500000, contractMonths: 'quarterly', description: 'Mexican Peso' },

  // ============================================================================
  // INTEREST RATE FUTURES
  // ============================================================================
  
  // 10-Year Treasury Note
  'ZN': { root: 'ZN', exchange: 'CBOT', tickSize: 0.015625, tickValue: 15.625, pointValue: 1000, contractMonths: 'quarterly', description: '10-Year T-Note' },
  
  // 30-Year Treasury Bond
  'ZB': { root: 'ZB', exchange: 'CBOT', tickSize: 0.03125, tickValue: 31.25, pointValue: 1000, contractMonths: 'quarterly', description: '30-Year T-Bond' },
  
  // 5-Year Treasury Note
  'ZF': { root: 'ZF', exchange: 'CBOT', tickSize: 0.0078125, tickValue: 7.8125, pointValue: 1000, contractMonths: 'quarterly', description: '5-Year T-Note' },
  
  // 2-Year Treasury Note
  'ZT': { root: 'ZT', exchange: 'CBOT', tickSize: 0.0078125, tickValue: 15.625, pointValue: 2000, contractMonths: 'quarterly', description: '2-Year T-Note' },
  
  // Ultra Treasury Bond
  'UB': { root: 'UB', exchange: 'CBOT', tickSize: 0.03125, tickValue: 31.25, pointValue: 1000, contractMonths: 'quarterly', description: 'Ultra T-Bond' },
  
  // Eurodollar
  'GE': { root: 'GE', exchange: 'CME', tickSize: 0.0025, tickValue: 6.25, pointValue: 2500, contractMonths: 'quarterly', description: 'Eurodollar' },
  
  // SOFR (3-Month)
  'SR3': { root: 'SR3', exchange: 'CME', tickSize: 0.0025, tickValue: 6.25, pointValue: 2500, contractMonths: 'quarterly', description: '3-Month SOFR' },

  // ============================================================================
  // AGRICULTURAL FUTURES
  // ============================================================================
  
  // Corn
  'ZC': { root: 'ZC', exchange: 'CBOT', tickSize: 0.25, tickValue: 12.50, pointValue: 50, contractMonths: 'all', description: 'Corn' },
  
  // Soybeans
  'ZS': { root: 'ZS', exchange: 'CBOT', tickSize: 0.25, tickValue: 12.50, pointValue: 50, contractMonths: 'all', description: 'Soybeans' },
  
  // Wheat
  'ZW': { root: 'ZW', exchange: 'CBOT', tickSize: 0.25, tickValue: 12.50, pointValue: 50, contractMonths: 'all', description: 'Wheat' },
  
  // Soybean Oil
  'ZL': { root: 'ZL', exchange: 'CBOT', tickSize: 0.01, tickValue: 6.00, pointValue: 600, contractMonths: 'all', description: 'Soybean Oil' },
  
  // Soybean Meal
  'ZM': { root: 'ZM', exchange: 'CBOT', tickSize: 0.10, tickValue: 10.00, pointValue: 100, contractMonths: 'all', description: 'Soybean Meal' },
  
  // Live Cattle
  'LE': { root: 'LE', exchange: 'CME', tickSize: 0.025, tickValue: 10.00, pointValue: 400, contractMonths: 'all', description: 'Live Cattle' },
  
  // Lean Hogs
  'HE': { root: 'HE', exchange: 'CME', tickSize: 0.025, tickValue: 10.00, pointValue: 400, contractMonths: 'all', description: 'Lean Hogs' },
  
  // Feeder Cattle
  'GF': { root: 'GF', exchange: 'CME', tickSize: 0.025, tickValue: 12.50, pointValue: 500, contractMonths: 'all', description: 'Feeder Cattle' },
  
  // Cotton
  'CT': { root: 'CT', exchange: 'ICE', tickSize: 0.01, tickValue: 5.00, pointValue: 500, contractMonths: 'all', description: 'Cotton' },
  
  // Coffee
  'KC': { root: 'KC', exchange: 'ICE', tickSize: 0.05, tickValue: 18.75, pointValue: 375, contractMonths: 'all', description: 'Coffee' },
  
  // Sugar
  'SB': { root: 'SB', exchange: 'ICE', tickSize: 0.01, tickValue: 11.20, pointValue: 1120, contractMonths: 'all', description: 'Sugar' },
  
  // Cocoa
  'CC': { root: 'CC', exchange: 'ICE', tickSize: 1, tickValue: 10.00, pointValue: 10, contractMonths: 'all', description: 'Cocoa' },

  // ============================================================================
  // VOLATILITY FUTURES
  // ============================================================================
  
  // VIX Futures
  'VX': { root: 'VX', exchange: 'CFE', tickSize: 0.05, tickValue: 50.00, pointValue: 1000, contractMonths: 'monthly', description: 'VIX Futures' },

  // ============================================================================
  // CRYPTOCURRENCY FUTURES (CME)
  // ============================================================================
  
  // Bitcoin Futures
  'BTC': { root: 'BTC', exchange: 'CME', tickSize: 5, tickValue: 25.00, pointValue: 5, contractMonths: 'monthly', description: 'Bitcoin Futures' },
  
  // Micro Bitcoin Futures
  'MBT': { root: 'MBT', exchange: 'CME', tickSize: 5, tickValue: 0.50, pointValue: 0.10, contractMonths: 'monthly', description: 'Micro Bitcoin Futures' },
  
  // Ethereum Futures
  'ETH': { root: 'ETH', exchange: 'CME', tickSize: 0.25, tickValue: 12.50, pointValue: 50, contractMonths: 'monthly', description: 'Ethereum Futures' },
  
  // Micro Ethereum Futures
  'MET': { root: 'MET', exchange: 'CME', tickSize: 0.25, tickValue: 0.25, pointValue: 1, contractMonths: 'monthly', description: 'Micro Ethereum Futures' },
};

// ============================================================================
// TRADINGVIEW TO NINJATRADER SYMBOL ALIASES
// ============================================================================

/** TradingView symbol aliases to standard root symbols */
const TV_ALIASES: { [key: string]: string } = {
  // Common TradingView continuous contract formats
  'ES1!': 'ES', 'ES2!': 'ES',
  'NQ1!': 'NQ', 'NQ2!': 'NQ',
  'MES1!': 'MES', 'MES2!': 'MES',
  'MNQ1!': 'MNQ', 'MNQ2!': 'MNQ',
  'YM1!': 'YM', 'YM2!': 'YM',
  'MYM1!': 'MYM', 'MYM2!': 'MYM',
  'RTY1!': 'RTY', 'RTY2!': 'RTY',
  'M2K1!': 'M2K', 'M2K2!': 'M2K',
  'CL1!': 'CL', 'CL2!': 'CL',
  'MCL1!': 'MCL', 'MCL2!': 'MCL',
  'NG1!': 'NG', 'NG2!': 'NG',
  'GC1!': 'GC', 'GC2!': 'GC',
  'MGC1!': 'MGC', 'MGC2!': 'MGC',
  'SI1!': 'SI', 'SI2!': 'SI',
  '6E1!': '6E', '6E2!': '6E',
  '6J1!': '6J', '6J2!': '6J',
  '6B1!': '6B', '6B2!': '6B',
  '6A1!': '6A', '6A2!': '6A',
  '6C1!': '6C', '6C2!': '6C',
  'ZN1!': 'ZN', 'ZN2!': 'ZN',
  'ZB1!': 'ZB', 'ZB2!': 'ZB',
  'ZF1!': 'ZF', 'ZF2!': 'ZF',
  'ZT1!': 'ZT', 'ZT2!': 'ZT',
  'ZC1!': 'ZC', 'ZC2!': 'ZC',
  'ZS1!': 'ZS', 'ZS2!': 'ZS',
  'ZW1!': 'ZW', 'ZW2!': 'ZW',
  'VX1!': 'VX', 'VX2!': 'VX',
  'BTC1!': 'BTC', 'BTC2!': 'BTC',
  'MBT1!': 'MBT', 'MBT2!': 'MBT',
  'ETH1!': 'ETH', 'ETH2!': 'ETH',
  'HG1!': 'HG', 'HG2!': 'HG',
  'PL1!': 'PL', 'PL2!': 'PL',
  'PA1!': 'PA', 'PA2!': 'PA',
  'RB1!': 'RB', 'RB2!': 'RB',
  'HO1!': 'HO', 'HO2!': 'HO',
  'BZ1!': 'BZ', 'BZ2!': 'BZ',
  'LE1!': 'LE', 'LE2!': 'LE',
  'HE1!': 'HE', 'HE2!': 'HE',
  'GF1!': 'GF', 'GF2!': 'GF',
  'CT1!': 'CT', 'CT2!': 'CT',
  'KC1!': 'KC', 'KC2!': 'KC',
  'SB1!': 'SB', 'SB2!': 'SB',
  'CC1!': 'CC', 'CC2!': 'CC',
};

// ============================================================================
// CONTRACT MONTH CALCULATION
// ============================================================================

/** Quarterly contract months */
const QUARTERLY_MONTHS = [3, 6, 9, 12]; // March, June, September, December

/** Get the contract months for a symbol */
function getContractMonths(symbol: string): number[] {
  const spec = SYMBOL_SPECS[symbol];
  if (!spec) return QUARTERLY_MONTHS;
  
  switch (spec.contractMonths) {
    case 'quarterly':
      return QUARTERLY_MONTHS;
    case 'monthly':
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    case 'all':
      // Agricultural products have specific contract months
      // For simplicity, return all months
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    default:
      return QUARTERLY_MONTHS;
  }
}

/**
 * Calculate the 3rd Friday of a given month (typical futures expiration)
 * @param year - Full year (e.g., 2026)
 * @param month - Month (1-indexed)
 * @returns Date of the 3rd Friday
 */
function getThirdFriday(year: number, month: number): Date {
  // Start with the first day of the month
  const firstDay = new Date(year, month - 1, 1);
  // Find the first Friday (day 5 = Friday)
  const firstFriday = 1 + ((5 - firstDay.getDay() + 7) % 7);
  // Third Friday is 14 days after the first Friday
  return new Date(year, month - 1, firstFriday + 14);
}

/**
 * Get the rollover date for a specific symbol
 * Different products have different expiration rules:
 * - ES/NQ/YM: 3rd Friday of contract month at 9:30 AM ET
 * - CL/NG: ~20th of the month PRIOR to contract month
 * - GC/SI: ~27th of the month PRIOR to contract month
 * @param symbol - Root symbol
 * @param contractMonth - Contract month (1-indexed)
 * @param contractYear - Full year
 * @returns Date to roll to next contract
 */
function getRolloverDate(symbol: string, contractMonth: number, contractYear: number): Date {
  const root = symbol.toUpperCase();
  
  // Energy products (CL, NG, RB, HO) - expire ~20th of prior month
  if (['CL', 'NG', 'RB', 'HO', 'BZ'].includes(root)) {
    const priorMonth = contractMonth === 1 ? 12 : contractMonth - 1;
    const priorYear = contractMonth === 1 ? contractYear - 1 : contractYear;
    return new Date(priorYear, priorMonth - 1, 20);
  }
  
  // Metals (GC, SI, HG, PL, PA) - expire ~27th of prior month
  if (['GC', 'SI', 'HG', 'PL', 'PA', 'MGC'].includes(root)) {
    const priorMonth = contractMonth === 1 ? 12 : contractMonth - 1;
    const priorYear = contractMonth === 1 ? contractYear - 1 : contractYear;
    return new Date(priorYear, priorMonth - 1, 27);
  }
  
  // Default: 3rd Friday of contract month (ES, NQ, YM, RTY, etc.)
  // Roll 2 days before expiration to be safe
  const thirdFriday = getThirdFriday(contractYear, contractMonth);
  thirdFriday.setDate(thirdFriday.getDate() - 2);
  return thirdFriday;
}

/**
 * Calculate the front month contract for a given symbol
 * Uses actual expiration dates instead of simplified 15th-of-month rule
 * @param symbol - The root symbol (e.g., 'ES', 'CL')
 * @returns Object with month and year
 */
export function getFrontMonthContract(symbol: string): { month: number; year: number } {
  const now = new Date();
  const currentMonth = now.getMonth() + 1; // 1-indexed
  const currentYear = now.getFullYear();
  
  const contractMonths = getContractMonths(symbol);
  const isMonthly = contractMonths.length === 12;
  
  // Find the next contract month
  let contractMonth: number;
  let contractYear = currentYear;
  
  if (isMonthly) {
    // Monthly contracts: start with current month
    contractMonth = currentMonth;
  } else {
    // Quarterly or specific months: find next available contract month
    const nextMonth = contractMonths.find(m => m >= currentMonth);
    if (nextMonth) {
      contractMonth = nextMonth;
    } else {
      // Roll to next year's first contract month
      contractMonth = contractMonths[0];
      contractYear++;
    }
  }
  
  // Check if we should roll to the next contract
  const rolloverDate = getRolloverDate(symbol, contractMonth, contractYear);
  
  if (now >= rolloverDate) {
    // Need to roll to next contract
    if (isMonthly) {
      contractMonth++;
      if (contractMonth > 12) {
        contractMonth = 1;
        contractYear++;
      }
    } else {
      const idx = contractMonths.indexOf(contractMonth);
      if (idx === contractMonths.length - 1) {
        contractMonth = contractMonths[0];
        contractYear++;
      } else {
        contractMonth = contractMonths[idx + 1];
      }
    }
  }
  
  return { 
    month: contractMonth, 
    year: contractYear % 100 // Return 2-digit year
  };
}

// ============================================================================
// SYMBOL CONVERSION FUNCTIONS
// ============================================================================

/**
 * Extract the root symbol from any format
 * @param symbol - Symbol in any format
 * @returns Root symbol (e.g., 'ES', 'NQ')
 */
export function extractRootSymbol(symbol: string): string {
  if (!symbol) return '';
  
  let s = symbol.trim().toUpperCase();
  
  // Remove exchange prefix (CME_MINI:ES1!, NYMEX:CL1!)
  if (s.includes(':')) {
    s = s.split(':').pop() || s;
  }
  
  // Check for continuous contract format (ES1!, NQ2!)
  if (s.match(/^[A-Z0-9]+[12]!$/)) {
    return s.slice(0, -2);
  }
  
  // Check for NinjaTrader format (ES 03-26)
  if (s.includes(' ') && s.includes('-')) {
    return s.split(' ')[0];
  }
  
  // Check for TradingView specific contract (ESH26, NQM25)
  const specificMatch = s.match(/^([A-Z0-9]+)([FGHJKMNQUVXZ])(\d{1,2})$/);
  if (specificMatch) {
    return specificMatch[1];
  }
  
  return s;
}

/**
 * Convert TradingView symbol to NinjaTrader format
 * 
 * @param tvSymbol - TradingView symbol (ES1!, ESH26, CME_MINI:ES1!)
 * @returns NinjaTrader format symbol (ES 03-26)
 * 
 * @example
 * convertToNinjaTraderSymbol('ES1!') // => 'ES 03-26'
 * convertToNinjaTraderSymbol('ESH26') // => 'ES 03-26'
 * convertToNinjaTraderSymbol('CME_MINI:NQ1!') // => 'NQ 03-26'
 */
export function convertToNinjaTraderSymbol(tvSymbol: string): string {
  if (!tvSymbol) return tvSymbol;
  
  let symbol = tvSymbol.trim().toUpperCase();
  
  // Remove exchange prefix if present
  if (symbol.includes(':')) {
    symbol = symbol.split(':').pop() || symbol;
  }
  
  // Already in NinjaTrader format?
  if (symbol.includes(' ') && symbol.includes('-')) {
    return symbol;
  }
  
  // Check for continuous contract format (ES1!, NQ2!)
  const continuousMatch = symbol.match(/^([A-Z0-9]+)([12])!$/);
  if (continuousMatch) {
    const root = continuousMatch[1];
    const ntRoot = TV_ALIASES[symbol] || root;
    const { month, year } = getFrontMonthContract(ntRoot);
    return formatNinjaTraderSymbol(ntRoot, month, year);
  }
  
  // Check for specific contract format (ESH26, NQM25, CLF6)
  const specificMatch = symbol.match(/^([A-Z0-9]+)([FGHJKMNQUVXZ])(\d{1,2})$/);
  if (specificMatch) {
    const [, root, monthCode, yearStr] = specificMatch;
    const month = MONTH_CODES[monthCode];
    let year = parseInt(yearStr);
    
    // Handle 1-digit year (assume 2020s)
    if (year < 10) {
      year = 20 + year;
    }
    
    return formatNinjaTraderSymbol(root, month, year);
  }
  
  // Plain symbol (ES, NQ, CL) - use front month
  const root = TV_ALIASES[symbol] || TV_ALIASES[symbol + '1!'] || symbol;
  const { month, year } = getFrontMonthContract(root);
  return formatNinjaTraderSymbol(root, month, year);
}

/**
 * Format a NinjaTrader symbol string
 */
function formatNinjaTraderSymbol(root: string, month: number, year: number): string {
  return `${root} ${month.toString().padStart(2, '0')}-${year.toString().padStart(2, '0')}`;
}

/**
 * Convert NinjaTrader symbol to TradingView format
 * 
 * @param ntSymbol - NinjaTrader symbol (ES 03-26)
 * @returns TradingView format symbol (ESH26)
 * 
 * @example
 * convertToTradingViewSymbol('ES 03-26') // => 'ESH26'
 * convertToTradingViewSymbol('NQ 06-25') // => 'NQM25'
 */
export function convertToTradingViewSymbol(ntSymbol: string): string {
  if (!ntSymbol) return ntSymbol;
  
  // Parse NinjaTrader format: "ES 03-26"
  const match = ntSymbol.match(/^([A-Z0-9]+)\s+(\d{2})-(\d{2})$/);
  if (!match) {
    return ntSymbol;
  }
  
  const [, root, monthStr, yearStr] = match;
  const month = parseInt(monthStr);
  const monthCode = REVERSE_MONTH_CODES[month];
  
  if (!monthCode) {
    return ntSymbol;
  }
  
  return `${root}${monthCode}${yearStr}`;
}

/**
 * Convert to TradingView continuous contract format
 * 
 * @param symbol - Any symbol format
 * @returns Continuous contract format (ES1!)
 */
export function convertToContinuousSymbol(symbol: string): string {
  const root = extractRootSymbol(symbol);
  return `${root}1!`;
}

// ============================================================================
// SYMBOL INFORMATION
// ============================================================================

/**
 * Get detailed symbol information
 * 
 * @param symbol - Symbol in any format
 * @returns Symbol specification or null if not found
 */
export function getSymbolInfo(symbol: string): SymbolSpec | null {
  const root = extractRootSymbol(symbol);
  return SYMBOL_SPECS[root] || null;
}

/**
 * Check if a symbol is supported
 * 
 * @param symbol - Symbol in any format
 * @returns True if symbol is in our database
 */
export function isSymbolSupported(symbol: string): boolean {
  const root = extractRootSymbol(symbol);
  return root in SYMBOL_SPECS;
}

/**
 * Get all supported symbols
 * 
 * @returns Array of supported root symbols
 */
export function getSupportedSymbols(): string[] {
  return Object.keys(SYMBOL_SPECS);
}

/**
 * Get symbols by exchange
 * 
 * @param exchange - Exchange name (CME, CBOT, NYMEX, etc.)
 * @returns Array of symbols on that exchange
 */
export function getSymbolsByExchange(exchange: string): string[] {
  return Object.entries(SYMBOL_SPECS)
    .filter(([, spec]) => spec.exchange === exchange.toUpperCase())
    .map(([symbol]) => symbol);
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate a symbol conversion
 * 
 * @param tvSymbol - TradingView symbol
 * @param ntSymbol - NinjaTrader symbol
 * @returns True if the symbols represent the same instrument
 */
export function validateSymbolMatch(tvSymbol: string, ntSymbol: string): boolean {
  const tvRoot = extractRootSymbol(tvSymbol);
  const ntRoot = extractRootSymbol(ntSymbol);
  return tvRoot === ntRoot;
}

/**
 * Parse a NinjaTrader symbol into components
 * 
 * @param ntSymbol - NinjaTrader symbol (ES 03-26)
 * @returns Parsed components or null
 */
export function parseNinjaTraderSymbol(ntSymbol: string): { root: string; month: number; year: number } | null {
  const match = ntSymbol.match(/^([A-Z0-9]+)\s+(\d{2})-(\d{2})$/);
  if (!match) return null;
  
  return {
    root: match[1],
    month: parseInt(match[2]),
    year: parseInt(match[3])
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  // Conversion functions
  convertToNinjaTraderSymbol,
  convertToTradingViewSymbol,
  convertToContinuousSymbol,
  extractRootSymbol,
  
  // Information functions
  getSymbolInfo,
  isSymbolSupported,
  getSupportedSymbols,
  getSymbolsByExchange,
  getFrontMonthContract,
  
  // Validation functions
  validateSymbolMatch,
  parseNinjaTraderSymbol,
  
  // Constants
  SYMBOL_SPECS,
  MONTH_CODES,
  REVERSE_MONTH_CODES,
};
