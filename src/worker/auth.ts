export interface PrivateApiAuthOptions {
  developmentBypass: boolean;
}

export function canUsePrivateApi(request: Request, options: PrivateApiAuthOptions) {
  const url = new URL(request.url);
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (options.developmentBypass && isLocal) return true;
  return Boolean(request.headers.get('Cf-Access-Jwt-Assertion'));
}
