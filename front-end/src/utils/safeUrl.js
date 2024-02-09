/**
 * Only http(s) URLs may be rendered as links. Anything else (javascript:,
 * data:, vbscript:...) is replaced by "#" so user-provided links can never
 * run script in the page.
 */
export const isSafeHttpUrl = (value) => {
  try {
    const url = new URL(String(value));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export const safeHref = (value) => (isSafeHttpUrl(value) ? value : "#");
