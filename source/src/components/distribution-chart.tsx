'use client';

import { useEffect, useMemo, useState } from 'react';
import { completionDistribution, formatNumber, mean } from '@/lib/probability';

export function DistributionChart({ days, lambdas }: { days: number[]; lambdas: number[] }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    setGrown(false);
    const id = window.requestAnimationFrame(() => setGrown(true));
    return () => window.cancelAnimationFrame(id);
  }, [days]);
  const chart = useMemo(() => {
    if (!days.length) return null;
    const sorted = [...days].sort((a, b) => a - b);
    const percentile = sorted[Math.floor(sorted.length * 0.95)];
    const maxDay = Math.max(12, percentile);
    const binCount = 24;
    const binSize = Math.max(1, Math.ceil(maxDay / binCount));
    const bins = Array.from({ length: Math.ceil(maxDay / binSize) }, () => 0);
    days.forEach((day) => { if (day <= maxDay) bins[Math.min(bins.length - 1, Math.floor((day - 1) / binSize))] += 1; });
    const observed = bins.map((count) => count / days.length / binSize);
    const distribution = completionDistribution(lambdas, bins.length * binSize);
    const theory = bins.map((_, index) => {
      let mass = 0;
      for (let day = index * binSize + 1; day <= (index + 1) * binSize; day += 1) mass += distribution[day] ?? 0;
      return mass / binSize;
    });
    const maxY = Math.max(...observed, ...theory, 0.001);
    const points = theory.map((value, index) => `${(index + 0.5) * (720 / theory.length)},${180 - (value / maxY) * 160}`).join(' ');
    return { bins, observed, theory, maxY, points, binSize, average: mean(days), outliers: days.filter((day) => day > maxDay).length };
  }, [days, lambdas]);
  if (!chart) return <div className="chart-empty"><span>1000</span><p>运行批量模拟后，这里会出现首达时间直方图，<br />并叠加由子集动态规划算出的理论曲线。</p></div>;
  return <div className="distribution-chart"><div className="chart-legend"><span><i className="legend-bars" />模拟频率</span><span><i className="legend-line" />理论首达概率</span><small>每箱 {chart.binSize} 天 · 均值 {formatNumber(chart.average, 2)} 天</small></div><div className="chart-canvas"><div className="chart-y-label">概率密度</div><div className="histogram-bars">{chart.observed.map((value, index) => <div className="histogram-bin" key={index}><i style={{ height: grown ? `${(value / chart.maxY) * 100}%` : '0%' }} /><span>{index * chart.binSize + 1}</span></div>)}</div><svg viewBox="0 0 720 190" preserveAspectRatio="none"><polyline points={chart.points} fill="none" stroke="#ffd66b" strokeWidth="4" vectorEffect="non-scaling-stroke" /></svg></div><div className="chart-x-label">首次集齐所需天数 →{chart.outliers > 0 ? `（最右 ${chart.outliers} 个长尾样本未画出，但计入均值）` : ''}</div></div>;
}
