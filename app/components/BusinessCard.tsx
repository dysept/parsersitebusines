'use client';

import { useState } from 'react';
import { Business, WebsiteAnalysis } from '../types';

interface Props {
  business: Business;
}

const WEBSITE_STATUS_CONFIG = {
  no_website: {
    label: 'Немає сайту',
    color: 'bg-red-100 text-red-700 border-red-200',
    dot: 'bg-red-500',
  },
  bad: {
    label: 'Поганий сайт',
    color: 'bg-orange-100 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
  },
  ok: {
    label: 'Є що покращити',
    color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    dot: 'bg-yellow-500',
  },
  good: {
    label: 'Хороший сайт',
    color: 'bg-green-100 text-green-700 border-green-200',
    dot: 'bg-green-500',
  },
};

const ACTIVITY_CONFIG = {
  active: { label: 'Працює', color: 'text-green-600', dot: 'bg-green-500' },
  likely_closed: { label: 'Можливо закрито', color: 'text-red-500', dot: 'bg-red-400' },
  unknown: { label: 'Невідомо', color: 'text-gray-400', dot: 'bg-gray-300' },
};

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-bold text-gray-600 w-8 text-right">{score}</span>
    </div>
  );
}

function AnalysisBlock({ analysis }: { analysis: WebsiteAnalysis }) {
  return (
    <div className="mt-3 pt-3 border-t border-gray-100 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Оцінка сайту</span>
        <ScoreBar score={analysis.score} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {analysis.hasWebsite && (
          <span className={`text-xs px-2 py-0.5 rounded-full border ${analysis.isHttps ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            {analysis.isHttps ? '✓ HTTPS' : '✗ HTTP'}
          </span>
        )}
        {analysis.hasWebsite && (
          <span className={`text-xs px-2 py-0.5 rounded-full border ${analysis.isReachable ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            {analysis.isReachable ? '✓ Доступний' : '✗ Недоступний'}
          </span>
        )}
        {analysis.hasWebsite && (
          <span className={`text-xs px-2 py-0.5 rounded-full border ${analysis.isMobileFriendly ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            {analysis.isMobileFriendly ? '✓ Мобільний' : '✗ Не мобільний'}
          </span>
        )}
        {analysis.pageSpeedScore !== null && (
          <span className={`text-xs px-2 py-0.5 rounded-full border ${analysis.pageSpeedScore >= 50 ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
            Швидкість: {analysis.pageSpeedScore}/100
          </span>
        )}
      </div>

      {analysis.issues.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1">Проблеми:</p>
          <ul className="space-y-0.5">
            {analysis.issues.map((issue, i) => (
              <li key={i} className="text-xs text-red-600 flex gap-1">
                <span>•</span>{issue}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.recommendations.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1">Що можна зробити:</p>
          <ul className="space-y-0.5">
            {analysis.recommendations.map((rec, i) => (
              <li key={i} className="text-xs text-blue-600 flex gap-1">
                <span>→</span>{rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function BusinessCard({ business }: Props) {
  const [analysis, setAnalysis] = useState<WebsiteAnalysis | null>(business.websiteAnalysis || null);
  const [analyzing, setAnalyzing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const analyze = async () => {
    if (analysis) {
      setExpanded(!expanded);
      return;
    }
    setAnalyzing(true);
    setExpanded(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ website: business.website }),
      });
      const data = await res.json();
      setAnalysis(data);
    } catch {
      setAnalysis(null);
    }
    setAnalyzing(false);
  };

  const wsCfg = analysis ? WEBSITE_STATUS_CONFIG[analysis.status] : null;
  const actCfg = ACTIVITY_CONFIG[business.activityStatus];

  const isClosed = business.activityStatus === 'likely_closed';

  return (
    <div className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-shadow p-4 ${isClosed ? 'border-red-200 opacity-75' : 'border-gray-200'}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className={`font-semibold text-sm leading-tight truncate ${isClosed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
            {business.name}
          </h3>
          <span className="inline-block mt-1 text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">
            {business.categoryUk}
          </span>
        </div>
        {wsCfg && (
          <span className={`text-xs px-2 py-1 rounded-full border shrink-0 flex items-center gap-1 ${wsCfg.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${wsCfg.dot}`} />
            {wsCfg.label}
          </span>
        )}
      </div>

      {/* Activity status */}
      <div className="mt-2 flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full shrink-0 ${actCfg.dot}`} />
        <span className={`text-xs ${actCfg.color}`}>{actCfg.label}</span>
        {business.closedReason && (
          <span className="text-xs text-gray-400">({business.closedReason})</span>
        )}
      </div>

      {/* Details */}
      <div className="mt-2 space-y-1">
        {business.address && (
          <p className="text-xs text-gray-500 flex gap-1.5 items-start">
            <span className="shrink-0">📍</span>
            <span className="truncate">{business.address}</span>
          </p>
        )}
        {business.phone && (
          <p className="text-xs text-gray-600 flex gap-1.5">
            <span>📞</span>
            <a href={`tel:${business.phone}`} className="hover:text-blue-600 truncate">
              {business.phone}
            </a>
          </p>
        )}
        {business.email && (
          <p className="text-xs text-gray-600 flex gap-1.5">
            <span>✉️</span>
            <a href={`mailto:${business.email}`} className="hover:text-blue-600 truncate">
              {business.email}
            </a>
          </p>
        )}
        {business.website ? (
          <p className="text-xs flex gap-1.5">
            <span>🌐</span>
            <a
              href={business.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline truncate"
            >
              {business.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          </p>
        ) : (
          <p className="text-xs text-red-500 flex gap-1.5">
            <span>🌐</span>
            <span>Сайту немає</span>
          </p>
        )}
        {business.openingHours && (
          <p className="text-xs text-gray-500 flex gap-1.5 items-start">
            <span className="shrink-0">🕐</span>
            <span className="truncate">{business.openingHours}</span>
          </p>
        )}
      </div>

      {!isClosed && (
        <button
          onClick={analyze}
          className="mt-3 w-full text-xs text-blue-600 hover:text-blue-800 border border-blue-200 hover:border-blue-400 rounded-lg py-1.5 transition-colors font-medium"
        >
          {analyzing
            ? 'Аналізую...'
            : analysis
            ? expanded
              ? 'Сховати аналіз'
              : 'Показати аналіз'
            : 'Аналізувати сайт'}
        </button>
      )}

      {expanded && !isClosed && (
        analyzing ? (
          <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400 text-center py-2">
            Перевіряю сайт...
          </div>
        ) : analysis ? (
          <AnalysisBlock analysis={analysis} />
        ) : null
      )}
    </div>
  );
}
