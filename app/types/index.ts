export interface Business {
  id: string;
  name: string;
  category: string;
  categoryUk: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  openingHours?: string;
  lat: number;
  lon: number;
  tags: Record<string, string>;
  activityStatus: 'active' | 'likely_closed' | 'unknown';
  closedReason?: string;
  websiteAnalysis?: WebsiteAnalysis;
}

export interface WebsiteAnalysis {
  hasWebsite: boolean;
  isHttps: boolean;
  isReachable: boolean;
  isMobileFriendly: boolean;
  pageSpeedScore: number | null;
  issues: string[];
  recommendations: string[];
  score: number;
  status: 'no_website' | 'bad' | 'ok' | 'good';
}

export interface SearchParams {
  city: string;
  country: string;
  category?: string;
  limit?: number;
}

export interface SearchResult {
  businesses: Business[];
  total: number;
  city: string;
  country: string;
}
