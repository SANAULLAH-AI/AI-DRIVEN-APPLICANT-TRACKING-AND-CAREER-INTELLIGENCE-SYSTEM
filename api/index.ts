import app, { ensureServerReady } from '../server';

export default async function handler(req: any, res: any) {
  // Normalize Vercel rewrite target (/api/index?__vercel_path=...) back to /api/...
  if (typeof req.url === 'string' && req.url.startsWith('/api/index')) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      const subpath = parsed.searchParams.get('__vercel_path');
      if (subpath !== null) {
        parsed.searchParams.delete('__vercel_path');
        const qs = parsed.searchParams.toString();
        const cleanSubpath = subpath.replace(/^\/+/, '');
        req.url = `/api/${cleanSubpath}${qs ? `?${qs}` : ''}`;
      }
    } catch {
      // Keep original req.url if URL parsing fails
    }
  }

  await ensureServerReady();
  return app(req, res);
}
