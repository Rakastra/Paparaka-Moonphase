import React from 'react';
import { Signal } from '../types';
import { Target, ShieldAlert, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';

interface Props {
  signal: Signal;
}

export const SignalCard: React.FC<Props> = ({ signal }) => {
  const isBullish = signal.trend === 'UP';
  const colorClass = isBullish ? 'text-green-500' : 'text-red-500';
  const bgClass = isBullish ? 'bg-green-500/10' : 'bg-red-500/10';
  const borderClass = isBullish ? 'border-green-500/20' : 'border-red-500/20';

  // Determine decimals based on price size
  const decimals = signal.price < 1 ? 5 : 2;

  const formatPrice = (p: number) => p.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  return (
    <div className={`glass-panel rounded-xl p-6 border ${borderClass} relative overflow-hidden`}>
      {/* Background Pulse */}
      <div className={`absolute -right-10 -top-10 w-40 h-40 ${bgClass} rounded-full blur-3xl opacity-20`}></div>

      <div className="flex justify-between items-start mb-6 relative z-10">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tighter">{signal.symbol}</h2>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-3xl font-bold ${colorClass}`}>
              {formatPrice(signal.price)}
            </span>
          </div>
        </div>
        <div className={`flex flex-col items-end`}>
          <div className={`flex items-center gap-1 px-3 py-1 rounded-full font-bold text-sm ${bgClass} ${colorClass}`}>
            {isBullish ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {signal.trend} TREND
          </div>
          <span className="text-xs text-gray-500 mt-1 font-mono">Str: {signal.trendStrength}%</span>
        </div>
      </div>

      {/* STRATEGY BOX */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-sm relative z-10">
        
        {/* ENTRY */}
        <div className="bg-slate-900/80 p-4 rounded-lg border border-gray-700">
          <div className="flex items-center gap-2 text-blue-400 mb-2">
            <Target size={16} />
            <span className="font-bold tracking-wider">ENTRY ZONE</span>
          </div>
          <div className="text-lg text-blue-100">
            {formatPrice(signal.entryZone[1])}
            <br />
            <span className="text-gray-500 text-xs">to</span> {formatPrice(signal.entryZone[0])}
          </div>
          <div className="mt-2 text-xs text-yellow-500">
             Fib 0.618 - 0.500
          </div>
        </div>

        {/* STOP LOSS */}
        <div className="bg-slate-900/80 p-4 rounded-lg border border-red-900/30">
          <div className="flex items-center gap-2 text-red-400 mb-2">
            <ShieldAlert size={16} />
            <span className="font-bold tracking-wider">STOP LOSS</span>
          </div>
          <div className="text-lg text-red-100">
            {formatPrice(signal.stopLoss)}
          </div>
          <div className="mt-2 text-xs text-red-400/70">
             Invalidation Level
          </div>
        </div>

        {/* TAKE PROFIT */}
        <div className="bg-slate-900/80 p-4 rounded-lg border border-green-900/30">
          <div className="flex items-center gap-2 text-green-400 mb-2">
            <ArrowRight size={16} />
            <span className="font-bold tracking-wider">TAKE PROFIT</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">TP1</span>
              <span className="text-green-100">{formatPrice(signal.takeProfit[0])}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">TP2</span>
              <span className="text-green-100 font-bold">{formatPrice(signal.takeProfit[1])}</span>
            </div>
             <div className="flex justify-between">
              <span className="text-gray-500">TP3</span>
              <span className="text-green-100 opacity-70">{formatPrice(signal.takeProfit[2])}</span>
            </div>
          </div>
        </div>

      </div>

      {/* METRICS ROW */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs relative z-10">
         <div className="bg-gray-800/50 p-2 rounded text-center">
            <span className="block text-gray-500 mb-1">Vol Strength</span>
            <span className={signal.volumeAnalysis === 'Climax' ? 'text-purple-400 font-bold' : 'text-gray-300'}>
              {signal.volumeAnalysis}
            </span>
         </div>
         <div className="bg-gray-800/50 p-2 rounded text-center">
            <span className="block text-gray-500 mb-1">Momentum</span>
            <span className={signal.momentum === 'Strong' ? 'text-blue-400 font-bold' : 'text-gray-300'}>
              {signal.momentum}
            </span>
         </div>
         <div className="bg-gray-800/50 p-2 rounded text-center">
            <span className="block text-gray-500 mb-1">Timeframe</span>
            <span className="text-gray-200 font-bold">4 Hours</span>
         </div>
          <div className="bg-gray-800/50 p-2 rounded text-center">
            <span className="block text-gray-500 mb-1">Market Type</span>
            <span className="text-gray-200 font-bold">
               {signal.symbol.includes('BTC') && signal.symbol.length < 5 ? 'CME Proxy' : 'Spot/Fut'}
            </span>
         </div>
      </div>
    </div>
  );
};