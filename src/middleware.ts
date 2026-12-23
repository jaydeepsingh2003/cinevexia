import { NextRequest, NextResponse } from 'next/server';

const BLOCKED_METHODS = new Set(['TRACE', 'TRACK', 'DEBUG']);

const BLOCKED_PATH_PATTERN =
  /(?:^|\/)(?:\.env(?:\.[^/]*)?|\.git(?:\/|$)|wp-admin(?:\/|$)|wp-login\.php$|xmlrpc\.php$|phpmyadmin(?:\/|$)|server-status$|actuator(?:\/|$))|\.(?:php|asp|aspx|jsp|cgi|bak|sql|sqlite|ini|log)$/i;

const BLOCKED_USER_AGENTS =
  /(?:scrapy|httrack|webcopier|teleport|offline\s+explorer|python-requests|python-urllib|aiohttp|httpx|go-http-client|libwww-perl|curl\/\d|wget\/\d|sqlmap|nikto|masscan|zgrab|nmap|nuclei|dirbuster|gobuster|wpscan|bytespider|ccbot|claudebot|gptbot|dataforseobot|ahrefsbot|semrushbot|dotbot|mj12bot|petalbot|blexbot)/i;

const BLOCKED_API_FETCH_SITES = new Set(['cross-site']);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (BLOCKED_METHODS.has(request.method.toUpperCase())) {
    return new NextResponse('Method Not Allowed', { status: 405 });
  }

  if (BLOCKED_PATH_PATTERN.test(pathname)) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const userAgent = request.headers.get('user-agent') ?? '';
  if (BLOCKED_USER_AGENTS.test(userAgent)) {
    return new NextResponse('Forbidden', {
      status: 403,
      headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    });
  }

  if (pathname.startsWith('/api/')) {
    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite && BLOCKED_API_FETCH_SITES.has(fetchSite)) {
      return NextResponse.json(
        { error: 'Cross-site API requests are not allowed.' },
        {
          status: 403,
          headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
        },
      );
    }

    const response = NextResponse.next();
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2)$).*)'],
};
