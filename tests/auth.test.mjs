import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../auth/worker.mjs';
const host = 'https://yoondong-cms-auth.lydok.workers.dev';
const env = { GITHUB_CLIENT_ID: 'test-client', GITHUB_CLIENT_SECRET: 'test-secret' };
async function start() {
  const response = await worker.fetch(new Request(`${host}/auth?scope=repo&site_id=attacker.example`), env);
  const target = new URL(response.headers.get('Location'));
  return { response, target, cookie: response.headers.get('Set-Cookie').split(';')[0] };
}
test('authorization fixes scope and callback; uses host-only HttpOnly cookie and PKCE', async () => {
  const { response, target, cookie } = await start();
  assert.equal(response.status, 302);
  assert.equal(target.searchParams.get('scope'), 'public_repo');
  assert.equal(target.searchParams.get('redirect_uri'), `${host}/callback`);
  assert.equal(target.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(target.searchParams.get('code_challenge').length, 43);
  assert.match(cookie, /^__Host-cms_oauth=/);
  assert.match(response.headers.get('Set-Cookie'), /HttpOnly; Secure; SameSite=Lax; Path=\//);
});
test('rejects invalid origins, methods and missing credentials', async () => {
  assert.equal((await worker.fetch(new Request('https://evil.example/auth'), env)).status, 400);
  assert.equal((await worker.fetch(new Request(`${host}/auth`, { method: 'POST' }), env)).status, 405);
  assert.equal((await worker.fetch(new Request(`${host}/auth`, { headers: { Origin: 'https://evil.example' } }), env)).status, 403);
  assert.equal((await worker.fetch(new Request(`${host}/auth`), {})).status, 503);
});
test('rejects missing, mismatched and duplicated OAuth state without network access', async () => {
  const { cookie, target } = await start();
  const state = target.searchParams.get('state');
  for (const suffix of ['?code=x', '?code=x&state=wrong', `?code=x&state=${state}&state=${state}`]) {
    const response = await worker.fetch(new Request(`${host}/callback${suffix}`, { headers: { Cookie: cookie } }), env);
    assert.equal(response.status, 400);
    assert.match(response.headers.get('Set-Cookie'), /Max-Age=0/);
  }
});
test('only verified owner receives narrowly scoped token; exchange includes PKCE', async () => {
  const original = globalThis.fetch;
  try {
    for (const [id, scope, status] of [[165538639, 'public_repo', 200], [1, 'public_repo', 403], [165538639, 'repo,public_repo', 403]]) {
      const { cookie, target } = await start();
      let exchange;
      globalThis.fetch = async (url, options) => {
        if (url.endsWith('/access_token')) {
          exchange = JSON.parse(options.body);
          return Response.json({ access_token: 'test-access-token', scope });
        }
        return Response.json({ id });
      };
      const response = await worker.fetch(new Request(`${host}/callback?code=test-code&state=${target.searchParams.get('state')}`, { headers: { Cookie: cookie } }), env);
      const html = await response.text();
      assert.equal(response.status, status);
      assert.equal(exchange.code_verifier.length, 43);
      assert.equal(exchange.redirect_uri, `${host}/callback`);
      assert.equal(response.headers.get('Cache-Control'), 'no-store, max-age=0');
      assert.equal(response.headers.get('X-Frame-Options'), 'DENY');
      if (status === 200) {
        assert.match(html, /event.source!==window.opener/);
        assert.match(html, /event.data!=='authorizing:github'/);
        assert.match(html, /history.replaceState/);
        assert.ok(!html.includes('test-secret'));
      } else assert.ok(!html.includes('test-access-token'));
    }
  } finally { globalThis.fetch = original; }
});
