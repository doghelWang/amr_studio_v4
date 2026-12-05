/**
 * Worker entry point. A Workers entry module may only export handlers: the project API lives in ./api,
 * the remote MCP endpoint in ./mcp.
 */
import { fail, handleApi, type Env } from './api';
import { handleMcp, syncFromStudio } from './mcp';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === '/mcp' || pathname.startsWith('/mcp/')) return await handleMcp(request, env);
      if (pathname.startsWith('/api/')) return await handleApi(request, env, (name, bytes) => syncFromStudio(env, name, bytes));
    } catch (err) {
      // Never leak a raw exception to the user (REQ-EX-01).
      console.error(err);
      return fail(500, 'internal_error', 'The request could not be completed');
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : fail(404, 'not_found');
  },
};
