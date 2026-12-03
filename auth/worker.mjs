const SITE_ORIGIN = 'https://yoondonglee.github.io';
const AUTH_ORIGIN = 'https://yoondong-cms-auth.lydok.workers.dev';
const OWNER_ID = 165538639;
const SESSION_COOKIE = '__Host-cms_oauth';
const HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cookie = (value, age = 600) => `${SESSION_COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
function reply(message, status, extra = {}) {
  return new Response(message, { status, headers: { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8', ...extra } });
}
function callbackReply(message, status) {
  return reply(message, status, { 'Set-Cookie': cookie('', 0) });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.origin !== AUTH_ORIGIN) return reply('Unknown origin', 400);
    if (request.method !== 'GET') return reply('Method not allowed', 405, { Allow: 'GET' });
    if (!['/auth', '/callback'].includes(url.pathname)) return reply('Not found', 404);
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return reply('OAuth is not configured', 503);

    if (url.pathname === '/auth') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== SITE_ORIGIN && origin !== AUTH_ORIGIN) return reply('Origin not allowed', 403);
      const state = crypto.randomUUID();
      const verifier = encode(crypto.getRandomValues(new Uint8Array(32)));
      const challenge = encode(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
      const destination = new URL('https://github.com/login/oauth/authorize');
      destination.search = new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        redirect_uri: `${AUTH_ORIGIN}/callback`,
        scope: 'public_repo', state,
        code_challenge: challenge, code_challenge_method: 'S256',
        login: 'YoondongLEE', allow_signup: 'false',
      }).toString();
      return new Response(null, { status: 302, headers: {
        ...HEADERS, Location: destination.href, 'Set-Cookie': cookie(`${state}.${verifier}`),
      }});
    }

    const sessions = (request.headers.get('Cookie') || '').split(';')
      .map(part => part.trim()).filter(part => part.startsWith(`${SESSION_COOKIE}=`));
    const session = sessions.length === 1 ? sessions[0].slice(SESSION_COOKIE.length + 1) : '';
    const match = /^([a-f0-9-]{36})\.([A-Za-z0-9_-]{43})$/.exec(session);
    const states = url.searchParams.getAll('state');
    const codes = url.searchParams.getAll('code');
    if (!match || states.length !== 1 || states[0] !== match[1]) return callbackReply('Invalid OAuth state. Start sign-in again.', 400);
    if (url.searchParams.has('error')) return callbackReply('Authorization was declined. Start sign-in again.', 400);
    if (codes.length !== 1 || !codes[0] || codes[0].length > 512) return callbackReply('Invalid authorization code', 400);
    if (url.searchParams.has('iss') && url.searchParams.get('iss') !== 'https://github.com/login/oauth') return callbackReply('Invalid issuer', 400);

    try {
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
          code: codes[0], code_verifier: match[2], redirect_uri: `${AUTH_ORIGIN}/callback` }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.access_token !== 'string') throw new Error('Exchange failed');
      // Do not deliver a token carrying previously granted, broader OAuth scopes.
      const scopes = String(data.scope || '').split(/[ ,]+/).filter(Boolean);
      if (!scopes.includes('public_repo') || scopes.some(scope => scope !== 'public_repo')) return callbackReply('Unexpected OAuth permissions. Review this app in GitHub settings.', 403);
      const userResponse = await fetch('https://api.github.com/user', {
        signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${data.access_token}`, 'User-Agent': 'Yoondong-dev-CMS', Accept: 'application/vnd.github+json' },
      });
      const user = await userResponse.json();
      if (!userResponse.ok || user.id !== OWNER_ID) return callbackReply('Only the site owner can sign in', 403);
      const message = JSON.stringify(`authorization:github:success:${JSON.stringify({ token: data.access_token, provider: 'github' })}`)
        .replace(/</g, '\\u003c');
      const nonce = crypto.randomUUID();
      const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>로그인 완료</title><p>로그인이 완료되면 이 창은 자동으로 닫힙니다.</p><script nonce="${nonce}">history.replaceState(null,'','/callback');const target=${JSON.stringify(SITE_ORIGIN)};function receive(event){if(event.origin!==target||event.source!==window.opener||event.data!=='authorizing:github')return;window.opener.postMessage(${message},target);window.removeEventListener('message',receive);window.close()}window.addEventListener('message',receive);window.opener?.postMessage('authorizing:github',target);</script></html>`;
      return new Response(html, { headers: {
        ...HEADERS, 'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
        'Set-Cookie': cookie('', 0),
      }});
    } catch {
      // Do not log request URLs, codes, secrets, tokens, or upstream responses.
      return callbackReply('Authentication failed. Please start sign-in again.', 502);
    }
  },
};
