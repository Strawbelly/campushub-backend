/// <reference types="jest" />
import request from 'supertest';
import app from '../../app';

describe('GET /api/v1/health', (): void => {
  it('returns 200 with the service status, uptime and current time', async (): Promise<void> => {
    const before: number = Date.now();
    const res: request.Response = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    const body: unknown = res.body;
    expect(body).toEqual({
      status: 'ok',
      uptimeSeconds: expect.any(Number) as unknown as number,
      timestamp: expect.any(String) as unknown as string,
    });
    const timestamp: number = Date.parse((body as { timestamp: string }).timestamp);
    expect(timestamp).toBeGreaterThanOrEqual(before - 1000);
  });
});
