import { WebsiteAnalysis } from '../types';

const TIMEOUT_MS = 8000;

async function checkWebsiteReachable(url: string): Promise<{ reachable: boolean; isHttps: boolean; finalUrl: string }> {
  const isHttps = url.startsWith('https://');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(timer);
    return { reachable: res.ok || res.status < 500, isHttps, finalUrl: res.url || url };
  } catch {
    try {
      const controller2 = new AbortController();
      const timer2 = setTimeout(() => controller2.abort(), TIMEOUT_MS);
      const res = await fetch(url, {
        method: 'GET',
        signal: controller2.signal,
        redirect: 'follow',
      });
      clearTimeout(timer2);
      return { reachable: true, isHttps, finalUrl: res.url || url };
    } catch {
      return { reachable: false, isHttps, finalUrl: url };
    }
  }
}

async function checkMobileFriendly(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1',
      },
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(timer);
    const html = await res.text();
    return (
      html.includes('viewport') &&
      (html.includes('width=device-width') || html.includes('initial-scale'))
    );
  } catch {
    return false;
  }
}

async function getPageSpeedScore(url: string): Promise<number | null> {
  try {
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile&category=performance`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(apiUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const score = data?.lighthouseResult?.categories?.performance?.score;
    return score != null ? Math.round(score * 100) : null;
  } catch {
    return null;
  }
}

export async function analyzeWebsite(website: string | undefined): Promise<WebsiteAnalysis> {
  if (!website) {
    return {
      hasWebsite: false,
      isHttps: false,
      isReachable: false,
      isMobileFriendly: false,
      pageSpeedScore: null,
      issues: ['Сайту немає'],
      recommendations: [
        'Розробка сайту з нуля',
        'Встановлення SSL сертифікату',
        'SEO оптимізація',
        'Мобільна адаптація',
        'Підключення Google Analytics',
      ],
      score: 0,
      status: 'no_website',
    };
  }

  const { reachable, isHttps } = await checkWebsiteReachable(website);

  if (!reachable) {
    return {
      hasWebsite: true,
      isHttps,
      isReachable: false,
      isMobileFriendly: false,
      pageSpeedScore: null,
      issues: ['Сайт не відкривається або недоступний'],
      recommendations: [
        'Відновлення або редизайн сайту',
        isHttps ? null : 'Встановлення SSL сертифікату (HTTPS)',
        'Оптимізація швидкості',
        'Мобільна адаптація',
        'SEO оптимізація',
      ].filter(Boolean) as string[],
      score: 5,
      status: 'bad',
    };
  }

  const [isMobileFriendly, pageSpeedScore] = await Promise.all([
    checkMobileFriendly(website),
    getPageSpeedScore(website),
  ]);

  let score = 30;
  const issues: string[] = [];
  const recommendations: string[] = [];

  if (isHttps) {
    score += 20;
  } else {
    issues.push('Відсутній HTTPS (SSL сертифікат)');
    recommendations.push('Встановити SSL сертифікат для безпеки');
  }

  if (isMobileFriendly) {
    score += 20;
  } else {
    issues.push('Сайт не адаптований під мобільні пристрої');
    recommendations.push('Зробити адаптивний (responsive) дизайн');
  }

  if (pageSpeedScore !== null) {
    if (pageSpeedScore >= 80) {
      score += 30;
    } else if (pageSpeedScore >= 50) {
      score += 15;
      issues.push(`Низька швидкість завантаження (${pageSpeedScore}/100)`);
      recommendations.push('Оптимізувати зображення та код для швидкості');
    } else {
      issues.push(`Дуже низька швидкість (${pageSpeedScore}/100) — користувачі йдуть`);
      recommendations.push('Повна оптимізація продуктивності або редизайн');
    }
  }

  if (recommendations.length === 0) {
    recommendations.push('Регулярне оновлення контенту');
    recommendations.push('Підключення CRM для збору заявок');
  }

  const status: WebsiteAnalysis['status'] =
    score >= 80 ? 'good' : score >= 50 ? 'ok' : 'bad';

  return {
    hasWebsite: true,
    isHttps,
    isReachable: true,
    isMobileFriendly,
    pageSpeedScore,
    issues,
    recommendations,
    score,
    status,
  };
}
