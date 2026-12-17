import React from 'react';
import { Bell, MessageSquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatThaiShortDate } from '../utils/nutrition';

export function NotificationsView() {
  const { db, currentUser, markNotificationRead, markAllNotificationsRead } = useApp();
  if (!currentUser) return null;

  const notifications = db.notifications.filter((n) => n.recipientId === currentUser.id);
  const adviceList = db.trainerAdvice.filter((a) => a.clientId === currentUser.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              การแจ้งเตือนทั้งหมด (Notifications)
            </h2>
          </div>
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(currentUser.id)}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              อ่านทั้งหมดแล้ว
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
            ยังไม่มีการแจ้งเตือนในขณะนี้
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border transition-colors ${
                  n.read ? 'bg-white border-slate-200' : 'bg-blue-50/60 border-blue-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500">
                      จาก {n.senderName} · {formatThaiShortDate(n.createdAt.slice(0, 10))}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">{n.title}</h3>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="text-xs font-semibold text-blue-700 hover:underline shrink-0 cursor-pointer"
                    >
                      อ่านแล้ว
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <MessageSquare className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">
            คำแนะนำจากเทรนเนอร์ (Coach Advice)
          </h2>
        </div>

        {adviceList.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
            ยังไม่มีคำแนะนำจากเทรนเนอร์
          </div>
        ) : (
          <div className="space-y-3">
            {adviceList.map((adv) => (
              <div key={adv.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">
                  {adv.trainerName} · {formatThaiShortDate(adv.createdAt.slice(0, 10))}
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">{adv.topic}</div>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{adv.content}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
