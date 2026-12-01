# Lab 10 Security Audit — CampusHub Backend

This report summarizes the Part 2 audit findings and the remediation actually implemented in
Part 3. Scan output is in [security-scan-results.md](security-scan-results.md).

## Summary

| # | Finding (Part 2) | Severity | Affected file | Status |
|---|------------------|----------|---------------|--------|
| 2a | No authentication or ownership check on cancellation (IDOR) | High | `src/routes/reservation.routes.ts` | **Fixed** |
| 1a | `req.params.id` handling | — | `src/services/reservation.service.ts` | No issue (already validated) |
| 1c | Fixed `target` status values | — | `src/services/reservation.service.ts` | No issue (code-controlled) |
| 3c | Mass assignment / prototype pollution | — | `src/controllers/reservation.controller.ts` | No issue found |
| 1b | `req.params.userId` has no runtime string check | Low (hardening) | `src/services/reservation.service.ts` | **Remaining** |
| 2b | Confirm and list-by-user have no authentication or ownership check | High | `src/routes/reservation.routes.ts` | **Remaining** |
| 2c | Different errors reveal whether a reservation exists, and its status | Low | `src/services/reservation.service.ts` | **Partly mitigated** |
| 2d | Client-supplied `userId` is trusted instead of the authenticated identity | Medium | `src/services/reservation.service.ts` | **Partly fixed (cancel only)** |
| 3b | No role check for confirmation | Medium | `src/controllers/reservation.controller.ts` | **Remaining** |
| 3d | Error-handling and response-hardening recommendations | Low | — | **Not implemented** |

## Part 2 findings

### 1. NoSQL injection audit — `src/services/reservation.service.ts`

- **1a.** `req.params.id` is validated with `isObjectIdOrHexString` before `findOneAndUpdate`
  and `findById`, so it cannot carry a query operator.
- **1b.** `req.params.userId` is passed to `Reservation.find({ userId })` without a runtime
  string check. This is a potential hardening issue, not a confirmed exploitable injection.
- **1c.** The `target` status values (`'CONFIRMED' | 'CANCELLED'`) are set in code and are not
  user input.

### 2. Authorization and IDOR audit — `src/routes/reservation.routes.ts`

- **2a / 2b.** The project had no authentication mechanism and no ownership validation. A user
  who knew a reservation's id could cancel, or otherwise act on, another user's reservation.
- **2c.** The service returns different errors for a missing reservation (404) and for an
  existing reservation in the wrong status (409), which reveals whether it exists and its
  status.
- **2d.** The audit recommended taking the user's identity from authenticated credentials
  rather than trusting a client-supplied `userId`.

### 3. OWASP Top 10 audit — `src/controllers/reservation.controller.ts`

- **3a.** No authentication or ownership checks existed (same root cause as 2a/2b).
- **3b.** The confirmation operation has no role check.
- **3c.** Extra request body fields are already discarded, because the service rebuilds the input
  from explicitly named fields. No confirmed mass-assignment or prototype-pollution issue was
  found.
- **3d.** The audit noted possible error-handling and response-hardening improvements.

## Fixed in Part 3

### Authentication and ownership check on cancellation (2a, 3a for cancel)

- **`src/middleware/auth.ts`** (new):
  - `requireAuth` requires `Authorization: Bearer <jwt>` and verifies it with `jsonwebtoken`
    (`jwt.verify`, HS256 only, secret from the `JWT_SECRET` env var).
  - It returns **401 `UNAUTHORIZED`** for a missing, malformed, expired or wrongly signed token,
    or for a token without a `sub` claim.
  - `requireReservationOwner` calls the new service function `assertReservationOwner`. When the
    token's `sub` is not the reservation's `userId`, it returns **403 `FORBIDDEN`** and the
    cancellation does not run.
- **`src/routes/reservation.routes.ts`:** the cancel route is now
  `requireAuth → requireReservationOwner → cancelReservation`.
- **`src/services/reservation.service.ts`:** adds `ReservationForbiddenError` and
  `assertReservationOwner`.
- **`src/middleware/errorHandler.ts`:** maps the new errors to 401 and 403.
- **Configuration:**
  - `src/config/env.ts` requires `JWT_SECRET` at startup.
  - `.env-example` contains a placeholder value only; `.env` is gitignored.
  - `jsonwebtoken` was added with explicit approval, as CLAUDE.md §1 requires.
- This also covers 2d for cancellation: the acting user is taken from the verified token's
  `sub`, not from client input.

### Additional hardening: MongoDB operator sanitization

This is general hardening added in Part 3, not a fix for a specific Part 2 finding. It does not
cover route params, so finding 1b remains open.

- **`src/middleware/sanitize.ts`** (new) recursively removes every key that starts with `$` or
  contains `.`, at any depth of `req.body`. It is mounted for all reservation and resource routes
  with `router.use(sanitize)`.
- It is a custom filter, because CLAUDE.md §1 does not authorize `express-mongo-sanitize`.
- It sanitizes the request body only. Route params and the query string are not modified.

### Tests

`src/routes/__tests__/reservation.routes.test.ts`:
- the owner's token cancels the reservation (200);
- no header, a wrong-secret token, an expired token and a malformed token each return 401;
- another user's token returns 403;
- every rejected request leaves the reservation `PENDING`;
- a `POST /reservations` request with `resourceId: { $ne: null }` returns 400 and creates nothing.

`npm test`: **49 of 49 tests passed**.

## Remaining limitations (not implemented)

- **Confirm route (2b, 3b).** `PATCH /reservations/:id/confirm` still has no authentication,
  ownership check or role check.
- **Reservation list (2b).** `GET /reservations/user/:userId` still has no authentication or
  ownership check; any caller can list any user's reservations.
- **Client-supplied identity (2d).** `POST /reservations` still takes `userId` from the request
  body, and the list endpoint takes it from the path. Only cancellation uses the token identity.
- **`userId` runtime check (1b).** No explicit string check was added before
  `Reservation.find({ userId })`. The sanitizer does not cover route params.
- **Information disclosure (2c).** Unauthenticated cancel requests now get 401 before any
  lookup. However, an authenticated non-owner still gets 403 for an existing reservation and
  404 for a missing one, and the confirm route still returns 404 versus 409.
- **Error handling and response hardening (3d).** No changes were made beyond mapping the new
  401 and 403 errors.
- **Token issuance.** No login or token issuance exists. Tokens must come from an external
  issuer that shares `JWT_SECRET`, and the client's cancel button sends no token yet, so it
  receives 401.
