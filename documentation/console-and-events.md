# Console and events

This page is how LM Benchmark hosts the console and the event feed. The panel itself is [console.md](console.md). The feed, without this app's names, is [event-system.md](event-system.md). Collection fields are in [mongodb.md](mongodb.md).

## Host

`Console` in `frontend/console/` only renders what it is given. It does not import settings, jobs, or `shared/types`.

`ConsoleHost` in `frontend/components/ConsoleHost.tsx` is the app wrapper. It reads the `console` object from the settings status, or `defaultConsoleSettings` when that status is missing. It resolves `theme: "match"` to `light` or `dark` from the app color scheme, translates `labels` with `useTranslation`, and renders `Console`. Keys live under `console.*` in `frontend/locales/en.json`. The host also owns the console height. Until settings load, it uses the last height saved in the browser, or the default when that cache is missing. It then shows `heightPx` from settings, clamped to the current page, and saves a new height when a drag ends or a double-click restores the default.

`match` with a color scheme of `auto` follows `prefers-color-scheme`. `match` with `light` or `dark` uses that scheme. `light` and `dark` pass through.

`useConsoleFeed` owns the browser cache, the history request, the `EventSource`, the filter, and Clear. The saved filter is the initial filter. Changing the saved default resets the toolbar filter. Until that happens, the toolbar filter is session state.

The messenger service switch lives on `console.messenger`. It defaults to on. While it is on, the host opens the stream and the notification pull after the API and MongoDB checks succeed. While it is off, those pulls stop, the health poll stops, and the stream closes unless a job is already running. A job that is already running may finish. When that job ends, the stream closes if the messenger is still off. Turning the messenger back on starts the stream, the history request, the notification pull, and the health poll, and catches up from MongoDB. Services still write logs, notifications, jobs, and data while the messenger is off. Terminal shells stay independent.

| Piece | File | Role |
| --- | --- | --- |
| Panel | `frontend/console/` | Draws the drawer. Types, options, and pure helpers live here. |
| Host | `frontend/components/ConsoleHost.tsx` | Settings, theme, labels, messenger gate. |
| Feed | `frontend/hooks/useConsoleFeed.ts` | Cache, history, stream, filter, Clear. |
| Messenger | `frontend/code/messengerStore.ts` | Switch and timer values from settings. |
| Job watch | `frontend/code/jobWatchStore.ts` | One `GET /api/jobs/current` timer for the app. |
| Cache | `frontend/code/consoleCache.ts` | `localStorage` for the lines and the last status. |
| Reporter | `frontend/code/consoleReport.ts` | `reportConsoleMessage` and `reportConsoleError`. |
| Map | `frontend/code/consoleMap.ts` | A frame becomes a message or a header tone. A `status` frame is not a row. |
| Boundary | `frontend/components/AppErrorBoundary.tsx` | Wraps `Outlet` only. `fallback` is `null`, so the console stays mounted. |
| Settings form | `frontend/views/ConsoleSettings.tsx` | First section on the Settings page. Saves the whole `console` object. |
| Publisher | `backend/services/process/feed.ts` | `publish`. Fans out in this process. Queues a store write when `keep` is true. |
| Event routes | `backend/routes/events.ts` | History, the stream, one body, a client event, and Clear. |
| Job routes | `backend/routes/jobs.ts` | Current job, start, and cancel for work in the API process. |

The host sits under the main content in `frontend/components/Shell.tsx`. There is no context provider and no fetch interceptor. Later views call `reportConsoleMessage`. They do not reach into the component.

One job watch serves the app. `useRunningJob` reads that shared answer. The interval is the Job check setting. Update models uses the same watch. `waitUntilJobEnds` keeps its own wait loop and uses the Job wait setting.

## Messenger, stream, and pulls

The messenger service is the console delivery path. It is not a separate process. `pnpm api` hosts the stream. The browser opens and closes that stream, and it runs the pulls.

```mermaid
flowchart LR
  shells["Terminal shells"]
  api["API process"]
  db[("MongoDB")]
  ui["Browser UI"]

  shells -->|"save logs, jobs, data"| db
  api -->|"save logs, jobs, notifications, data"| db
  db -->|"Log check pull"| api
  api -->|"push stream"| ui
  ui -->|"pull Health, Notifications, Job check"| api
```

A shell and `pnpm api` are different processes. A shell calls the same service `run(options)` the API calls. It does not call the HTTP API. Kept shell logs reach the browser only after the API reads them from MongoDB and pushes them on the stream.

| Part | What it is |
| --- | --- |
| Terminal shells | `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, `pnpm import-data`. Each is its own process. |
| API process | `pnpm api`. Serves the UI. Runs the same jobs when the UI starts them. |
| MongoDB | Stores results, jobs, `events`, `notifications`, and settings. |
| Messenger service | The UI delivery path: the event stream, the notification pull, and the health poll. |
| Browser UI | Pages plus the console. |
| Health check | Browser timer that asks whether the API, MongoDB, and sometimes LM Studio are up. |

### Stream

There is one stream. It carries log lines and live job status. The browser uses `EventSource` on `GET /api/events/stream`. The API pushes frames on that open request. The browser does not poll the stream.

| From | To | Kind | What moves |
| --- | --- | --- | --- |
| API process | Browser | Push stream | Logs and live job status, over Server-Sent Events. |
| API process | MongoDB | Pull, Log check interval | Only while that stream is open. Reads new `events` rows, and the running job progress. |

The backend does not pull from the UI. The default Log check interval is 500 ms.

While the messenger is on, the stream opens after the API and MongoDB checks succeed. While the messenger is off, the stream opens only while a job is already running, then closes when that job ends.

### Pulls

| From | To | Default interval | Request | Stops when messenger is off |
| --- | --- | --- | --- | --- |
| Browser | API | 3 s | `GET /api/notifications` | Yes |
| Browser | API | 20 s | `GET /api/health` | Yes |
| Browser | API | 1 s | `GET /api/jobs/current` | Yes, unless a job is still running |
| Browser | API | 500 ms, only while a UI job is waiting | `GET /api/jobs/current` from `waitUntilJobEnds` | The wait loop uses Job wait |
| API | MongoDB | 500 ms, only while the stream is open | Log check: new `events` rows and stored job progress | Yes, once the stream closes |

The intervals above are the defaults. Settings can change them. See [Settings](#settings).

### Other traffic

| From | To | Kind | What |
| --- | --- | --- | --- |
| Browser | API | One request | Page data, settings, and console history |
| Browser | API | Request | Start job, cancel job, save settings |
| Browser | API | Request | Post a frontend warning or error into the log |
| Browser | API | One request | Notification list after the messenger turns off, and after a reload while it is off |
| Terminal shell | Terminal | Local print | `follow()` prints that shell’s log about once a second. The UI is not involved. |
| Browser | LM Studio | Request, only if the API is down | Direct model-list check |

Page loads are ordinary API requests. They stay available while the messenger is off.

### Messenger on and off

| | Messenger on | Messenger off |
| --- | --- | --- |
| Stream | Opens after API and MongoDB are up | Closed, unless a job is already running |
| Notification pull | On the Notifications interval | Stopped |
| Health poll | On the Health interval | Stopped |
| Job check | On the Job check interval | Stays only while a job is still running |
| Services | Write logs, notifications, jobs, and data | Same writes continue |
| Action buttons | Follow the lock and health rules | Disabled |
| Pages | Readable | Readable |
| Console notices | Normal list | Newest “Messenger is not running.” and “Actions need the messenger service.” stay locked |

## Browser cache

| Key | What it holds |
| --- | --- |
| `lm-benchmark.console.open` | `"true"` when the drawer is open. Anything else, including a missing key, leaves it closed. |
| `lm-benchmark.console.buffer` | The lines on screen and the last status tone and detail. |
| `lm-benchmark.console.heightPx` | The last console height from settings. The host uses it on the first paint so the panel does not open at the default and then jump. |

The cache holds about 400 lines. Writes wait about 200 ms so a burst is one save. Clear writes immediately. Dismissed lines are left out of the saved JSON. They are not stored with a flag. If the browser refuses the save, the cache keeps the newer half, and if that still fails the key is removed. Database rows are unchanged.

Live lines survive a refresh only while this cache still has them.

## Page reports

`reportConsoleMessage` hands a line to the feed. Until the feed is mounted, the line waits in memory and is delivered when the reporter is set.

`reportConsoleError` builds an `error` line from `frontend` and reports it. `window` `error` and `unhandledrejection` both call it.

The feed shows the line at once. A `warn` or `error` is also posted to `POST /api/events` with `keep: true` and the same id. The posted source is `frontend`. An `info` or `debug` line from the page stays in the browser and is not posted.

A failed `EventSource` is not reported. The browser reconnects on its own. A failed history or clear request is reported.

## Stored events

Kept lines live in the `events` collection. `publish` in `backend/services/process/feed.ts` is the single send. Listeners in that process receive the event immediately. A kept event is queued and written about every 200 ms, or sooner once 40 events are waiting. A failed write is logged and does not throw into the workflow.

The stored row is an `EventDocument`: `_id`, `jobId`, `time`, `level`, `source`, `kind`, `summary`, `body`, `stack`, and `dismissed`. A new row starts with `dismissed: false`.

A body longer than 8000 characters is omitted on the stream (`body: null`, `bodyOmitted: true`). `GET /api/events/:id` returns the full body. A missing or dismissed row is 404.

| Place | What is kept | What Clear does |
| --- | --- | --- |
| In-memory list | The lines on screen, including live lines | Sets `dismissed` on the matching lines so a later frame with that id does not return. |
| Browser cache | Those lines and the last status | Removes the matching lines. The write is immediate. |
| `events` | Kept lines | `POST /api/events/clear` sets `dismissed: true`. The row stays. Reads skip it. |
| `jobs` | One document per run, with the latest progress | Nothing. |

Info dismisses `info`, `debug`, and `running`. Errors dismisses `warn` and `error`. All dismisses every row that is not already dismissed.

## Routes

`pnpm api` serves these on `127.0.0.1:8787`. The frontend dev server proxies `/api` to that port and marks the stream response so the proxy does not buffer it.

| Method and path | What it does |
| --- | --- |
| `GET /api/events` | Recent kept rows that are not dismissed. `limit` defaults to 200 and stops at 400. A long body is omitted. |
| `GET /api/events/stream` | The live feed. In-process events arrive at once. Kept rows from any process arrive on the Log check poll. While a stored job is running, the stream also pushes a status frame when that job's progress changes. |
| `GET /api/events/:id` | One kept row, including a long body. A missing or dismissed row is 404. |
| `POST /api/events` | A line from the page. Stored unless `keep` is false. Returns the frame with 201. |
| `POST /api/events/clear` | `{ "section": "info" \| "errors" \| "all" }`. Sets `dismissed`. |
| `GET /api/models` | Stored models. `filter` is `active` (the default), `inactive`, or `all`. Includes overview counts and the last refresh time. Does not call LM Studio. |
| `GET /api/models/:id` | One stored model by document `_id`. A missing id is 404. |
| `GET /api/jobs/current` | The job running in this API process, or a stored job whose state is `running` and whose process is still alive, or `{ "job": null }`. A stored job with no process id does not count. |
| `GET /api/benchmark/catalog` | Scenarios that are not marked for deletion, and the active models. Each scenario includes whether it has a result and the newest matching result time. Does not call LM Studio. |
| `POST /api/jobs` | Starts `models`, `scenarios`, `benchmark`, `evaluate`, or `import` in this process. Returns 202. The same type already running in this process returns that job. Any other live workflow returns 409. A benchmark body may include `dryRun`, `action` (`run` or `update`), `scenario`, `scenarios`, and `models`. An omitted or empty list means every non-deleted scenario or every active model. `scenario` and `scenarios` together are rejected. |
| `POST /api/jobs/cancel` | Cancels a job in this process. An optional body is `{ "id": "..." }`. |
| `GET /api/notifications` | The newest notification rows. `limit` defaults to 50 and stops at 200. Newest first. |
| `POST /api/notifications` | Stores one notification and returns that row with 201. |
| `POST /api/notifications/seen` | `{ "ids": ["..."] }` marks those rows seen. An empty body marks every unseen row. |
| `POST /api/notifications/clear` | Deletes notification rows. An optional `{ "keep": ["..."] }` leaves those ids. |
| `DELETE /api/notifications/:id` | Deletes one notification row. |

The stream uses Hono `streamSSE` (`writeSSE`, `sleep`, `onAbort`). Frames use the default event name `message`. On connect the handler subscribes first, replays recent kept rows, then polls. `Last-Event-ID` resumes from the stored row with that id when the row is still there. A named id that is no longer stored replays a shorter recent list. An empty replay sets the poll cursor to the current time.

`POST /api/jobs` for `benchmark` or `evaluate` does the same work as the shell, including a cloud call for evaluate. The console has no button for this route.

## Shell and API process

A shell and `pnpm api` are different processes. They do not share listeners.

`log(line)` on a job pushes the shell queue and, when the line is not blank, publishes a kept `text` event. A blank line is printed by the shell and is not published. `follow` prints that queue about once a second. It does not talk to the browser.

`publishStatus` sends `kind: "status"` and `keep: false`. The body is JSON: `state`, `model`, `scenario`, `unit`, `total`, `label`, `error`, `cancelReason`. The feed turns `state` into the header tone. `running` and `cancelling` are busy. `error` is error. `cancelled` is warning. Anything else is ready. The header detail is the model name, or the scenario when the model is empty, then ` · ` and `unit/total`. The label is not that detail. A frame without both counts leaves the current detail in place, unless the tone is busy and the job id is new, which clears it. The detail stays for `progressHoldSeconds` after the last progress frame, then clears. The default is 300 seconds. The allowed range is 30 to 3600. The console header stays stream-only.

A models fetch, the benchmark line for the scenario that is running, and an evaluation scenario header are published at level `running`. Progress ticks stay status events. They are not log rows. Each progress tick also writes the latest progress to the job document.

- The shell still prints its log.
- Kept lines from the shell show in an open console after the batch lands and the stream polls.
- While the stream is open, the API reads the running job and pushes a status frame when that stored progress changes. A terminal benchmark or evaluation can update Busy and `model · 3/10` in the console.

`POST /api/jobs` runs the workflow in the API process, so kept lines and live ticks both reach an open console immediately. Starting the same type that is already running in this process returns the existing job. Starting any other type while a live workflow exists, including a shell whose process is still alive, returns 409.

One job document records the run. Progress replaces the previous progress. Stored states are `running`, `finished`, `error`, and `cancelled`. While a cancel is in progress the live status says `cancelling` and the stored state stays `running` until the work function returns. `cancelReason` is `user`, `timeout`, or `error`. A user cancel stores `user`. A thrown failure stores `error`.

## Service status

The shell and the pages share one health poll. The interval is the Health setting, default 20 seconds. The shell checks the API and MongoDB before it opens the event stream or the notification poll. The messenger switch is an extra gate on top of that check. Pages open and fetch their data immediately. They do not wait for the first health reply.

`GET /api/health` returns 200 while the API process is up, including when MongoDB or LM Studio is down. The body is `api`, `mongodb` (`ok` or `down`), and `lmstudio` only when the query asks for it.

While the messenger is on, and while the API request fails or the API reports MongoDB down, the stream and the poll stay closed. The shell tries again on the next poll and does not log each refused connection. When the API and MongoDB are both up, the stream and the poll start.

While the messenger is off, the health poll is off. The console may show Ready. A failed page request shows the usual unavailable line or console error. Lists do not auto-reload after a service comes back. A later visit, reload, or request loads them.

The host sets the header tone from that health report. It does not publish a status frame for a service warning. A running job still shows Busy. Otherwise an unreachable data server or MongoDB shows Error. A required LM Studio that is down or unknown shows Warning. The job Error or Warning returns when the service recovers.

The page stores the LM Studio base URL in `lm-benchmark.lmStudio.url` after a successful settings load. While the API is down, a view that needs LM Studio requests `{base}/api/v1/models` at that saved address. A failed fetch, including a refused connection, counts as down. An unknown LM Studio result also counts as down. Evaluate uses the provider chosen on that page.

One warning notification is kept for each problem. It is not inserted again while that notification is still in the list. Each of these rows uses `source` `health` and an id that starts with `local:`. The app does not remove or clear a notification on its own. Recovery leaves that warning in the list, updates the header status, and stops showing that warning in the title bar when it is no longer current. The title bar then shows the highest-precedence unread notification that is still relevant. A page that does not need LM Studio leaves an earlier LM Studio warning in the list. These four warnings stay in the browser. They are merged with the server list, newest first. Mark seen does not post an id that starts with `local:`. Clear all removes them. The next failed check adds a missing one again. The same console error line is not written again while that failure is still open.

- “The data server is not running.” The API request failed. This warning is sent first.
- “MongoDB connection is unknown.” The API is down. This warning is sent after the data-server warning. Both stay in the list.
- “MongoDB is not running.” The API reports MongoDB down.
- “LM Studio is not running.” The check reports it down, or the direct check failed.

Turning the messenger service off first stores two notifications, “Messenger is not running.” and “Actions need the messenger service.”, then saves the switch. The host reloads the notification list while the messenger is still on, so those rows appear before the poll stops. Each off writes a new pair. Turning it back on saves the switch, then stores “Messenger is now running”. Those rows stay in MongoDB until the user deletes them. While the messenger is off, the newest pair of off notices has `notDeletable` set. Clear and delete do not remove that pair. Older messenger notices and every other notification can still be deleted or cleared, and that request still reaches the API. After a reload while the messenger is off, the host reads the stored list once.

| Title | Rank |
| --- | --- |
| Messenger is not running. | 7 |
| Actions need the messenger service. | 5 |
| Messenger is now running | 0 |

Clearing the error log, clearing all logs, or clearing notifications sets a finished job Error or Warning header back to Ready and clears the detail. The cache stores that Ready status. A service Error or Warning stays while that service is still down. A Busy header stays while a job is running. Clearing Info does not change an error header. When the required services recover, the current page reloads its list.

## Refresh

1. The feed reads `lm-benchmark.console.buffer` and draws those lines and the last status. This is the first paint.
2. While the messenger is on, after the API and MongoDB checks succeed, it opens `GET /api/events/stream` and requests `GET /api/events?limit=200`. While the messenger is off, it opens that stream only while a job is already running.

The lists merge by id. A line already dismissed in memory stays dismissed. For a line the cache already has, the cached fields stay, and a body that was missing is filled from the incoming frame. The merged list is sorted by timestamp and cut to about 400 lines.

## Settings

Console options are fields on the application settings document, under `console`. There is no `console_settings` collection. The form is `frontend/views/ConsoleSettings.tsx`. It saves with `PUT /api/settings`. The Settings page renders that form and does not choose the fields. The panel never reads the document. A choice saves on change. A number saves on blur when it is inside the allowed range. A blank or out-of-range timer is rejected and is not saved. Height is saved from the console drag, not from that form. Writes are still accepted while a workflow lock is held, including the messenger switch. A missing messenger or timer value is filled from the default on read. A missing or out-of-range height is filled from the default on read.

| Field | Default | Allowed |
| --- | --- | --- |
| `theme` | `dark` | `light`, `dark`, `match` |
| `heightPx` | 280 | 280 to 1800. The default is the minimum. The Settings page does not show this field. The open console saves it when the top edge is dragged. A double-click on that edge restores 280. The page may display a smaller height when 80% of the window is below the saved value, and that clamp does not rewrite the saved value. |
| `keepLast` | 10 | 1 to 200 |
| `maxLength` | 240 | 40 to 4000 |
| `titleLength` | 80 | 16 to 240 |
| `fontSize` | 12.5 | 10 to 18 |
| `showTimestamps` | true | |
| `autoScroll` | true | |
| `showErrors` | true | |
| `showStacks` | true | |
| `filter` | `both` | `info`, `errors`, `both` |
| `progressHoldSeconds` | 300 | 30 to 3600 |
| `messenger` | true | |
| `healthSeconds` | 20 | 5 to 120 |
| `notificationSeconds` | 3 | 1 to 60 |
| `jobCheckSeconds` | 1 | 1 to 30 |
| `jobWaitMs` | 500 | 250 to 5000 |
| `logCheckMs` | 500 | 200 to 5000 |
| `sources` | all on | `frontend`, `backend`, `process` |

`ConsoleHost` copies these into the component options after resolving `match`. `filter` stays a separate prop.

## Notifications

The notifications channel in [console.md](console.md) is a second list. It is not mixed with the process log.

A `notifications` collection holds `_id` (UUID), `created` (ISO date), `level` (`info`, `success`, `warn`, `error`, or `running`), `title`, optional `body`, optional `source`, and `seen` (boolean, default false). The index is `created` descending. `running` uses the same blue as a busy header. There is no badge setting. Messenger service notices are stored rows with `source` `messenger`.

Every notification the console receives has a numeric `rank`. Higher means higher importance. Data server down is 10. MongoDB down or unknown is 8. Messenger is not running is 7. LM Studio down is 6. Actions need the messenger service is 5. Every other notification is 0. Stored rows do not keep `rank`. `toNotification` fills 0 when the field is missing. A browser notice may also set `notDeletable`.

A command writes one row when the whole run finishes, is interrupted, or fails. It does not write one row per benchmark unit or evaluation batch. The moments are:

- models refresh finished (`N models updated`), interrupted, or failed
- scenarios catalog updated (`N scenarios added or changed`), interrupted, or failed
- benchmark finished, interrupted, or failed, with the scenario when one was requested and a short result count or reason
- evaluation finished, interrupted, or failed, with the scenario when one was requested and a short score count or reason

A dry run still prints its plan and any problems. It does not insert a notification. The job document can still be recorded. `pnpm import-data` does not write a notification. The scenario status refresh inside a benchmark does not write a second scenarios row. The insert is one write in the service after the real work path. A failed insert is logged and does not fail the command.

A read returns the newest 50 rows. `ConsoleHost` maps each row with `toNotification` and passes the list and `unseenCount` to the console. Pure helpers (`toNotification`, `unseenCount`, `markSeen`, `removeNotification`, `clearAll`, `appendNotification`, `relativeTime`) live in `frontend/lib/notifications.ts`. `useNotifications` only keeps the in-memory list and can replace it. Neither imports the database.

The host fetches the rows on load. While the messenger is on and the API is up, it also fetches on the Notifications interval, default 3 seconds. The poll stays stopped while the API check is failing, and while the messenger is off. A fetch does not replace the list while a mark, delete, or clear is in flight. `onMarkSeen` updates `seen`. `onRemoveNotification` deletes one row. `onClearNotifications` deletes them all, except a row that is still `notDeletable`. Delete and clear still reach MongoDB while the messenger is off. The badge is `unseenCount`. The host passes `headerNotification` as the highest-precedence unread notification that is still relevant. When two unread notifications share the same rank, the newest one is chosen. A recovered service-down warning stays in the list and is skipped for that title-bar choice. Other notifications stay eligible until the user views or clears them. While the panel is collapsed, or open on the Log tab, the title bar shows that notification text and the unread count when any row is unseen. While the panel is open on the Notifications tab, the title bar hides both the unread count and the notification text. Opening that tab marks the rows seen and clears the count. A collapsed panel does not mark rows seen. The badge does not drop because new log lines arrive. Rows stay until the user deletes them. Seen is not deletion. Clearing notifications removes both the count and the title-bar text.
