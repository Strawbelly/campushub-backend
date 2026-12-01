import { NextFunction, Request, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { loadJwtSecret } from '../config/env';
import { assertReservationOwner } from '../services/reservation.service';
import { IReservationIdParams } from '../types/reservation';

export class AuthenticationError extends Error {
  public readonly code: string = 'UNAUTHORIZED';

  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

const BEARER_PATTERN: RegExp = /^Bearer (\S+)$/;

// Verifies the Bearer JWT and returns its subject (the user id).
const verifyBearerToken = (authorization: string | undefined): string => {
  const credential: string | undefined = BEARER_PATTERN.exec(authorization ?? '')?.[1];
  if (credential === undefined) {
    throw new AuthenticationError('Authentication required.');
  }

  let payload: string | JwtPayload;
  try {
    payload = jwt.verify(credential, loadJwtSecret(), { algorithms: ['HS256'] });
  } catch (err: unknown) {
    const reason: string = err instanceof Error ? err.message : String(err);
    throw new AuthenticationError(`Invalid token: ${reason}`);
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string' || payload.sub === '') {
    throw new AuthenticationError('Token must include a subject.');
  }
  return payload.sub;
};

// Requires a valid JWT and stores the authenticated user id on res.locals.
export const requireAuth = (
  req: Request<IReservationIdParams>,
  res: Response,
  next: NextFunction,
): void => {
  try {
    res.locals.userId = verifyBearerToken(req.headers.authorization);
    next();
  } catch (err: unknown) {
    next(err);
  }
};

// Lets the request through only when the authenticated user owns reservation
// `:id`. Must run after requireAuth.
export const requireReservationOwner = async (
  req: Request<IReservationIdParams>,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId: unknown = res.locals.userId;
    if (typeof userId !== 'string') {
      throw new AuthenticationError('Authentication required.');
    }
    await assertReservationOwner(req.params.id, userId);
    next();
  } catch (err: unknown) {
    next(err);
  }
};
