import { useState } from "react";

/**
 * Client-side pages over `items`. The page is clamped to the last one, so a
 * filter that shrinks the list never leaves the table on an empty page.
 * @template T
 * @param {T[]} items
 * @param {number} pageSize
 */
const usePagination = (items, pageSize) => {
  const [requestedPage, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const pageItems = items.slice((page - 1) * pageSize, page * pageSize);
  return { page, pageCount, pageItems, setPage };
};

export default usePagination;
