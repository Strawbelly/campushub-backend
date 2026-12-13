/// <reference types="jest" />
import { loadClientOrigins, loadConfig, loadJwtSecret } from '../env';

// Each test starts from a copy of the real environment with the app's own
// variables removed, and the original is restored afterwards.
const originalEnv: NodeJS.ProcessEnv = process.env;

beforeEach((): void => {
  process.env = { ...originalEnv };
  delete process.env.MONGODB_URI;
  delete process.env.PORT;
  delete process.env.JWT_SECRET;
  delete process.env.CLIENT_ORIGIN;
});

afterEach((): void => {
  process.env = originalEnv;
});

describe('loadJwtSecret', (): void => {
  it('returns JWT_SECRET when it is set', (): void => {
    process.env.JWT_SECRET = 'test-secret';

    expect(loadJwtSecret()).toBe('test-secret');
  });

  it.each<[string, string | undefined]>([
    ['unset', undefined],
    ['blank', '   '],
  ])('throws when JWT_SECRET is %s', (_label: string, value: string | undefined): void => {
    if (value !== undefined) {
      process.env.JWT_SECRET = value;
    }

    expect((): string => loadJwtSecret()).toThrow('JWT_SECRET environment variable is required.');
  });
});

describe('loadConfig', (): void => {
  beforeEach((): void => {
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/campushub';
    process.env.JWT_SECRET = 'test-secret';
  });

  it('defaults PORT to 3000', (): void => {
    expect(loadConfig()).toEqual({
      port: 3000,
      mongodbUri: 'mongodb://127.0.0.1:27017/campushub',
      jwtSecret: 'test-secret',
    });
  });

  it('reads PORT when it is a valid port number', (): void => {
    process.env.PORT = '5000';

    expect(loadConfig().port).toBe(5000);
  });

  it.each<[string]>([['abc'], ['0'], ['70000'], ['30.5']])(
    'rejects PORT=%s',
    (port: string): void => {
      process.env.PORT = port;

      expect((): unknown => loadConfig()).toThrow('PORT must be an integer between 1 and 65535.');
    },
  );

  it('requires MONGODB_URI', (): void => {
    process.env.MONGODB_URI = ' ';

    expect((): unknown => loadConfig()).toThrow('MONGODB_URI environment variable is required.');
  });

  it('requires JWT_SECRET', (): void => {
    delete process.env.JWT_SECRET;

    expect((): unknown => loadConfig()).toThrow('JWT_SECRET environment variable is required.');
  });
});

describe('loadClientOrigins', (): void => {
  it.each<[string, string | undefined]>([
    ['unset', undefined],
    ['blank', '  '],
  ])('returns no origins when CLIENT_ORIGIN is %s', (_label: string, value: string | undefined): void => {
    if (value !== undefined) {
      process.env.CLIENT_ORIGIN = value;
    }

    expect(loadClientOrigins()).toEqual([]);
  });

  it('parses a comma-separated list, trimming spaces and skipping empty entries', (): void => {
    process.env.CLIENT_ORIGIN = 'https://campushub.example.app, http://localhost:5173,,';

    expect(loadClientOrigins()).toEqual(['https://campushub.example.app', 'http://localhost:5173']);
  });

  it('rejects an origin with a trailing slash or path', (): void => {
    process.env.CLIENT_ORIGIN = 'https://campushub.example.app/';

    expect((): string[] => loadClientOrigins()).toThrow(/must be bare origins/);
  });

  it('rejects a value that is not a URL and keeps the parse error as its cause', (): void => {
    process.env.CLIENT_ORIGIN = 'campushub.example.app';

    let thrown: unknown;
    try {
      loadClientOrigins();
    } catch (err: unknown) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toMatch(/invalid URL "campushub\.example\.app"/);
    // The cause is the URL parser's TypeError. It comes from Node's own realm,
    // so `instanceof` against Jest's Error is unreliable; check its code.
    expect((thrown as Error).cause).toMatchObject({ code: 'ERR_INVALID_URL' });
  });
});
