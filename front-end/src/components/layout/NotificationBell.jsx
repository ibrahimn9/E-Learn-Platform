import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { IoNotificationsOutline } from "react-icons/io5";
import { keys, useNotifications } from "../../queries";
import notificationService from "../../services/notifications";
import { notifyError } from "../../utils/notify";
import { timeAgo } from "../../utils/datetime";

const badgeText = (count) => (count > 9 ? "9+" : String(count));

/**
 * The bell of the top bar: the unread count, and a panel with the latest
 * notifications. Opening one marks it read and goes to the page it is about.
 */
const NotificationBell = ({ user, role }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const panelId = useId();
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useNotifications({ enabled: Boolean(user?.id) });
  const unread = data?.unread ?? 0;
  const area = `/${role}/${user?.id}`;

  useEffect(() => {
    if (!isOpen) return undefined;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.notifications });

  const open = (notification) => {
    setIsOpen(false);
    if (notification.readAt) return;
    notificationService.markRead(notification.id).then(refresh, () => {});
  };

  const readAll = async () => {
    try {
      await notificationService.markAllRead();
      refresh();
    } catch (error) {
      notifyError(error, t("The notifications could not be marked as read."));
    }
  };

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={
          unread ? t("Notifications, {{count}} unread", { count: unread }) : t("Notifications")
        }
        className="relative p-2 text-2xl text-primary rounded-full hover:bg-page focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
      >
        <IoNotificationsOutline aria-hidden="true" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] leading-[18px] font-semibold text-center"
          >
            {badgeText(unread)}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-label={t("Notifications")}
          className="absolute end-0 mt-2 w-[min(22rem,calc(100vw-1rem))] rounded-md shadow-lg bg-surface ring-1 ring-black ring-opacity-5 z-20"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray5">
            <p className="font-semibold text-primary">{t("Notifications")}</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={readAll}
                className="text-sm text-link hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState rounded"
              >
                {t("Mark all as read")}
              </button>
            )}
          </div>
          {isPending && <p className="px-4 py-6 text-sm text-gray">{t("Loading...")}</p>}
          {isError && (
            <div className="px-4 py-6 text-sm text-gray">
              <p>{t("The notifications could not be loaded.")}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-2 text-link hover:underline"
              >
                {t("Try again")}
              </button>
            </div>
          )}
          {data && data.items.length === 0 && (
            <p className="px-4 py-6 text-sm text-gray">
              {t("Nothing yet. New quizzes, assignments and grades will show up here.")}
            </p>
          )}
          {data && data.items.length > 0 && (
            <ul className="max-h-[60vh] overflow-y-auto divide-y divide-gray5">
              {data.items.map((notification) => (
                <li key={notification.id}>
                  <Link
                    to={notification.link ? `${area}/${notification.link}` : area}
                    onClick={() => open(notification)}
                    className={`flex gap-3 px-4 py-3 hover:bg-page focus:outline-none focus-visible:bg-page ${
                      notification.readAt ? "" : "bg-subtle"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        notification.readAt ? "bg-transparent" : "bg-blueState"
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm text-primary font-medium">
                        {notification.readAt ? null : (
                          <span className="sr-only">{t("Unread:")} </span>
                        )}
                        {notification.title}
                      </span>
                      {notification.body && (
                        <span className="block text-sm text-gray">{notification.body}</span>
                      )}
                      <time
                        dateTime={notification.createdAt}
                        className="block mt-1 text-xs text-gray"
                      >
                        {timeAgo(notification.createdAt)}
                      </time>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
