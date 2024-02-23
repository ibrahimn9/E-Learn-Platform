/**
 * Where a search result opens, in the area of the user's role. Students
 * open the module's pages; teachers and admins their management pages.
 * @param {"module" | "document" | "video"} kind
 * @param {{ id: number, moduleId?: number }} item
 * @param {string} role
 * @param {number|string} userId
 */
export const searchResultPath = (kind, item, role, userId) => {
  const area = `/${role}/${userId}`;
  if (role === "student") {
    const moduleId = kind === "module" ? item.id : item.moduleId;
    return kind === "video" ? `${area}/modules/${moduleId}/moocs` : `${area}/modules/${moduleId}`;
  }
  if (role === "teacher") {
    return kind === "video" ? `${area}/mooc-management` : `${area}/course-management`;
  }
  return `${area}/manage-modules`;
};

/** Shortest search the API accepts. */
export const MIN_SEARCH_LENGTH = 2;
