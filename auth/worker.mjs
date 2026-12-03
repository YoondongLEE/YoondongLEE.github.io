const origin='https://yoondonglee.github.io';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers});
 if(!env.GITHUB_CLIENT_ID||!env.GITHUB_CLIENT_SECRET)return new Response('OAuth is not configured',{status:503,headers});
 if(url.pathname==='/auth'){
  const state=crypto.randomUUID();const dest=new URL('https://github.com/login/oauth/authorize');
  dest.search=new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,redirect_uri:url.origin+'/callback',scope:'public_repo',state}).toString();
  return new Response(null,{status:302,headers:{...headers,Location:dest.href,'Set-Cookie':`oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`}});
 }
 if(url.pathname==='/callback'){
  const state=request.headers.get('Cookie')?.match(/(?:^|;\s*)oauth_state=([^;]+)/)?.[1];
  if(!state||state!==url.searchParams.get('state')||!url.searchParams.get('code'))return new Response('Invalid OAuth state',{status:400,headers});
  try{
   const res=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code:url.searchParams.get('code'),redirect_uri:url.origin+'/callback'})});
   const data=await res.json();if(!res.ok||!data.access_token)throw Error();
   const user=await fetch('https://api.github.com/user',{headers:{Authorization:`Bearer ${data.access_token}`,'User-Agent':'Yoondong-dev-CMS',Accept:'application/vnd.github+json'}}).then(r=>r.json());
   if(user.login?.toLowerCase()!=='yoondonglee')return new Response('Only the site owner can sign in',{status:403,headers});
   const message=JSON.stringify('authorization:github:success:'+JSON.stringify({token:data.access_token,provider:'github'})).replace(/</g,'\\u003c');
   const nonce=crypto.randomUUID();
   return new Response(`<!doctype html><meta charset="utf-8"><title>로그인 완료</title><p>로그인 정보를 전달하고 있습니다. 이 창을 닫지 마세요.</p><script nonce="${nonce}">const target=${JSON.stringify(origin)};function receive(e){if(e.origin!==target||e.source!==window.opener)return;window.opener.postMessage(${message},target);window.removeEventListener('message',receive)}window.addEventListener('message',receive);window.opener?.postMessage('authorizing:github',target);</script>`,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'`,'Set-Cookie':'oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0'}});
  }catch{return new Response('Authentication failed. Please try again.',{status:502,headers})}
 }
 return new Response('Not found',{status:404,headers});
}};
