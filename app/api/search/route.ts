import { NextRequest, NextResponse } from 'next/server';
import { searchBusinesses } from '../../lib/overpass';

export async function POST(req: NextRequest) {
  try {
    const { city, country, category, limit } = await req.json();

    if (!city?.trim()) {
      return NextResponse.json({ error: 'Вкажіть місто' }, { status: 400 });
    }

    const businesses = await searchBusinesses(
      city.trim(),
      country || '',
      category || '',
      Math.min(limit || 200, 2000)
    );

    return NextResponse.json({
      businesses,
      total: businesses.length,
      city,
      country,
    });
  } catch (err) {
    console.error('Search error:', err);
    return NextResponse.json(
      { error: 'Помилка при пошуку. Спробуйте ще раз.' },
      { status: 500 }
    );
  }
}
