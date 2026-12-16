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
npm run db:up        # Postgres + PostGIS in Docker (host port 5433)
npm run db:migrate -w @revanta/core-service   # create tables
npm run db:seed -w @revanta/core-service      # categories + plans
npm run dev          # http://localhost:4000/api/v1/health
```

| Script | Does |
|---|---|
| `npm run dev` | core-service with hot reload (tsx watch) |
| `npm run typecheck` | type-check app + shared packages |
| `npm run build` / `npm start` | bundle to `apps/core-service/dist` and run it |

### Database (run inside `apps/core-service`, or add `-w @revanta/core-service`)

| Script | Does |
|---|---|
| `npm run db:migrate` | after editing `prisma/schema.prisma`: create + apply a migration |
| `npm run db:migrate:create` | create the migration SQL without applying (to hand-edit it) |
| `npm run db:seed` | insert reference data (safe to re-run) |
| `npm run db:reset` | drop everything, re-apply migrations, re-seed (**deletes local data**) |
| `npm run db:studio` | browse the data in a web UI |
| `npm run db:deploy` | production: apply pending migrations only |

Docker Postgres listens on **5433** because a native Windows Postgres may already own 5432.
Location columns are PostGIS `geography(Point,4326)` (`Unsupported` in Prisma) — query them with `$queryRaw`.

Shared packages are TypeScript source only (no build step); `tsup` bundles them into the service.
