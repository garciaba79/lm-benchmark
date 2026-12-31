Update DirectoryView.

Add local state for page that starts at 1. Use a pageSize of 4.
Compute totalPages and the paged slice with the utils.
Reset page to 1 whenever selectedDept changes (use useEffect).
Render the Pagination component under the grid.
Only map the paged members into MemberCard.

Show the updated complete file.
