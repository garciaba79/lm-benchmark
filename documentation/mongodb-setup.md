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

The script reads `MONGODB_URI`. When that variable is not already set in the environment, it loads `.env` from the repository root. It creates the collections and indexes. When the settings document named `app` is missing, it writes that document, including the console height default. When the schema meta document is missing, it writes that document with schema version `1` and the app version from the root `package.json`. Running it again is safe. It does not read `data/scenarios/` or `data/results/`.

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

## Backup and restore

A full backup is a `mongodump` of the `lm_benchmark` database. Compose currently publishes MongoDB on host port `10020`. After Docker packaging, MongoDB moves to host port `10021`, and `mongodump` uses that port.

From the repository root, with MongoDB tools on the machine:

```bash
mongodump --uri="mongodb://localhost:10020/lm_benchmark" --out=backup
```

The same dump can be taken through the container:

```bash
docker compose exec mongodb mongodump --db lm_benchmark --out /tmp/lm-benchmark-dump
docker compose cp mongodb:/tmp/lm-benchmark-dump ./backup
```

Restore replaces the database contents with the dump:

```bash
mongorestore --uri="mongodb://localhost:10020/lm_benchmark" --drop backup/lm_benchmark
```

The dump does not include the data key. Copy that file separately. On Windows it is `%LOCALAPPDATA%\lm-benchmark\data-key`. On macOS and Linux it is `~/.config/lm-benchmark/data-key`. Without that file, saved API keys and the LM Studio token cannot be read.

`pnpm export-data` is a JSON copy of benchmark data. It is not a full database backup. It also omits the data key and encrypted secrets.

## Import the file tree

When `data/scenarios/` or `data/results/` already hold a run you want in the database:

```bash
pnpm import-data --dry-run
pnpm import-data
```

`--dry-run` prints the plan and writes nothing. A real run inserts documents from `data/scenarios/` and `data/results/`. A document that is already stored is left as it is. The files stay on disk. `pnpm import` is pnpm's lockfile command and does not run this import.

To insert a benchmark JSON export instead:

```bash
pnpm import-data --json data/export --dry-run
pnpm import-data --json data/export
```

That path reads the metadata first and checks the schema version. It does not migrate documents.

Run the index script before the import.

## Create the indexes again

Run the same script after a change that adds or updates indexes:

```bash
npx tsx backend/db/setup-indexes.ts
```
