export function json(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { ...init, headers });
}

export async function bodyAsObject(request: Request) {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? body as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : '请求失败';
  const status = /不存在/.test(message) ? 404 : /必须|无效|不可用|不能|重复/.test(message) ? 400 : 500;
  return json({ error: message }, { status });
}
