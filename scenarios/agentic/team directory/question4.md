Create directoryUtils.js.

It should expose these pure functions on window.directoryUtils:

- formatName(name) — return the trimmed name, or empty string if missing
- filterByDepartment(members, department) — return all members if department is missing or "all", otherwise only members whose department matches
- getUniqueDepartments(members) — return an array that starts with "all" followed by the unique department strings
- calculateStats(members) — return an object with total, active, and away counts
- paginate(items, page, pageSize) — return the slice for that page (pages start at 1)
- getTotalPages(totalItems, pageSize) — return the number of pages, or 1 if there are zero items

Show the complete file.
