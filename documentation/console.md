# Console

The console is the panel along the bottom of the React app. It shows what a workflow is doing while it runs, and it keeps the lines you have already seen.

This page explains the panel, the messages it shows, and the event messenger that feeds it. Collection shapes are in [mongodb.md](mongodb.md). How to start the app is in [get-started.md](get-started.md).

The panel only displays what it is given. It does not start a benchmark, an evaluation, or any other workflow.

## The console

The panel is a full-width drawer. It starts closed and grows upward from the bottom edge. Open or closed is remembered in this browser under `lm-benchmark.console.open`.

The header shows the title, a short form of the newest line, a status dot with a word, and a chevron. The word is Ready, Busy, Warning, or Error. The text beside it is the latest progress label, such as the model and scenario currently running.

The toolbar has Copy, Clear, Clear All, and a filter. The filter is Info, Errors, or Both.

| Control | What it does |
| --- | --- |
| Copy | Copies the expanded text of the lines you can see. |
| Clear | Hides the section selected by the filter. Clear is disabled while the filter is Both. |
| Clear All | Hides Info and Errors. |
| Info | Shows info and debug lines. |
| Errors | Shows warnings and errors. |
| Both | Shows every level. |

Clear marks the matching rows in MongoDB with `dismissed: true`. The rows stay. Job documents stay. The same lines are removed from the browser cache. A dismissed line is not drawn again when the page reloads or when the stream sends that id.

The theme is separate from the app theme. The choices are light, dark, and match. Match follows the app color scheme. The default is dark. The log area defaults to 280px tall. Settings accepts 160 to 640.

The rest of the display is also a setting: how many recent lines stay unfolded, how long a line can be before it folds, whether timestamps and stacks are shown, the font size, whether the view follows the newest line, the opening filter, and which sources are shown. The Settings page saves these on the settings document. The panel reads the options it is given. It does not load them itself.

Lines are newest at the bottom. The view follows the newest line until you scroll up. A jump control returns you to the latest line. Lines past the keep-last count fold into one row, "N earlier messages". A long line folds when it is no longer the newest. Think blocks and stack traces stay folded until you open them. Markdown is drawn as text. Raw HTML is not inserted. JSON is shown pretty-printed.

A line whose body is longer than 8000 characters arrives as a title only. Opening that line loads the full body with `GET /api/events/:id`.

## What the console displays

Each line has a level, a source, and a kind.

| Level | Meaning | Filter section |
| --- | --- | --- |
| `info` | Ordinary progress and log text | Info |
| `debug` | Extra detail | Info |
| `warn` | A warning | Errors |
| `error` | A failure | Errors |

| Kind | How it is drawn |
| --- | --- |
| `text` | A plain line. A multi-line body folds under the summary. |
| `markdown` | The same, with simple markdown in the body. |
| `json` | A pretty-printed value. |
| `think` | A folded reasoning block. |
| `status` | The header. A status event is not a log row. |

| Source | Who sent it |
| --- | --- |
| `process` | A workflow: models, scenarios, benchmark, evaluate, or import. |
| `backend` | Other server code. |
| `frontend` | The page itself, including an uncaught error. |

Settings can hide a source. A source the panel does not know is still shown when any known source is turned on.

The header comes from the latest status event. While work is running or cancelling, the tone is busy. An error is error. A cancel is warning. Anything else is ready. The latest header is cached with the lines, so a refresh restores the dot before the stream answers.

## What happens on refresh

1. The browser reads its cache and draws those lines and the last status.
2. The page requests the recent kept rows that are not dismissed (`GET /api/events`).
3. The page opens the live stream (`GET /api/events/stream`).

The three lists are merged by id. A line already marked dismissed in memory is left dismissed. The cache holds about 400 lines. Older lines drop off the end. Writes are delayed by a short moment so a burst of lines is one save. If the browser refuses the save, the cache keeps the newer half, and if that still fails the cache is cleared. The database rows are unchanged.

Live-only lines exist in the cache and on the open stream. They are not in MongoDB. After a refresh they come back when the cache still has them. A cache that was cleared, or a different browser, does not have them.

## The event messenger

The messenger is how a running workflow reaches the panel. There is no separate message broker. The API process keeps a list of open console connections and hands each event to those connections. MongoDB stores the lines worth keeping, and the job document stores the latest progress.

```
workflow  →  publish(event)
                ├─ open consoles in this process  (immediate)
                └─ events collection, when keep is true  (a short batch)

browser   →  EventSource  GET /api/events/stream
                ├─ events published in the API process
                └─ kept events written by any process, read back every 500 ms
```

`publish` in `backend/services/process/feed.ts` is the single send. Every listener in that process receives the event at once. When `keep` is true, the event is also queued for MongoDB. The queue writes about every 200 ms, or sooner once 40 events are waiting. A failed write is logged and does not stop the workflow. When `keep` is false, the event is live only. It reaches the browsers connected to the process that published it, and it is not stored.

Two kinds of events matter.

| Kind of event | `keep` | Examples | Where it lives |
| --- | --- | --- | --- |
| Kept | `true` | Start and finish lines, warnings, errors, the human log | The stream, and the `events` collection |
| Live | `false` | Progress ticks, the current model and unit, cancelling | The stream only |

A shell and `pnpm api` are different processes. They do not share the in-memory list of listeners.

- The shell still prints its log in the terminal. `follow` reads that queue about once a second and prints each line.
- Each non-blank printed line is also published with `keep: true`. A blank line is printed and is not published. After the batch lands in `events`, the API stream's poll picks it up, so an open console shows the shell's log a moment later.
- Live progress from the shell stays in that process. The browser does not see those ticks. The job document in MongoDB is still updated in place with the latest progress, so the stored run has the last model, scenario, unit, and label.

A workflow started in the API process is different. `POST /api/jobs` runs models, scenarios, benchmark, evaluate, or import in the same process that holds the stream. Kept lines and live progress both reach an open console immediately. Starting one of those types while it is already running in that process returns the existing job. There is no console button for this route.

One job document records the run. Progress replaces the previous progress on that document. The messenger does not insert a new job row for each tick. Stored states are `running`, `finished`, `error`, and `cancelled`. While a cancel is in progress, the live status says `cancelling` and the stored state stays `running` until the work function returns. `cancelReason` is `user`, `timeout`, or `error`.

The page can send a line back. An uncaught error, an unhandled rejection, and a reported warning are posted to `POST /api/events` and stored. The panel also shows them at once. A stream disconnect is not reported. The browser reconnects on its own, and reporting that drop would fill the log.

## Parts

| Part | Where | Role |
| --- | --- | --- |
| Console panel | `frontend/console/` | Draws the drawer. It has its own types. It does not know about jobs, settings, or MongoDB. |
| Console host | `frontend/components/ConsoleHost.tsx` | Passes in the messages, the status word, the saved options, and the translated labels. |
| Feed hook | `frontend/hooks/useConsoleFeed.ts` | Reads the cache, loads history, opens the stream, and applies Clear. |
| Browser cache | `frontend/code/consoleCache.ts` | `localStorage` key `lm-benchmark.console.buffer`. Holds the lines on screen and the last status. |
| Page reports | `frontend/code/consoleReport.ts` | Lets the rest of the app hand a line to the console. Warnings and errors are also posted to the API. |
| Publisher | `backend/services/process/feed.ts` | Fans an event out to listeners in this process. Stores it when `keep` is true. |
| Job runner | `backend/services/process/job.ts` | One in-memory run, the terminal log queue, kept log lines, and live status. |
| Shell printer | `backend/services/process/follow.ts` | Prints the shell log. It does not talk to the browser. |
| Event routes | `backend/routes/events.ts` | History, the stream, one full body, a client event, and Clear. |
| Job routes | `backend/routes/jobs.ts` | Current job, start, and cancel for work running in the API process. |
| Stored lines | `events` | Kept lines. Clear sets `dismissed`. |
| Stored run | `jobs` | One document per run, with the latest progress. |

## Server-Sent Events

The live feed is Server-Sent Events. The server holds one HTTP response open and writes a text event whenever something happens. The browser reads that response and reconnects after a drop. This is the ordinary browser mechanism for a one-way stream. The app uses it as specified. There is no second protocol and no outside broker.

These are the names to look up.

| Piece | Name | What it is |
| --- | --- | --- |
| The feed | Server-Sent Events | The HTML standard for one long HTTP response that carries a series of text events. The browser reconnects by itself. |
| The browser API | `EventSource` | The built-in object that opens that response. Each event calls `onmessage`. |
| The content type | `text/event-stream` | The type of the response. An event is a few lines of text: an id, a `data:` line, and a blank line. |
| The reconnect header | `Last-Event-ID` | After a drop, the browser sends the id of the last event it received. The server continues from that id. |
| The Node server | `@hono/node-server` | Runs the Hono app on Node's HTTP server. The root package's `pnpm api` listens on `127.0.0.1:8787`. |
| The stream helper | Hono `streamSSE` | `streamSSE` from `hono/streaming`. The handler uses `writeSSE` to send a frame, `sleep` to wait between polls, and `onAbort` when the browser leaves. |
| The dev proxy | Vite proxy | The frontend package's `pnpm dev` forwards `/api` to the API. The stream response is marked so the proxy does not hold it back. |
| The browser buffer | `localStorage` | The console's own copy of the lines it has shown, so a refresh can draw them before the server answers. |

Each frame uses the default event name, `message`. The kind of the line is inside the JSON, not in a custom event name. A custom name would not call `onmessage`. The JSON has the id, time, level, source, kind, summary, body, stack, job id, and `bodyOmitted` when the body was left in the database.

On connect, the stream subscribes to in-process events first, then sends the recent kept rows, then polls `events` every 500 ms for rows written by any process. `Last-Event-ID` resumes after the last id the browser names, when that row is still stored. The response is `text/event-stream`, with `cache-control: no-cache` and a connection that stays open.

## Routes

The root package's `pnpm api` serves these on `127.0.0.1:8787`. The frontend package's Vite dev server proxies `/api` to that port. The two packages and their commands are listed in [get-started.md](get-started.md).

| Method and path | What it does |
| --- | --- |
| `GET /api/events` | Recent kept rows that are not dismissed. `limit` defaults to 200 and stops at 400. A long body is omitted. |
| `GET /api/events/stream` | The live feed. In-process events arrive at once. Kept rows from any process arrive on the poll. |
| `GET /api/events/:id` | One kept row, including a long body. A missing or dismissed row is 404. |
| `POST /api/events` | A line from the page. It is stored unless `keep` is false. |
| `POST /api/events/clear` | Body `{ "section": "info" \| "errors" \| "all" }`. Marks matching rows dismissed. |
| `GET /api/jobs/current` | The job running in this API process, or `{ "job": null }`. |
| `POST /api/jobs` | Starts `models`, `scenarios`, `benchmark`, `evaluate`, or `import` in this process. Returns 202. A type that is already running returns that job. |
| `POST /api/jobs/cancel` | Cancels a job running in this process. Optional body `{ "id": "..." }`. |

`POST /api/jobs` can start a benchmark or an evaluation. That spends the same work as the matching shell, including a cloud call when the type is `evaluate`.

## What is stored

| Place | What is kept | What Clear does |
| --- | --- | --- |
| `events` | Kept lines: log text, warnings, errors | Sets `dismissed`. The row stays. Reads skip it. |
| `jobs` | One document per run, latest progress, cancel reason | Nothing. The run record stays. |
| Browser cache | The lines on screen, including live-only lines, and the last status | Removes the matching lines. They are not marked. |
| Nowhere | Live progress from a process the browser is not connected to | Already absent. |

Field lists for `events`, `jobs`, and the console fields on the settings document are in [mongodb.md](mongodb.md).

## Console settings

The settings document holds one `console` object. A document saved before the console existed is filled with these defaults when it is read.

| Field | Default | Allowed |
| --- | --- | --- |
| `theme` | `dark` | `light`, `dark`, `match` |
| `heightPx` | 280 | 160 to 640 |
| `keepLast` | 10 | 1 to 200 |
| `maxLength` | 240 | 40 to 4000 |
| `titleLength` | 80 | 16 to 240 |
| `fontSize` | 12.5 | 10 to 18 |
| `showTimestamps` | true | |
| `autoScroll` | true | |
| `showErrors` | true | |
| `showStacks` | true | |
| `filter` | `both` | `info`, `errors`, `both` |
| `sources` | all on | `frontend`, `backend`, `process` |

The Settings page edits this object. The open or closed drawer, and the lines in the browser cache, stay on this machine.
