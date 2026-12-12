import { NextFunction, Request, RequestHandler, Response } from 'express';

// Routes use GET, POST and PATCH; the client sends JSON and, for cancel, a
// Bearer token.
const ALLOWED_METHODS: string = 'GET, POST, PATCH, OPTIONS';
const ALLOWED_HEADERS: string = 'Accept, Authorization, Content-Type';
const PREFLIGHT_MAX_AGE_SECONDS: string = '600';

// Lets the listed browser origins call the API cross-origin and answers their
// preflight requests. With no origins configured it does nothing, so
// same-origin setups (Vite proxy, Nginx in Docker Compose) are unaffected.
export const corsMiddleware =
  (allowedOrigins: readonly string[]): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (allowedOrigins.length === 0) {
      next();
      return;
    }

    // The response depends on the Origin header, so caches must key on it.
    res.vary('Origin');
    const origin: string | undefined = req.headers.origin;
    if (origin === undefined || !allowedOrigins.includes(origin)) {
      next();
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', origin);
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', ALLOWED_METHODS);
      res.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS);
      res.setHeader('Access-Control-Max-Age', PREFLIGHT_MAX_AGE_SECONDS);
      res.status(204).end();
      return;
    }
    next();
  };
