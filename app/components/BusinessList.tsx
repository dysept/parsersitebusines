'use client';

import { useState, useMemo } from 'react';
import { Business } from '../types';
import BusinessCard from './BusinessCard';

interface Props {
  businesses: Business[];
  city: string;
  total: number;
}

type WebFilter = 'all' | 'no_website' | 'bad' | 'ok' | 'good';
type ActivityFilter = 'all' | 'not_closed' | 'active' | 'unknown' | 'likely_closed';

export default function BusinessList({ businesses, city, total }: Props) {
  const [webFilter, setWebFilter] = useState<WebFilter>('all');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('not_closed');
  const [search, setSearch] = useState('');
  const [analyzingAll, setAnalyzingAll] = useState(false);
  const [analyzed, setAnalyzed] = useState<Map<string, Business['websiteAnalysis']>>(new Map());

  const filtered = useMemo(() => {
    let list = businesses;

    // Activity filter
    if (activityFilter === 'not_closed') {
      list = list.filter((b) => b.activityStatus !== 'likely_closed');
    } else if (activityFilter !== 'all') {
      list = list.filter((b) => b.activityStatus === activityFilter);
    }

    // Web status filter
    if (webFilter !== 'all') {
      list = list.filter((b) => {
        const a = analyzed.get(b.id) || b.websiteAnalysis;
        if (!a) return false;
        return a.status === webFilter;
      });
    }

    // Text search
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.categoryUk.toLowerCase().includes(q) ||
          b.address?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [businesses, search, webFilter, activityFilter, analyzed]);

  const stats = useMemo(() => ({
    active: businesses.filter((b) => b.activityStatus === 'active').length,
    unknown: businesses.filter((b) => b.activityStatus === 'unknown').length,
    likelyClosed: businesses.filter((b) => b.activityStatus === 'likely_closed').length,
  }), [businesses]);

  const exportCSV = () => {
    const headers = ['Назва', 'Категорія', 'Адреса', 'Телефон', 'Email', 'Сайт', 'Графік роботи', 'Статус бізнесу', 'Оцінка сайту', 'Статус сайту', 'Рекомендації'];
    const rows = filtered.map((b) => {
      const a = analyzed.get(b.id) || b.websiteAnalysis;
      const activityLabel = { active: 'Активний', likely_closed: 'Можливо закрито', unknown: 'Невідомо' }[b.activityStatus];
      return [
        b.name,
        b.categoryUk,
        b.address || '',
        b.phone || '',
        b.email || '',
        b.website || '',
        b.openingHours || '',
        activityLabel,
        a?.score ?? '',
        a ? { no_website: 'Немає сайту', bad: 'Поганий сайт', ok: 'Є що покращити', good: 'Хороший сайт' }[a.status] : '',
        a?.recommendations?.join('; ') || '',
      ];
    });

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `businesses-${city}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const analyzeAll = async () => {
    setAnalyzingAll(true);
    const batch = filtered.slice(0, 30);
    for (const business of batch) {
      if (analyzed.has(business.id) || business.websiteAnalysis) continue;
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ website: business.website }),
        });
        const data = await res.json();
        setAnalyzed((prev) => new Map(prev).set(business.id, data));
      } catch {}
      await new Promise((r) => setTimeout(r, 300));
    }
    setAnalyzingAll(false);
  };

  const enrichedBusinesses = useMemo(
    () => filtered.map((b) => ({ ...b, websiteAnalysis: analyzed.get(b.id) || b.websiteAnalysis })),
    [filtered, analyzed]
  );

  const ACTIVITY_FILTERS: { value: ActivityFilter; label: string; color: string }[] = [
    { value: 'not_closed', label: `Відкриті + Невідомо (${stats.active + stats.unknown})`, color: 'bg-blue-100 text-blue-700' },
    { value: 'all', label: `Всі (${businesses.length})`, color: 'bg-gray-100 text-gray-700' },
    { value: 'active', label: `З контактами (${stats.active})`, color: 'bg-green-100 text-green-700' },
    { value: 'unknown', label: `Без контактів (${stats.unknown})`, color: 'bg-gray-100 text-gray-600' },
    { value: 'likely_closed', label: `Можливо закриті (${stats.likelyClosed})`, color: 'bg-red-100 text-red-600' },
  ];

  const WEB_FILTERS: { value: WebFilter; label: string; color: string }[] = [
    { value: 'all', label: 'Будь-який сайт', color: 'bg-gray-100 text-gray-700' },
    { value: 'no_website', label: 'Без сайту', color: 'bg-red-100 text-red-700' },
    { value: 'bad', label: 'Поганий сайт', color: 'bg-orange-100 text-orange-700' },
    { value: 'ok', label: 'Є що покращити', color: 'bg-yellow-100 text-yellow-700' },
    { value: 'good', label: 'Хороший', color: 'bg-green-100 text-green-700' },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">
              Результати для <span className="text-blue-600">{city}</span>
            </h2>
            <p className="text-sm text-gray-500">
              Знайдено {total} · Активних: {stats.active} · Невідомо: {stats.unknown} · Можливо закрито: {stats.likelyClosed}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={analyzeAll}
              disabled={analyzingAll}
              className="text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              {analyzingAll ? 'Аналізую...' : 'Аналізувати перші 30'}
            </button>
            <button
              onClick={exportCSV}
              className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Експорт CSV
            </button>
          </div>
        </div>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Пошук за назвою, категорією, адресою..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {/* Activity filters */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Статус бізнесу</p>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setActivityFilter(f.value)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all border border-transparent ${f.color} ${
                  activityFilter === f.value ? 'ring-2 ring-offset-1 ring-blue-400' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Web filters */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Стан сайту (після аналізу)</p>
          <div className="flex flex-wrap gap-2">
            {WEB_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setWebFilter(f.value)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all border border-transparent ${f.color} ${
                  webFilter === f.value ? 'ring-2 ring-offset-1 ring-blue-400' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards */}
      {enrichedBusinesses.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg">Нічого не знайдено</p>
          <p className="text-sm mt-1">Спробуйте інші фільтри</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400">Показано {enrichedBusinesses.length} результатів</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {enrichedBusinesses.map((b) => (
              <BusinessCard key={b.id} business={b} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
