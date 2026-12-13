/// <reference types="jest" />
import express, { Application, Request, Response } from 'express';
import request from 'supertest';
import { corsMiddleware } from '../cors';

const ALLOWED: string = 'https://campushub.example.app';

// A minimal app with only the middleware under test and one route.
const buildApp = (origins: readonly string[]): Application => {
  const app: Application = express();
  app.use(corsMiddleware(origins));
  app.get('/ping', (_req: Request, res: Response): void => {
    res.status(200).json({ ok: true });
  });
  return app;
};

const preflight = (app: Application, origin: string): request.Test =>
  request(app)
    .options('/ping')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'PATCH')
    .set('Access-Control-Request-Headers', 'authorization');

describe('corsMiddleware', (): void => {
  it('adds no CORS headers when no origins are configured', async (): Promise<void> => {
    const res: request.Response = await request(buildApp([])).get('/ping').set('Origin', ALLOWED);

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers.vary).toBeUndefined();
  });

  it('allows a configured origin and varies the response on Origin', async (): Promise<void> => {
    const res: request.Response = await request(buildApp([ALLOWED])).get('/ping').set('Origin', ALLOWED);

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
    expect(res.headers.vary).toMatch(/Origin/);
    expect(res.body).toEqual({ ok: true });
  });

  it('answers a preflight from a configured origin with 204 and the allowed methods and headers', async (): Promise<void> => {
    const res: request.Response = await preflight(buildApp([ALLOWED]), ALLOWED);

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
    expect(res.headers['access-control-allow-methods']).toBe('GET, POST, PATCH, OPTIONS');
    expect(res.headers['access-control-allow-headers']).toBe('Accept, Authorization, Content-Type');
    expect(res.headers['access-control-max-age']).toBe('600');
  });

  it('does not allow an origin that is not configured', async (): Promise<void> => {
    const res: request.Response = await request(buildApp([ALLOWED]))
      .get('/ping')
      .set('Origin', 'https://other.example.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers.vary).toMatch(/Origin/);
  });

  it('does not answer a preflight from an origin that is not configured', async (): Promise<void> => {
    const res: request.Response = await preflight(buildApp([ALLOWED]), 'https://other.example.com');

    expect(res.status).not.toBe(204);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-methods']).toBeUndefined();
  });

  it('adds no Allow-Origin header to requests without an Origin header', async (): Promise<void> => {
    const res: request.Response = await request(buildApp([ALLOWED])).get('/ping');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
