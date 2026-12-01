import { NextFunction, Request, Response } from 'express';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// MongoDB treats `$`-prefixed keys as query operators and dotted keys as
// nested paths.
const isUnsafeKey = (key: string): boolean => key.startsWith('$') || key.includes('.');

// Returns a copy of `value` with every unsafe key removed at any depth.
export const stripOperators = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item: unknown): unknown => stripOperators(item));
  }
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]: [string, unknown]): boolean => !isUnsafeKey(key))
        .map(([key, child]: [string, unknown]): [string, unknown] => [key, stripOperators(child)]),
    );
  }
  return value;
};

// Cleans the parsed JSON body before any controller reads it. Route params are
// always plain strings, and Express 5's `req.query` is a read-only getter whose
// simple parser never produces nested objects, so only the body needs cleaning.
export const sanitize = (req: Request, _res: Response, next: NextFunction): void => {
  const body: unknown = req.body;
  req.body = stripOperators(body);
  next();
};
