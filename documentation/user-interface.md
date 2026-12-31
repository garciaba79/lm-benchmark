# LM Benchmark User Interface

This document describes the layout, navigation, and behavior of each main view. Data rules are in [data-and-behavior.md](data-and-behavior.md).

## Overall layout

The shell is the same on every page. A collapsible left navigation panel sits on the left. A top bar contains the breadcrumb. The breadcrumb bar is the same height as the collapsed console bar, and the breadcrumb text is centered vertically. The main content fills the remaining space. A bottom panel holds the console. The console is collapsed by default and can expand upward.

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
- Scenario prompt

Each item has an icon. Data items use quieter list or document icons. Action items use icons that suggest starting work. When the panel is collapsed, only the icons remain. The active page uses the accent color on the icon and label.

Settings sits at the bottom of the left navigation. The app version from the root `package.json` is shown as ordinary text just above Settings, such as `v1.0.0`. When the panel is collapsed, the version text is hidden. The line above Settings lines up with the top of the collapsed console title bar.

The breadcrumb shows names, not raw ids. It does not include the Data or Actions group labels. All segments except the current page are links, except the scenario and model names on Results, which stay plain text. Browser back and forward work normally.

The shell supports dark and light mode. The choice is remembered.

While a global process lock is held, the user can still open pages and read data. Buttons that start a long-running process are disabled. Controls that write scenarios, results, evaluations, inference overrides, or the settings a run reads are disabled.

Views other than Models show active models and their data only. The Models page is the exception and has its own filter. The Scenarios page has a separate Inactive control for scenarios.

## Every view

Use these when the view calls for them.

- **Global lock.** A control that writes stored data, or that starts a long-running process, is disabled while the lock is held. The page stays readable. Appearance, language, and the console can still be changed.
- **Messenger service.** Settings can turn the messenger service off. The messenger service is the console delivery path: the event stream, the notification pull, and the health poll. While it is off, those pulls stop unless a job is already running, the console shows notices, and the same action buttons stay disabled. Pages can still be opened and read. Appearance, language, and console settings, including the messenger service switch, stay available.
- **Back.** A detail view and an edit view have a Back action. Model detail returns to Models. Scenario detail returns to Scenarios, and scenario edit returns to that scenario. A reader opened from another page returns there.
- **Pins.** A data view that keeps a favorite mounts the shared pin bar and hook. Action views do not, unless one is given pins later. Detail views do not. The kinds are result, evaluation, model, and scenario. At most ten pins of one kind. The view supplies the keys, the label, and what a click does. A list click opens that item's detail. A reader click selects that item on the same page.
- **Lists.** Models, Scenarios, Update models, Benchmark, Evaluate, the evaluations score list, and the inference overrides list share one list. A list sorts from its column headers. The next click on a header reverses the order. Each list has a starting order. Moving columns is optional. The table library can keep that order as state, and the page can save the state in the browser. This pass does not require movable columns. Models, Update models, Scenarios, Evaluations, and the inference overrides list do not draw a focus mark when the arrow keys are pressed. Benchmark and Evaluate move focus with the arrow keys and paint a focus background on that row. That background is not a border. A list that shows a checkbox column puts an info icon in that column's header. The icon opens the keyboard rules: arrow keys move focus and leave the checks as they are, Space toggles the focused row, a click toggles that row and moves focus to it, and Ctrl or Cmd click toggles that row. The controls above a list lay out at their own height and have no scrollbar of their own. When the view is shorter than that top, the page scrolls. The list fills the room left under the top, down to a gap above the bottom of the view, and it does not lengthen the page past that. The list is at least 500px and at most 3000px. When the 500px minimum passes the bottom of the view, the page scrolls. Rows scroll inside the list. The column header has a line along its top and bottom and stays over the rows. The scrollbar is hidden until the list is scrolled, then it hides again. A bar under the list, such as the evaluations info bar, stays visible. The Results transcript scrolls with the page. The evaluation conversation scrolls with the page.
- **Notifications.** A completion, interruption, or failure the user should see later is one console notification. It stays until the user deletes it. The page does not use a toast or a red error line for that news.
- **Console.** A log line tells the user what is happening when that helps. Progress, a skipped step, and a reason belong there. A routine click does not need a line. A running step may use the busy blue.

## Console

The console is a full-width panel flush to the bottom of the window. It is closed by default. When it is open, three dots sit at the center top of the title bar, and the top edge can be dragged to change the height. The pointer is the up-and-down resize arrow. The default height is also the minimum. The maximum is 1800 pixels or 80% of the page height, whichever is smaller. A double-click on that top edge restores the default. The chosen height is stored on the settings document and is not shown on the Settings page. The next load uses that height on the first paint. A collapsed console cannot be resized. If the page later becomes shorter and 80% of that height is below the saved value, the console uses that smaller height and leaves the saved value unchanged.

When collapsed, the header shows the label "Console", the unread notification count when any notification is unseen, and the highest-precedence unread notification that is still relevant. When two unread notifications share the same precedence, the newest one is shown. When no unread still-relevant notification remains, the space after the label stays empty. The header does not show a log line. On the right it shows the job progress detail, the status word, and a colored dot. The progress detail is the model or scenario and how far the job has gone, such as a name and `3/3`. It stays for the configured hold after the last update, then drops. Clicking the header opens the panel.

When open, the same header stays at the top. On the Log tab it still shows the unread count when any notification is unseen, and the highest-precedence unread notification that is still relevant. On the Notifications tab both the count and the notification text stay hidden. A thin toolbar contains Copy, Clear, Clear All, and a filter for Info, Errors, or Both. Clear hides the active section and is disabled while the filter is Both. Clear All hides both sections. The log shows the newest lines at the bottom. It auto-scrolls unless the user has scrolled up.

Long messages and older groups can be expanded or collapsed inline. Stack traces stay collapsed by default.

The console also has a notifications list. A badge on the console label shows the number of unseen notifications while the panel is collapsed, and while it is open on the Log tab. The user can switch between the log and the notifications. Notifications are persistent messages such as "Benchmark completed" or "Evaluation failed". They remain until the user deletes them. The app does not remove or clear them on its own. Every notification has a numeric precedence. Data server down is 10, MongoDB down or unknown is 8, LM Studio down is 6, and every other notification is 0. While the panel is open on the notifications list, unseen rows are marked seen, and the title bar hides both the unread count and the notification text. A collapsed panel does not mark rows seen. Clearing notifications removes both the count and the title-bar text. A running process may use the same blue as the busy status, on a log line and on a notification.

The console only displays information. It does not start work.

Clearing the error log, clearing all logs, or clearing notifications returns a finished job Error or Warning header to Ready. A service Error or Warning stays while that service is still down. A Busy header stays while a job is running. Clearing Info does not change an error header.

A view reports a failed action through one console notification. It does not paint that failure as a red line on the page.

## Service status

The shell and the pages share one health poll. The interval is the Health setting, default 20 seconds. Pages open and fetch their data immediately. They do not wait for the first health reply. While the messenger is on, the shell checks the data server and MongoDB before it opens the event stream or the notification poll. While either check fails, both stay stopped. When both succeed, the stream and the poll start. The browser does not record each refused connection. While the messenger is off, the health poll is off, the stream stays closed unless a job is already running, and the console may show Ready.

`GET /api/health` returns 200 while the API process is up. The body reports the API and MongoDB. It reports LM Studio only when the request asks for it. An unknown LM Studio result counts as down.

The header follows that report. A running job stays Busy. An unreachable data server or MongoDB shows Error. A required LM Studio that is down or unknown shows Warning. The host sets that tone itself. It does not publish a status frame for it.

The shell keeps one warning notification per problem, and it does not send that notification again while it is still in the list. Those warnings use the health source and a `local:` id. The app does not remove or clear a notification on its own. The user can delete it. The next failed check sends it again. A check that recovers leaves the earlier warning in the list, updates the header status, and stops showing that warning in the title bar when it is the current title-bar text. Other notifications stay in the title bar under the usual collapsed and Log-tab rules until the user views or clears them. A page that does not need LM Studio also leaves an earlier LM Studio warning in the list. The same console error is not written again while that failure is still open. When the required services recover, the current page reloads its list.

- “The data server is not running.” The request to the API failed. This warning is sent first.
- “MongoDB connection is unknown.” The API is down, so the page cannot see MongoDB. This warning is sent after the data-server warning. Both stay in the list.
- “MongoDB is not running.” The API is up and reports MongoDB down.
- “LM Studio is not running.” The check reports LM Studio down, or the page reached the saved address and the request failed.
- “Messenger is not running.” The messenger service is off. Rank 7. Each time it is turned off, a new row is stored. While the messenger service is off, the newest such notice has no delete control and Clear leaves it.
- “Actions need the messenger service.” The messenger service is off. Rank 5. Each time it is turned off, a new row is stored. While the messenger service is off, the newest such notice has no delete control and Clear leaves it.
- “Messenger is now running”. The messenger service was turned back on. Rank 0. Each time it is turned on, a new row is stored. The earlier messenger notices stay in the list and can then be deleted.

The page remembers the LM Studio address after a successful settings load. While the API is down, the page may use that saved address. A failed direct check counts as down. A view that does not need LM Studio does not check it. Evaluate checks LM Studio only when the provider chosen on that page is LM Studio.

Results and Evaluations need the data server and MongoDB. Update models and Benchmark also need LM Studio. Evaluate needs LM Studio only when the provider chosen on that page is LM Studio. Inference settings needs the data server and MongoDB to save or delete. Its live form also needs LM Studio. When LM Studio is down, the stored overrides stay visible and Delete still works. A data page that cannot load shows one line in the muted text color, such as “The model list is unavailable.” An action page shows no failure sentence. Its buttons stay disabled while the global lock is held, while a required service is not ready, and while the messenger is off. The console status, its log, and its notifications are the indication when a required service is down or unknown.

## Models (Data)

The page title is "Models". Under the description, the page says how many models are in the current Active, Inactive, or All list, such as "There are 40 models." A count of 1 says "There is 1 model." Search, parameter total, and publisher do not change that count. The line is hidden while the list is loading or unavailable. The pin bar sits under that count. A search box, a segmented Active, Inactive, and All control, a parameter-total control, a publisher MultiSelect, and Show Keys sit above the table, in that order. The search placeholder is "Search models...". Active is the default. This is the only view that lists inactive models. Show Keys is off until the user turns it on. On this list it shows the model key under the display name. It does not add columns.

The parameter-total control uses the same segmented buttons as Active, Inactive, and All. The buttons are 4B, 8B, 14B, and 15B+, with a lock on the right. The lock starts on. While it is on, one size can be pressed, and pressing that size again clears it. The open lock allows several sizes at once. Locking again keeps the size pressed last. The list shows a model when its `params_number` falls in any pressed range. When none are pressed, every total is shown. 4B is 0 up to 5000000000, 8B is 5000000000 up to 9000000000, 14B is 9000000000 up to 15000000000, and 15B+ is 15000000000 and greater. The top of 4B, 8B, and 14B is excluded. A model with no count stays in the list when no button is pressed, and drops out while any button is pressed. The 15B+ button has a tooltip: "Covers 15B and larger models, regardless of local hardware limits."

The publisher control is a MultiSelect with chips, the same kind of control as scenario categories. Its choices are the publishers on the models loaded for the current Active, Inactive, or All list. Those choices change when that list changes. No selection shows every publisher. One or more selections show models from any of those publishers. A selected publisher that is not on the current list is removed from the selection. When search, parameter total, or publisher leaves no rows, the list says "No models match."

The columns, in order, are Display Name, Architecture, Params, Total, Quant, Size, Publisher, Active, Pin, and Details. Params is the raw label. Total is the short form of `params_number`, such as 24B, 35B, 8B, or 350M. A column header sorts that column. The next click reverses the order. Params and Total both sort by `params_number`. The count is taken from the display name. The list starts at the largest total, then the largest file. That sort stays when the user opens a detail page or another view and comes back. Equal totals keep the larger file first when the order reverses. Pin and Details do not sort. The Active column is shown only when the filter is All. An active cell says "Yes". An inactive cell is empty. The Pin column sits before Details. Its button pins or unpins that model and does not open the side panel or the detail page. The Details header is the word "Details". That button, or a double-click, opens the model detail page.

The shared pin bar on this data view remembers up to ten models. It shows a pin only when that model is in the current filtered rows and the model is active. Inactive models cannot be pinned. A model that becomes inactive loses its pin. Clicking a pin opens the model detail page. A highlighted row keeps each cell's weight. The name uses the accent color. The other cells use the primary ink.

The side panel runs from the top of the page to the bottom. The list under the filters fills the room that is left, with a gap above the bottom of the page. It is at least 500px and at most 3000px. On a tall view the list stops at the bottom of the page, and it also stops at 3000px. Rows scroll inside the list.

A click highlights that one row and opens its side panel. That click does not pin the model. Clicking that same row again clears the highlight and closes the panel. Ctrl or Cmd click adds or removes a row and leaves the other highlights. Those highlights are for comparing rows. They do not change the panel, unless the panel's row is removed, which closes the panel. Esc, or the panel's close control, closes the panel and leaves the highlights. A plain click on a different row highlights that row only and switches the panel. A double-click keeps that row highlighted and opens the detail page. Back to Models returns with the same highlights and the panel open. The panel shows Architecture, Params, Quantization, Size on Disk, Publisher, and Active ("Yes" or "No"). Show Keys adds the model key and the document id. Its overview labels are Test Results, Evaluations, and Avg Speed. Those numbers are read from stored data. A link opens the detail page.

The detail page repeats the specifications. Its overview labels are Results, Evaluations, and Average TPS. The breadcrumb is Models and the model name, and Back returns to Models. Benchmark and Evaluate open this same page.

No button on this page starts a long-running process.

## Update models (Action)

The page title is "Update models". A quiet line under the title uses the last models refresh. When models are stored and that time is known, the line says when the refresh happened. When models are stored and the time is missing, the line says "Last refresh unknown". When no models are stored, the line says "Models have not been updated yet". The next line says how many models are stored, such as "There are 44 models." A count of 1 says "There is 1 model." The primary button is "Refresh models". While it runs, the label is "Refreshing…". "Dry run" is shown only when Settings has Show dry run on. That switch defaults to off. While a dry run is working, the label is "Dry run…".

The search placeholder is "Search models...", the same text as the Models list. The table fills the room under the controls the same way as the Models list: at least 500px, at most 3000px, with a gap above the bottom of the page. The table shows active models only. The columns, in order, are Display Name, Architecture, Params, Total, Quant, Size, and Publisher. A column header sorts that column. Params and Total sort by the same total parameter count as the Models list, then by file size. The list starts at the largest total, then the largest file. Show Keys works as on the Models list. This table has no Active column, no side panel, no pins, and no Details column. A click highlights that one row. Clicking it again clears the highlight. Ctrl or Cmd click adds or removes a row. The highlights are for comparing rows. Refresh models does not use them. They stay when the user leaves the page and comes back. A highlighted name uses the accent color.

Refresh models reads LM Studio, marks listed models active, marks missing models inactive, and records the refresh time. It does not delete models. Dry run may call LM Studio so it can show what would change. It writes nothing.

Both buttons are disabled while the global process lock is held, while the data server, MongoDB, or LM Studio is not ready, and while the model list cannot load. The page shows no failure sentence for a refresh. The console status, its log, and its notifications show when a required service is not ready. A list that cannot load shows one muted line: "The model list is unavailable."

## Scenarios

There is one live document per scenario id. The page route is `/scenarios/` plus the document id. The text under the name is the business key, `category/name`, such as `agentic/expense builder`. The category is not part of the route or the breadcrumb.

### List

The title is "Scenarios". The subtitle is "Browse, search, and manage benchmark scenarios." Under the subtitle, the page says how many scenarios are in the current Active or Inactive list, such as "There are 55 scenarios." A count of 1 says "There is 1 scenario." Search and category do not change that count. The line is hidden while the list is loading or unavailable. The pin bar sits under that count. Search, an Active and Inactive control, a category MultiSelect, and Add sit above the table. The search placeholder is "Search scenarios...". The category placeholder is "Categories". No selected category means every category. Active is selected by default and the list shows active scenarios. Inactive shows only inactive scenarios. Add is an outline button. Active and Inactive are one segmented control.

The columns, in order, are Scenario, Description, Questions, Results, Evaluation, Pin, and Details. The Scenario cell shows the name, with the business key under it. Scenario is at least 320px wide. Description is at least 500px wide. Questions is how many questions the scenario has. Results is how many of the active models have a result, written as a count over the active-model count, such as 17/40, 0/40, 40/40, or 0/0. Evaluation is completed, partial, or unstarted for those active models. Completed means every active model is named by the Settings evaluation model's score table or evaluation record. Partial means some are. Unstarted means none are, or there are no active models. A model counts when its key is on a score row or in the evaluation's evaluated keys. There is no Context size column, no Version column, and no Inference column. Pin and Details are centered icon buttons.

When Inactive is selected, Results, Evaluation, and Pin are hidden. A Status column and a Restore column appear before Details. Status says active or inactive. Restore clears the inactive mark. The row stays on the current list, Status becomes active, and Restore is disabled. The user cannot pin an inactive scenario.

The table fills the room under the controls the same way as the Models list: at least 500px, at most 3000px, with a gap above the bottom of the page. The list starts by scenario name. A column header sorts that column. The next click reverses the order. That sort stays when the user opens a detail page or another view and comes back. Switching Active and Inactive returns the sort to name. Pin, Restore, and Details do not sort.

A click highlights that one row and does nothing else. Clicking that same row again clears the highlight. Ctrl or Cmd click adds or removes a row and leaves the other highlights. The highlights are for comparing rows. They stay when the user leaves the list and comes back. A highlighted row keeps each cell's weight. The name uses the accent color. The other cells use the primary ink. The Details header is the word "Details". That button, or a double-click, opens the scenario detail page. Search matches the name, the business key, the description, and the category. The category control narrows the same list.

The shared pin bar on this data view remembers up to ten scenarios. It shows a pin only when that scenario is in the current filtered rows and the scenario is active. An inactive scenario cannot be pinned. Marking a scenario inactive removes its pin. A pin opens the scenario detail page.

Add opens the add page. A list that cannot load shows one muted line: "The scenario list is unavailable." Delete, Restore, Edit, and Add are disabled while the global lock is held or the data server or MongoDB is not ready. A failed restore is one console notification.

### Detail

A readable page. Back returns to Scenarios. Benchmark and Evaluate open this same page. The header row is the name and the business key, with Edit and then Delete on the right. The description sits under that row. Then:

- System prompt, in the same sans text as a question
- Context size. Unset reads "Not set". A set value reads as tokens, such as "8,192 tokens".
- Questions, the full text of each question, with a count beside the heading. Markdown is rendered with Mantine typography, so heading levels keep distinct sizes. Heading weight stays at 500. Plain text stays text.

The page does not show a version and does not show general inference settings. Inference for a scenario and a model is edited on Inference settings.

Edit and Delete are outline buttons. Edit is not a solid primary button. Delete asks for confirmation, then marks the scenario inactive and hard-deletes its results, evaluations, scores, scenario stats, inference overrides, and pins. An inactive scenario is read-only. Edit and Delete are hidden. No action on that page changes it. A missing scenario is one muted line.

### Add and edit

Add is `/scenarios/add`. Edit is `/scenarios/:id/edit`. They share one form. Add creates a scenario. Edit updates one. The editor does not write the question folder.

The form has no section headings. The fields are Name, Description, System prompt, then Category and Context size on one row, then Questions. Add starts with a copy of the current default system prompt. The user can edit, clear, or replace it. After that copy, the scenario owns its own prompt. Name and category are required. The name box is at most 380px wide and its placeholder is "e.g. Expense Builder". Description and the system prompt are the full width of the form, about five rows. Their placeholders are "Describe what this scenario tests..." and "Optional system prompt for all questions in this scenario...". Category is a 220px select, a plus button that opens an inline name row, and a trash button. The new-category placeholder is "Single-level category...". Removing a category is disabled when other scenarios use it, with the tooltip "Can't remove a category when used by other scenarios." Context size is a 200px number, greater than zero, or empty to leave it unset. Its placeholder is "Optional (0–128000)". Questions are a 270px list and an editor. The question placeholder is "Enter question text or Markdown...". The question box stretches to the bottom of the page, just above the console. The list stays when there are no questions. Questions can be selected, edited, added, removed, and reordered. The latest removal can be undone until the user leaves. The path line shows the business key. Edit's button is Cancel. Add's button is Delete. Neither is a solid primary button. Add and edit use the same placeholders.

The form saves when the user leaves the page. It does not save on each field. Leaving with a blank name or category, or an invalid context size, stays on the page and shows the validation. Nothing is written.

On edit, changing the questions, the system prompt, or the context size asks "Save changes and clear results?" before that save. Staying writes nothing. Leaving saves, then hard-deletes every result, evaluation, score, scenario stats document, and pin for the scenario, and drops the scenario from root stats. Inference overrides stay. Changing the name, description, or category saves with no confirm and does not clear those documents. The business key and every document that stores it are updated.

Edit's action is Cancel. With no changes, Cancel returns to the detail page. With changes, it asks "Are you sure you want to cancel editing the scenario and undo your changes?" Yes discards and goes back. No stays. Add's action is Delete. It asks "Are you sure you want to delete the scenario?" only after the user has added a question. With no questions, Delete discards and returns to the list without asking. Yes discards the unsaved scenario and returns to the list. No stays. There is no copy action.

Add and edit are not left on the browser history stack. Cancel, Delete, and Back pop that entry when the page was opened from the previous one. A link or sidebar move replaces the add or edit entry, so Back does not return to the form. A browser Back from the form still returns to the page that opened it, after the leave rules.

An edit route for an inactive scenario fails. The page shows that the scenario is inactive and does not offer the form. Add has no scenario id. Back on edit returns to the detail page and follows the leave rules. Back on add returns to the list and follows the same rules.

## Inference settings (Action)

The route is `/inference-settings`. It is reached from the left navigation or from the Benchmark page. This is the only place the user edits inference for a scenario and a model. The page does not pin. It does not show an item count. The shell breadcrumb is Inference settings.

Two searchable dropdowns sit at the top: Scenario and Model. Each shows about seven rows and scrolls for the rest. Typing narrows the list. Both lists and the table use display names. The scenario list is scenarios that are not marked for deletion. The model list is active models. The form stays hidden until both are selected. The dropdowns stay usable during a workflow lock.

The form has Temperature, Top p, and Min p, then Context length. The first three go on the chat request. Context length goes on the model load. Labels are words: Context length, not `context_length`.

The page asks LM Studio for that model with `GET /api/v0/models/{id}`. It does not load or unload the model. When the model is loaded, Context length shows `loaded_context_length` and the caption says `LM Studio:` followed by that number. When it is not loaded, the caption says `LM Studio: default` and the box is empty. The line under the label says how many tokens the model supports, using `max_context_length`. A slider runs from 1 to that ceiling, and a text box accepts the same number. Temperature, Top p, and Min p are not in the response. Their boxes stay empty and their captions say `LM Studio: default`. Opening the form does not write a document.

A control shows the stored value when one exists. Otherwise it shows the LM Studio value, or stays empty when that value is not known. A reset icon appears when the value is overridden. The icon sets that one control back and removes the field from the document. When the user changes a value, the view saves. There is no Save button. A short Saved status appears and then fades. The document stores only values the user changed. When none remain, the document is deleted. A row appears in the list only when a document exists.

A note on the page says that adding, changing, or removing an override deletes the result for that scenario and model and clears that model's evaluation. There is no confirmation dialog. The form does not explain how a turn chooses context length.

The list below the form is titled Scenario and model settings. It uses the same scrollbar as the other lists. It is at least 500px and at most 3000px. It shows saved settings for active scenarios and active models: scenario name, model name, a short summary, and Delete. The line under the title says to select an item to view or edit the settings. Selecting a row loads that pair. Column headers sort the list. Delete does not sort. Delete removes the settings and clears the result and that model's evaluation coverage.

While the global lock is held, the page stays readable. The user can still select a pair and read the form and the list. Field controls, reset, and Delete are disabled. Those controls are also disabled while the data server or MongoDB is not ready. The nav item and the Benchmark button still open the page. When those services are down, the page shows one muted line and no failure sentence. A failed save or delete is one console notification.

If LM Studio is not running, the form still shows empty sampler fields and one muted line says so. Saved settings stay visible, and Delete still works when the data server is ready.

## Scenario prompt (Action)

The route is `/scenario-prompt`. The edit route is `/scenario-prompt/edit`. The page does not pin. The shell breadcrumb is Scenario prompt. The details view is the default. Edit opens the edit view.

The title is "Scenario prompt". The subtitle is "Default system prompt scenarios use for benchmarks." Edit is an outline button. The stored prompt is shown under the header. When the text contains Markdown, it is rendered with the same Markdown renderer as scenario questions. Plain text stays text. When no prompt is set, the page says "No default system prompt is set. New scenarios created in the app will start with an empty system prompt."

The edit title is "Edit scenario prompt". The subtitle is the same as the details view. The field is System prompt, a full-width text area. The hint is "Supports plain text or Markdown." Clear prompt empties the text area. Cancel is an outline button. There is no Save button. The form saves when the user leaves the page. Cancel and Back undo the changes and return to the details view. With changes, Cancel asks "Are you sure you want to cancel editing the scenario prompt and undo your changes?" Changing this default does not alter existing scenarios and does not delete their data.

Edit, the text area, and Clear prompt are disabled while the global lock is held or the data server or MongoDB is not ready. A failed save is one console notification. The page does not need LM Studio.

## Benchmark (Action)

The user chooses scenarios and models, then runs a benchmark. The scenario is the test. The run asks that test of the selected models. A result belongs to one model on one scenario. The title is "Benchmark". Each list shows the keyboard rules from an info icon in the checkbox column header.

Under the description, the page says how many scenarios and active models are listed, such as "There are 55 scenarios and 40 models." One scenario says "There is 1 scenario and 40 models." One model says "There are 55 scenarios and 1 model." One of each says "There is 1 scenario and 1 model." Search and the status filter do not change that count. The line is hidden while the list is loading or unavailable. The status line above the lists still describes the selection.

The choice near the top is Missing or All. Missing is selected when the page opens. The buttons are Run benchmark and Inference settings. Dry run is shown only when Settings has Show dry run on. That switch defaults to off. Inference settings opens that page. All and None on a list are a segmented control. They apply to the rows on screen.

- **Dry run** may call LM Studio and writes no results. It logs the plan and does not write a notification. It uses the same choice and the same selection, and it does not ask for confirmation.
- **Missing** writes a result only where a selected model has none.
- **All** replaces the stored result for every model in the selection.

Run benchmark and Dry run are disabled while the global process lock is held, or while the data server, MongoDB, or LM Studio is not ready. When the selection is already complete and Missing is chosen, Run benchmark is disabled.

The status sits above the lists. It states the selection, shows how many scenarios and models that selection contains, and shows a line filled to the percentage. The percentage is the share of the selection that has a result. Nothing checked means every scenario that is not marked for deletion and every active model. When any row is checked, the status says selected.

- All models have been benchmarked.
- Some models are missing benchmarks.
- None of the models have been benchmarked.

The action line does not repeat the counts.

- Missing: Run will update the missing benchmarks.
- All: Run will update all benchmarks.
- Missing, when the selection is complete: All benchmarks have been completed.

All asks before it replaces more than one stored result. The question is "Running the benchmark will update and replace the existing results. Do you want to continue the benchmark?" Missing does not ask. One stored result runs without a question.

A list control sits with the status. Its accessible name is "Missing benchmarks". It opens the scenarios in the selection that are still missing results, in scenario name order. Model names are in model name order. One to seven missing models are named. More than seven is a count, such as "missing benchmarks for 55 models." When the selection is complete, the list says "All benchmarks have been completed."

When there is nothing to measure, the counts are zero, the line is empty, and the sentence is "None of the models have been benchmarked. 0 scenarios and 0 models, 0%." A count of 1 uses the singular. A result counts when a result document exists for that scenario and model.

The page shows no running line and no failure sentence. A list that cannot load shows one muted line: "The benchmark list is unavailable."

Two selectable areas sit on the page: a scenarios table and a list of active models. Each list fills the room under the page header the same way as the Models list: at least 500px, at most 3000px, with a gap above the bottom of the page. The header lays out in full and has no scrollbar of its own. Deleted scenarios are omitted. Search sits above each list and only hides rows. It does not change which rows are checked. A checked row stays checked while search hides it. On the scenario list the controls after search are All and None, then complete, partial, and none. On the model list the control after search is All and None. All and None are one segmented toggle and apply to the rows on screen. Nothing is selected on the status toggle when the page opens, so every status is shown. Choosing one hides the other statuses. Choosing it again clears the filter. The filter does not change which rows are checked. The page keeps the choice, the search text, the status filter, and the checked rows while the app is open. The choice is not stored.

The scenario columns are Scenario name, Status, Description, Last run, and Details. Last run is the newest stored result time for that scenario. There is no Version column. The model rows show the display name, Status, and Details. The Details header is the word "Details". That button opens `/scenarios/:id` or `/models/:id`. A click toggles the checkbox and moves focus to that row. Ctrl or Cmd click toggles the checkbox. Arrow keys move focus and do not change the checks, including when one row is checked. Space toggles the focused row. The focused row has no border. Its background is a little darker than a selected row in the light theme and a little brighter in the dark theme. A checked row's name uses the accent color. The checkbox matches the Evaluate list.

Both lists start in name order. A column header sorts that column. The next click reverses the order. The Details column does not sort.

Status is none, partial, or complete. A scenario row is complete when every model in the selection has a result for it, partial when some do, and none when none do. With no models checked, the row is about all active models. A model row uses the same three words against the scenarios in the selection. With no scenarios checked, the row is about every scenario that is not marked for deletion.

The service loads one model at a time. A successful result replaces the stored result for that model and clears that model's evaluation coverage. A failed model keeps its previous result. A run with nothing to ask logs that in one line. It does not call LM Studio, scan the question folders, or write a result file.

## Results (Data)

The title is "Results". The subtitle is "Read stored benchmark transcripts, turn-by-turn model responses, and performance telemetry." `/results` and `/results/scenarios/:scenarioId/models/:modelId` are the same page. The pair route uses the scenario document id and the model document id, and it opens that result. "View result" from Evaluations uses it. On arrival at `/results`, the page opens the newest result. The breadcrumb is Results, then the scenario name, then the model name. The scenario and model names are plain text. The page has no Back action.

The pin bar sits under the subtitle. Two dropdowns sit under the pin bar: Scenario, then Benchmark Model. Both keep a fixed width. Both are sorted by name. Each option shows the display name and the key. The scenario list is the scenarios that have a result. The model list is the active models that have a result for the selected scenario. Changing the scenario keeps the current model when that model has a result for the new scenario. Otherwise it selects the first model in the new list.

The next row holds Previous, Next, View scenario, View evaluation, and Pin on the left. Delete result and Delete all results for this scenario sit on the right. Previous and Next walk the model list and stop at the ends. Previous is disabled on the first model. Next is disabled on the last model. View scenario opens that scenario's detail page.

A quiet stats strip sits under that row. Finished is the date the run finished. The next row shows Total time, Average speed, Context used, and Inference. Inference lists the settings that were sent, with keys written as words.

The transcript starts with the stored system prompt, then the messages in order. The system text uses the same primary ink as the other transcript text. The page scrolls. A user turn is labeled "Turn N · Prompt". An assistant turn is labeled "Turn N ·" and the model display name, with that turn's stats on the right.

Pins store the scenario id and model key, and the scroll position. The shared pin bar holds up to ten result pins. The chip reads "Scenario name · model key". Clicking a pin loads that transcript and restores the scroll position. Pin stores the current pair. The button and pin icon use the accent color while the current result is pinned. Pressing it again removes the pin. Pins can be cleared one at a time or all at once. A pin whose result is gone is removed.

"View evaluation" is shown when the selected scenario has an evaluation. It opens that evaluation.

Delete result, or Delete all results for this scenario. Both hard-delete the chosen results and clear the matching evaluation coverage. Both ask for confirmation.

## Evaluations (Data)

`/evaluations` is the list. `/evaluations/:scenarioId/:provider/:model` is the detail. The scenario id is the scenario document id.

### List

The title is "Evaluations". The subtitle is "Browse, search, and manage stored evaluations." Under the subtitle, the page says how many evaluations are stored for the selected evaluation model, such as "There are 12 evaluations." A count of 1 says "There is 1 evaluation." Search and category do not change that count. The line is hidden while the list is loading or unavailable. The pin bar sits under that count. Search, a category MultiSelect, and an evaluation-model select sit above the table. The search placeholder is "Search evaluations...". The category placeholder is "Categories". No selected category means every category. The evaluation-model select lists the provider and model pairs that have at least one score table, sorted by that label. It starts on the Settings pair when that pair has a table, and otherwise on the first label.

The columns, in order, are Scenario, Status, Models, Top score, Evaluated, Pin, and Details. A row is one stored score table on an active scenario. The Scenario cell shows the name, with the business key under it. Status is completed, partial, or unstarted for the active models that have a result for that scenario. Completed means every such model is named on the score table or in `evaluated_keys`. Partial means some are. Unstarted means none are, including when no active model has a result. Models is that count over the count of active models that answered the scenario. Top score is the highest correctness on the score table, or an em dash when none. Evaluated is the date the score table was stored. Pin and Details are centered icon buttons.

The table fills the room under the controls the same way as the Models list. The list starts by scenario name. A column header sorts that column. The next click reverses the order. That sort stays when the user opens a detail page or another view and comes back. Pin and Details do not sort. Search matches the name, the business key, the description, and the category. The category control narrows the same list. A click highlights that one row and does nothing else. Clicking that same row again clears the highlight. Ctrl or Cmd click adds or removes a row. The highlights stay when the user leaves the list and comes back. A highlighted row keeps each cell's weight. The name uses the accent color. The other cells use the primary ink. The Details header is the word "Details". That button, or a double-click, opens the detail page.

The shared pin bar remembers up to ten evaluations. It shows a pin only when that evaluation is in the current filtered rows and the scenario is active. An inactive scenario cannot be pinned. A pin opens the detail page. The chip reads "Scenario name · model". A list that cannot load shows one muted line: "The evaluation list is unavailable." When the selected model has no stored tables, the page says "No evaluations are stored." When search or category hides every row, the page says "No evaluations match." Delete actions stay on the detail. No button on this page starts a long-running process. This page does not need LM Studio.

### Detail

The detail reads one stored evaluation. The breadcrumb is Evaluations and the scenario name. Back returns to the page that opened the detail. When that page is not in the history, Back returns to the list. Previous and Next replace the address, so Back still returns to the page that opened the detail. The nav entry `/evaluations` has no Back.

The header row is the scenario name and the business key. The next row is Previous, Next, View scenario, View conversation, and Pin on the left. Delete evaluation and Delete all evaluations for this scenario sit on the right. If the view is not wide enough, the delete buttons move below the other actions. Previous and Next walk the scenarios that have a score table for the current evaluation model, in name order. Previous is disabled on the first scenario. Next is disabled on the last scenario. View scenario opens the scenario detail. View conversation opens the conversation for this score table, and it is available when that table is loaded. Pin stores this evaluation. The button and pin icon use the accent color while it is pinned. Pressing it again removes the pin. The button is disabled while a workflow is running, while the data server or MongoDB is not ready, or when the scenario is not active. The detail does not show the pin bar.

When the evaluation cannot be loaded, the page shows one muted line: "No evaluation is stored for this scenario and model."

The summary, key takeaways, practical notes, notes, and the prose on a score row are markdown, rendered the same way as scenario questions. An empty Notes block is hidden. An empty takeaways or practical block is hidden. A stats strip shows Models evaluated, Top score, Fastest, Total time, and Evaluated. The figures sit together, and an info icon at the end of that strip explains each number. Models evaluated is scored models that have a stored answer, over active models that answered the scenario. When no answers are stored, both numbers are the score-row count. Top score is the highest correctness. A tie keeps the first model in the stored order. Fastest is the highest average tokens per second. Total time is the sum of benchmark answer time for the models in the score table. It is not the evaluation model's clock. Evaluated is the date the score table was stored.

Model Scores starts in the stored row order. A column header sorts that column. The next click reverses the order. A new column starts ascending. Result does not sort. An empty score stays at the bottom. The sort stays for the visit. The columns are Model, tps, corr, qual, under, inst, use, faith, pros / cons / notes, and Result. The Model cell shows the display name and a subtitle of parameter size, quantization, and that model's benchmark seconds. The highest number in each numeric column is highlighted across the full table. An empty score is an em dash and does not win the highlight. Search filters the rows, and the sort applies to the rows that remain. The reader is three parts. The header is the scenario name, the business key, the selection controls, and two tabs, and it stays visible. The tabs sit under the selection controls. They are text labels, and the active tab has an underline. Their labels are Overview and Scores. Overview is selected when the page opens, and the chosen tab stays for the visit. The Overview tab holds the summary, the stats strip, the takeaways, the practical notes, and the notes. The Scores tab holds the Model Scores title, search, and the list. The body is the room between the header and the info bar. On Overview, the Summary starts at the top of the body. That content usually fits without scrolling. When it is taller than the body, the body uses normal page scrolling. As the summary and the notes pass the top edge of the body, they fade into the header. The fade starts as soon as that content passes the edge. While more overview content remains below the body, the content fades out above the info bar. The bottom fade stays off when the overview fits, and it lifts when the body is scrolled to the end. The body scrollbar stays hidden, including on hover. On Scores, the list fills the full height of the body. The body does not scroll and has no scrollbar. The title and search sit above the table with a 12px gap, and the rows scroll inside the table with the list's own scrollbar. The rows stop above the info bar. The info icon under Summary opens over the overview. The column-help icon opens over the list. The info bar stays visible at the bottom of the view, with space between it and the body. That bar says how many score rows are showing, and names the evaluation model, the token count, and the request count. The summary, the stats strip, the takeaways, and the notes share a 960px column. The score table and the info bar use the full content width. Result opens `/results/scenarios/:scenarioId/models/:modelId`. A column-help icon explains the columns. Clicking a row selects it. Ctrl or Cmd click adds or removes that row. The model name uses the accent color while the row is selected. The selection stays while the app is open.

The reader does not show the turn-by-turn trail. View conversation opens `/evaluations/:scenarioId/:provider/:model/conversation` for the score table on screen. The title is the scenario name. The subtitle is the provider and evaluation model, such as "Grok · grok-4.3". A muted line under that gives the model count, the batch count, and, when the conversation stored them, the prompt and completion tokens. The page scrolls. There is no nested scroll box. A sticky row of batch numbers selects one batch, and only that batch is shown. The page opens on the batch last selected for this evaluation, or batch 1 when nothing is saved. The heading reads "Batch N of M" and is not a button. Under it, a note gives that batch's model count, turn count, and, when that batch stored them, the prompt and completion tokens. The form is "2 models · 2 turns · 8,920 prompt tokens · 2,980 completion tokens". A missing number is left out of the line. Stored conversations keep token totals for the whole conversation and do not keep a separate count for one batch, so the batch note leaves those two parts out. Each stored user message and the reply after it is one batch. The user message is labeled "Evaluation model prompt". Instructions, previous scores, and new transcripts are always shown, including when an older conversation has no section marks. A missing block stays collapsed and empty. Previous scores say Empty when no scores were sent. Later batches show that JSON. Its models array stays behind the same toggle as the reply, and the closed toggle reads the models label and the number of score rows. A copy button sits at the top right while the block is open. Each new transcript is its own collapsed row, named with the model key. Opening it shows the user and assistant turns as markdown. The space between a role title and its text is smaller than the space between that text and the next role title. The benchmark stats footer under an assistant turn is not shown. A code block uses a plain background and a hairline so it reads as a block. A transcript with no role marks stays one markdown block. The reply is labeled "Evaluation model response" and starts collapsed. When it is JSON, the section title is "JSON". Summary, takeaways, practical, and notes are visible, and the models array stays behind its own toggle. A copy button sits at the top right of an open JSON block and copies the full JSON. The selected batch and every open or closed section are saved for this scenario, provider, and evaluation model. Leaving the page and coming back restores them. Another evaluation keeps its own saved state. A conversation with no saved state starts on batch 1 with every section collapsed. The page has no pin, delete, or run action. If the conversation cannot be loaded, the page shows one muted line. Back returns to the detail for the same scenario, provider, and evaluation model. Pins stay on the list.

The Pin button stores the scenario business key, the provider, and the evaluation model id, and the Overview body scroll. The list's pin bar opens this page and restores that scroll. A pin whose evaluation is gone is removed.

Delete evaluation hard-deletes the conversation and the score table for this scenario, provider, and evaluation model. Delete all evaluations for this scenario hard-deletes every conversation and score table for that scenario. Both ask for confirmation. Results stay. Both buttons are disabled while a workflow is running or the data server or MongoDB is not ready. The page stays readable. A failed delete is one console notification. The page shows no failure sentence. After a delete, the page opens the newest remaining evaluation, or the list when none remain. No button on this page starts a long-running process. The page does not require LM Studio.

## Evaluate (Action)

The user selects scenarios and models, chooses an evaluation model, and runs an evaluation. The scenario is the test. The run scores the selected models on that test. An evaluation is one object per scenario for the chosen evaluation model, and it can be missing scores. The models in the lists and in the status are the benchmark models.

The title is "Evaluate". Each list shows the keyboard rules from an info icon in the checkbox column header. Arrow keys move focus and leave the checks as they are. Space toggles the focused row. A click toggles that row and moves focus to it. Ctrl or Cmd click toggles that row. Under the description, the page says how many scenarios and active models are listed, in the same form as Benchmark. Search and the status filter do not change that count. The line is hidden while that count cannot be loaded.

The evaluation-model dropdown lists only the provider and model pairs saved in Settings, in the same "Grok · grok-4.3" form as Evaluations. It starts on the Settings provider when that pair is saved. The choice beside it is Missing or All. Missing is selected when the page opens. The button is Run evaluation. Dry run is shown only when Settings has Show dry run on. That switch defaults to off. All and None on a list are a separate control. They apply to the rows on screen.

- **Dry run** writes no scores and does not call the evaluation model. It logs and does not write a notification. It uses the same choice and the same selection, and it does not ask for confirmation.
- **Missing** scores models in the selection that have a benchmark result and are not already covered. A model is covered when its key is on that evaluation model's score table or in `evaluated_keys`. A result link for an older result does not count. A missing result link does not hide the key. A model with no benchmark result is left out of the run and stays unfinished in the status.
- **All** discards the evaluation and the score table for each selected scenario and the chosen evaluation model, then scores the selected models that have a benchmark result.

The status matches Benchmark, using evaluations and scores. The percentage is the share of the selection whose keys are on the score table or in `evaluated_keys`. The bar under that line fills by the same share. A model with no benchmark result counts as unfinished. When any row is checked, the status says selected. The missing list under the bar opens with the page. It names the scenarios and models that are not covered.

- All models have been evaluated.
- Some models are missing evaluations.
- None of the models have been evaluated.

The action line does not repeat the counts.

- Missing: Run will update the missing evaluations.
- All: Run will update all evaluations.
- Missing, when the selection is complete: All evaluations have been completed.

A request hint, "This will send about N requests.", is shown only when that count is greater than 3. Missing counts models that have a result and are not already covered. All counts every selected model that has a result.

All asks before it replaces more than one stored model score. The count is every stored score row the run would delete, including rows that are not current. The question is "Running the evaluation will update and replace the existing scores. Do you want to continue the evaluation?" Missing does not ask. One stored score runs without a question.

Scenario columns are Scenario, Description, Status, Last evaluated, and Details. The Scenario cell shows the name, with the business key under it. Model columns are Model, Status, and Details. Each list fills the page and scrolls inside the list. Each list is at least 500px and at most 3000px. The scrollbar is hidden until that list is scrolled, then it hides again. Status is none, partial, or complete, for the chosen evaluation model. Complete uses the primary text color. Partial and none stay secondary. Above the scenario list the controls are search, then All and None, then a status filter. Above the model list the controls are search, then All and None. The status filter shows one of those words and clears when that word is chosen again. Models with no benchmark result stay in the list. A click toggles the checkbox and moves focus to that row. Ctrl or Cmd click toggles the checkbox. Arrow keys move focus and do not change the checks, including when one row is checked. Checks hidden by search or the status filter stay checked. Space toggles the focused row. The focused row has no border. Its background is a little darker than a selected row in the light theme and a little brighter in the dark theme. A checked row's name uses the accent color. Details opens `/scenarios/:id` or `/models/:id`. Column headers sort, starting by name. Details does not sort. The page keeps the choice, the search text, the status filter, the sort, and the checked rows while the app is open. Search and the status filter hide rows and do not clear checks. With no checks on a side, that side is every eligible row, including rows the filter hides. With checks, Run evaluation sends only the checked rows on screen. When a side has checks and none of them are on screen, Run evaluation and Dry run stay disabled, and the status line says the selected rows are hidden by the current filter. This page does not pin.

Run evaluation and Dry run are disabled while the global process lock is held, or while the data server or MongoDB is not ready, or while no evaluation model is saved. They are also disabled while LM Studio is not ready and the evaluation provider chosen on this page is LM Studio. When the selection is already complete and Missing is chosen, Run evaluation is disabled. A list that cannot load says "The evaluate list is unavailable." A finished, interrupted, or failed run is one console notification. A run that cannot start is one console notification. The page does not add a second notice when the job itself records the outcome.

## Settings

The Settings page is a quiet stack of sections. Changes are saved immediately. A choice or switch saves on change. Boolean options on this page, including Show dry run and the console options, use a Switch. A text or number field saves on blur when the value is valid. There is no Save button. A short Saved status appears after a write and then fades. It is not a notification. While the global lock is held, appearance, language, and the console can still be saved. LM Studio, evaluation, summary, benchmark, and data settings cannot. Those same run settings are also locked while the messenger service is off. The page does not explain the lock. When the settings document cannot be loaded, Appearance and Language stay, and the sections that need that document are left out. A muted line says settings are unavailable and does not name a command.

### Appearance

Light, Dark, and System. Applied immediately.

### Language

The first version lists English only.

### Console

The page renders the console settings form. The fields are stored on the application settings document under `console`. They are theme, the messenger service switch, how many recent lines stay open, when long lines fold, title length, how long job progress stays in the header, the Health, Notifications, Job check, Job wait, and Log check timers, timestamps, font size, auto-scroll, error display, stacks, the default filter, and source toggles. Console height is stored on the same document and is changed by dragging the open console. Progress detail is a whole number of seconds from 30 to 3600. The default is 300. Health is 5 to 120 seconds, default 20. Notifications is 1 to 60 seconds, default 3. Job check is 1 to 30 seconds, default 1. Job wait is 250 to 5000 milliseconds, default 500. Log check is 200 to 5000 milliseconds, default 500. Each timer has an info icon. A blank or out-of-range timer is rejected. The messenger service defaults to on. The console theme is independent of the app theme and defaults to dark. The page does not fix this block to one position in the stack.

### LM Studio

Address and optional token used by benchmarks and LM Studio evaluation. The token field stays blank. An eye control shows the characters being typed. It does not load the stored token. Clear API token removes the stored token. The note says the token is optional and not required.

### Evaluation

Provider, model, batch size, timeout, and max tokens. The provider list includes the configured cloud providers and LM Studio. The model chosen here is the default on the Evaluate page. The API key field is shown for every provider, including LM Studio. A saved key is never shown again. The eye control shows only the characters being typed. The row shows Configured or Not configured. Clear API token removes the stored secret. When the provider is LM Studio, the field edits the same token as the LM Studio section and shows the same optional note. Other providers do not show that note. Batch size is a whole number from 1 to 100. Timeout is a whole number of seconds from 1 to 3600. Max tokens is a whole number from 1 to 128000 and is sent only with Anthropic.

### Summary

The local model that writes helper text. It uses the LM Studio connection.

### Benchmark

Chat timeout, default context length, installed RAM, installed VRAM, the RAM spill threshold, and Show dry run. Chat timeout is a whole number of seconds from 1 to 3600. Show dry run defaults to off. While it is off, the Dry run button is absent on Update models, Benchmark, and Evaluate. The default context length is used when the scenario and the pair override do not set one.

### Data

Deleted scenario's retention, in whole days. `0` keeps marked scenarios until the user removes them. A positive number is the age after which the cleanup pass removes them. The pass starts once, five minutes after the API process starts, and it also removes inactive models that nothing references.

The action buttons are stacked. Remove deleted scenarios removes every marked scenario. Remove inactive models removes inactive models that nothing references. Neither action asks for confirmation. Each writes a console log line. There is no button that removes only expired scenarios. A quiet line shows how many scenarios are marked.

### MongoDB

Shows the host and database name from the environment. The page does not edit them.

## Delete and marked for deletion

- Deleting a scenario marks it and hard-deletes its associated data.
- Marked scenarios stay until the retention age passes or the user removes them. `0` disables the automatic removal.
- Normal scenario lists hide marked scenarios unless the filter includes them.
- Restore clears the mark only.
- Results and evaluations are hard-deleted. There is no restore for them.
- Models are never marked for deletion. They use active and inactive. Only the Models page shows inactive models. The cleanup pass and Remove inactive models delete an inactive model when nothing references it.
- Delete actions ask for confirmation. Inference edits do not. Removing deleted scenarios or inactive models does not ask.
