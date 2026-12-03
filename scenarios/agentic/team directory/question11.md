Update DirectoryView.

Add local state for members. For now initialize it to an empty array.
Compute filtered members with filterByDepartment and stats with calculateStats.
Render the StatsBar at the top, then the FilterBar, then a simple message if the filtered list is empty, otherwise a div with class "member-grid" that maps the filtered members to MemberCard components.

Show the updated complete file.
