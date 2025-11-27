
import { Candle, FibLevels, MoonData, Signal, MoonPhaseType, Ticker, MarketType, RankingCoin } from '../types';

/**
 * 1. API CONFIGURATION
 */
const SPOT_NODES = [
  'https://api.binance.com',
  'https://api-gcp.binance.com',
  'https://data-api.binance.vision',
  'https://api1.binance.com',
  'https://api3.binance.com'
];

// Added more robust fapi nodes
const FUTURE_NODES = [
  'https://fapi.binance.com',
  'https://fapi.binance.com', 
  'https://fapi-gcp.binance.com' 
];

/**
 * Fetch Candles (Klines)
 * Handles both Spot and Futures APIs
 */
export async function fetchKlines(symbol: string, type: MarketType): Promise<Candle[]> {
  const nodes = type === 'future' ? FUTURE_NODES : SPOT_NODES;
  const endpoint = type === 'future' ? '/fapi/v1/klines' : '/api/v3/klines';

  for (const node of nodes) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // Increased timeout

      const url = `${node}${endpoint}?symbol=${symbol}&interval=4h&limit=100`;
      const response = await fetch(url, {
        signal: controller.signal,
        cache: 'no-store'
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) continue;

      const data = await response.json();
      
      if (Array.isArray(data) && data.length > 0) {
        return data.map((d: any) => ({
          time: d[0] / 1000, 
          open: parseFloat(d[1]),
          high: parseFloat(d[2]),
          low: parseFloat(d[3]),
          close: parseFloat(d[4]),
          volume: parseFloat(d[5]),
        }));
      }
    } catch (error) {
      continue;
    }
  }

  console.error(`Failed to fetch Klines for ${symbol} (${type})`);
  return [];
}

/**
 * Fetch 24h Ticker Statistics
 */
export async function fetchTicker(symbol: string, type: MarketType): Promise<Ticker | null> {
  const nodes = type === 'future' ? FUTURE_NODES : SPOT_NODES;
  const endpoint = type === 'future' ? '/fapi/v1/ticker/24hr' : '/api/v3/ticker/24hr';

  for (const node of nodes) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(`${node}${endpoint}?symbol=${symbol}`, {
        signal: controller.signal,
        cache: 'no-store'
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) continue;

      const data = await response.json();
      
      // Futures API returns object directly usually, or array. Spot returns object.
      const tickerData = Array.isArray(data) ? data[0] : data; 

      // Fallback for empty data
      if (!tickerData || !tickerData.lastPrice) continue;

      return {
        symbol: tickerData.symbol,
        priceChange: parseFloat(tickerData.priceChange),
        priceChangePercent: parseFloat(tickerData.priceChangePercent),
        lastPrice: parseFloat(tickerData.lastPrice),
        volume: parseFloat(tickerData.volume),
        quoteVolume: parseFloat(tickerData.quoteVolume)
      };

    } catch (error) {
      continue;
    }
  }
  console.error(`Failed to fetch Ticker for ${symbol} (${type})`);
  return null;
}

/**
 * Fetch Altcoin Ranking (Coingecko)
 * Excludes BTC, ETH, Stables
 * Sorts by Vol/MarketCap
 */
export async function fetchAltcoinRanking(): Promise<RankingCoin[]> {
  try {
    // Fetch top 50 coins by volume to ensure we get active ones
    const response = await fetch(
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=volume_desc&per_page=60&page=1&sparkline=false'
    );
    
    if (!response.ok) return [];

    const data = await response.json();
    
    // Filter out BTC, ETH, and Stablecoins
    const excludedIds = [
      'bitcoin', 'ethereum', 'tether', 'usd-coin', 'first-digital-usd', 'dai', 'binance-usd', 'true-usd', 'usdd', 'staked-ether', 'wrapped-bitcoin'
    ];

    const filtered = data.filter((coin: any) => 
      !excludedIds.includes(coin.id) && 
      !coin.symbol.includes('usd') // Extra safety for other stables
    );

    // Map and Calculate Ratio
    const mapped: RankingCoin[] = filtered.map((coin: any) => ({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      image: coin.image,
      current_price: coin.current_price,
      market_cap: coin.market_cap,
      total_volume: coin.total_volume,
      turnover_ratio: (coin.total_volume / coin.market_cap) * 100
    }));

    // Sort by Turnover Ratio Descending
    const sorted = mapped.sort((a, b) => b.turnover_ratio - a.turnover_ratio);

    // Return top 20
    return sorted.slice(0, 20);

  } catch (error) {
    console.error("Failed to fetch altcoin rankings", error);
    return [];
  }
}

/**
 * 2. MOONPHASE CALCULATION
 */
export function getMoonPhase(): MoonData {
  const date = new Date();
  let year = date.getFullYear();
  let month = date.getMonth() + 1;
  const day = date.getDate();

  let c = 0;
  let e = 0;
  let jd = 0;
  let b = 0;

  if (month < 3) {
    year--;
    month += 12;
  }

  ++month;
  c = 365.25 * year;
  e = 30.6 * month;
  jd = c + e + day - 694039.09; 
  jd /= 29.5305882; 
  b = parseInt(jd.toString()); 
  jd -= b; 
  b = Math.round(jd * 8); 

  if (b >= 8) b = 0;

  const phaseNum = b;
  let name: MoonPhaseType = 'New Moon';
  let icon = '🌑';
  let bias: 'Bullish' | 'Bearish' | 'Neutral' = 'Neutral';

  switch (phaseNum) {
    case 0: name = 'New Moon'; icon = '🌑'; bias = 'Bullish'; break;
    case 1: name = 'Waxing Crescent'; icon = 'nm'; bias = 'Bullish'; break;
    case 2: name = 'First Quarter'; icon = '🌓'; bias = 'Bullish'; break;
    case 3: name = 'Waxing Gibbous'; icon = '🌔'; bias = 'Neutral'; break;
    case 4: name = 'Full Moon'; icon = '🌕'; bias = 'Bearish'; break;
    case 5: name = 'Waning Gibbous'; icon = '🌖'; bias = 'Bearish'; break;
    case 6: name = 'Last Quarter'; icon = '🌗'; bias = 'Bearish'; break;
    case 7: name = 'Waning Crescent'; icon = '🌘'; bias = 'Neutral'; break;
  }

  if(name === 'Waxing Crescent') icon = '🌒';

  return { phase: jd, name, bias, icon };
}

/**
 * 3. TECHNICAL ANALYSIS ENGINE
 */
export function analyzeMarket(assetId: string, symbol: string, candles: Candle[]): Signal {
  if (candles.length < 50) throw new Error("Not enough data");

  const current = candles[candles.length - 1];
  const close = current.close;

  // --- A. Trend Direction (SMA 50 on 4H) ---
  const period = 50;
  const sum = candles.slice(-period).reduce((acc, c) => acc + c.close, 0);
  const sma50 = sum / period;
  
  const isBullish = close > sma50;
  const trend = isBullish ? 'UP' : 'DOWN';
  
  const deviation = Math.abs((close - sma50) / sma50) * 100;
  const trendStrength = Math.min(Math.round(deviation * 10), 100); 

  // --- B. Fibonacci Logic ---
  const lookback = candles.slice(-50);
  const highest = Math.max(...lookback.map(c => c.high));
  const lowest = Math.min(...lookback.map(c => c.low));

  let fibs: FibLevels;
  const range = highest - lowest;
  
  if (trend === 'UP') {
     fibs = {
       zero: highest,
       two_three_six: highest - (range * 0.236),
       three_eight_two: highest - (range * 0.382),
       five: highest - (range * 0.5),
       six_one_eight: highest - (range * 0.618), 
       seven_eight_six: highest - (range * 0.786),
       one: lowest,
       extension_one_six_one_eight: highest + (range * 0.618)
     };
  } else {
     fibs = {
       zero: lowest,
       two_three_six: lowest + (range * 0.236),
       three_eight_two: lowest + (range * 0.382),
       five: lowest + (range * 0.5),
       six_one_eight: lowest + (range * 0.618),
       seven_eight_six: lowest + (range * 0.786),
       one: highest,
       extension_one_six_one_eight: lowest - (range * 0.618)
     };
  }

  // --- C. Entry/SL/TP Logic ---
  let entryZone: [number, number];
  let stopLoss: number;
  let takeProfit: [number, number, number];

  if (trend === 'UP') {
    entryZone = [fibs.six_one_eight, fibs.five]; 
    stopLoss = fibs.seven_eight_six - (range * 0.02); 
    takeProfit = [fibs.two_three_six, highest, fibs.extension_one_six_one_eight];
  } else {
    entryZone = [fibs.five, fibs.six_one_eight];
    stopLoss = fibs.seven_eight_six + (range * 0.02);
    takeProfit = [fibs.two_three_six, lowest, fibs.extension_one_six_one_eight];
  }

  // --- D. Volume & Momentum ---
  const volSMA20 = candles.slice(-20).reduce((a, c) => a + c.volume, 0) / 20;
  const volRatio = current.volume / volSMA20;
  
  let volumeAnalysis: any = 'Normal';
  if (volRatio > 2.5) volumeAnalysis = 'Climax';
  else if (volRatio > 1.5) volumeAnalysis = 'High';
  else if (volRatio < 0.5) volumeAnalysis = 'Low';

  const momVal = close - candles[candles.length - 4].close; 
  const momentum = Math.abs(momVal) > (range * 0.05) ? 'Strong' : 'Weak';

  return {
    assetId,
    symbol,
    price: close,
    trend,
    trendStrength,
    volumeAnalysis,
    momentum,
    fibLevels: fibs,
    entryZone,
    stopLoss,
    takeProfit,
    timestamp: Date.now()
  };
}
