# Setting up MongoDB

## Start the database

From the project root:

```bash
docker compose up -d
```

Check it is healthy:

```bash
docker compose ps
```

## Create indexes

Install the driver if it is not already present:

```bash
npm install mongodb
```

Then run the setup script:

```bash
npx tsx backend/db/setup-indexes.ts
```

It is safe to run more than once.

## Environment

Add these lines to `.env` and `.env.test`:

```
MONGODB_URI=mongodb://localhost:10020/lm_benchmark
MONGODB_DB_NAME=lm_benchmark
```

## Files added

- `docker-compose.yml` — MongoDB service on host port 10020
- `backend/db/setup-indexes.ts` — idempotent index creation
- `backend/db/connection.ts` — connection helper skeleton for the agent
- `.env.example` — connection string template

The MongoDB storage interface is in `backend/db/`. The Node commands write those collections. `scenarios/` and `results/` stay on disk, and the file storage implementations remain available. Historical data has not been migrated.
