"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Target,
  Circle,
  Heart,
  FileText,
  Loader2,
  Check,
  ChevronLeft,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  wish_id?: string;
  match_id?: string;
  read_at?: string | null;
  created_at: string;
}

type FilterType = "all" | "unread";

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [_totalCount, setTotalCount] = useState(0);

  const itemsPerPage = 20;

  const fetchNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        limit: String(itemsPerPage * currentPage),
        unread_only: filter === "unread" ? "true" : "false",
      });

      const response = await fetch(`/api/notifications?${params}`);
      if (!response.ok) throw new Error("Failed to fetch notifications");

      const data = await response.json();
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
      setTotalCount(data.count);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setIsLoading(false);
    }
  }, [filter, currentPage]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (
    e: React.MouseEvent,
    notificationId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "PATCH",
      });

      if (!response.ok) throw new Error("Failed to mark as read");

      await fetchNotifications();
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setIsMarkingAll(true);
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to mark all as read");

      await fetchNotifications();
      setFilter("all");
    } catch (error) {
      console.error("Error marking all as read:", error);
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read_at) {
      handleMarkAsRead(
        new MouseEvent("click") as any,
        notification.id
      );
    }

    if (notification.wish_id) {
      router.push(`/wishes/${notification.wish_id}`);
    } else if (notification.match_id) {
      router.push(`/matches/${notification.match_id}`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "match_exact":
        return <Target className="w-5 h-5 text-green-500" />;
      case "match_close":
        return <Circle className="w-5 h-5 text-yellow-500" />;
      case "match_partial":
        return <Circle className="w-5 h-5 text-gray-500" />;
      case "wish_created":
        return <Heart className="w-5 h-5 text-blue-500" />;
      case "desk_log_imported":
        return <FileText className="w-5 h-5 text-purple-500" />;
      default:
        return <Circle className="w-5 h-5 text-slate-500" />;
    }
  };

  const displayedNotifications =
    filter === "unread"
      ? notifications.filter((n) => !n.read_at)
      : notifications;

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-slate-200"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-slate-100">
                  Notifications
                </h1>
                {unreadCount > 0 && (
                  <p className="text-sm text-slate-400 mt-1">
                    {unreadCount} unread
                  </p>
                )}
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                disabled={isMarkingAll}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isMarkingAll ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Marking...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Mark all as read
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Tabs */}
        <div className="flex gap-4 mb-6 border-b border-slate-800">
          <button
            onClick={() => {
              setFilter("all");
              setCurrentPage(1);
            }}
            className={`px-4 py-3 font-medium transition-colors border-b-2 ${
              filter === "all"
                ? "text-blue-400 border-blue-400"
                : "text-slate-400 hover:text-slate-300 border-transparent"
            }`}
          >
            All Notifications
          </button>
          {unreadCount > 0 && (
            <button
              onClick={() => {
                setFilter("unread");
                setCurrentPage(1);
              }}
              className={`px-4 py-3 font-medium transition-colors border-b-2 relative ${
                filter === "unread"
                  ? "text-blue-400 border-blue-400"
                  : "text-slate-400 hover:text-slate-300 border-transparent"
              }`}
            >
              Unread
              <span className="ml-2 inline-flex items-center justify-center w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full">
                {unreadCount}
              </span>
            </button>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        )}

        {/* Empty State */}
        {!isLoading && displayedNotifications.length === 0 && (
          <div className="text-center py-12">
            <Circle className="w-12 h-12 text-slate-700 mx-auto mb-4 opacity-50" />
            <p className="text-slate-400 text-lg">
              {filter === "unread"
                ? "No unread notifications"
                : "No notifications yet"}
            </p>
            <p className="text-slate-500 text-sm mt-2">
              {filter === "unread"
                ? "You're all caught up!"
                : "Check back later for updates"}
            </p>
          </div>
        )}

        {/* Notifications List */}
        {!isLoading && displayedNotifications.length > 0 && (
          <div className="space-y-3">
            {displayedNotifications.map((notification) => (
              <button
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className={`w-full text-left p-4 rounded-lg border transition-all hover:shadow-md ${
                  !notification.read_at
                    ? "bg-slate-800/50 border-blue-500/50 hover:bg-slate-800"
                    : "bg-slate-800/25 border-slate-700 hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon Container */}
                  <div className="flex-shrink-0 mt-1 p-2 bg-slate-700/50 rounded-lg">
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-slate-100 font-semibold text-sm">
                          {notification.title}
                        </p>
                        <p className="text-slate-400 text-sm mt-2 line-clamp-2">
                          {notification.body}
                        </p>
                      </div>

                      {/* Unread Indicator */}
                      {!notification.read_at && (
                        <div className="flex-shrink-0 w-3 h-3 bg-blue-500 rounded-full mt-2" />
                      )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-xs text-slate-500">
                        {formatDistanceToNow(new Date(notification.created_at), {
                          addSuffix: true,
                        })}
                      </p>

                      {!notification.read_at && (
                        <button
                          onClick={(e) =>
                            handleMarkAsRead(e, notification.id)
                          }
                          className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && displayedNotifications.length >= itemsPerPage && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            <span className="text-slate-400 text-sm">
              Page {currentPage}
            </span>

            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
