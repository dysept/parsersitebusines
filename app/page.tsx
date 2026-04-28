'use client';

import { useState } from 'react';
import SearchForm from './components/SearchForm';
import BusinessList from './components/BusinessList';
import { SearchResult } from './types';

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (params: {
    city: string;
    country: string;
    category: string;
    limit: number;
  }) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Помилка');
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Щось пішло не так');
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Пошук бізнесів для редизайну
          </h1>
          <p className="text-gray-500 text-sm max-w-xl mx-auto">
            Знайди бізнеси без сайту або з поганим сайтом. Дані з OpenStreetMap — безкоштовно.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-8">
          <SearchForm onSearch={handleSearch} loading={loading} />
        </div>

        {error && (
          <div className="max-w-2xl mx-auto mb-6 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && (
          <div className="text-center py-16">
            <div className="inline-block w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-500 text-sm">Шукаю бізнеси через OpenStreetMap...</p>
            <p className="text-gray-400 text-xs mt-1">Може зайняти 10–30 секунд</p>
          </div>
        )}

        {result && !loading && (
          <BusinessList
            businesses={result.businesses}
            city={result.city}
            total={result.total}
          />
        )}

        {!loading && !result && !error && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-400">Введи місто і натисни &quot;Знайти бізнеси&quot;</p>
          </div>
        )}
      </div>
    </main>
  );
}
