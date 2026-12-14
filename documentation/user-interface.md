# LM Benchmark User Interface

This document describes the layout, navigation, and behavior of each main view. Data rules are in [data-and-behavior.md](data-and-behavior.md).

## Overall layout

The shell is the same on every page. A collapsible left navigation panel sits on the left. A top bar contains the breadcrumb. The main content fills the remaining space. A bottom panel holds the console. The console is collapsed by default and can expand upward.

The left navigation has two groups.

**Data**

- Models
- Scenarios
- Results
- Evaluations

**Actions**

- Update models
- Benchmark
- Evaluate
- Inference settings

Each item has an icon. Data items use quieter list or document icons. Action items use icons that suggest starting work. When the panel is collapsed, only the icons remain. The active page is highlighted.

The breadcrumb shows names, not raw ids. All segments except the current page are links. Browser back and forward work normally.

The shell supports dark and light mode. The choice is remembered.

While a global process lock is held, the user can still open pages and read data. Buttons that start a long-running process are disabled. Controls that write scenarios, results, evaluations, inference overrides, or the settings a run reads are disabled.

Views other than Models show active models and their data only. They do not use the word inactive. The Models page is the exception and has its own filter.

## Console

The console is a full-width panel flush to the bottom of the window. It is closed by default.

When collapsed, the header shows the label "Console", a short preview of the newest message, a colored status indicator, and an expand control. Clicking the header opens the panel.

When open, the same header stays at the top. A thin toolbar contains Copy, Clear, Clear All, and a filter for Info, Errors, or Both. Clear hides the active section and is disabled while the filter is Both. Clear All hides both sections. The log shows the newest lines at the bottom. It auto-scrolls unless the user has scrolled up.

Long messages and older groups can be expanded or collapsed inline. Stack traces stay collapsed by default.

The console also has a notifications list. A badge on the console label shows the number of unseen notifications. The user can switch between the log and the notifications. Notifications are persistent messages such as "Benchmark completed" or "Evaluation failed". They remain until the user deletes them. While the notifications list is showing, unseen rows are marked seen and the badge clears. A running process may use the same blue as the busy status, on a log line and on a notification.

The console only displays information. It does not start work.

Clearing the error log, clearing all logs, or clearing notifications returns a finished Error or Warning header to Ready. A Busy header stays while a job is running. Clearing Info does not change an error header.

A view reports a failed action through one console notification. It does not paint that failure as a red line on the page.

## Service status

The shell checks the data server before it opens the event stream or the notification poll. While that check fails, both stay stopped and the shell tries again every 20 seconds. When the check succeeds, the stream and the poll start. The browser does not record each refused connection.

`GET /api/health` returns 200 while the API process is up. The body reports the API and MongoDB. It reports LM Studio only when the request asks for it.

The shell keeps one warning notification per problem, and it does not send that notification again while it is still in the list. The user can delete it. The next failed check sends it again. A check that recovers removes its notification.

- “The data server is not running.” The request to the API failed.
- “MongoDB connection is unknown.” The API is down, so the page cannot see MongoDB.
- “MongoDB is not running.” The API is up and reports MongoDB down.
- “LM Studio is not running.” The API reports LM Studio down, or the page reached the saved address directly and the connection was refused.

The page remembers the LM Studio address after a successful settings load. While the API is down, the page may use that saved address. A direct check that does not clearly refuse the connection stays unknown and sends no notification. A view that does not need LM Studio does not check it.

Results and Evaluations need the data server and MongoDB. Update models and Benchmark also need LM Studio. Evaluate needs LM Studio only when the saved provider is LM Studio. A data page that cannot load shows one line in the muted text color, such as “The model list is unavailable.” An action page shows no failure sentence. Its buttons stay disabled while a required service is down or unknown, and while the global lock is held.

## Models (Data)

The page title is "Models". A search box and a filter sit above the table. The filter choices are Active (the default), Inactive, and All. This is the only view that lists inactive models.

The columns, in order, are Display Name, Architecture, Params, Quant, Size, Publisher, and Active. The Active column shows "Yes" only when the filter is All.

The default sort is largest parameter size first, then display name.

No button on this page starts a long-running process.

## Update models (Action)

The page title is "Update models". A quiet line shows when the list was last refreshed. Two buttons sit below that: a primary "Refresh models" button and a secondary "Dry run" button.

The table shows active models only. The columns, in order, are Display Name, Architecture, Params, Quant, Size, and Publisher.

Refresh models reads LM Studio, marks listed models active, marks missing models inactive, and records the refresh time. It then deletes an inactive model that has no associated data. Dry run may call LM Studio so it can show what would change. It writes nothing.

Both buttons are disabled while the global process lock is held, or while the data server, MongoDB, or LM Studio is not ready.

## Scenarios

There is one live document per scenario id. Edits update that document.

### List

Columns are Scenario (name or path), Description, Context size, and whether any results exist. Search and a filter sit above the table. The filter choices are Active and Deleted. Active is the default and means not marked for deletion. The names of those choices can change later.

Actions on a selected row:

- Delete scenario. This marks the scenario and hard-deletes its results, evaluations, scores, inference overrides, and pins.
- Restore. This clears the mark. The associated data stays deleted.

Delete asks for confirmation.

### Detail

A readable page with these sections:

- Name and short description
- System prompt
- Questions, as numbered short previews
- Context size

The page does not show general inference settings.

Delete this scenario is the page action. If the scenario is already marked, Restore is shown instead.

### Edit

Stacked sections. The edit is saved when the user leaves the page.

- Name and description
- System prompt
- Questions. The user can select, edit, add, remove, and reorder them.
- Context size

Changing the questions, the system prompt, or the context size hard-deletes every result, evaluation, score, scenario stats document, and pin for the scenario. Inference overrides stay. The page warns before that save. Changing the name or description does not.

This pass does not add a create-scenario button or a copy-scenario action.

## Inference settings (Action)

Reached from the left navigation or from the Benchmark page. This is the only place the user edits inference for a scenario and a model.

Two searchable dropdowns sit at the top: Scenario and Model. Each shows a short list that narrows as the user types. Controls below are disabled until both are selected. Inactive models do not appear.

The form has one control per inference field returned by LM Studio for that model. The field list is dynamic. The view loads those live values into its own state, then loads the override document if one exists. Opening the form does not write a document.

A control shows the stored override when the stored value differs from LM Studio. Otherwise it shows the LM Studio value. A reset icon appears when the value is overridden. The icon sets that one control back to the LM Studio value and removes the field from the document. When the user changes a value, the view saves. The document stores only values that differ from LM Studio. When none remain, the document is deleted.

A note on the page says that adding, changing, or removing an override deletes the result for that scenario and model and clears that model's evaluation. There is no confirmation dialog.

A list below the form shows existing overrides: scenario name, model name, a short summary, and Delete. Selecting a row loads that pair. Delete removes the override and clears the result and that model's evaluation coverage.

If LM Studio is not running, the form cannot load live values. The view shows the stored overrides and does not invent fields.

## Benchmark (Action)

The user chooses scenarios and models, then runs a benchmark.

Two selectable areas sit on the page: a scenarios table and a list of active models. Search sits above each list, with Select all and Unselect all. A quiet line shows how many scenarios and models are selected. Nothing selected means all scenarios that are not marked for deletion, and all active models.

The scenario columns are Scenario name, Status, Description, and Last run. Status is "Has result" or "Missing". Model rows use the same status words for the current selection. A scenario row is "Missing" when any selected model has no result for it, and "Has result" when every selected model has one. With no models selected, the row is about all active models.

Three buttons sit near the top:

- **Dry run** may call LM Studio and writes no results.
- **Run** benchmarks only the selected pairs that have no result.
- **Update** benchmarks every selected pair and replaces any result already stored.

An "Inference settings" button navigates to the Inference settings page.

Run, Update, and Dry run are disabled while the global process lock is held, or while the data server, MongoDB, or LM Studio is not ready.

Selecting a scenario row opens the same scenario detail used elsewhere.

The service loads one model at a time. A successful pair replaces that result and clears that model's evaluation coverage. A failed pair keeps the previous result.

## Results (Data)

The user selects a scenario and a model and reads the transcript. Pins support jumping between a few transcripts.

Two dropdowns sit at the top: Scenario, then Model. The model list is active models that have a result for the scenario. A quiet stats header shows the numbers stored for that result: total time, average tokens per second, and context used, plus the rest of that result's stats line.

The transcript is a normal scrolling page. Each message is shown in turn. The page itself scrolls.

Pins store the scenario id and model key, and the scroll position. The bar holds up to eight result pins. Clicking a pin loads that transcript and restores the scroll position. Pins can be cleared one at a time or all at once. A pin whose result is gone is removed.

If an evaluation exists for the scenario, a "View evaluation" action opens the Evaluations page for that scenario. It opens the evaluation model selected in Settings. When more than one evaluation model has a table, that Settings choice is the one that opens.

Actions: Delete this result, or Delete all results for this scenario. Both hard-delete the chosen results and clear the matching evaluation coverage. Both ask for confirmation.

## Evaluations (Data)

The user reads a stored evaluation. Pins support jumping between a few evaluations.

Dropdowns: Scenario and Evaluation model. A quiet header shows the score summary from the score table. The main content is the evaluation rendered as a normal scrolling page.

Pins store the scenario id, provider, and evaluation model id. The same pin behavior as Results applies, with a cap of eight.

Links: "View result" for a model in the table, and "View scenario".

Actions: Delete this evaluation, or Delete all evaluations for this scenario. Both hard-delete the evaluation and its score table. Results stay. Both ask for confirmation.

No button on this page starts a long-running process.

## Evaluate (Action)

The user selects scenarios and models, chooses an evaluation model, and runs an evaluation.

The lists match Benchmark. A dropdown chooses the evaluation provider and model. It defaults to the value in Settings. The provider can be a cloud provider or LM Studio. A quiet line shows how many scenarios and models are selected and which selected models have no result and will be skipped.

Nothing selected means every scenario that is not marked for deletion and every active model that has a result for those scenarios.

Three buttons:

- **Dry run** writes no scores and does not call the evaluation model.
- **Run** scores only selected models that have a result and are not already covered. Covered models stay.
- **Update** discards the evaluation and score table for the selected scenarios and the chosen evaluation model, then scores the selection from scratch.

Run, Update, and Dry run are disabled while the global process lock is held, or while the data server or MongoDB is not ready. They are also disabled while LM Studio is not ready and the saved evaluation provider is LM Studio.

## Settings

The Settings page is a quiet stack of sections. Changes are saved immediately. While the global lock is held, appearance, language, and the console can still be saved. LM Studio, evaluation, summary, benchmark, and deletion settings cannot.

### Appearance

Light, Dark, and System. Applied immediately.

### Language

The first version lists English only.

### Console

The page renders the console settings component. That component owns the fields and stores them in the console settings document, separate from the application settings. The fields are theme, height, how many recent lines stay open, when long lines fold, title length, timestamps, font size, auto-scroll, error display, stacks, the default filter, and source toggles. The console theme is independent of the app theme and defaults to dark. The page does not fix this block to one position in the stack.

### LM Studio

Address and optional token used by benchmarks, summaries, and LM Studio evaluation.

### Evaluation

Provider, model, batch size, timeout, and max tokens. The provider list includes the configured cloud providers and LM Studio. The model chosen here is the default on the Evaluate page. API keys are entered here. A saved key is never shown again. The row shows Configured or Not configured.

### Summary

The local model that writes helper text. It uses the LM Studio connection.

### Benchmark

Chat timeout, default context length, installed RAM, installed VRAM, and the RAM spill threshold. The default context length is used when the scenario and the pair override do not set one.

### Deleted data

Retention, in whole days. Empty means deleted scenarios are kept until the user runs Purge all. Purge expired does nothing while retention is empty. When a number is set, Purge expired removes soft-deleted scenarios older than that many days. Purge all removes every soft-deleted scenario. Both purge buttons always ask for confirmation. A quiet line shows how many scenarios are marked.

### MongoDB

Shows the host and database name from the environment. The page does not edit them.

## Delete and marked for deletion

- Deleting a scenario marks it and hard-deletes its associated data.
- Marked scenarios stay until purge. An empty retention disables automatic removal and disables Purge expired.
- Normal scenario lists hide marked scenarios unless the filter includes them.
- Restore clears the mark only.
- Results and evaluations are hard-deleted. There is no restore for them.
- Models are never marked for deletion. They use active and inactive. Only the Models page shows inactive models.
- Delete actions ask for confirmation. Inference edits do not. Purge always asks.
