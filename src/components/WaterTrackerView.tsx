import React, { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, CheckCircle2, Clock, Droplets, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../data/seedData';

export function WaterTrackerView() {
  const {
    currentUser,
    db,
    addWaterLog,
    deleteWaterLog,
    updateWaterSettings,
    triggerReminderNow,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState(getLocalDateStr(0));
  const [customMl, setCustomMl] = useState(300);
  const [goalMl, setGoalMl] = useState(currentUser?.waterSettings.dailyGoalMl ?? 2000);
  const [enabled, setEnabled] = useState(currentUser?.waterSettings.enabled ?? true);
  const [times, setTimes] = useState<string[]>(
    currentUser?.waterSettings.times ?? ['08:30', '11:00', '14:00', '16:30', '19:30']
  );
  const [newTime, setNewTime] = useState('10:00');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (currentUser?.waterSettings) {
      setGoalMl(currentUser.waterSettings.dailyGoalMl);
      setEnabled(currentUser.waterSettings.enabled);
      setTimes(currentUser.waterSettings.times);
    }
  }, [currentUser?.id, currentUser?.waterSettings]);

  const dayLogs = useMemo(
    () =>
      db.waterLogs.filter(
        (w) => w.userId === currentUser?.id && w.date === selectedDate
      ),
    [db.waterLogs, currentUser?.id, selectedDate]
  );

  const totalMl = useMemo(
    () => dayLogs.reduce((sum, w) => sum + w.amountMl, 0),
    [dayLogs]
  );

  if (!currentUser) return null;

  const pct = Math.min(
    100,
    Math.round((totalMl / Math.max(250, currentUser.waterSettings.dailyGoalMl)) * 100)
  );
  const remainingMl = Math.max(0, currentUser.waterSettings.dailyGoalMl - totalMl);

  const handleAddTime = () => {
    if (!newTime || times.includes(newTime)) return;
    setTimes((prev) => [...prev, newTime].sort());
  };

  const handleRemoveTime = (t: string) => {
    setTimes((prev) => prev.filter((item) => item !== t));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateWaterSettings(currentUser.id, {
      enabled,
      dailyGoalMl: Math.max(500, Number(goalMl) || 2000),
      times,
    });
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Water Progress Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  บันทึกการดื่มน้ำประจำวัน (Water Intake Tracker)
                </h2>
                <p className="text-xs text-slate-500">
                  ติดตามปริมาณน้ำดื่มต่อวันเพื่อความสมดุลของระบบเผาผลาญ
                </p>
              </div>
            </div>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500">ปริมาณน้ำที่ดื่มแล้ว</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-blue-600 mt-0.5">
                  {totalMl.toLocaleString()}
                  <span className="text-sm font-normal text-slate-500 ml-1.5">
                    / {currentUser.waterSettings.dailyGoalMl.toLocaleString()} ml
                  </span>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-lg font-bold text-emerald-700">{pct}%</div>
                <div className="text-xs text-slate-500">
                  {remainingMl > 0
                    ? `เหลืออีก ${remainingMl.toLocaleString()} ml`
                    : 'ครบเป้าหมายวันนี้แล้ว'}
                </div>
              </div>
            </div>

            <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Quick Add Buttons */}
          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">
              เพิ่มปริมาณน้ำดื่มอย่างรวดเร็ว (Quick Log):
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {[200, 250, 500, 750].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => addWaterLog(currentUser.id, amt, selectedDate)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer font-mono tabular-nums"
                >
                  <Plus className="w-3.5 h-3.5" />
                  +{amt} ml
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100">
            <input
              type="number"
              min={50}
              max={3000}
              step={50}
              value={customMl}
              onChange={(e) => setCustomMl(Number(e.target.value))}
              className="w-32 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
            />
            <span className="text-xs text-slate-500">ml</span>
            <button
              type="button"
              onClick={() => addWaterLog(currentUser.id, customMl, selectedDate, 'กำหนดเอง')}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              บันทึกปริมาณน้ำ
            </button>
          </div>

          {/* Today's Water Logs */}
          <div className="pt-2">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              ประวัติการดื่มน้ำวันที่เลือก ({dayLogs.length} ครั้ง)
            </div>
            {dayLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                ยังไม่มีบันทึกการดื่มน้ำในวันที่เลือก
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4 max-h-56 overflow-y-auto">
                {dayLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-slate-500">{log.time} น.</span>
                      <span className="font-mono font-semibold text-blue-700 tabular-nums">
                        +{log.amountMl} ml
                      </span>
                      {log.note && <span className="text-xs text-slate-500">· {log.note}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteWaterLog(log.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="ลบ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Reminder Settings Column */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">
                ตั้งเวลาแจ้งเตือนดื่มน้ำ (Reminder Schedule)
              </h3>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  เปิดใช้งานการแจ้งเตือนดื่มน้ำ
                </div>
                <div className="text-xs text-slate-500">
                  แจ้งเตือนอัตโนมัติบนหน้าจอเมื่อถึงเวลาที่กำหนด
                </div>
              </div>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600"
              />
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                เป้าหมายการดื่มน้ำต่อวัน (ml)
              </label>
              <input
                type="number"
                min={500}
                max={6000}
                step={100}
                value={goalMl}
                onChange={(e) => setGoalMl(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                เพิ่มเวลาแจ้งเตือน (HH:MM)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddTime}
                  className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  + เพิ่มเวลา
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-slate-500">ตารางเวลาแจ้งเตือนที่ตั้งไว้ ({times.length} เวลา):</div>
              {times.length === 0 ? (
                <p className="text-xs text-slate-400">ยังไม่ได้กำหนดเวลาแจ้งเตือน</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
                  {times.map((t) => (
                    <div key={t} className="py-2 flex items-center justify-between text-sm">
                      <span className="inline-flex items-center gap-2 font-mono text-slate-800">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        {t} น.
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTime(t)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {savedNotice && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                บันทึกการตั้งค่าการดื่มน้ำและเวลาแจ้งเตือนเรียบร้อยแล้ว
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                บันทึกตารางแจ้งเตือน
              </button>
              <button
                type="button"
                onClick={() => triggerReminderNow('water')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5" />
                ทดสอบแจ้งเตือนตอนนี้
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
