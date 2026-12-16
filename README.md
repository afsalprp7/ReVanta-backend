# revanta-backend

Express + TypeScript npm-workspaces monorepo. See `../PLAN.tech.md`.

```
apps/core-service     Express API (/api/v1)
packages/*            shared: logger, errors, response, constants, types, utils, middleware
```

## Run locally

```bash
npm install
cp apps/core-service/.env.example apps/core-service/.env.development   # then edit
npm run db:up        # Postgres + PostGIS in Docker
npm run dev          # http://localhost:4000/api/v1/health
```

| Script | Does |
|---|---|
| `npm run dev` | core-service with hot reload (tsx watch) |
| `npm run typecheck` | type-check app + shared packages |
| `npm run build` / `npm start` | bundle to `apps/core-service/dist` and run it |

Shared packages are TypeScript source only (no build step); `tsup` bundles them into the service.
