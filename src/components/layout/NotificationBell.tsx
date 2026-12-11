"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Sparkles } from "lucide-react";
import { playMessageReceivedSound } from "@/lib/soundEffects";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | "unsupported">(
    "unsupported"
  );
  const prevUnreadRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const raf = requestAnimationFrame(() => {
        setPushPermission(window.Notification.permission);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);

      if (
        prevUnreadRef.current !== null &&
        data.unreadCount > prevUnreadRef.current &&
        data.notifications.length > 0
      ) {
        playMessageReceivedSound();
        const latest = data.notifications[0];
        if (
          typeof window !== "undefined" &&
          "Notification" in window &&
          window.Notification.permission === "granted" &&
          !latest.isRead
        ) {
          new window.Notification(latest.title, { body: latest.body });
        }
      }
      prevUnreadRef.current = data.unreadCount;
    } catch {
      // Ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchNotifications();
    }, 0);
    const timer = setInterval(() => {
      void fetchNotifications();
    }, 5000);
    const onFocus = () => {
      void fetchNotifications();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  async function enablePushAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await window.Notification.requestPermission();
    setPushPermission(perm);
  }

  async function handleMarkAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    prevUnreadRef.current = 0;
  }

  async function handleClickNotification(item: NotificationItem) {
    if (!item.isRead) {
      void fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (item.linkUrl) {
      router.push(item.linkUrl);
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        title="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16A34A] px-1 text-[10px] font-bold text-white shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white text-[#0F1E36] shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#F6F7F9] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#16A34A]" />
              <span className="text-xs font-bold">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#16A34A]/15 px-2 py-0.5 text-[10px] font-bold text-[#16A34A]">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {pushPermission === "default" && (
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-emerald-50/70 px-4 py-2 text-[11px]">
              <span className="text-slate-700">Get desktop alerts for payments &amp; links</span>
              <button
                type="button"
                onClick={() => void enablePushAlerts()}
                className="shrink-0 rounded-lg bg-[#16A34A] px-2.5 py-1 font-semibold text-white hover:bg-[#15803D] cursor-pointer"
              >
                Enable Push
              </button>
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                No notifications yet. Escrow payments, live links, and messages will appear here.
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleClickNotification(item)}
                  className={`w-full text-left px-4 py-3 transition hover:bg-slate-50 cursor-pointer ${
                    !item.isRead ? "bg-emerald-50/40" : "bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F1E36]">{item.title}</span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
