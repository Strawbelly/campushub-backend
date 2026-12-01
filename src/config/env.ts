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
