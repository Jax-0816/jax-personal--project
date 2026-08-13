import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { KnowledgeEnv } from './env';

export async function authorizePrivateRequest(request: Request, env: KnowledgeEnv) {
  const url = new URL(request.url);
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (env.ENVIRONMENT === 'development' && isLocal) return { email: 'local@knowledge.dev' };

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  const teamDomain = env.ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!token || !teamDomain || !env.ACCESS_AUD) throw new Error('未通过知识工作台身份验证');

  const jwks = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
  const { payload } = await jwtVerify(token, jwks, {
    audience: env.ACCESS_AUD,
    issuer: `https://${teamDomain}`,
  });
  return { email: typeof payload.email === 'string' ? payload.email : 'authorized-user' };
}
