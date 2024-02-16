// File types the API accepts (back-end/middlewares/multer.js), for the file pickers.
export const DOCUMENT_ACCEPT =
  ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.txt,.md,.zip,.rar,.7z,.png,.jpg,.jpeg";
export const VIDEO_ACCEPT = ".mp4,.webm,.mkv,.mov,.avi";

// Size limits of the same uploads, in megabytes.
export const DOCUMENT_MAX_MB = 25;
export const VIDEO_MAX_MB = 500;
