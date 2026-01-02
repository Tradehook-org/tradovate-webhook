/**
 * Symbol Mapping Utility
 * 
 * Converts TradingView symbols to NinjaTrader format and vice versa.
 * 
 * TradingView format: ES1!, NQ1!, MES1!, MNQ1!
 * NinjaTrader format: ES 03-26, NQ 03-26, MES 03-26, MNQ 03-26
 */

// Futures contract month codes
const MONTH_CODES: { [key: string]: number } = {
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

const REVERSE_MONTH_CODES: { [key: number]: string } = {
  1: 'F', 2: 'G', 3: 'H', 4: 'J', 5: 'K', 6: 'M',
  7: 'N', 8: 'Q', 9: 'U', 10: 'V', 11: 'X', 12: 'Z',
};

// Quarterly contract months for major indices
const QUARTERLY_MONTHS = [3, 6, 9, 12]; // March, June, September, December

// Symbol mappings (TradingView root -> NinjaTrader root)
const SYMBOL_MAP: { [key: string]: string } = {
  // E-mini S&P 500
  'ES': 'ES',
  'ES1!': 'ES',
  
  // E-mini NASDAQ
  'NQ': 'NQ',
  'NQ1!': 'NQ',
  
  // Micro E-mini S&P 500
  'MES': 'MES',
  'MES1!': 'MES',
  
  // Micro E-mini NASDAQ
  'MNQ': 'MNQ',
  'MNQ1!': 'MNQ',
  
  // E-mini Dow
  'YM': 'YM',
  'YM1!': 'YM',
  
  // Micro E-mini Dow
  'MYM': 'MYM',
  'MYM1!': 'MYM',
  
  // E-mini Russell 2000
  'RTY': 'RTY',
  'RTY1!': 'RTY',
  
  // Micro E-mini Russell 2000
  'M2K': 'M2K',
  'M2K1!': 'M2K',
  
  // Crude Oil
  'CL': 'CL',
  'CL1!': 'CL',
  
  // Micro Crude Oil
  'MCL': 'MCL',
  'MCL1!': 'MCL',
  
  // Gold
  'GC': 'GC',
  'GC1!': 'GC',
  
  // Micro Gold
  'MGC': 'MGC',
  'MGC1!': 'MGC',
  
  // Silver
  'SI': 'SI',
  'SI1!': 'SI',
  
  // Natural Gas
  'NG': 'NG',
  'NG1!': 'NG',
  
  // Euro FX
  '6E': '6E',
  '6E1!': '6E',
  
  // Micro Euro FX
  'M6E': 'M6E',
  'M6E1!': 'M6E',
  
  // Japanese Yen
  '6J': '6J',
  '6J1!': '6J',
  
  // British Pound
  '6B': '6B',
  '6B1!': '6B',
  
  // Australian Dollar
  '6A': '6A',
  '6A1!': '6A',
  
  // Canadian Dollar
  '6C': '6C',
  '6C1!': '6C',
  
  // 10-Year Treasury Note
  'ZN': 'ZN',
  'ZN1!': 'ZN',
  
  // 30-Year Treasury Bond
  'ZB': 'ZB',
  'ZB1!': 'ZB',
  
  // 5-Year Treasury Note
  'ZF': 'ZF',
  'ZF1!': 'ZF',
  
  // 2-Year Treasury Note
  'ZT': 'ZT',
  'ZT1!': 'ZT',
  
  // Corn
  'ZC': 'ZC',
  'ZC1!': 'ZC',
  
  // Soybeans
  'ZS': 'ZS',
  'ZS1!': 'ZS',
  
  // Wheat
  'ZW': 'ZW',
  'ZW1!': 'ZW',
  
  // VIX Futures
  'VX': 'VX',
  'VX1!': 'VX',
  
  // Bitcoin Futures (CME)
  'BTC': 'BTC',
  'BTC1!': 'BTC',
  
  // Micro Bitcoin Futures
  'MBT': 'MBT',
  'MBT1!': 'MBT',
  
  // Ethereum Futures (CME)
  'ETH': 'ETH',
  'ETH1!': 'ETH',
  
  // Micro Ethereum Futures
  'MET': 'MET',
  'MET1!': 'MET',
};

// Products with monthly contracts (vs quarterly)
const MONTHLY_PRODUCTS = ['CL', 'MCL', 'NG', 'GC', 'MGC', 'SI', 'VX', 'BTC', 'MBT', 'ETH', 'MET'];

/**
 * Get the current front month contract
 */
function getFrontMonthContract(symbol: string): { month: number; year: number } {
  const now = new Date();
  let month = now.getMonth() + 1; // 1-indexed
  let year = now.getFullYear() % 100; // 2-digit year
  
  const isMonthly = MONTHLY_PRODUCTS.includes(symbol);
  
  if (isMonthly) {
    // Monthly contracts: use current or next month
    // If we're past the 15th, use next month
    if (now.getDate() > 15) {
      month++;
      if (month > 12) {
        month = 1;
        year++;
      }
    }
  } else {
    // Quarterly contracts: find next quarterly month
    const quarterlyMonths = QUARTERLY_MONTHS;
    
    // Find the next quarterly month
    let foundMonth = quarterlyMonths.find(m => m > month);
    
    if (!foundMonth) {
      // Roll to next year's first quarterly month
      foundMonth = quarterlyMonths[0];
      year++;
    }
    
    // If we're in the expiration month but past expiration (typically 3rd Friday)
    // move to next quarter
    if (month === foundMonth && now.getDate() > 15) {
      const idx = quarterlyMonths.indexOf(foundMonth);
      if (idx === quarterlyMonths.length - 1) {
        foundMonth = quarterlyMonths[0];
        year++;
      } else {
        foundMonth = quarterlyMonths[idx + 1];
      }
    }
    
    month = foundMonth;
  }
  
  return { month, year };
}

/**
 * Convert TradingView symbol to NinjaTrader format
 * 
 * Examples:
 * - ES1! -> ES 03-26 (front month)
 * - ESH26 -> ES 03-26 (specific contract)
 * - MES -> MES 03-26 (front month)
 */
export function convertToNinjaTraderSymbol(tvSymbol: string): string {
  if (!tvSymbol) return tvSymbol;
  
  // Clean up the symbol
  let symbol = tvSymbol.trim().toUpperCase();
  
  // Remove exchange prefix if present (e.g., CME_MINI:ES1!)
  if (symbol.includes(':')) {
    symbol = symbol.split(':')[1];
  }
  
  // Check if it's already in NinjaTrader format (has space and dash)
  if (symbol.includes(' ') && symbol.includes('-')) {
    return symbol;
  }
  
  // Check for continuous contract format (ES1!, NQ1!, etc.)
  if (symbol.endsWith('1!') || symbol.endsWith('2!')) {
    const root = symbol.slice(0, -2);
    const ntRoot = SYMBOL_MAP[root] || root;
    const { month, year } = getFrontMonthContract(ntRoot);
    return `${ntRoot} ${month.toString().padStart(2, '0')}-${year.toString().padStart(2, '0')}`;
  }
  
  // Check for specific contract format (ESH26, NQM25, etc.)
  const specificMatch = symbol.match(/^([A-Z0-9]+)([FGHJKMNQUVXZ])(\d{1,2})$/);
  if (specificMatch) {
    const [, root, monthCode, yearStr] = specificMatch;
    const ntRoot = SYMBOL_MAP[root] || root;
    const month = MONTH_CODES[monthCode];
    let year = parseInt(yearStr);
    
    // Handle 1-digit vs 2-digit year
    if (year < 10) {
      year = 20 + year; // Assume 2020s
    } else if (year < 100) {
      // Already 2-digit, keep as is
    }
    
    return `${ntRoot} ${month.toString().padStart(2, '0')}-${year.toString().padStart(2, '0')}`;
  }
  
  // Check for plain symbol (ES, NQ, MES, etc.)
  const ntRoot = SYMBOL_MAP[symbol] || SYMBOL_MAP[symbol + '1!'] || symbol;
  const { month, year } = getFrontMonthContract(ntRoot);
  return `${ntRoot} ${month.toString().padStart(2, '0')}-${year.toString().padStart(2, '0')}`;
}

/**
 * Convert NinjaTrader symbol to TradingView format
 * 
 * Examples:
 * - ES 03-26 -> ESH26
 * - MES 06-25 -> MESM25
 */
export function convertToTradingViewSymbol(ntSymbol: string): string {
  if (!ntSymbol) return ntSymbol;
  
  // Parse NinjaTrader format: "ES 03-26"
  const match = ntSymbol.match(/^([A-Z0-9]+)\s+(\d{2})-(\d{2})$/);
  if (!match) {
    return ntSymbol; // Return as-is if not in expected format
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
 * Get symbol information
 */
export function getSymbolInfo(symbol: string): {
  root: string;
  exchange: string;
  tickSize: number;
  tickValue: number;
  pointValue: number;
} | null {
  const symbolInfo: { [key: string]: any } = {
    'ES': { root: 'ES', exchange: 'CME', tickSize: 0.25, tickValue: 12.50, pointValue: 50 },
    'NQ': { root: 'NQ', exchange: 'CME', tickSize: 0.25, tickValue: 5.00, pointValue: 20 },
    'MES': { root: 'MES', exchange: 'CME', tickSize: 0.25, tickValue: 1.25, pointValue: 5 },
    'MNQ': { root: 'MNQ', exchange: 'CME', tickSize: 0.25, tickValue: 0.50, pointValue: 2 },
    'YM': { root: 'YM', exchange: 'CBOT', tickSize: 1, tickValue: 5.00, pointValue: 5 },
    'MYM': { root: 'MYM', exchange: 'CBOT', tickSize: 1, tickValue: 0.50, pointValue: 0.50 },
    'RTY': { root: 'RTY', exchange: 'CME', tickSize: 0.10, tickValue: 5.00, pointValue: 50 },
    'M2K': { root: 'M2K', exchange: 'CME', tickSize: 0.10, tickValue: 0.50, pointValue: 5 },
    'CL': { root: 'CL', exchange: 'NYMEX', tickSize: 0.01, tickValue: 10.00, pointValue: 1000 },
    'MCL': { root: 'MCL', exchange: 'NYMEX', tickSize: 0.01, tickValue: 1.00, pointValue: 100 },
    'GC': { root: 'GC', exchange: 'COMEX', tickSize: 0.10, tickValue: 10.00, pointValue: 100 },
    'MGC': { root: 'MGC', exchange: 'COMEX', tickSize: 0.10, tickValue: 1.00, pointValue: 10 },
    'SI': { root: 'SI', exchange: 'COMEX', tickSize: 0.005, tickValue: 25.00, pointValue: 5000 },
    'NG': { root: 'NG', exchange: 'NYMEX', tickSize: 0.001, tickValue: 10.00, pointValue: 10000 },
    '6E': { root: '6E', exchange: 'CME', tickSize: 0.00005, tickValue: 6.25, pointValue: 125000 },
    '6J': { root: '6J', exchange: 'CME', tickSize: 0.0000005, tickValue: 6.25, pointValue: 12500000 },
    'ZN': { root: 'ZN', exchange: 'CBOT', tickSize: 0.015625, tickValue: 15.625, pointValue: 1000 },
    'ZB': { root: 'ZB', exchange: 'CBOT', tickSize: 0.03125, tickValue: 31.25, pointValue: 1000 },
  };
  
  // Extract root symbol
  let root = symbol.toUpperCase();
  if (root.endsWith('1!') || root.endsWith('2!')) {
    root = root.slice(0, -2);
  }
  if (root.includes(' ')) {
    root = root.split(' ')[0];
  }
  
  return symbolInfo[root] || null;
}

/**
 * Validate if a symbol is supported
 */
export function isSymbolSupported(symbol: string): boolean {
  let root = symbol.toUpperCase();
  if (root.endsWith('1!') || root.endsWith('2!')) {
    root = root.slice(0, -2);
  }
  if (root.includes(' ')) {
    root = root.split(' ')[0];
  }
  
  return root in SYMBOL_MAP || Object.values(SYMBOL_MAP).includes(root);
}

export default {
  convertToNinjaTraderSymbol,
  convertToTradingViewSymbol,
  getSymbolInfo,
  isSymbolSupported,
  SYMBOL_MAP,
  MONTH_CODES,
};
