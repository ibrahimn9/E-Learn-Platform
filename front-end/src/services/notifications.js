import http from "./http";

// The signed-in user's notifications

/** `{ data: notifications (newest first), meta: { unread } }` */
const list = (params = {}) => http.get("/notifications", { params });

const markRead = (notificationId) => http.patch(`/notifications/${notificationId}/read`, null);

const markAllRead = () => http.post("/notifications/read-all", null);

export default { list, markRead, markAllRead };
