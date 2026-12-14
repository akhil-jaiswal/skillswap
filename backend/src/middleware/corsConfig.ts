import cors, { type CorsOptions } from 'cors';

export function buildCorsMiddleware(corsOriginEnv: string) {
  const allowedOrigins = corsOriginEnv
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowAll = allowedOrigins.includes('*');

  const options: CorsOptions = {
    origin(origin, callback) {
      if (!origin || allowAll || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin "${origin}" is not permitted by CORS policy.`));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-workspace-token'],
    credentials: false
  };

  return cors(options);
}
