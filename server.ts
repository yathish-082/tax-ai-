import 'dotenv/config';
import { createExpressApp } from './server/appFactory.ts';
import { stopPythonTaxEngine } from './server/pythonClient.ts';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = await createExpressApp({ serveFrontend: true });
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tax Saving Assistant running at http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    stopPythonTaxEngine();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
