/// <reference types="jest" />
import express, { Application, NextFunction, Request, Response } from 'express';
import request from 'supertest';
import app from '../../app';
import { ReservationNotFoundError } from '../../services/reservation.service';
import { errorHandler } from '../errorHandler';

// The 400/401/403/409 mappings are covered through real routes in
// src/routes/__tests__/reservation.routes.test.ts; these tests cover the
// remaining paths of the central error handler.

// A minimal app whose only route forwards `err` to the error handler.
const appForwarding = (err: unknown): Application => {
  const testApp: Application = express();
  testApp.get('/fail', (_req: Request, _res: Response, next: NextFunction): void => {
    next(err);
  });
  testApp.use(errorHandler);
  return testApp;
};

describe('errorHandler', (): void => {
  let stderrSpy: jest.SpiedFunction<typeof process.stderr.write>;

  beforeEach((): void => {
    // The handler logs unexpected errors to stderr; keep test output clean.
    stderrSpy = jest.spyOn(process.stderr, 'write').mockImplementation((): boolean => true);
  });

  afterEach((): void => {
    stderrSpy.mockRestore();
  });

  it('returns 400 VALIDATION_ERROR for a malformed JSON body', async (): Promise<void> => {
    const res: request.Response = await request(app)
      .post('/api/v1/reservations')
      .set('Content-Type', 'application/json')
      .send('{"resourceId": ');

    expect(res.status).toBe(400);
    const body: unknown = res.body;
    expect(body).toEqual({ code: 'VALIDATION_ERROR', message: 'Request body must be valid JSON.' });
  });

  it('maps ReservationNotFoundError to 404', async (): Promise<void> => {
    const res: request.Response = await request(
      appForwarding(new ReservationNotFoundError('Reservation not found.')),
    ).get('/fail');

    expect(res.status).toBe(404);
    const body: unknown = res.body;
    expect(body).toEqual({ code: 'RESERVATION_NOT_FOUND', message: 'Reservation not found.' });
  });

  it('returns a generic 500 for an unexpected Error and logs its stack', async (): Promise<void> => {
    const res: request.Response = await request(
      appForwarding(new Error('database exploded')),
    ).get('/fail');

    expect(res.status).toBe(500);
    const body: unknown = res.body;
    expect(body).toEqual({ code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' });
    expect(JSON.stringify(body)).not.toContain('database exploded');
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining('database exploded'));
  });

  it('returns a generic 500 for a thrown non-Error value', async (): Promise<void> => {
    const res: request.Response = await request(appForwarding(42)).get('/fail');

    expect(res.status).toBe(500);
    const body: unknown = res.body;
    expect(body).toEqual({ code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' });
    expect(stderrSpy).toHaveBeenCalledWith('Unhandled error: 42\n');
  });
});
