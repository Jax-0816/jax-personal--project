import type { KnowledgeEnv } from './worker/env';
import { authorizePrivateRequest } from './worker/access';
import { json } from './worker/http';
import { handlePrivateApi, handlePublicApi } from './worker/routes';
export { ProcessSourceWorkflow } from './worker/workflow';

export default {
  async fetch(request: Request, env: KnowledgeEnv) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/public/')) {
      return handlePublicApi(request, env);
    }

    if (url.pathname.startsWith('/api/app/')) {
      try {
        await authorizePrivateRequest(request, env);
      } catch {
        return json({ error: '需要登录知识工作台' }, { status: 401 });
      }
      return handlePrivateApi(request, env);
    }

    if (url.pathname === '/app' || url.pathname.startsWith('/app/')) {
      try {
        await authorizePrivateRequest(request, env);
      } catch {
        return new Response('需要登录知识工作台', { status: 401 });
      }
    }

    if (url.pathname === '/api/health') {
      return json({ ok: true, storage: 'd1+r2', environment: env.ENVIRONMENT || 'production' });
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Static assets binding is unavailable', { status: 503 });
  },
} satisfies ExportedHandler<KnowledgeEnv>;
