import React, { useEffect, useRef } from 'react';
import { Candle, Signal, Theme } from '../types';

declare const LightweightCharts: any;

interface Props {
  data: Candle[];
  signal: Signal | null;
  height?: number;
  theme: Theme;
}

export const TradingChart: React.FC<Props> = ({ data, signal, height = 400, theme }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // cleanup previous chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const isDark = theme === 'dark';
    const backgroundColor = isDark ? '#0b0e11' : '#ffffff';
    const textColor = isDark ? '#94a3b8' : '#475569';
    const gridColor = isDark ? '#1e293b' : '#e2e8f0';
    const borderColor = isDark ? '#334155' : '#cbd5e1';

    // Determine precision based on asset price
    const lastPrice = data.length > 0 ? data[data.length - 1].close : 1000;
    const precision = lastPrice < 1 ? 5 : 2;

    const chart = LightweightCharts.createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: backgroundColor },
        textColor: textColor,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      timeScale: {
        timeVisible: true,
        borderColor: borderColor,
      },
      rightPriceScale: {
        borderColor: borderColor,
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
      priceFormat: {
        type: 'price',
        precision: precision,
        minMove: 1 / Math.pow(10, precision),
      },
    });

    candleSeries.setData(data);

    if (signal) {
      const { fibLevels } = signal;
      
      const goldenLine = chart.addLineSeries({
        color: '#eab308',
        lineWidth: 2,
        lineStyle: 0,
        title: 'Fib 0.618 (Golden)',
        priceFormat: { precision: precision, minMove: 1 / Math.pow(10, precision) }
      });
      goldenLine.setData(data.map(d => ({ time: d.time, value: fibLevels.six_one_eight })));

      const midLine = chart.addLineSeries({
        color: '#3b82f6',
        lineWidth: 1,
        lineStyle: 2,
        title: 'Fib 0.5',
        priceFormat: { precision: precision, minMove: 1 / Math.pow(10, precision) }
      });
      midLine.setData(data.map(d => ({ time: d.time, value: fibLevels.five })));

      const slLine = chart.addLineSeries({
        color: '#ef4444',
        lineWidth: 2,
        lineStyle: 1,
        title: 'STOP LOSS',
        priceFormat: { precision: precision, minMove: 1 / Math.pow(10, precision) }
      });
      slLine.setData(data.map(d => ({ time: d.time, value: signal.stopLoss })));

      chart.timeScale().fitContent();
    }

    chartRef.current = chart;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [data, signal, height, theme]);

  return (
    <div ref={chartContainerRef} className={`w-full relative rounded-lg overflow-hidden border shadow-2xl ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`} />
  );
};