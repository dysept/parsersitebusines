import { NextRequest, NextResponse } from 'next/server';
import { analyzeWebsite } from '../../lib/analyzer';

export async function POST(req: NextRequest) {
  try {
    const { website } = await req.json();
    const analysis = await analyzeWebsite(website);
    return NextResponse.json(analysis);
  } catch (err) {
    console.error('Analyze error:', err);
    return NextResponse.json(
      { error: 'Помилка аналізу' },
      { status: 500 }
    );
  }
}
