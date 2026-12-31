Create Pagination.js.

It is a function component that receives currentPage (number), totalPages (number), and onPageChange (function).
If totalPages is 1 or less, return null.
Otherwise render Previous and Next buttons plus a button for each page number.
Disable Previous on page 1 and Next on the last page. Mark the current page button with class "active".
Attach the component to window.Pagination.

Show the complete file.
