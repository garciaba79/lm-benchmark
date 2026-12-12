# LM Benchmark User Interface

This document describes the user experience of the LM Benchmark application. It covers the overall layout, navigation, and the purpose and behavior of each main view. The goal is to give a complete picture of how a person uses the app.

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

Each item has an icon. Data items use quieter list or document icons. Action items use icons that suggest starting work. When collapsed, only the icons remain visible. The active page is highlighted.

The breadcrumb shows the readable path using names, not raw identifiers. All segments except the current page are clickable links. Browser back and forward work normally.

The entire shell supports dark and light mode. The choice is remembered.

Action buttons that start a long-running process are disabled while a global process lock is held. Short operations are not blocked.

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

Scenarios can be viewed, edited, and deleted. A version that has already been used in a benchmark is protected by the versioning rules.

### List view

The list shows columns for Scenario (name or path), Description, Version, Inference (Default or Custom), and Active. Search and a filter (Active, Marked for deletion, or All) sit above the table.

Actions on a selected row include:

- Delete version (marks that version and its exclusive results and evaluations for deletion)
- Delete entire scenario (marks every version and all related results and evaluations for deletion)
- Archive (non-destructive flag that hides the scenario from default runs)

Both delete actions respect the confirmation setting. When a version is marked for deletion, a Restore action appears instead.

### Detail view

The detail page is a simple readable layout with clear sections:

- Name and short description
- System Prompt
- Questions (numbered short previews)
- Inference Settings (a quiet status line that says “Using model defaults” or “Custom settings”)

Page-level actions allow Delete this version or Delete entire scenario. If the version is already marked for deletion, Restore is shown instead.

### Edit view

The edit page uses stacked sections with simple auto-save on navigation.

Sections include:

- Name and description
- System Prompt
- Questions (a short list that can be selected, edited, added, removed, or reordered)
- Inference Settings (expandable; loads available options from LM Studio when it is running, falls back to stored values when it is not, and provides refresh and reset controls)

If the current version has never been used in a benchmark, edits update that version in place. If it has been used, the next edit creates a new dated version. Further edits then apply to the new version until it is used. Temporary undo links are not provided in the first version.

## Benchmark (Action)

The Benchmark page lets the user choose scenarios and models, pick a mode, and run benchmarks.

A mode control offers Update (the default) or Refresh. A Dry-run button and a primary “Run benchmark” button sit near the top. Two selectable areas appear below: a scenarios table and a list of active models. Search sits above each list, along with Select all and Unselect all controls. A quiet status line shows how many scenarios and models are selected.

The scenarios table columns are Scenario name, Status (Has result or No result), Version, Description, and Last run.

If no scenarios are selected, the run includes every active scenario. If no models are selected, the run includes every active model. If both are selected, only the chosen combination runs. The service loads one model at a time.

Update runs a model only when the newest result is a different snapshot. A snapshot is the combination of model key, inference settings used, and scenario version. Refresh always inserts a new dated result. Previous results stay in place.

Selecting a scenario row enables a “View details” action. That opens the same scenario detail and edit views used elsewhere. Editing follows the normal versioning rules.

A delete-results action is available for selected scenarios. It marks the matching results (and their evaluations) for deletion.

Both run buttons are disabled while the global process lock is held.

## Results (Data)

The Results page lets the user select a scenario and model, then read the turn-based transcript for that snapshot. Pins support quick comparison.

Two dropdowns appear at the top: Scenario, then Model. An optional third dropdown shows scenario versions, newest first. A quiet stats header under the dropdowns shows total time, average tokens per second, context used, and other stored numbers.

A pin bar appears when the user pins the current selection. Pins are limited to a short number and store the document id. Clicking a pin loads that transcript and restores its scroll position. Pins can be cleared individually or all at once. A pin is removed automatically if the underlying result is missing or marked for deletion.

The main content is the transcript rendered as a normal scrolling page. Each message is shown in turn. The page itself scrolls; the transcript is not placed inside a nested scroll box.

If the selected result has a linked evaluation, a simple “View evaluation” action appears. That opens the evaluation for the same snapshot.

Actions allow Delete this result or Delete all results for this scenario. Both mark the chosen data for deletion and respect the confirmation setting.

## Evaluations (Data)

The Evaluations page lets the user read stored evaluations. Pins support quick comparison.

Four dropdowns appear at the top: Scenario, Local model, Version (optional, newest first), and Cloud model (the judge). A quiet header under the dropdowns shows the score summary. A pin bar works the same way as on the Results page. The main content is the evaluation rendered as a normal scrolling page.

Simple links allow the user to “View result” or “View scenario” for the same snapshot.

Actions allow Delete this evaluation or Delete all evaluations for this scenario. Both mark the chosen data for deletion and respect the confirmation setting.

No buttons that start a long-running process appear on this page.

## Evaluate (Action)

The Evaluate page lets the user select scenarios and models, choose a cloud judge, and run evaluations.

Selectable lists of scenarios and local models appear, along with a cloud judge model dropdown (defaulting to the value from Settings). A Dry-run button and a primary “Run evaluation” button sit near the top. A quiet status line shows how many scenarios and models are selected.

If no scenarios are selected, the run covers every active scenario that has results. If no local models are selected, it covers every active model that has results for the chosen scenarios.

Both buttons are disabled while the global process lock is held.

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
- Button: Purge expired deletions. Permanently removes documents marked for deletion that are past the retention period. Always confirms.
- Button: Purge all deleted data. Permanently removes every document marked for deletion. Always confirms.
- Quiet status line that shows how many documents are currently marked for deletion.

### Console

A Console section exposes options that control the bottom panel, such as how many recent messages stay open, when long messages collapse, title truncation, timestamps, font size, auto-scroll, error display, and default filter.

All changes on the Settings page are saved immediately.

## Delete and marked for deletion

Documents are either active or marked for deletion.

- A delete action marks the document for deletion and records the time.
- Marked documents are retained for one year (the default) or until the user runs a purge action in Settings.
- Normal views hide marked documents unless a filter explicitly includes them.
- Restore clears the marked state and restores any tightly associated records.
- Models are never marked for deletion.
- Confirmation is required for delete actions when the Settings toggle is on. Purge actions always confirm.
