# Contributing

1. Branch from `dev` and open the pull request against `dev`. `main` holds released versions only.
2. Use [Conventional Commits](https://www.conventionalcommits.org), for example `fix: keep the last ring width`.
3. Run `npm run typecheck` and `npm test`. Results must match tailwind-merge, and new patterns must run in linear time.

`src/tables.generated.ts` is generated. After updating `tailwind-merge`, run `npm run tables` and commit the result.
