# CHANGELOG

## 2026-12-31

### Backup, restore, and benchmark export

The `meta` collection holds one schema document with schema version `1`, the app version from the root `package.json`, and the last export timestamp. The document is created when it is missing. `pnpm export-data` writes `data/export/benchmark.json` with that metadata and the benchmark collections. `--path` writes another folder. `--dry-run` writes nothing. The file omits the data key and encrypted secrets. `pnpm import-data --json` reads that export, checks the metadata first, and does not migrate documents. MongoDB setup documents `mongodump` and `mongorestore`. The dump does not include the data key.

### Public data folders

Question folders and file results now live in `data/scenarios/` and `data/results/`. `pnpm scenarios` and `pnpm import-data` read those folders. Personal question sets stay gitignored under the same paths. `data/export/` is gitignored. The public data stays in the repo.

### Console notification count

The unread count in the console title bar sits farther from the Console label.

### Breadcrumb bar height

The breadcrumb bar is the same height as the collapsed console title bar. The breadcrumb text is centered vertically in that bar.

## 2026-12-30

### Sidebar selection

The active left-navigation item, including Settings, uses the accent color on the icon and label. It does not use a highlighted background.

### App version in the sidebar

The left navigation shows the version from the root `package.json` above Settings. The line above Settings lines up with the top of the collapsed console title bar. The selected Settings item uses the same full-width highlight as the other menu items. When the sidebar is collapsed, the Settings icon lines up with the icons above it.

### Node.js 26

The project pins Node.js 26.15.1 in `.nvmrc`. The root `package.json` requires Node `>=26.15.1`. GitHub CI uses Node 26.

## 2026-12-29

### Console height

The open console can be resized from its top edge. Three dots on the title bar mark that edge, and the pointer is the up-and-down resize arrow. The default height is 280 pixels and is also the minimum. The maximum is 1800 pixels or 80% of the page height, whichever is smaller. A double-click on the top edge restores the default. The height is stored on the settings document and is not shown on the Settings page. A collapsed console cannot be resized. When the page later becomes shorter, the console uses the smaller allowed height and leaves the saved value unchanged. The next load uses the last height on the first paint, so the panel does not open at the default and then jump.

### Messenger service notices

The console setting is named Messenger service. Each time that service is turned off, the app stores “Messenger is not running.” and “Actions need the messenger service.” before the switch is saved. Each time it is turned back on, the app stores “Messenger is now running”. Those rows stay in MongoDB until they are cleared. While the service is off, the newest off pair has no delete control, and Clear leaves that pair. Other notifications can still be deleted or cleared while the service is off.

### Settings switches

Boolean Settings options use a Switch. That includes Messenger service, the other console on/off options, and Show dry run.

### Messenger and console timers

Settings has a Messenger service switch, default on, and five timers: Health, Notifications, Job check, Job wait, and Log check. A blank or out-of-range timer is rejected. A new settings document stores those defaults. While the messenger service is off, the UI stops the event stream, the notification pull, and the health poll, unless a job is already running. The console shows “Messenger is not running.” and “Actions need the messenger service.” Action buttons stay disabled. Pages can still be opened and read. Appearance, language, and console settings stay writable. Turning the messenger service back on resumes the stream and the pulls. One shared job watch serves the app. Progress ticks write the job document, and an open stream pushes a status frame when that stored progress changes, so a terminal run can update the console header. Pages fetch their data without waiting for the first health reply.

## 2026-12-28

### Routes and breadcrumbs

The Results pair route is `/results/scenarios/{scenarioId}/models/{modelId}` and uses the scenario and model document ids. The Results breadcrumb shows Results, the scenario name, and the model name. Those names are plain text. Breadcrumbs no longer start with Data or Actions. Inference settings is at `/inference-settings`.

### Scenario prompt

Settings stores a default system prompt. The Actions page Scenario prompt shows that text and can edit it. A scenario created in the app receives a copy. Changing the default does not alter existing scenarios or delete their data. Changing a scenario’s own system prompt still wipes that scenario’s related data after confirmation. `pnpm scenarios` still writes a folder’s nearest `system.md`.

### Helper summaries

`pnpm scenarios` and `pnpm benchmark` no longer ask a helper model for a summary, and they no longer store that text. Import no longer copies `info.json` or `info.md` helper notes into MongoDB. Existing `scenarios_helper` meta documents and `helper_summary` fields on scenario documents are removed. Settings still saves the Summary model. No service uses that model.

### Console notifications

Every notification has a numeric `rank`. Data server down is 10, MongoDB down or unknown is 8, LM Studio down is 6, and every other notification is 0. When the console is collapsed, or open on the Log tab, the title bar shows the highest-precedence unread notification that is still relevant. When two unread notifications share the same rank, the newest one is shown. A data-server-down warning therefore appears over a MongoDB-unknown warning while both are unread. Opening the Notifications tab marks the rows seen and hides both the count and that text. Clearing notifications removes both. Service-down warnings keep the health source and a `local:` id. When a service recovers, a matching down warning leaves the title bar and stays in the list. Other notifications keep rank 0 and follow the same title-bar rules. The header status still follows the current health report.

When the data server is down, the console sends “The data server is not running.” first, then “MongoDB connection is unknown.” Both warnings stay in the list.

## 2026-12-27

### Console notifications

The console title bar always shows the newest notification while any notification exists, including while the panel is open on the Notifications tab. The unread count shows only until the user opens that tab in the current session. Opening the tab marks the rows seen, clears the count, and leaves the newest notification text in place. Clearing notifications removes both the count and that text. Service recovery updates the header status and leaves the earlier down warnings in the list. A page that does not need LM Studio also leaves an earlier LM Studio warning in place.

### Console status

The shell and the pages share one health poll, every 20 seconds. An unreachable data server or MongoDB sets the header to Error and keeps the event stream and notification poll closed. A required service that is down or unknown, including LM Studio, sets the header to Warning and shows the existing warning. Unknown LM Studio counts as down. A failed browser check of the saved LM Studio address counts as down. Evaluate follows the provider chosen on that page. A running job still shows Busy. Service warnings stay in the browser and are not published as status frames. When the required services recover, the current page reloads its list. Update models stays disabled until the data server, MongoDB, and LM Studio are ready. The notifications list uses the same monospace face and font size as the log. The same console error is not written again while that failure is still open. The shell loads settings once at startup. The console header shows the newest notification beside the Console label, and that space stays empty when there are no notifications. While the panel is open on the Notifications tab, the title bar hides the unread count and the newest notification. A collapsed panel keeps both visible and does not mark rows seen. A service recovery updates the header status and leaves the earlier down warnings in the list.

## 2026-12-26

### Results

The Scenario and Benchmark Model dropdowns keep a fixed width. Previous and Next stop at the first and last model. The Pin button and icon use the accent color while the current result is pinned. The system prompt uses the same primary ink as the rest of the transcript.

The Results reader follows the results mockup. `/results` opens the newest stored result. The pin bar sits under the subtitle. Scenario and Benchmark Model dropdowns sit under the pin bar. Previous and Next walk the models for that scenario and stop at the ends. View scenario, View evaluation, Pin, Delete result, and Delete all results for this scenario sit on the next row. The stats strip shows Finished, Total time, Average speed, Context used, and Inference. The transcript starts with the system prompt and then each turn, and the page scrolls. `GET /api/results` reads the catalog or one stored result. Delete result and Delete all results for this scenario hard-delete those documents and clear the matching evaluation coverage.

### Evaluation detail

Delete evaluation and Delete all evaluations for this scenario sit on the same row as Previous, Next, View scenario, View conversation, and Pin, on the right. If the view is not wide enough, those delete buttons move below the other actions. The Pin button and icon use the accent color while the evaluation is pinned.

Overview and Scores are underline tabs under the selection controls. The active tab has an underline. When Overview is taller than the body, the content fades out above the info bar. The bottom fade stays off when the overview fits, and it lifts at the end of the scroll.

The evaluation detail uses Overview and Scores tabs under the selection controls. Overview holds the summary, stats, takeaways, practical notes, and notes. Scores holds the Model Scores list. The chosen tab stays for the visit.

The docked list handoff is gone. Overview uses normal body scrolling when the summary is taller than the body, keeps the top fade, and keeps the body scrollbar hidden. Scores fills the body, the body does not scroll, and the list uses its own scrollbar. The shared list, column sorting, and row selection stay on Scores.

The Model Scores list sorts from its column headers, the same way as the Models and Scenarios lists. The table still opens in the stored row order. A new column starts ascending, the next click reverses the order, and Result does not sort. Search filters first, and the sort applies to the rows that remain. The sort stays for the visit.

## 2026-12-25

### Evaluation detail

The detail is a header, a scrolling body, and an info bar. The header is the scenario name, the business key, and the selection controls, and it stays visible. The header keeps 40px under those controls, and the Summary starts at the top of the body. Scrolling the body moves the summary and the notes up, and they fade into the selection controls at the top edge of the body as soon as they pass that edge. The list then fills the room between the header and the info bar. The body scrollbar hides completely and its gutter stays. The list scrollbar is the one that remains. Scrolling up from the top of the list brings the summary back. The list stays at least 500px and at most 3000px. On a shorter or taller view the block keeps those limits and the body scrollbar stays. Rows scroll inside the list and stop above the info bar.

## 2026-12-24

### Evaluation detail

The evaluation detail reads one score table. The breadcrumb ends with the scenario name. Back returns to the page that opened the detail, or to the list when there is no earlier page. The header is the scenario name and the business key. Delete evaluation and Delete all evaluations for this scenario sit beside the title. Previous, Next, View scenario, View conversation, and Pin sit on the next row. The scenario and evaluation-model menus are gone. The pin bar stays on the list. The stats figures sit together, with the info icon after them.

### Evaluations list

`/evaluations` is a list of stored score tables. It no longer opens the newest report. The subtitle is "Browse, search, and manage stored evaluations." A count under that line is the number of tables for the selected evaluation model. Search, category, and that count follow the Scenarios list. The evaluation-model menu lists provider and model pairs that have a score table, and it starts on the Settings pair when that pair has a table. Columns are Scenario, Status, Models, Top score, Evaluated, Pin, and Details. Status is completed, partial, or unstarted for the active models that have a result. Models is how many of those are named on the score table or in `evaluated_keys`, over how many answered. A row click highlights the row. Details and a double-click open the stored report. Pins stay on this list and open that report.

### Conversation

Every evaluation conversation uses the same sections. An older conversation that has no section marks still shows Instructions, Previous scores, and New transcripts, and leaves a missing block empty. The note under the batch title is the model count, the turn count, and the prompt and completion tokens when that batch stored them. A missing number is left out. Previous scores keep the models array behind the same toggle as the reply JSON. An open transcript leaves less space between a role title and its text than between that text and the next role, and it drops the benchmark stats footer. A code block uses a plain background and a hairline. The selected batch and the open sections are saved for that scenario, provider, and evaluation model, and they come back when the page is opened again.

The conversation page shows one batch at a time. The batch numbers select that batch. The heading is "Batch N of M" and is not a button. The page totals include the model count and the stored prompt and completion tokens. The prompt is labeled "Evaluation model prompt" and the reply is labeled "Evaluation model response". Each new transcript is its own row, named with the model key, and opens as user and assistant markdown. A JSON reply uses the section title "JSON", keeps the models array behind a toggle, and copies the full JSON.

## 2026-12-22

### Conversation

View conversation opens the stored evaluation trail. The title is the scenario name. The subtitle is the provider and evaluation model. A muted line gives the batch count and the prompt and completion tokens. The page scrolls, and a sticky row of batch numbers jumps to a batch and opens it. The jump scrolls after the batch is open, and the page leaves room under the last batch so its header can sit under those numbers. Batches start collapsed. Each batch is the user message and the reply. Instructions, previous scores, and new transcripts start collapsed. An empty score JSON says Empty. The reply JSON starts collapsed, with the models array behind its own toggle, and an open JSON block has a copy button. Back returns to the same score table. The page does not pin, delete, or run.

### Frontend

Screens live in `frontend/views/`. The folder was `frontend/views/`.

### Lists

Models, Scenarios, Update models, Benchmark, Evaluate, the evaluations score list, and the inference overrides list use one list. The header, row, and selection styles live with that list. A click still highlights one row, and Ctrl or Cmd click still adds or removes a row, on Models, Update models, Scenarios, and Evaluations. Benchmark and Evaluate still toggle a row from a click or a checkbox, move focus with the arrow keys, and toggle the focused row with Space. The focused row still has no border. Models and Update models no longer draw a blue focus border when the arrow keys are pressed. Benchmark and Evaluate open the keyboard rules from an info icon in the checkbox column header.

## 2026-12-21

### Lists

Models, Scenarios, and Update models can highlight more than one row. A click highlights that one row. Ctrl or Cmd click adds or removes a row. The highlights are for comparing rows. On Models, a plain click still opens that model's side panel. Esc closes the panel and leaves the highlights. On Evaluations, a selected model's name uses the accent color.

Benchmark and Evaluate use the same list controls. A click toggles a row and moves focus to it. Ctrl or Cmd click toggles a row. Arrow keys move focus and leave the checks as they are, whether one row is checked or several. Space toggles the focused row. The focused row has no border. Its background is a little darker than a selected row in the light theme and a little brighter in the dark theme. A checked row's name uses the accent color. An info icon beside the Benchmark title lists these rules, the same as Evaluate. Shift no longer extends a selection. Benchmark checkboxes match the Evaluate list. Settings checkboxes, including Show dry run and the console toggles, use that same box.

### Benchmark and Evaluate

Details on either list opens `/scenarios/:id` or `/models/:id`. Those pages are no longer opened under `/benchmark` or `/evaluate`. An old address of that shape redirects to the same page. Scrolling a scenario or model list keeps the column header over the rows.

### Lists

The column headers on Models, Update models, Scenarios, and Evaluations have a line on the top and bottom, the same as Benchmark and Evaluate. Scrolling the Models list keeps that header over the rows.

### Evaluations

View conversation sits with Pin, View scenario, Previous report, and Next report. It opens `/evaluations/:scenarioId/:provider/:model/conversation`. That page is a stub. Back returns to the same score table. The reader no longer shows the turn-by-turn trail. The column help describes the score meanings, including the edit-distance bands. A blank score stays an em dash. The page layout follows the evaluation mockup.

The reader is a top, the score table, and an info bar. The top includes the Model Scores title and search and lays out at its own height, with no scrollbar of its own. When the view is shorter than that top, the page scrolls. The summary, stats, takeaways, and notes stay in a 960px column. The score table and the info bar use the full content width. The score list is at least 500px, fills the room between the top and the info bar, and is no taller than that room or 3000px. The info icon under Summary and the column help open over the list and do not scroll the top. The info bar stays at the bottom of the view, with space above it. The stats line under Summary keeps the figures on the left and the info icon in its own column, on one line inside that column. Column headers share one style, and only Model and Result are capitalized. Pros, cons, and notes use the assessment type.

### Evaluate

Checked rows stay checked when search or the status filter hides them, and when the user opens Details and comes back. Clearing the filter shows those checks again. Run evaluation sends the checked rows that are on screen. With no checks on a side, that side is still every eligible row. When checks exist and none are on screen, Run evaluation stays disabled and the status line says the selected rows are hidden by the current filter. A plain arrow with zero or one visible check moves that visible selection and keeps hidden checks. The page layout follows the evaluate mockup.

Evaluate lists hide the scrollbar until the list is scrolled. Each list is at least 500px and at most 3000px. A complete status uses the primary text color. Details opens the scenario or model detail in place of the lists.

### Lists

Models, Scenarios, Update models, Benchmark, Evaluate, the evaluations score list, and the inference overrides table are at least 500px and at most 3000px. They fill the room under the page header, leave a gap above the bottom of the page, and do not lengthen the page. When that minimum passes the bottom of the view, the page scrolls. The scrollbar is hidden until the list is scrolled, then it hides again. The Models side panel still runs from the top of the page to the bottom. Results and the evaluation conversation, which are not built yet, use the evaluations layout: a top that lays out in full, a list with a 500px minimum and a 3000px maximum, and any bar under the list stays visible. Benchmark scenario controls are search, then All and None, then complete, partial, and none, as segmented toggles. All and None apply to the rows on screen. The model list is search, then All and None.

Evaluate status, the progress bar, and the scenario and model status words count a model when its key is on the score table or in `evaluated_keys`. A missing result link does not hide that score. The missing list opens under the status bar. The scenario and model lists fill the page and scroll inside the list. An active pin uses the same text color as a selected toggle.

## 2026-12-19

### Evaluations

The Evaluations page reads a stored score table. `/evaluations` opens the newest table at `/evaluations/:scenarioId/:provider/:model`. The scenario id is the document id. The scenario list is scenarios that have a score table. The evaluation-model list is the provider and model pairs saved in Settings, shown as "Grok · grok-4.3". The page does not show an item count. Summary, takeaways, practical notes, notes, and score prose render as Markdown. An assistant reply that is a JSON object is shown as formatted JSON. The stats strip shows models evaluated, the highest correctness, the fastest average tokens per second, the sum of benchmark answer time for the scored models, and the date the table was stored. An info icon on that strip explains each number. Model Scores columns are Model, tps, corr, qual, under, inst, use, faith, pros / cons / notes, and Result. The highest number in each numeric column is highlighted. A selected score row stays while the app is open. Pins store the scenario business key, the provider, and the evaluation model. Delete evaluation and Delete evaluation for all evaluation models ask, then remove the conversation and score table. Results stay.

### Evaluate

The Evaluate page lists saved evaluation models and runs Missing or All. Scenario columns are Scenario, Description, Status, Last evaluated, and Details. Model columns are Model, Status, and Details. All and None apply to the rows on screen. A status filter hides scenario rows. An info icon beside the title lists the keyboard rules. Arrow keys move focus. With one selected row, they also move the selection. With several, they move focus only. Shift plus arrow extends the selection. Space toggles the focused row. Search text, checks, sorts, and the Missing or All choice stay while the app is open. Details returns to Evaluate. Run evaluation and Dry run stay disabled while a workflow is running, while the data server or MongoDB is not ready, or while LM Studio is not ready and the chosen provider is LM Studio. All asks only when it would replace more than one stored score. A finished, interrupted, or failed run is one console notification. Dry run does not notify.

### Import

`pnpm import-data` stores provider `grok_api` and model `grok-4.3` when an imported evaluation or score table does not already name them. Stored evaluations and scores that had no provider were set to the same pair.

### Data views

Models, Scenarios, and Results say how many items are on the page, under the description. One item says "There is 1 model" or the matching singular for scenarios and results. Search and the other on-page filters do not change the Models or Scenarios count. The Models count follows Active, Inactive, or All. The Scenarios count follows Active or Inactive. Results count stored results for active scenarios and active models. The line is hidden while the list or the count cannot be loaded.

### Benchmark

Under the description, the page says how many scenarios and active models are listed, such as "There are 55 scenarios and 40 models." One of either uses the singular. Search and the status filter do not change that count.

The space under the status bar is larger before the search and selection controls. When the missing list is open, that space sits under the list.

The scenario list has a single-select control after search. The options are complete, partial, and none. Nothing is selected when the page opens. Choosing one shows only that status. Choosing it again shows every status. The filter hides rows and does not change which rows are checked.

### Update models

Under the last-refresh line, the page says how many models are stored, such as "There are 44 models." One model says "There is 1 model."

## 2026-12-18

### Benchmark

The Benchmark page chooses Missing or All. Missing is selected when the page opens and fills pairs that have no result. All replaces every pair in the selection and asks only when that would replace more than one stored result. The status line states the selection, the scenario and model counts, and the share of pairs that already have a result. A list control opens the scenarios that are still missing models. Scenario columns are Scenario name, Status, Description, Last run, and Details. Model columns are Display name, Status, and Details. Status is none, partial, or complete. Headers sort, and both lists start by name. Select all and Unselect all apply to the rows on screen. The page keeps the choice, the search text, and the checked rows while the app is open. Run benchmark and Dry run stay disabled while a workflow is running or the data server, MongoDB, or LM Studio is not ready. A finished, interrupted, or failed run is a console notification. A list that cannot load says "The benchmark list is unavailable."

### Models

The Models list has a parameter-total control after Active, Inactive, and All, then a publisher MultiSelect. The parameter buttons are 4B, 8B, 14B, and 15B+, with a lock on the right. The lock starts on and limits the control to one size. The open lock allows several sizes at once, and locking again keeps the size chosen last. The list shows models in any selected range. When none are on, every total is shown. 4B is 0 up to 5000000000, 8B is 5000000000 up to 9000000000, 14B is 9000000000 up to 15000000000, and 15B+ is 15000000000 and greater. The top of 4B, 8B, and 14B is excluded. 15B+ notes that it covers 15B and larger models, regardless of local hardware limits. The publisher control uses chips. Its choices are the publishers on the models in the current Active, Inactive, or All list, and they change when that list changes. No publisher selection shows every publisher. When those filters leave no rows, the list says "No models match."

### Scenarios

The Scenarios list columns are Scenario, Description, Questions, Results, Evaluation, Pin, and Details. Scenario is at least 320px wide and Description is at least 500px wide. Questions is the question count. Results is the count of results for active models over the active-model count, such as 17/40. Evaluation is completed, partial, or unstarted. A model counts when the Settings evaluation model's score row or evaluation record names that active model. A score without a result link still counts. Context size is not a column. Search matches the name, the business key, the description, and the category. Headers sort, starting by name, and that sort stays when the user leaves the list and comes back. A row click highlights the row and does nothing else. The highlight stays across navigation. The pin bar sits on the list. A pin opens the scenario detail page. Active and Inactive are a segmented control between search and Add. The inactive list hides Results, Evaluation, and Pin, and shows Status and Restore. Status reads active or inactive. Restore clears the mark and leaves the row in place as active. Pin and Details are centered. An inactive scenario opens read-only. Detail questions show the full text, rendered as Markdown when the question uses it.

The Models list uses the same kind of segmented control for Active, Inactive, and All. Its column sort stays when the user leaves the list and comes back.

The Models and Scenarios pin bars show only pins for active rows in the current filtered list. An inactive model or scenario cannot be pinned, and marking it inactive removes the saved pin. The Scenarios list has a category MultiSelect between Inactive and Add. Question markdown uses Mantine typography, so heading levels differ in size and the weight stays at 500. The context size field is 200px wide. A selected list row changes color only. The name keeps its own color and weight. The other cells use the primary ink at the same weight as an unselected row.

Add and edit share one form and save when the user leaves. The form has no section headings. Name is a short field. Description and the system prompt line up at the form width. Category and context size share a row. Placeholders are "e.g. Expense Builder", "Describe what this scenario tests...", "Optional system prompt for all questions in this scenario...", "Single-level category...", "Optional (0–128000)", and "Enter question text or Markdown...". The question box stretches down to the console. Name and category are required. The business key is `category/name`. Changing either updates that key and the documents that store it, and does not clear results. Changing questions, the system prompt, or context size asks before saving, then clears results, evaluations, scores, scenario stats, and pins. Inference overrides stay. Edit Cancel discards changes. Add Delete asks only after a question has been added, then discards the scenario that has not been saved. Add and edit do not stay on the browser history stack after the user leaves. The edit route for an inactive scenario fails. Routes use the document id. The detail page is where an active scenario is deleted. Edit and Delete there are outline buttons, with the description under the title. The system prompt uses the same text style as a question.

## 2026-12-17

### Console

The header shows the newest notification after Console. When that list is empty, it shows the newest log line as text only. On the right, job progress sits before the status word and the dot. Progress is the model or scenario name and the unit count, and it stays for five minutes after the last update. That hold is `progressHoldSeconds` on the console settings, from 30 to 3600 seconds.

Log rows are mark, time, level, and message. The source is not shown. The mark is a dim dot or a chevron icon. The columns share a fixed grid, including lines inside earlier messages. An open body sits under the message with a left rule. Info still includes running. A models fetch, a benchmark scenario, and an evaluation scenario header use that level.

The shell checks `GET /api/health` before it opens the event stream or the notification poll. While the API is down it retries every 20 seconds and does not log each refusal. One warning stays for the data server, MongoDB, or LM Studio. Those warnings live in the browser.

### Models

`paramEstimate` is removed. The total parameter count is `params_number`, an integer taken from the display name and then the Params label. A models refresh orders the saved list by that count, then by name, then by file size. Result snapshots and historic model lists store the same count. The settings suggestion for a largest or smallest LM Studio model uses it. Stored documents that had the old billions guess now store the integer count, and the old field is gone.

## 2026-12-16

### Models

The Models list shows the Active column only when the filter is All. An active cell says Yes. Show Keys keeps the model key under the display name. Column headers sort. Params is the raw label. Total sits beside it and shows the short form of `params_number`, such as 24B or 350M. That count is taken from the display name. Active markers such as A3B are ignored, and an expert pattern is used only when the name has no size. Params and Total sort by that count, then by file size. The list starts at the largest total, then the largest file. Update models uses the same columns and the same sort. Pin and Details do not sort. The settings suggestion for a largest or smallest LM Studio model uses the same total. The pin bar sits above search. A row click opens the side panel and does not pin. A double-click keeps that row selected and opens the detail page. Back to Models returns with that row selected and the panel open. The pin icon pins that row. A pin opens the model detail page.

The detail page opened from Benchmark uses the breadcrumb Actions, Benchmark, Models, and the model name, with Back to Benchmark. Its overview labels are Results, Evaluations, and Average TPS. The side panel uses Test Results, Evaluations, and Avg Speed.

Update models uses the same search text as the Models list. When models are stored and the refresh time is missing, the line says Last refresh unknown. When no models are stored, it says Models have not been updated yet. A refresh that cannot start is reported in the console. The page does not show a failure sentence for that job. A list that cannot load says the model list is unavailable.

### Settings

The Settings page follows the settings mockup for layout and labels, and keeps the app colors. A secret field stays blank. The eye shows only the characters being typed. Clear API token is a text control and removes the stored secret. The evaluation key field stays visible for LM Studio and edits the same token, with the note that the token is optional. Batch size is a whole number from 1 to 100. Evaluation timeout and chat timeout are whole seconds from 1 to 3600. Max tokens is a whole number from 1 to 128000. Show dry run defaults to off and hides the Dry run button on Update models and Benchmark. Remove deleted scenarios and Remove inactive models run without a confirmation step and write a console log line. The page does not explain the global lock. Saved still fades in the header and is not a notification.

### Inference settings

The Actions group lists Inference settings after Evaluate. The Benchmark page also opens `/inference`. The page edits inference for one active scenario and one active model. The form shows Temperature, Top p, Min p, and Context length. Context length comes from `GET /api/v0/models/{id}` without loading the model: the loaded length when the model is loaded, and the supported maximum as the slider ceiling. Sampler fields stay empty and read "LM Studio: default", because that response does not include them. Labels are words. Only values the user changes are stored. Reset removes that field, and the document is deleted when nothing overridden remains. Save and delete are immediate. The list is titled Scenario and model settings. While a workflow holds the lock, the form and Delete are disabled and the page stays readable.

A benchmark chat request sends Temperature, Top p, and Min p only when the user set them. Context length on the model load follows the pair override, then the scenario context size, then the Settings default, and is omitted when none of those is set.

### Pins

The Models list mounts the shared pin bar. A pin stores the model key and opens that model's detail page. The list has a pin column before Details. The button pins or unpins that row and does not open the side panel. A pinned row shows the pin filled. The bar sits on the page background, with no border, and does not include a control for the current item. The bar holds at most ten model pins. Pinning an eleventh drops the oldest. Detail and Update models do not pin.

The pin API is `GET`, `PUT`, `PATCH`, and `DELETE` `/api/pins`.

## 2026-12-15

### One document per run

Benchmark and Evaluate use Run and Update. Run fills a missing result, or scores a model whose result link still matches `scenario`, `key`, and `created` for the current evaluation model. Update replaces the selection. `pnpm benchmark --update` is Update. `pnpm evaluate --force` is Update. Both shells take repeated `--scenario` and `--model`. An empty selection means every eligible row.

A successful benchmark removes the previous result for that pair, inserts the new result, then clears that model's evaluation coverage. A failed unit leaves the previous result, evaluation, and score table. A successful evaluation removes the previous conversation and score table for that scenario, provider, and judge, then inserts the replacements. The Benchmark page still labels these actions Update and Refresh. Update starts Run. Refresh starts Update.

`pnpm import-data` reads `scenarios/` and `results/` only. When those files contain more than one document for an identity, the latest date is kept. A document already stored is left in place. An imported scenario stores `context_size` and does not store the old inference object. The index script deletes older duplicates before it creates a unique index.

### Cleanup and settings

The API schedules one cleanup pass five minutes after it starts listening. The delay is `maintenanceDelayMs` in `backend/services/config.ts`. The pass waits until no workflow is running, then removes deleted scenarios older than the retention and inactive models that nothing references. Retention `0` skips the scenario removal. A count of zero is quiet. A failure is written to the console and the pass does not repeat until the API starts again. A models refresh no longer deletes inactive models.

Marking a scenario sets `deleted_at` on that document and hard-deletes its results, evaluations, scores, scenario stats, inference overrides, and pins. Restore clears the mark and does not bring that data back.

Settings saves each control when it changes or when a valid field blurs. The Save button is gone. The deletion section is named Data. Its actions are Remove deleted scenarios and Remove inactive models, stacked. There is no button that removes only expired scenarios.

## 2026-12-14

### Selected rows

A selected list row uses a slate close to the row hover color. In dark mode that is `#2a3548` beside the hover `#1e2532`. The sidebar active item stays `#172554`.

## 2026-12-11

### Python scripts removed

The previous Python app under `benchmark/` is removed from this branch. The shells in `backend/shell/` remain the workflow. The Python app stays on `main` and in git history. `scenarios/`, `results/`, and `archive/` stay on disk for `pnpm import-data`.

A failed scenario-status refresh after a benchmark logs that the refresh failed. It no longer names `scenarios.py`.

## 2026-12-10

### Benchmark page

The Benchmark page selects scenarios and active models, chooses Update or Refresh, and starts the benchmark service through `POST /api/jobs`. An empty selection runs every active scenario or every active model. Dry run records a job and writes no transcripts. Run benchmark and Dry run stay disabled while any workflow is running. Each scenario row and each model row opens the existing detail view. Scenario edit stays on the same versioning rules. The page does not delete results. The selection, search, and mode stay when a detail opens and when the user leaves the page.

The benchmark service accepts `scenarios` and `models` in addition to one `scenario` id. The shell flags are unchanged. A missing id fails the job. One named scenario is stored on the job document. Several scenarios leave `scenario` null. `GET /api/benchmark/catalog` reads the current unmarked scenarios and the active models. It does not call LM Studio.

A benchmark or evaluation reads the scenario documents marked as catalog rows. It does not require the `scenario_catalog` meta document. That marker is written when `pnpm scenarios` saves the catalog. Import and the scenario editor store catalog rows without it.

## 2026-12-09

### Running workflow and scenario versions

The Scenarios list no longer deletes a scenario. Delete stays on the scenario detail page.

Editing a scenario that already has results inserts a new dated copy. That copy starts with status `none`, no last run, and does not keep historic models, the evaluation section, or the results placeholder. `pnpm scenarios` does the same when the question files change, and it does not mark the new copy complete from an older result.

`pnpm evaluate` treats a model as already scored only when the newest score links that model's newest result as `{ scenario, key, created }`. A new scenario version is scored on the next run. An imported score with no `results` list still covers an imported result that has no scenario version. `--force` still starts a blank score table.

While any workflow is running, the app refuses scenario saves, deletes, restores, and purges, and it refuses changes to LM Studio, evaluation, summary, benchmark, and deletion settings. Appearance, language, and the console stay available. The current job is the one in the API process, or a stored job whose state is `running` and whose process is still alive. A stored job with no process id does not lock the app. Starting a different workflow while one is live returns 409. Starting the same type again in the API process still returns that job.

The scenario editor shows each inference value, including the LM Studio default. A refresh control next to a value resets that value when it differs from the LM Studio default. The control stays disabled when the value already matches. Reset to defaults still clears every override.

### Scenario detail and edit

`/scenarios/:id` reads the current scenario. It shows the name, version, description, system prompt, questions, and whether inference is the model default or a stored override. Delete marks the scenario the same way the list does. Edit scenario opens `/scenarios/:id/edit`.

The edit page saves on its own. A copy that a live result already records is left in place, and the save inserts the next dated copy. A copy with no such result is updated in place. A result that has no scenario version does not freeze the copy. Questions can be added, removed, reordered, and undone until the page is left. Inference loads the options LM Studio exposes when it is running, without loading a model, and stores only values that differ from those defaults.

When the scenario folder already exists, the save writes that folder's `test.json`, question files, `system.md`, and `inference.json`. It does not create the folder and it does not change a parent folder. The question files stay on disk either way. A stored inference value of any name counts as custom on the scenario list. An empty inference object stays the default.

### Scenarios list

The Scenarios page lists the newest copy of each catalog scenario that is not marked for deletion. Search narrows the rows on screen. Version is the position of that copy among the copies that are not marked. Inference is Default or Custom. Delete marks the scenario. The page does not clear that mark.

Delete sets `deleted_at` on the scenario and on its results, evaluations, scores, and scenario stats. Reads that serve the app skip those documents. The documents stay until purge. Settings stores the retention in days, seeded at 365, and has Purge expired and Purge all. Purge also removes the scenario from the shared root stats and removes an inactive model when nothing else still references its key. A purged scenario path is remembered. `pnpm scenarios` does not insert it again, and it copies `deleted_at` forward when a marked scenario changes. `pnpm benchmark` and `pnpm evaluate` skip a scenario whose copies are all marked. The question files stay on disk. `mode` is unchanged.

## 2026-12-08

### Models

The Models page lists the models stored in MongoDB. Search narrows the rows on screen. Active, Inactive, and All choose which stored models are loaded. A row opens a side panel. Double-click or the arrow opens `/models/:id`. Update models lists active models. Refresh models and Dry run start the models job. Both stay disabled while any job is running.

`publisher` comes from LM Studio's model list and is stored on the model document. A model stays blank until the next successful refresh that lists it. That refresh also writes `last_models_refresh` on the `app_info` meta document. A dry run does not.

`GET /api/models` and `GET /api/models/:id` read MongoDB. They do not call LM Studio. Each model includes its result count, the number of score documents that include it, and `avg_tps` from its row on the newest root stats document when that row exists.

### Notifications

The console has a second list for short completion and failure messages. A badge next to the Console label shows how many are unseen. Log stays the default. Notifications shows the rows, a delete control on each row, and Clear all. Opening that list marks the rows seen. The rows stay until the user deletes them. The process log is unchanged.

A real `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, or `pnpm evaluate` writes one row when the whole command finishes, is interrupted, or fails. A dry run still prints its plan and does not write a row. `pnpm import-data` does not write one. The rows live in the `notifications` collection. `pnpm api` serves the list, mark-seen, delete, and clear.

### Console

The bottom panel is a console. It is closed until opened. Its theme and height are independent of the app theme. The default theme is dark and the log area defaults to 280px. Copy, Clear, and Clear All sit in the toolbar. Clear removes the Info section or the Errors section, whichever filter is selected, and it is disabled while Both is selected. Clear All clears both sections. Info includes info and debug. Errors includes warnings and errors.

Kept lines are stored in the `events` collection. Live progress is pushed on `GET /api/events/stream` and is not stored. The browser keeps a cache of the lines it has shown, including live lines. Clear deletes the matching lines from that cache and marks the matching database rows so they do not return. The rows stay in MongoDB. Job documents stay.

`pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, and `pnpm import-data` publish each log line as a kept event and record a job. The shell still prints the same lines. A running job can report its model, scenario, and unit. That progress is live only. The job document keeps the latest progress.

`pnpm api` also serves the event stream, `GET /api/events`, `GET /api/events/:id`, `POST /api/events`, `POST /api/events/clear`, `GET /api/jobs/current`, `POST /api/jobs`, and `POST /api/jobs/cancel`. `POST /api/jobs` starts a workflow in the API process. Starting one that is already running returns that job.

The Settings page has a Console section. Those values are saved on the settings document and passed into the console. The console does not read the document itself.

### Advanced settings

Cloud API keys, the LM Studio address and token, the evaluation provider and model, appearance, language, and the benchmark numbers are stored in the `settings` collection. The Settings page edits that document. A password field stays blank and the API never returns a secret. Keys are AES-256-GCM ciphertext. The data key file is outside the repository and outside MongoDB.

`pnpm api` also accepts `PUT /api/settings` and `GET /api/settings/models`. The model list is fetched from the provider and is not stored. An empty saved model is filled from that list. Grok suggests `grok-4.3` when the list contains it. LM Studio can score transcripts: the run unloads loaded instances, loads the chosen model, and unloads again when it finishes. Shells read the settings document. `GROK_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `API_TOKEN`, `LM_STUDIO_BASE_URL`, and `EVAL_BASE_URL` are no longer read. MongoDB still uses `MONGODB_URI` and `MONGODB_DB_NAME`. New score and evaluation documents store `provider`.

### Settings page

The Settings page shows the shell theme, the interface language, the judge configured in the service, and environment status. Theme and language are saved in the browser. The judge backend, model, batch size, timeout, and max tokens are read-only. Cloud keys and the LM Studio token are reported as configured or not configured. The page does not show the key. LM Studio's address and the MongoDB host and database are shown without credentials.

`pnpm api` serves `GET /api/settings` on `127.0.0.1:8787`. The Vite dev server proxies `/api` to that port. Start the UI with `pnpm dev` from `frontend/`.

### Application shell

The frontend has the workbench shell. A collapsible rail, breadcrumb, and closed console drawer wrap stub pages for the data and action routes. `/` redirects to `/models`. Settings can switch Light, Dark, and System, and the choice is stored in the browser. Shell strings come from `frontend/locales/en.json`.

## 2026-12-03

### UUID stored in `_id`

The document UUID is MongoDB `_id`. There is no separate `id` field. A new insert assigns the UUID. A replace of the same document keeps it. Compass shows `_id` as the UUID string.

### Shared collection types

`shared/types` holds the interfaces, enums, and types for the eight MongoDB collections. The frontend imports them as `shared/types`. The backend imports them with a relative `.js` path. Each document stores a UUID in `_id`. A new insert assigns one. An update of that same document keeps it. A new dated copy gets a new `_id`. The business keys are unchanged. `pnpm import-data` assigns `_id` when it inserts a document.

### Repository root

`backend/services/config.ts` finds the repository root by walking up from its own file until it finds `package.json` with `"name": "lm-benchmark"`. Removing `benchmark/` no longer breaks that lookup. The index script loads `.env` from the same root.

### MongoDB setup guide

`documentation/mongodb-setup.md` is the first-time database setup. Docker Compose starts MongoDB. The page also covers stopping and starting the container, logs, `mongosh`, and `pnpm import-data`.

## 2026-12-02

### Documentation describes the TypeScript shells

The user docs on this branch describe the shells in `backend/shell/` and the MongoDB writes those services make. Python commands, the file-cleanup workflow, `documentation/plugin.md`, and `documentation/grok-cli.md` are no longer part of the documentation. `README.md`, `AGENTS.md`, `documentation/get-started.md`, `documentation/lm-benchmark.md`, `documentation/summary-app.md`, `documentation/evaluation.md`, and `documentation/workflow.md` match the shells. The `main` branch still has the Python documentation.

### Frontend app

`frontend/` is a Vite, React, and TypeScript app. Dependencies are `@mantine/core`, `@mantine/hooks`, `@tanstack/react-table`, `@tanstack/react-virtual`, `lucide-react`, and `react-router-dom`. `MantineProvider` and `BrowserRouter` wrap the root. The `/` route renders a placeholder heading. CSS modules use Vite's defaults. `shared/types` is a TypeScript and Vite path alias, and no type files were added. Empty folders are `pages/`, `components/`, `hooks/`, and `lib/`.

`pnpm-workspace.yaml` includes the `frontend` package, so a root `pnpm install` installs it. Start the dev server with `pnpm dev` from `frontend/`.

## 2026-12-01

### Result and evaluation snapshots

A benchmark run inserts a new result document. It does not replace an older result for that model. The document stores the model key, the run time, a model snapshot (display name, context length, and the inference settings that were used), the inference settings, the questions, the scenario settings, and `scenario_version` when that scenario copy has a date.

An evaluation is inserted only when it references those result snapshots with `{ scenario, key, created }`. A batch that cannot make that link is not written. The score table is inserted as its own dated copy. Imported evaluations stay as they are. The one-time import is unchanged.

A scenario change to the questions, test, system prompt, or inference inserts a new dated scenario document. Category is the parent folder. The newest date is current. The models collection is still the current list only. Inactive models stay. `update` skips a model when the newest result is the same snapshot. An imported result has no scenario version and stays in place unless its questions, system prompt, or stored inference settings differ. `refresh` inserts another dated result. `backend/db/history.ts` lists older scenario, result, and evaluation copies.

### Imported file data into MongoDB

MongoDB is the source of truth for the Node commands. A missing document is missing. `pnpm import-data` reads `scenarios/`, `results/`, and `archive/` and inserts dated copies. The service is `backend/services/import/run.ts`. The shell is `backend/shell/import.ts`. `pnpm import` is pnpm's lockfile command and does not run this script.

JSON is the source. Markdown fills a transcript, evaluation, or score table only when the matching JSON is missing or incomplete. The date stored in the file is kept. A file with no date uses its modification time. Results, evaluations, scenarios, scores, and stats keep every dated copy. The newest parsed date is the current copy. The models collection is not versioned. Each result stores a snapshot of the model. Models that appear only under `archive/` are stored with `active: false`.

The import does not replace or delete documents already in the database. Evaluations match results by scenario, local model key, and local calendar day (`YYYY-MM-DD`). The files stay on disk.

`pnpm scenarios` still reads the question files and copies them onto the newest scenario document. Judge instructions stay in `documentation/instructions.md`.

### Converted scripts from files to MongoDB storage

`pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` now write through the storage interface in `backend/db/`. The file implementations remain in `backend/services/storage/` for later import or export. Question files stay on disk.

When a database document was missing, the read used the matching file. The import above removed that read. Nothing is deleted from the database. A model that leaves LM Studio stays stored with `active: false`.

`pnpm benchmark` and `pnpm evaluate` write one job document per run. The shell still prints the in-memory log. A dry run records that job and writes no transcripts or scores. A benchmark unit is written after that model finishes the scenario, and the transcript document is replaced last. An evaluate batch is written after it succeeds, and the score document is replaced last. Markdown is rendered from the stored records.

A job document has `id`, `type`, `state`, `scenario`, and `dry_run`.

### Added MongoDB

Docker Compose runs MongoDB 7 as `lm-benchmark-mongodb` on host port 10020. The database name is `lm_benchmark`, and the data volume is `lm-benchmark-mongo-data`. Setup is in `documentation/mongodb-setup.md`. `package.json` depends on `mongodb`.

`.env.example` lists `MONGODB_URI` and `MONGODB_DB_NAME`. `backend/db/connection.ts` reads `MONGODB_URI`. When `MONGODB_DB_NAME` is set, that name is the database. Otherwise the database is the path in the URI.

`npx tsx backend/db/setup-indexes.ts` creates the collections and indexes. It is safe to run more than once. It does not read or copy `scenarios/` or `results/`.

The collections are `models`, `scenarios`, `results` (one transcript per scenario and model), `stats` (one document per scenario, plus one root document), `scores` (the judge table, one document per scenario), `evaluations` (one judge conversation per scenario and judge model), `jobs`, and `meta`. Questions, the system prompt, inference settings, and the per-scenario helper summary are fields on the scenario document. The catalog helper and the latest hardware snapshot are the `meta` documents named `scenarios_helper` and `hardware`.

### Updated pnpm to 12.25.1

`package.json` sets `"packageManager": "pnpm@12.25.1"`. Corepack uses that version inside this repository. `pnpm install` rewrites the lockfile for that version and recreates `node_modules` because the virtual store length differs from pnpm 9. `pnpm-workspace.yaml` sets `allowBuilds.esbuild` to true so pnpm 12 runs the `esbuild` install script that `tsx` needs.

## 2026-11-30

### Node folder layout

Services, shell commands, `db/`, and `routes/` live directly under `backend/`. The React app folder is `frontend/`. `tests/backend/` and `tests/frontend/` are empty. The root `package.json` scripts are `lint`, `lint:fix`, `format`, `typecheck`, `test`, `test:backend`, and `test:frontend`. There is no build script.

### Node run and evaluate safeguards

`pnpm benchmark` treats a missing, null, or non-string chat reply as a failed unit and does not write that transcript. An empty string from the model is still a successful turn. Previous files for that scenario stay in place.

If an existing JSON file fails to parse, the Node services throw and leave it in place. That covers `models.json`, `stats.json`, `scenarios.json`, `results.json`, and the other JSON files those commands read before rewriting them. A missing file is still an empty start.

Ctrl-C on `pnpm benchmark` or `pnpm evaluate` sets the service abort flag. The current unit (one model on one scenario, or one evaluation batch) finishes or fails, then the service stops, unloads a loaded model, and the process exits 130. Finished units stay written. Root stats are updated from those units. Helper summaries and scenario-status refresh are skipped after a cancel.

A second `pnpm benchmark` or `pnpm evaluate` exits immediately while that command is already running. The lock files are `meta/benchmark.lock` and `meta/evaluate.lock`. A lock left by a dead process is reclaimed.

Node JSON writes whole numbers as integers. Context percent, stats lines, and durations share one half-even rounding function.

### Node evaluate backends

`pnpm evaluate` no longer lists `grok_cli`. Its backends are `grok_api`, `openai`, `gemini`, and `anthropic`. The Grok CLI plugin stays on `python benchmark/evaluate.py`.

### Benchmark service folder

The benchmark service lives in `backend/services/benchmark`. The shell stays `backend/shell/benchmark.ts`, and the service function stays `run`.

### Node benchmark command

The package script `run` is now `benchmark`. The shell file is `backend/shell/benchmark.ts`. `pnpm benchmark` does the same work as `python benchmark/run.py`. The service function stays `run`, matching the other shells. `benchmark:test` loads `.env.test`.

### Package script arguments

Modern pnpm forwards arguments directly. Do not use the extra `--` separator when calling the package scripts. `pnpm benchmark -- --dry-run` passes a bare `--` to `tsx`, which exits with `Unknown option: --` before `.env` is applied. Pass flags on the command: `pnpm scenarios --dry-run`, `pnpm benchmark --dry-run --scenario "bug/cam parsing"`, `pnpm evaluate --scenario "function/fetch weather"`.

### Node evaluate command

`pnpm evaluate` does the same work as `python benchmark/evaluate.py`. It sends each scenario's transcripts to the cloud backend in `backend/services/config.ts`, one batch at a time, and writes `results.json`, `results.md`, the judge conversation, `evaluation.json`, and the evaluation status in `test.md` only after that batch succeeds. A failed batch leaves the previous files in place. `--force` starts a new score table in memory and replaces the files only after the first batch succeeds. `pnpm evaluate --dry-run` prints the plan and does not call the cloud API or write files. `--scenario` limits the run to one results folder. `--batch-size` overrides the batch size.

The Node command does not include the Grok CLI backend. `grok_cli` stays on `python benchmark/evaluate.py`.

## 2026-11-29

### Node benchmark command

`pnpm benchmark` does the same work as `python benchmark/run.py`. It loads one model at a time, asks that model's questions, and writes each scenario only after that model finishes it. A failed load or a failed question leaves the previous files for that scenario in place. New JSON timestamps are ISO date-times. `meta/hardware.json` records the RAM baseline. System RAM comes from the operating system. `used_ram` still means that baseline rose by the spill threshold. A helper summary for a finished scenario is stored in `results/<scenario>/info.json`, and `info.md` is generated from it. After a real run, scenario status is refreshed with the scenarios service. `pnpm benchmark --dry-run` prints the plan and does not call LM Studio or write files. `--scenario` limits the run to one scenario id. `--force-mode` is `none`, `update`, or `refresh`.

### Node scenarios command

`pnpm scenarios` does the same work as `python benchmark/scenarios.py`. It rewrites `scenarios/scenarios.json` and `scenarios/scenarios.md`, keeps each scenario's mode, and gives a new scenario `update`. Status is `none`, `partial`, or `complete` against the active model list. A helper summary is stored in `scenarios/info.json`, and `scenarios/info.md` is generated from it. If the helper is unavailable, those info files stay as they were. The scenario list is written only after both files are ready. `pnpm scenarios --dry-run` prints the plan and does not call LM Studio or write files.

### Node models command

`pnpm models` does the same work as `python benchmark/models.py`. It fetches the LLMs from LM Studio, estimates parameter size the same way, sorts by parameter size, then name, then file size, and replaces `scenarios/models.json` only after that list is complete. A failed fetch or a failed write leaves the previous file in place. `pnpm models --dry-run` prints the plan and does not call LM Studio or write the file.

The shell starts the models service and prints its log lines. Non-secret settings live in `backend/services/config.ts`. The LM Studio URL, `API_TOKEN`, `EVAL_BASE_URL`, and the cloud API keys are read from the environment. The default scripts load `.env`. The `:test` scripts load `.env.test`.

### Development Plan

Starting on making changes to migrate the application from Python to NodeJS.

### Repository layout

Python scripts, plugins, and `requirements.txt` now live in `benchmark/`. `scenarios/`, `results/`, `archive/`, `meta/`, and `documentation/` stay at the repository root. `benchmark/config.py` resolves those folders from the repository root, so a run from any working directory uses the same files. `run.py` and `clean.py` call the `scenarios.py` next to them. `evaluate.py` reads `.env` from the repository root.

`frontend/` and `backend/` (`services/`, `db/`, `routes/`, `shell/`) are empty folders for the Node app.

## 2026-11-25

### Public README and license

The root README is the project introduction. Setup, modes, and cleaning details live in `documentation/get-started.md`. The project is MIT licensed.

### Judge API usage

`evaluate.py` stores judge request and token counts in `evaluation-<model>.json` under `usage`. The counts belong to that scenario. A later run adds to them. `--force` starts them over. A backend that does not report usage leaves the field out.

## 2026-11-19

### Keyed records and non-destructive runs

Run and evaluate now update records by model key. A normal run keeps historic results for models that are no longer on the active list.

- `scenarios/models.json` stays the active list. Only `models.py` replaces it, and it says so when it does. `clean.py` no longer calls `models.py`.
- `results/<scenario>/models.json` is the historic record. A successful test upserts that model key. A failure leaves the previous record in place.
- Scenario status is complete only when every active model key has its result file. Extra markdown files are not counted.
- `scenarios.py` keeps the mode already stored for a scenario.
- Root `results/stats.json` is rebuilt from scenario stats after a run that finished at least one test. A run with nothing to do leaves it alone.
- Helper-model text goes to `info.md`. `stats.md` and `scenarios.md` are generated from the recorded data.
- Helper model is `lfm2.5-1.2b-instruct`.
- Dry runs do not write hardware, results, or evaluation status.
- `evaluate.py` selects one backend, one key, and `EVAL_MODEL`. `grok_api` is the default. `evaluated_keys` in `evaluation-<model>.json` is the resume list.
- `EVAL_TIMEOUT` applies to the Grok API, OpenAI, Gemini, Anthropic, and the Grok CLI.
- The project requires Python 3.14.
- `documentation/lm-benchmark.md` is the project briefing for a cloud model. `documentation/summary-context.md` was removed. `documentation/summary-app.md` is the short summary.
- The three hand transcripts named `grok.md` are now `evaluation-grok-4.3.md`.
- `clean.py` archives transcript markdown and JSON, stats records, and copies of `info.md`, `results.md`, and evaluation files before it removes live records.
- `run.py` records the loaded LM Studio context, then the inference setting, then 16K. Each new transcript also gets a `<model-key>.json` with `system_prompt` on the object.
- `models.py` reads an `e4b` / `e2b` size in the model key.
- The RAM check is `spilled_to_ram`. True still means `used_ram`.
- The Grok CLI plugin sends the prompt with `--prompt-file`.
- Anthropic `max_tokens` comes from `EVAL_MAX_TOKENS` (8192).

## 2026-11-18

### Evaluation improvements

Made evaluation more reliable and easier to resume or extend.

- Conversation is now saved as `evaluation-<model>.json` after every successful turn (source of truth).
- On restart the script loads that file, detects which models are already scored, and continues with only the missing ones.
- If a final-ranking turn already exists and new models are found, that turn and everything after it are removed before continuing.
- Human-readable `evaluation-<model>.md` is always regenerated from the JSON at the end of a scenario.
- Added `evaluation.json` index that lists which cloud models have been used for the scenario.
- Added `EVAL_TIMEOUT` (default 600 seconds) for API calls.
- API usage stats (requests and tokens) are printed at the end of a run.
- Added `DEBUG` flag in `evaluate.py` and the Grok CLI plugin for extra logging.
- Updated documentation for Grok CLI install/auth/switching and the evaluation workflow.

## 2026-11-17

### Evaluation support

Added a way to rank model results with a cloud model.

- New `evaluate.py` walks `results/` and sends model result files in batches to a configured backend.
- Supports partial updates: if some models are already evaluated, only the missing ones are sent and the existing conversation is continued.
- Writes the final ranking to `results.md` and the full turn-by-turn conversation to `grok.md`.
- Updates the evaluation status section at the bottom of `test.md` (models evaluated / missing).
- Plugin system under `plugins/` with three backends:
  - `grok_cli` (default, uses SuperGrok subscription, no API fees)
  - `openai` (OpenAI-compatible: OpenAI, Grok API, Gemini)
  - `anthropic`
- Backend is selected by `EVAL_BACKEND` in `config.py`. No automatic fallback.
- Private keys go in `.env`. Public settings stay in `config.py`.
- Command-line options: `--scenario`, `--force`, `--dry-run`, `--batch-size`.
- Shared helpers in `utils.py` so `run.py` and `evaluate.py` can both update `test.md` without overwriting each other.

## 2026-11-02

### Project restructure and clean.py

Reorganized the project so the root stays clean and related files live together.

- Renamed scripts for shorter, single-word names:
  - `get_models.py` → `models.py`
  - `get_scenarios.py` → `scenarios.py`
  - `run_tests.py` → `run.py`
  - new `clean.py`
- Moved shared paths, connection settings, and defaults into `config.py`.
- Moved pure helpers into `utils.py`.
- Moved `models.json`, `scenarios.json`, and `scenarios.md` into the `scenarios/` folder.
- Moved root-level `stats.json` and `stats.md` into the `results/` folder.
- Moved `system.md` and `inference.json` into the `scenarios/` folder.
- Added three-level precedence for system prompts and inference settings:
  1. scenario folder (highest)
  2. group folder
  3. scenarios root (lowest)
- Added `clean.py` to archive and remove results for models that are no longer installed.
  - `archive` copies removed-model data into `archive/YYYY MM DD/` (never modifies live results).
  - `clean` / `clean_results` / `clean_stats` update the live results and stats only.
  - Command-line options override the defaults in `config.py`.
  - Always refreshes the model list first and scenario status at the end when cleaning.
- Updated README and get-started to match the new layout and commands.

---

### run.py 0.10.0 (formerly run_tests.py 0.9.0)

Changed the main loop from scenario-first to model-first.

- A model is loaded once and then run through every scenario that still needs it (respecting mode, ready status, and existing result files).
- The model is unloaded and reloaded only when the requested context length changes. Other inference settings are sent on the chat request and do not cause a reload.
- Scenarios for a model are sorted by context length descending so larger contexts are handled first.
- Added `unload_models()` helper. It is called immediately before every load (first load or context-change reload) so any stray models (for example from the Continue plugin) are cleared.
- Spill / peak RAM is now tracked per model across all scenarios it runs and written to `results/stats.json` / `results/stats.md`. The Used RAM column was removed from per-scenario stats.
- Helper model summaries are generated at the very end of the run, after all test models have been unloaded, so they do not interrupt a loaded test model.
- Per-scenario result files, stats merges, models snapshots, and test.md are still written as soon as a model finishes a scenario.

All existing mode, system-prompt, and inference behaviors are unchanged (now with the new precedence rules).

---

Added graceful Ctrl-C handling.

- KeyboardInterrupt is caught at the top level of the run.
- On interrupt the script prints a short message, calls `unload_models` to clear any loaded models, and exits cleanly (status 130) without a traceback.

---

After a successful run, automatically calls `scenarios.py` (if present) so `scenarios.json` and `scenarios.md` reflect the latest status without a manual step.