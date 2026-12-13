# LM Benchmark User Interface

This document describes the user experience of the LM Benchmark application. It covers the overall layout, navigation, and the purpose and behavior of each main view.

## Overall Layout

The application has a consistent shell on every page.

A collapsible left navigation panel sits on the left. A top bar contains the breadcrumb. The main content area fills the remaining space. A bottom panel holds the console. The console is collapsed by default and can expand upward, shrinking the main content.

The left navigation is divided into two groups.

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

Each item has an icon. Data items use quieter list or document icons. Action items use icons that suggest starting work. When collapsed, only the icons remain visible. The active page is highlighted.

The breadcrumb shows the readable path using names, not raw identifiers. All segments except the current page are clickable links. Browser back and forward work normally.

The entire shell supports dark and light mode. The choice is remembered.

Action buttons that start a long-running process are disabled while a global process lock is held. Short operations are not blocked.

Inactive models and their data are hidden by default. Some views may later offer an option to show them.

## Console

The console is a full-width panel flush to the bottom of the window. It is closed by default.

When collapsed, the header shows the label “Console”, a short preview of the newest message, a colored status indicator, and an expand control. Clicking the header opens the panel.

When open, the same header stays at the top. A thin toolbar below it contains Clear, Copy, and a filter that switches between Info, Errors, and Both. The log area shows the newest lines at the bottom. It auto-scrolls to new messages unless the user has scrolled up.

Long messages and older groups of messages can be expanded or collapsed inline. Stack traces stay collapsed by default.

The console also supports a notifications view. A badge on the console label shows the number of unseen notifications. The user can switch the panel between the normal log and the notifications list. Notifications are persistent messages such as “Benchmark completed” or “Evaluation failed”. They remain until the user deletes them. Opening the notifications view marks them as seen and clears the badge.

The console only displays information. It does not start work.

## Models (Data)

The Models page shows all models known to the application.

The page title is “Models”. A search box and a filter control appear above the table. The filter choices are Active (the default), Inactive, and All.

The table columns, in order, are:

- Display Name
- Architecture
- Params
- Quant
- Size
- Publisher
- Active (shows “Yes” only when the filter is set to All)

The default sort is largest parameter size first, then display name.

No buttons that start a long-running process appear on this page.

## Update models (Action)

The Update models page refreshes the model list from LM Studio and shows the active models.

The page title is “Update models”. A quiet line under the title shows when the list was last refreshed. Two buttons sit below that: a primary “Refresh models” button and a secondary “Dry run” button.

The table shows only active models. Columns, in order, are:

- Display Name
- Architecture
- Params
- Quant
- Size
- Publisher

Refresh models reads the models currently available in LM Studio, marks those as active, marks any missing models as inactive, and records the refresh time. Nothing is deleted. Dry run shows what would happen without contacting LM Studio or writing any records.

Both buttons are disabled while the global process lock is held.

## Scenarios

Scenarios can be viewed, edited, and deleted. There is one live document per scenario id. Edits always update that document in place.

### List view

The list shows columns for Scenario (name or path), Description, Context size, and status indicators (for example whether results exist). Search and a filter (Active, Marked for deletion, or All) sit above the table.

Actions on a selected row include:

- Delete scenario (marks the scenario for deletion and hard-deletes its results and evaluations)
- Restore (clears the soft-delete mark)

Delete actions respect the confirmation setting.

### Detail view

The detail page is a simple readable layout with clear sections:

- Name and short description
- System Prompt
- Questions (numbered short previews)
- Context size (the single override that applies to every model for this scenario)

Page-level actions allow Delete this scenario. If the scenario is already marked for deletion, Restore is shown instead.

### Edit view

The edit page uses stacked sections with simple auto-save on navigation.

Sections include:

- Name and description
- System Prompt
- Questions (a short list that can be selected, edited, added, removed, or reordered)
- Context size

Changing the questions or the system prompt hard-deletes every result and evaluation for the scenario. The page shows a clear warning before the save completes. The context size does not touch inference overrides.

## Inference settings (Action)

The Inference settings page lets the user manage per-scenario, per-model inference overrides. It is reached from the Benchmark page or from the left navigation.

Two searchable dropdowns appear at the top: Scenario and Model. Each shows a short list that narrows as the user types. Controls below are disabled until both are selected.

The form shows one control per inference option. Each control displays the stored override if one exists, otherwise the live LM Studio value, otherwise blank. A refresh icon next to each control resets that value to the LM Studio value (or the app default). Changes auto-save. Creating, changing, or deleting an override hard-deletes the result and evaluation for that scenario + model.

A list below the form shows existing overrides (scenario name, model name, short summary, Delete). Selecting a row loads that pair into the form. Inactive models do not appear.

## Benchmark (Action)

The Benchmark page lets the user choose scenarios and models and run benchmarks.

A mode control offers All, Selection, Modified, or Missing. A Dry-run button and a primary “Run benchmark” button sit near the top. An “Inference settings” button navigates to the Inference settings page. Two selectable areas appear below: a scenarios table and a list of active models. Search sits above each list, along with Select all and Unselect all controls. A quiet status line shows how many scenarios and models are selected.

The scenarios table columns are Scenario name, Status (Has result / Missing / Modified), Description, and Last run. Model rows show the same status badges.

The mode is a filter:

- All runs every active model on the chosen scenarios (or every non-deleted scenario if none are checked).
- Selection runs exactly the checked pairs.
- Modified runs only pairs whose inference override differs from the settings stored on the last result.
- Missing runs only pairs that have no result.

The service loads one model at a time and replaces the result for each selected pair. Previous results and their evaluations are hard-deleted.

Selecting a scenario row enables a “View details” action. That opens the same scenario detail and edit views used elsewhere.

Both run buttons are disabled while the global process lock is held.

## Results (Data)

The Results page lets the user select a scenario and model, then read the turn-based transcript for that pair. Pins support quick comparison.

Two dropdowns appear at the top: Scenario, then Model. A quiet stats header under the dropdowns shows total time, average tokens per second, context used, and the other metrics stored on the result.

A pin bar appears when the user pins the current selection. Pins store the scenario id and model key. Clicking a pin loads that transcript and restores its scroll position. Pins can be cleared individually or all at once. A pin is removed automatically if the underlying result is deleted.

The main content is the transcript rendered as a normal scrolling page. Each message is shown in turn. The page itself scrolls; the transcript is not placed inside a nested scroll box.

If the selected result has a linked evaluation, a simple “View evaluation” action appears. That opens the evaluation for the same scenario.

Actions allow Delete this result or Delete all results for this scenario. Both hard-delete the chosen data and respect the confirmation setting.

## Evaluations (Data)

The Evaluations page lets the user read stored evaluations. Pins support quick comparison.

Dropdowns appear at the top: Scenario and Judge. A quiet header under the dropdowns shows the score summary. A pin bar stores the scenario id and judge. The main content is the evaluation rendered as a normal scrolling page.

Simple links allow the user to “View result” or “View scenario” for the same data.

Actions allow Delete this evaluation or Delete all evaluations for this scenario. Both hard-delete the chosen data and respect the confirmation setting.

No buttons that start a long-running process appear on this page.

## Evaluate (Action)

The Evaluate page lets the user select scenarios and models, choose a cloud judge, and run evaluations.

Selectable lists of scenarios and local models appear, along with a cloud judge model dropdown (defaulting to the value from Settings). A Dry-run button, a primary “Run evaluation” button, and a “Re-evaluate all” button sit near the top. A quiet status line shows how many scenarios and models are selected and which models will be skipped because they have no result.

If no scenarios are selected, the run covers every active scenario that has results. If no local models are selected, it covers every active model that has results for the chosen scenarios.

“Run evaluation” is incremental: it keeps previously scored models and only sends missing or changed results. “Re-evaluate all” discards the previous evaluation for the selected scenarios and judge and starts a fresh one.

Both run buttons are disabled while the global process lock is held.

## Settings

The Settings page is a quiet place for user preferences. It uses stacked sections with clear space between them.

### Appearance

A theme selector offers Light, Dark, and System. The choice is applied immediately and remembered.

### Language

A language selector is present. The first version lists only English. Changing the language updates the visible strings.

### Evaluations

A default cloud judge model selector is shown. The options come from the configured backends. The selected value is used as the default when the user starts an evaluation run. The choice is remembered.

### API Keys

A simple status is shown for each cloud provider: Configured or Not configured. Full key values are never displayed. This section is read-only.

### Deleted data

- Toggle: Require confirmation for destructive actions (default on).
- Button: Purge expired deletions. Permanently removes soft-deleted scenarios that are past the retention period. Always confirms.
- Button: Purge all deleted data. Permanently removes every soft-deleted scenario. Always confirms.
- Quiet status line that shows how many scenarios are currently marked for deletion.

### Console

A Console section exposes options that control the bottom panel, such as how many recent messages stay open, when long messages collapse, title truncation, timestamps, font size, auto-scroll, error display, and default filter.

All changes on the Settings page are saved immediately.

## Delete and marked for deletion

Scenarios are either active or marked for deletion.

- A delete action on a scenario marks it with `deleted_at` and hard-deletes its results and evaluations.
- Marked scenarios are retained for the period saved in Settings (seeded at 365 days) or until the user runs a purge action.
- Normal views hide marked scenarios unless a filter explicitly includes them.
- Restore clears the marked state.
- Results and evaluations are always hard-deleted. There is no soft-delete or restore for them.
- Models are never marked for deletion. They use the active/inactive flag.
- Confirmation is required for delete actions when the Settings toggle is on. Purge actions always confirm.
