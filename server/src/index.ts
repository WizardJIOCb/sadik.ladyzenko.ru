import { config } from './config.js';
import { buildApp } from './app.js';

const app = buildApp();

app.listen({ port: config.SERVER_PORT, host: '0.0.0.0' }, (err, address) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  app.log.info(`Server listening at ${address}`);
});
