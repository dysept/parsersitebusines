'use client';

import { useState } from 'react';
import { FILTER_CATEGORIES, POPULAR_COUNTRIES } from '../lib/categories';

interface Props {
  onSearch: (params: { city: string; country: string; category: string; limit: number }) => void;
  loading: boolean;
}

export default function SearchForm({ onSearch, loading }: Props) {
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('UA');
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState(200);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim()) return;
    onSearch({ city: city.trim(), country, category, limit });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Місто *
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Наприклад: Київ, Харків, Львів..."
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Країна
          </label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">Будь-яка країна</option>
            {POPULAR_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Категорія бізнесу
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {FILTER_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Кількість результатів
          </label>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value={100}>100 бізнесів</option>
            <option value={200}>200 бізнесів</option>
            <option value={500}>500 бізнесів</option>
            <option value={1000}>1000 бізнесів</option>
            <option value={2000}>2000 бізнесів (повільно)</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading || !city.trim()}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg transition-colors text-sm"
      >
        {loading ? 'Пошук...' : 'Знайти бізнеси'}
      </button>
    </form>
  );
}
