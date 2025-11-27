
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Ticker {
  symbol: string;
  priceChange: number;
  priceChangePercent: number;
  lastPrice: number;
  volume: number;      // Volume in base asset
  quoteVolume: number; // Volume in quote asset (USDT/BTC)
}

export type MoonPhaseType = 'New Moon' | 'Waxing Crescent' | 'First Quarter' | 'Waxing Gibbous' | 'Full Moon' | 'Waning Gibbous' | 'Last Quarter' | 'Waning Crescent';

export interface MoonData {
  phase: number; // 0 to 1
  name: MoonPhaseType;
  bias: 'Bullish' | 'Bearish' | 'Neutral';
  icon: string;
}

export interface FibLevels {
  zero: number; // Swing High
  two_three_six: number;
  three_eight_two: number;
  five: number;
  six_one_eight: number; // Golden Pocket Top
  seven_eight_six: number;
  one: number; // Swing Low
  extension_one_six_one_eight: number;
}

export interface Signal {
  assetId: string; // e.g., 'BTC', 'ETHBTC'
  symbol: string;
  price: number;
  trend: 'UP' | 'DOWN' | 'SIDEWAYS';
  trendStrength: number; // 0-100
  volumeAnalysis: 'Climax' | 'High' | 'Normal' | 'Low';
  momentum: 'Strong' | 'Weak' | 'Neutral';
  fibLevels: FibLevels;
  entryZone: [number, number]; // Min, Max
  stopLoss: number;
  takeProfit: [number, number, number]; // TP1, TP2, TP3
  timestamp: number;
}

export type Theme = 'dark' | 'light';
export type MarketType = 'spot' | 'future';

export interface AssetConfig {
  id: string;      // Internal ID: BTC, ETHBTC
  symbol: string;  // API Symbol: BTCUSDT, ETHBTC
  name: string;    // Display Name: Bitcoin, ETH/BTC
  type: MarketType;
}

export interface RankingCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  turnover_ratio: number; // volume / mcap
}

export interface MarketState {
  signals: Record<string, Signal | null>;
  tickers: Record<string, Ticker | null>;
  rankings: RankingCoin[];
  moon: MoonData;
  loading: boolean;
  lastUpdate: number;
  theme: Theme;
}
