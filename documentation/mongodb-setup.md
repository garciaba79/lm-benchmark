# Setting up MongoDB

First-time setup for the database the shells use. Docker runs MongoDB. This setup does not install a MongoDB server on the machine.

The app talks to that server through the `mongodb` driver. That driver is already a dependency in the root `package.json`. `pnpm install` from the repository root installs it with the rest of the app. Run that once when you set up the app. The steps below do not install packages.

Collection shapes are in [mongodb.md](mongodb.md).

## Before you start

- Docker is running.
- From the repository root, dependencies are installed:

```bash
pnpm install
```

- The repository root has a `.env`. Copy `.env.example` if you do not have one yet, then set the database lines:

```
MONGODB_URI=mongodb://localhost:10020/lm_benchmark
MONGODB_DB_NAME=lm_benchmark
```

`MONGODB_URI` is the connection string. `MONGODB_DB_NAME` is the database name when it is set. When it is empty, the app uses the database in the URI path, then `lm_benchmark`.

The host port `10020` is set in `docker-compose.yml`. The URI above matches that file. Compose does not read `.env`.

## Start the database

From the repository root:

```bash
docker compose up -d
```

Compose pulls `mongo:7` and starts a container named `lm-benchmark-mongodb`. Port `10020` on the machine is forwarded to `27017` in the container. The database name inside the server is `lm_benchmark`. The data is stored in the Docker volume `lm-benchmark-mongo-data`.

Check that the container is healthy:

```bash
docker compose ps
```

Wait until the status is healthy. The first start can take a short time while the image is pulled.

## Create the indexes

From the repository root, after the container is healthy:

```bash
npx tsx backend/db/setup-indexes.ts
```

The script reads `MONGODB_URI`. When that variable is not already set in the environment, it loads `.env` from the repository root. It creates the collections and indexes. When the settings document named `app` is missing, it writes that document, including the console height default. Running it again is safe. It does not read `scenarios/`, `results/`, or `archive/`.

After this, `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` can write to the database.

## Stop and start

Stop the container and keep the data volume:

```bash
docker compose stop
```

Start it again:

```bash
docker compose start
```

`docker compose up -d` also starts it, and creates the container when it is missing.

`docker compose down` removes the container and the network. The volume `lm-benchmark-mongo-data` stays, so the data is still there on the next `docker compose up -d`.

`docker compose down -v` deletes that volume and the data in it.

## Logs

```bash
docker compose logs mongodb
```

Add `--follow` to keep the log open.

## Open a shell

`mongosh` is inside the container. From the repository root:

```bash
docker compose exec mongodb mongosh lm_benchmark
```

## Import the file tree

When `scenarios/` or `results/` already hold a run you want in the database:

```bash
pnpm import-data --dry-run
pnpm import-data
```

`--dry-run` prints the plan and writes nothing. A real run inserts documents from `scenarios/` and `results/`. It does not read `archive/`. A document that is already stored is left as it is. The files stay on disk. `pnpm import` is pnpm's lockfile command and does not run this import.

Run the index script before the import.

## Create the indexes again

Run the same script after a change that adds or updates indexes:

```bash
npx tsx backend/db/setup-indexes.ts
```
