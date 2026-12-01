# Lab 10 Security Scan Results — CampusHub Backend

Final results after the Lab 10 remediation (see [security-audit.md](security-audit.md)).

## `npm audit`

| Severity | Before remediation | Final |
|----------|-------------------:|------:|
| Critical | 0 | **0** |
| High | 2 | **0** |
| Moderate | 20 | **18** |
| Low | 0 | **0** |
| **Total** | 22 | **18** |

### Fixed

The two original high-severity issues were fixed with `npm audit fix` (non-breaking; `--force`
was not used):

| Package | Vulnerable range | Final version |
|---------|------------------|---------------|
| `mongoose` | 9.0.0 – 9.11.3 | **9.13.1** |
| `body-parser` (via `express`) | 2.0.0 – 2.3.0 | **2.4.0** |

### Remaining

18 moderate advisories remain in the `minimatch`/`glob` dependency chain under Jest:
`minimatch`, `glob`, `test-exclude`, `babel-plugin-istanbul`, `babel-jest`, `@jest/*` and
`jest-*` packages. The ESLint path to `minimatch` was cleared by the same `npm audit fix`.

These are dev dependencies only. Fixing them requires `npm audit fix --force`, which would
install a breaking Jest upgrade (`jest@30.4.2`), so they were left unchanged.

## `npm test`

```
Test Suites: 3 passed, 3 total
Tests:       49 passed, 49 total
```

## `npm run lint`

0 errors and 1 existing warning: `security/detect-object-injection` in
`src/services/reservation.service.ts` (`ALLOWED_PREVIOUS_STATUSES[target]`). This is a false
positive, because `target` is the code-controlled union `'CONFIRMED' | 'CANCELLED'`.
