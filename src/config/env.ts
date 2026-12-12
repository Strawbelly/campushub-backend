export interface IAppConfig {
  port: number;
  mongodbUri: string;
  jwtSecret: string;
}

const DEFAULT_PORT: number = 3000;

// HS256 secret shared with the service that issues the JWTs.
export const loadJwtSecret = (): string => {
  const secret: string | undefined = process.env.JWT_SECRET;
  if (secret === undefined || secret.trim() === '') {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  return secret;
};

// Browser origins allowed to call the API cross-origin, from the comma-separated
// CLIENT_ORIGIN (e.g. the deployed frontend, https://campushub.vercel.app).
// Unset means same-origin only, as in local development and Docker Compose.
export const loadClientOrigins = (): string[] => {
  const raw: string | undefined = process.env.CLIENT_ORIGIN;
  if (raw === undefined || raw.trim() === '') {
    return [];
  }
  return raw
    .split(',')
    .map((value: string): string => value.trim())
    .filter((value: string): boolean => value !== '')
    .map((value: string): string => {
      let origin: string;
      try {
        origin = new URL(value).origin;
      } catch (err: unknown) {
        const reason: string = err instanceof Error ? err.message : String(err);
        throw new Error(`CLIENT_ORIGIN contains an invalid URL "${value}": ${reason}`, {
          cause: err,
        });
      }
      if (origin !== value) {
        throw new Error(
          `CLIENT_ORIGIN entries must be bare origins such as https://app.example.com ` +
            `(no path or trailing slash); got "${value}".`,
        );
      }
      return origin;
    });
};

// Reads and validates environment variables once at startup.
export const loadConfig = (): IAppConfig => {
  const mongodbUri: string | undefined = process.env.MONGODB_URI;
  if (mongodbUri === undefined || mongodbUri.trim() === '') {
    throw new Error('MONGODB_URI environment variable is required.');
  }

  const rawPort: string | undefined = process.env.PORT;
  const port: number = rawPort === undefined ? DEFAULT_PORT : Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  return { port, mongodbUri, jwtSecret: loadJwtSecret() };
};
