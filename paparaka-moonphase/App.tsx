
import React, { useState, useEffect } from 'react';
import { fetchKlines, fetchTicker, analyzeMarket, getMoonPhase, fetchAltcoinRanking } from './services/analysisEngine';
import { MarketState, Candle, AssetConfig } from './types';
import { TradingChart } from './components/TradingChart';
import { SignalCard } from './components/SignalCard';
import { BarChart2, Layers, WifiOff, Sun, Moon as MoonIcon, ArrowUpRight, ArrowDownRight, RefreshCw, ExternalLink, Zap } from 'lucide-react';

const ASSETS: AssetConfig[] = [
  { id: 'BTC', symbol: 'BTCUSDT', name: 'BTC (CME Proxy)', type: 'spot' },
  { id: 'ETHBTC', symbol: 'ETHBTC', name: 'ETH / BTC', type: 'spot' },
  { id: 'BTCDOM', symbol: 'BTCDOMUSDT', name: 'BTC Dominance', type: 'future' },
  { id: 'SOL', symbol: 'SOLUSDT', name: 'SOL (High Cap)', type: 'spot' },
];

export default function App() {
  const [activeAssetId, setActiveAssetId] = useState<string>('BTC');
  const [view, setView] = useState<'dashboard' | 'analysis'>('dashboard');
  
  const [marketState, setMarketState] = useState<MarketState>({
    signals: {},
    tickers: {},
    rankings: [],
    moon: getMoonPhase(),
    loading: true,
    lastUpdate: 0,
    theme: 'dark'
  });
  
  const [candles, setCandles] = useState<Record<string, Candle[]>>({});

  const toggleTheme = () => {
    setMarketState(prev => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const updateMarket = async () => {
    setMarketState(prev => ({ ...prev, loading: true }));
    
    // Create promises for all assets
    const promises = ASSETS.map(async (asset) => {
        const klines = await fetchKlines(asset.symbol, asset.type);
        const ticker = await fetchTicker(asset.symbol, asset.type);
        const signal = klines.length ? analyzeMarket(asset.id, asset.symbol, klines) : null;
        return { id: asset.id, klines, ticker, signal };
    });

    const [results, rankings] = await Promise.all([
      Promise.all(promises),
      fetchAltcoinRanking()
    ]);
    
    const newSignals: any = {};
    const newTickers: any = {};
    const newCandles: any = {};

    results.forEach(r => {
        newSignals[r.id] = r.signal;
        newTickers[r.id] = r.ticker;
        newCandles[r.id] = r.klines;
    });

    const moon = getMoonPhase();

    setCandles(newCandles);
    setMarketState(prev => ({
      ...prev,
      signals: newSignals,
      tickers: newTickers,
      rankings: rankings,
      moon,
      loading: false,
      lastUpdate: Date.now()
    }));
  };

  useEffect(() => {
    updateMarket();
    const interval = setInterval(updateMarket, 15000); // Increased interval to avoid rate limits
    return () => clearInterval(interval);
  }, []);

  const isDark = marketState.theme === 'dark';
  const bgClass = isDark ? 'bg-[#0b0e11] text-gray-100' : 'bg-gray-100 text-gray-900';
  const panelClass = isDark ? 'glass-panel' : 'bg-white shadow-lg border border-gray-200';
  const textMuted = isDark ? 'text-gray-400' : 'text-gray-500';
  const borderClass = isDark ? 'border-gray-800' : 'border-gray-200';

  const formatCurrency = (val: number) => {
    if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
    return `$${val.toLocaleString()}`;
  };

  // --- RENDERS ---

  const renderComparisonTable = () => {
    return (
      <div className={`${panelClass} rounded-xl overflow-hidden mt-6`}>
        <div className={`p-4 border-b ${borderClass} flex justify-between items-center`}>
           <h3 className="font-bold text-lg flex items-center gap-2"><BarChart2 size={18}/> Market Matrix</h3>
           <span className={`text-xs px-2 py-1 rounded ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}>Live</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={isDark ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-50 text-gray-500'}>
                <th className="p-3 text-left">Asset</th>
                <th className="p-3 text-right">Price</th>
                <th className="p-3 text-right">24h Change</th>
                <th className="p-3 text-right">Trend (4H)</th>
                <th className="p-3 text-right">Momentum</th>
                <th className="p-3 text-right">Vol Analysis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/20">
              {ASSETS.map(asset => {
                  const s = marketState.signals[asset.id];
                  const t = marketState.tickers[asset.id];
                  if (!s || !t) return null;
                  
                  const isUp = t.priceChangePercent >= 0;
                  const decimals = s.price < 1 ? 5 : 2;

                  return (
                    <tr key={asset.id} className="hover:bg-white/5 transition">
                        <td className="p-3 font-bold">{asset.name}</td>
                        <td className="p-3 text-right font-mono">${s.price.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</td>
                        <td className={`p-3 text-right font-bold ${isUp ? 'text-green-500' : 'text-red-500'}`}>{t.priceChangePercent.toFixed(2)}%</td>
                        <td className="p-3 text-right">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${s.trend === 'UP' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>{s.trend}</span>
                        </td>
                        <td className="p-3 text-right text-xs">{s.momentum}</td>
                        <td className="p-3 text-right text-xs">{s.volumeAnalysis}</td>
                    </tr>
                  );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderRankingTable = () => {
    return (
      <div className={`${panelClass} rounded-xl overflow-hidden mt-6`}>
        <div className={`p-4 border-b ${borderClass} flex justify-between items-center`}>
           <h3 className="font-bold text-lg flex items-center gap-2"><Zap size={18} className="text-yellow-400"/> High Turnover Altcoins (Top 20)</h3>
           <span className={`text-xs px-2 py-1 rounded ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}>Vol / Market Cap</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={isDark ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-50 text-gray-500'}>
                <th className="p-3 text-left">Coin</th>
                <th className="p-3 text-right">Price</th>
                <th className="p-3 text-right">Vol (24h)</th>
                <th className="p-3 text-right">Market Cap</th>
                <th className="p-3 text-right">Vol / M.Cap</th>
                <th className="p-3 text-center">Chart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/20">
              {marketState.rankings.map((coin, index) => {
                  const isTop5 = index < 5;
                  const rowClass = isTop5 
                    ? (isDark ? 'bg-green-900/20 hover:bg-green-900/30' : 'bg-green-100 hover:bg-green-200') 
                    : 'hover:bg-white/5';
                  
                  return (
                    <tr key={coin.id} className={`${rowClass} transition`}>
                        <td className="p-3 flex items-center gap-2">
                           <span className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full ${isTop5 ? 'bg-green-500 text-black' : 'bg-gray-700 text-gray-400'}`}>{index + 1}</span>
                           <img src={coin.image} alt={coin.name} className="w-5 h-5 rounded-full" />
                           <span className="font-bold">{coin.name}</span>
                           <span className="text-xs opacity-50">{coin.symbol}</span>
                        </td>
                        <td className="p-3 text-right font-mono">${coin.current_price.toLocaleString()}</td>
                        <td className="p-3 text-right text-gray-400">{formatCurrency(coin.total_volume)}</td>
                        <td className="p-3 text-right text-gray-400">{formatCurrency(coin.market_cap)}</td>
                        <td className={`p-3 text-right font-bold ${isTop5 ? 'text-green-500' : ''}`}>
                          {coin.turnover_ratio.toFixed(2)}%
                        </td>
                        <td className="p-3 text-center">
                           <a 
                             href={`https://www.tradingview.com/chart/?symbol=BINANCE:${coin.symbol}USDT`} 
                             target="_blank" 
                             rel="noreferrer"
                             className="inline-flex items-center justify-center p-1.5 rounded hover:bg-gray-700/50 text-blue-400 transition"
                           >
                             <ExternalLink size={14} />
                           </a>
                        </td>
                    </tr>
                  );
              })}
              {marketState.rankings.length === 0 && !marketState.loading && (
                 <tr><td colSpan={6} className="p-4 text-center text-gray-500">No ranking data available</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* MOON PHASE BANNER */}
      <div className={`${panelClass} rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 border-t-4 border-t-purple-500`}>
        <div className="flex items-center gap-4">
          <div className="text-5xl filter drop-shadow-lg animate-pulse">{marketState.moon.icon}</div>
          <div>
            <h2 className="text-lg font-bold text-purple-500 uppercase tracking-widest">Cosmic Sentiment</h2>
            <div className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{marketState.moon.name}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-sm ${textMuted}`}>Bias:</span>
              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                marketState.moon.bias === 'Bullish' ? 'bg-green-500/20 text-green-500' :
                marketState.moon.bias === 'Bearish' ? 'bg-red-500/20 text-red-500' : 'bg-gray-500/20 text-gray-500'
              }`}>
                {marketState.moon.bias.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
        <div className="text-right hidden md:block">
           <div className={`text-xs ${textMuted} uppercase`}>Phase Cycle</div>
           <div className={`text-xl font-mono ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{(marketState.moon.phase * 100).toFixed(1)}%</div>
        </div>
      </div>

      {/* ASSET CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {ASSETS.map(asset => {
            const signal = marketState.signals[asset.id];
            const ticker = marketState.tickers[asset.id];
            
            if (!signal || !ticker) return <div key={asset.id} className={`${panelClass} h-32 rounded-xl animate-pulse`}></div>;

            const isUp = ticker.priceChangePercent >= 0;
            const decimals = signal.price < 1 ? 5 : 2;

            return (
                <button 
                  key={asset.id}
                  onClick={() => { setActiveAssetId(asset.id); setView('analysis'); }}
                  className={`text-left p-4 rounded-xl border transition-all duration-300 hover:scale-[1.02] ${panelClass} ${isDark ? 'hover:border-blue-500' : 'hover:border-blue-400'}`}
                >
                  <div className="flex justify-between items-start mb-2">
                     <span className={`text-xs font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-400`}>{asset.name}</span>
                     <span className={`text-xs ${isUp ? 'text-green-500' : 'text-red-500'} flex items-center`}>
                        {isUp ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
                        {ticker.priceChangePercent.toFixed(2)}%
                     </span>
                  </div>
                  <div className="mt-2">
                     <h3 className="text-xl font-mono font-bold">${signal.price.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</h3>
                  </div>
                   <div className="mt-3 pt-3 border-t border-gray-700/30 flex justify-between items-center text-xs">
                        <span className={textMuted}>4H Trend</span>
                        <span className={`font-bold ${signal.trend === 'UP' ? 'text-green-500' : 'text-red-500'}`}>{signal.trend}</span>
                   </div>
                </button>
            );
        })}
      </div>

      {renderComparisonTable()}
      
      {renderRankingTable()}
    </div>
  );

  const renderAnalysis = () => {
    const signal = marketState.signals[activeAssetId];
    const data = candles[activeAssetId];

    if (marketState.loading && !signal) {
       return <div className="p-10 text-center animate-pulse text-blue-400">Syncing Market Data...</div>;
    }
    
    if (!signal || !data || !data.length) {
       return (
         <div className="p-10 text-center flex flex-col items-center gap-4">
           <WifiOff className="text-red-500" size={48} />
           <div className={textMuted}>
             <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>Data Unavailable</p>
             <p className="text-sm mt-1">Unable to connect to market streams for {ASSETS.find(a => a.id === activeAssetId)?.name}.</p>
             <button onClick={updateMarket} className="mt-4 px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 transition text-white">Retry Connection</button>
           </div>
         </div>
       );
    }

    return (
      <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
         <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Layers className="text-blue-500" />
              Deep Analysis <span className={textMuted}>|</span> 4H
            </h2>
            <div className="flex gap-2 bg-gray-900/50 p-1 rounded-lg overflow-x-auto max-w-full">
              {ASSETS.map(asset => (
                 <button 
                   key={asset.id}
                   onClick={() => setActiveAssetId(asset.id)} 
                   className={`px-3 py-1.5 whitespace-nowrap rounded-md text-xs font-medium transition ${activeAssetId === asset.id ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                 >
                   {asset.name}
                 </button>
              ))}
            </div>
         </div>

         <SignalCard signal={signal} />

         <div className={`${panelClass} p-1 rounded-xl ${borderClass}`}>
            {/* Key prop ensures chart remounts when asset changes */}
            <TradingChart key={activeAssetId} data={data} signal={signal} height={450} theme={marketState.theme} />
            <div className={`p-2 flex justify-between text-xs ${textMuted} ${isDark ? 'bg-gray-900/50' : 'bg-gray-100'}`}>
               <span className="flex items-center gap-2"><div className="w-3 h-0.5 bg-yellow-500"></div> Golden Ratio (0.618)</span>
               <span className="flex items-center gap-2"><div className="w-3 h-0.5 bg-red-500 border-dotted border-b-2"></div> Stop Loss Level</span>
            </div>
         </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bgClass} pb-20`}>
      <header className={`sticky top-0 z-50 backdrop-blur-md border-b ${isDark ? 'bg-[#0b0e11]/80 border-gray-800' : 'bg-white/80 border-gray-200'}`}>
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('dashboard')}>
             <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center font-bold text-lg text-white">L</div>
             <h1 className="font-bold text-xl tracking-tight">LunaTrade <span className="text-blue-500 text-sm font-mono">4H</span></h1>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={toggleTheme}
              className={`p-2 rounded-full transition ${isDark ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-gray-100 text-gray-600'}`}
            >
              {isDark ? <Sun size={20} /> : <MoonIcon size={20} />}
            </button>
            <button 
               onClick={updateMarket} 
               className={`p-2 rounded-full transition ${marketState.loading ? 'animate-spin text-blue-500' : isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-600'}`}
            >
              <RefreshCw size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className={`flex p-1 rounded-lg mb-6 w-full max-w-sm mx-auto ${isDark ? 'bg-gray-900' : 'bg-gray-200'}`}>
          <button 
            onClick={() => setView('dashboard')}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition ${view === 'dashboard' ? (isDark ? 'bg-gray-700 text-white shadow' : 'bg-white text-gray-900 shadow') : textMuted}`}
          >
            Dashboard
          </button>
           <button 
            onClick={() => setView('analysis')}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition ${view === 'analysis' ? (isDark ? 'bg-gray-700 text-white shadow' : 'bg-white text-gray-900 shadow') : textMuted}`}
          >
            Deep Analysis
          </button>
        </div>

        {view === 'dashboard' ? renderDashboard() : renderAnalysis()}

      </main>
      
      <footer className={`text-center text-xs py-8 px-4 ${textMuted}`}>
        <p>LunaTrade 4H Analytics • Live Spot & Futures Data • Not Financial Advice</p>
      </footer>
    </div>
  );
}
