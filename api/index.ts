import type { IncomingMessage, ServerResponse } from 'node:http';
import { createExpressApp } from '../server/appFactory.ts';

let appPromise: ReturnType<typeof createExpressApp> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = createExpressApp({ serveFrontend: false });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  return app(req as any, res as any);
}
