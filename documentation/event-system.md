# Event system

One process publishes events. Listeners open in that process receive each event immediately. An event marked `keep: true` can be stored and later replayed. An event marked `keep: false` is live only. It reaches the listeners of the process that published it, and it is not stored.

Any application can stand this feed up. The publisher does not know what draws the events.

## Publish

`publish(event)` is the single send. It fills `id` and `time` when the caller omits them, then hands the event to every in-process listener. Listeners run before any store write.

When `keep` is true, the event is also queued for optional persistence. The host may batch that write. A failed store write is reported and does not fail `publish` or the caller. When `keep` is false, nothing is queued.

| | `keep: true` | `keep: false` |
| --- | --- | --- |
| In-process listeners | Immediate | Immediate |
| Store | Queued | Not written |
| Other processes | Visible after the store is read back | Stay in the publishing process |

## Frame

A listener and a stream client see one frame:

| Field | Meaning |
| --- | --- |
| `id` | Stable id. |
| `time` | ISO timestamp. |
| `level` | `info`, `warn`, `error`, `debug`, or `running`. |
| `source` | Who sent it. Known sources are `process`, `backend`, and `frontend`. |
| `kind` | `text`, `markdown`, `json`, `think`, or `status`. |
| `summary` | The short line. |
| `body` | Optional longer text. `null` when the body was left in storage. |
| `stack` | Optional stack text. |
| `jobId` | Optional id the host attaches. |
| `bodyOmitted` | True when a long body was left in storage. |

`keep` is a publisher decision. It is not a field of the frame sent to the browser.

## Browser stream

The browser uses `EventSource` on a stream endpoint. The response is `text/event-stream`: one long HTTP response that carries a series of text events. Each frame uses the default event name `message`, so the browser delivers it to `onmessage`. The kind of the event is inside the JSON, not in a custom event name. A custom name would not call `onmessage`.

The browser reconnects after a drop and sends `Last-Event-ID`, the id of the last frame it received. The stream uses that id to continue when the matching stored row is still available.

## On connect

The stream subscribes to in-process events first, so a publish during the replay is not missed. It can then replay recent kept rows. It then polls the store for rows written by any process.

An empty replay still sets the poll cursor to the current time, so later kept rows are not skipped. A row already sent on this connection is not sent again.

## Long bodies

A body longer than a limit the host chooses is omitted on the stream. The frame has `body: null` and `bodyOmitted: true`. A separate fetch by id returns the full body. A missing row, or a row the host has hidden, is not returned.

## Persistence

Persistence is optional. The host chooses the store, whether a row can be marked dismissed, and how long rows are kept. Reads that feed the stream skip rows the host has hidden. Live events never enter the store.

The publisher and the store are separate. Losing the store write does not stop the in-process listeners that already received the event.

## More than one process

A worker and the process that holds the open listeners are different processes. They do not share the listener list.

- Kept events the worker writes show up in open clients after the store is polled.
- Live events the worker publishes stay in that process. Open clients of the other process do not see them.
- A host may also read a stored job document and push a live status frame when that stored progress changes. Those status frames stay off the stored event log.

A publish inside the process that holds the listeners reaches those listeners at once, whether the event is kept or live.
