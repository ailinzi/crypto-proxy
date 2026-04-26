const ROUTES: Record<string, string> = {
  '/okx': 'https://www.okx.com',
  '/binance': 'https://api.binance.com',
};

Deno.serve(async (request: Request) => {
  const url = new URL(request.url);
  
  if (url.pathname === '/health') {
    return new Response(JSON.stringify({
      status: 'ok',
      routes: Object.keys(ROUTES),
      time: new Date().toISOString()
    }), { headers: { 'Content-Type': 'application/json' }});
  }
  
  let targetBase: string | null = null;
  let proxyPath = url.pathname;
  
  for (const [prefix, base] of Object.entries(ROUTES)) {
    if (url.pathname.startsWith(prefix)) {
      targetBase = base;
      proxyPath = url.pathname.slice(prefix.length) || '/';
      break;
    }
  }
  
  if (!targetBase) {
    return new Response(JSON.stringify({
      error: 'Unknown route',
      routes: ['/okx/*', '/binance/*', '/health']
    }), { status: 404, headers: { 'Content-Type': 'application/json' }});
  }
  
  const targetUrl = targetBase + proxyPath + url.search;
  const headers = new Headers(request.headers);
  headers.set('Host', new URL(targetBase).host);
  
  try {
    const response = await fetch(new Request(targetUrl, {
      method: request.method,
      headers: headers,
      body: request.body
    }));
    
    const respHeaders = new Headers(response.headers);
    respHeaders.set('Access-Control-Allow-Origin', '*');
    
    return new Response(response.body, {
      status: response.status,
      headers: respHeaders
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});
