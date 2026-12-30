# Console

The console is a controlled panel. It draws a message list and, when the host supplies one, a notifications list. It does not fetch, it does not catch errors, and it does not know which application it sits in. Strings, messages, status, and options all come in as props. The component calls the callbacks it is given and writes nothing itself.

## Placement

The panel is a full-width footer, flush to the bottom of the page. It starts closed. The host owns that open state and passes `open` and `onOpenChange`. Opening the panel grows it upward. The host owns the layout around it. The component fills the bottom slot.

The header is visible whether the panel is open or closed. The toolbar and the log appear only while it is open. While the panel is open and the host supplies the height callbacks, three dots sit at the center top of the title bar, the top edge uses the up-and-down resize pointer, and that edge can be dragged. A double-click on the edge calls `onHeightReset`. A collapsed panel does not show the dots and cannot be resized.

## Props

| Prop | Role |
| --- | --- |
| `messages` | The log lines, newest last. |
| `status` | `tone`, `word`, and `detail`. The component displays this. It does not invent a status. |
| `options` | Display options. See [Options](#options). |
| `labels` | Every user-facing string. See [Labels](#labels). |
| `open` / `onOpenChange` | Whether the drawer is open. |
| `filter` / `onFilterChange` | `info`, `errors`, or `both`. |
| `onClear(section)` | Hide one section. `section` is `info` or `errors`. |
| `onClearAll` | Hide both sections. |
| `onLoadBody(id)` | Optional. Called when a row whose body was left off the frame is opened. |
| `notifications` | Optional. The notification rows, newest first. |
| `unseenCount` | Optional. How many of those rows have `seen: false`. |
| `headerNotification` | Optional. The notification the title bar may show. When omitted, the component uses the first row. `null` leaves that space empty. |
| `onMarkSeen(ids?)` | Optional. Mark the given ids, or every row, as seen. |
| `onRemoveNotification(id)` | Optional. Remove one row. |
| `onClearNotifications` | Optional. Remove every notification row. |
| `heightMinPx` / `heightMaxPx` | Optional. The smallest and largest height the open panel may take while dragging. |
| `onHeightChange(heightPx)` | Optional. Called while the top edge is dragged. |
| `onHeightCommit(heightPx)` | Optional. Called when a drag ends on a new height. The host saves that value. |
| `onHeightReset` | Optional. Called when the top edge is double-clicked. |
| `onHeightCancel` | Optional. Called when a drag ends with no height change, or when the drag is cancelled. |

When the host omits `notifications`, the badge and the Log / Notifications switch stay hidden, and the panel behaves as the log only.

The host may include browser-only notices in that list. The panel draws them like any other notification. A row with `notDeletable` set has no delete control. Clear still asks the host to remove rows. The host keeps a `notDeletable` row.

## Messages

Each message has `id`, `timestamp`, `level`, `source`, `kind`, and `text`. Optional fields are `body`, `stack`, `bodyOmitted`, `dismissed`, and `jobId`.

| Level | Filter section | Mark |
| --- | --- | --- |
| `info` | Info | green |
| `debug` | Info | muted |
| `running` | Info | blue, the same busy color as the header |
| `warn` | Errors | amber |
| `error` | Errors | crimson |

| Kind | Drawing |
| --- | --- |
| `text` | A plain line. A multi-line body folds under the summary. |
| `markdown` | Simple markdown in the body: fences, paragraphs, inline code, and bold. No raw HTML. |
| `json` | Pretty-printed. |
| `think` | A folded reasoning block. It stays folded until opened. |
| `status` | Dropped before render. The host has already turned it into the header. |

`source` is a string. The sources the options know are `frontend`, `backend`, and `process`.

A row with `dismissed` set is not drawn. A row with `bodyOmitted` and no `body` yet calls `onLoadBody` when the user opens it.

## Notifications

Notifications are a second list. They are not mixed into `messages`. The shape is:

| Field | Meaning |
| --- | --- |
| `id` | Stable id. |
| `created` | ISO timestamp. |
| `level` | `info`, `success`, `warn`, `error`, or `running`. |
| `title` | Short line, such as a completion or a failure. |
| `body` | Optional longer text. |
| `source` | Optional label for where it came from. |
| `seen` | Whether the user has opened the list or marked it seen. |
| `rank` | Numeric precedence. Higher means higher importance. The host chooses `headerNotification` from this field. |
| `notDeletable` | Optional. When true, the row has no delete control. |

The row is compact: a level dot, the title, the source, a relative time, the optional body, and a delete control unless `notDeletable` is set. The list, including the empty line, uses the same monospace face and font size as the log. Info and success use the same green as an ordinary line. `running` uses the busy blue. Warn uses the warning color. Error uses the error color. Newest rows are at the top. The list stays until the host removes a row. While the panel is open and the notifications channel is showing, the unseen ids are passed to `onMarkSeen`, including a row that arrives during that view. A collapsed panel does not mark rows seen. Scrolling does not mark them. The badge does not change because new log lines arrive. An empty list shows `labels.emptyNotifications`.

## Header

Left to right, open or closed:

- a chevron and the console label, in one button that toggles `open`
- the unread count and the title-bar notification, except while the panel is open on the Notifications tab
- the progress detail when `detail` is non-empty, then the status word, then a colored dot

| Tone | Dot |
| --- | --- |
| `ready` | green |
| `busy` | blue |
| `warn` | amber |
| `error` | crimson |

The word is whatever string the host passed in `status.word`. The component does not decide that the header returns to Ready. The host does that for a finished job Error or Warning when the user clears the error log, clears all logs, or clears notifications, and only when the tone is not busy. A service Error or Warning stays while that service is still down. That clear also drops the progress detail.

When the panel is collapsed, or open on the Log tab, the text after the label is `headerNotification` when the host supplies it, otherwise the newest notification: title, source, and relative time, in the same type as that row. There is no status dot beside it. When that notification is missing, that space stays empty. The header does not show a log line.

An unseen badge sits next to the label when `notifications` is supplied and the unseen count is greater than zero. The badge shows while the panel is collapsed and while it is open on the Log tab. While the panel is open on the Notifications tab, the badge and the title-bar notification stay hidden. Opening that tab marks the rows seen and clears the count. Clearing the notifications removes both the count and the title-bar text.

`detail` is job progress only. The host passes a model or scenario name, then ` · `, then `unit/total`. The component displays that string and does not build it.

## Toolbar

Copy, Clear, and Clear All sit on the left. The filter sits on the right: Info, Errors, Both. It is a radio group.

| Control | What it does |
| --- | --- |
| Copy | Writes the filtered lines to the clipboard. See [Copy](#copy). |
| Clear | Calls `onClear` for the active section. Disabled while the filter is Both. |
| Clear All | Calls `onClearAll`. |
| Info | Shows `info`, `debug`, and `running`. |
| Errors | Shows `warn` and `error`. |
| Both | Shows every level. Clear does nothing in this state. |

When `notifications` is supplied, the toolbar also has a Log / Notifications switch. Log is the default and keeps the controls above. Notifications replaces the log with the notification rows and shows a Clear all control that calls `onClearNotifications`. Copy, Clear, Clear All, and the level filter stay on the Log side.

## Log

The log is `role="log"`. Newest lines are at the bottom. The font is monospace. Height and font size come from `options.heightPx` and `options.fontSize`. The host may pass a display height that is smaller than the saved height.

Each row is a grid: mark, time, level, then message. The time column is left out when timestamps are off. The tracks are fixed, so the message starts at the same place on every row, including rows revealed inside the earlier group. The source is not drawn.

The mark is a small dim dot when the row does not fold. A foldable row uses a right chevron when closed and a down chevron when open. Those are icons. Time is `HH:MM:SS` in muted text, with no brackets. The level is uppercase: INFO green, RUNNING blue, WARN amber, ERROR crimson, DEBUG muted.

An open fold sits under the message column. A hairline runs down the left of that block, and the body or stack sits to the right of the line.

While the view is pinned to the bottom and `autoScroll` is on, new lines scroll into view. The pin is the scroll position: within 24 pixels of the bottom counts as pinned. Scrolling up unpins the view. A jump control appears while it is unpinned and pins the view again. The scroll effect depends on the number of rows on screen.

An empty filtered list shows `labels.empty`.

## Folding

A foldable row starts with a right chevron when closed and a down chevron when open. The marker toggles only that row. A row that is not foldable shows a dim dot in that column.

A row is foldable when any of these is true:

- `kind` is `think`, `json`, or `markdown`
- the row has a `stack` or `bodyOmitted`
- `text` plus `body` is longer than `maxLength`

Think blocks and rows with a stack stay folded until the user opens them. Any other foldable row opens while it is the newest line, then folds once a newer line arrives. A row the user has opened or closed by hand stays that way.

Lines past `keepLast` fold into one button. The button uses the same mark column, a chevron, and `labels.earlier(count)`. It reveals the older lines. It is not a marker on a log row.

An open fold shows the body. Markdown and think bodies are rendered as markdown. JSON is pretty-printed. Any other body is plain text. When `showStacks` is on, an open row also shows its stack.

## Filters and sources

The filter runs after two earlier checks.

`showErrors: false` hides `warn` and `error` before the filter runs.

Source toggles hide `frontend`, `backend`, or `process`. A source the options do not name stays visible when any of those three toggles is on. If every known source is off, an unknown source is hidden too.

| Filter | Lines shown | What Clear hides |
| --- | --- | --- |
| Info | `info`, `debug`, and `running` | that section |
| Errors | `warn` and `error` | that section |
| Both | every level that survived the checks above | nothing; Clear is disabled |

## Copy

Copy writes the lines that pass the filter, including lines still tucked behind the earlier-messages button. A row that is currently open includes its body. When `showStacks` is on, an open row also includes its stack. When `showTimestamps` is on, each line is prefixed with `HH:MM:SS` in 24-hour form. The button label switches to the copied label for a short moment.

## Options

`options` is the object the component reads. `theme` on that object is already `light` or `dark`. A host that offers `match` resolves it to one of those two before rendering. `match` follows the host color scheme. The default theme is dark.

`filter` is not a field of this object. The host passes it as its own prop. A host settings record usually stores the default filter next to these fields. The usual default is `both`.

| Field | Default | Usual range |
| --- | --- | --- |
| `theme` | `dark` | `light` or `dark` after the host resolves `match` |
| `heightPx` | 280 | 280 to 1800 |
| `keepLast` | 10 | 1 to 200 |
| `maxLength` | 240 | 40 to 4000 |
| `titleLength` | 80 | 16 to 240 |
| `fontSize` | 12.5 | 10 to 18 |
| `showTimestamps` | true | |
| `autoScroll` | true | |
| `showErrors` | true | |
| `showStacks` | true | |
| `sources` | all on | `frontend`, `backend`, `process` |

The component does not load these values. The host passes the object.

## Labels

Every string on screen comes from `labels`. The component does not call a translation hook.

| Field | Use |
| --- | --- |
| `label` | The header title. |
| `expand` / `collapse` | The header button. |
| `copy` / `copied` | The copy button. |
| `clear` / `clearAll` | The clear buttons. |
| `clearNeedsSection` | The hint while Clear is disabled. |
| `info` / `errors` / `both` | The filter labels. |
| `filter` | The accessible name of the filter group. |
| `earlier(count)` | The folded older-lines control. |
| `expandBlock` / `collapseBlock` | A foldable row. |
| `jumpToLatest` | The jump control. |
| `empty` | The empty log. |
| `log` / `notifications` | The channel switch. |
| `channel` | The accessible name of that switch. |
| `clearNotifications` | Clear all on the notifications side. |
| `emptyNotifications` | The empty notification list. |
| `deleteNotification(title)` | The accessible name of a row delete control. |
| `unseen(count)` | The accessible name of the badge. |
| `resize` | The accessible name of the top-edge resize control. |
| `resetHeight` | The hint on that control for a double-click reset. |

## Helpers

These functions live with the component. They take plain values and return plain values. They do not read storage or application types.

| Function | Role |
| --- | --- |
| `visibleMessages` | Drops dismissed rows, status rows, hidden sources, hidden errors, and the inactive filter. |
| `matchesFilter` | Info is info, debug, and running. Errors is warn and error. Both keeps every level. |
| `inSection` | The same test, for a clear section. |
| `splitTail` | Splits the keep-last window from the earlier lines. `keepLast` is at least 1. |
| `clockTime` | `HH:MM:SS` in 24-hour form. An unparseable time is an empty string. |
| `isFoldable` | Whether a row gets a marker. |
| `copyText` | The clipboard string for the lines the caller passes, including open bodies and stacks. |

Markdown rendering splits fenced blocks and paragraphs and keys them by their place in the source. It does not insert raw HTML.

## What the component does not do

It does not write storage. It does not open a stream. It does not start work. It does not read settings. Clear, Clear All, open, filter, body load, height, and the notification actions are callbacks. The host decides what those callbacks persist.
