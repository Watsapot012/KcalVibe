import React, { useState } from 'react';
import {
  Bell,
  Calculator,
  Camera,
  Check,
  ClipboardList,
  Copy,
  Database,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanSearch,
  Search,
  ShieldCheck,
  Trash2,
  UserCircle2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS } from '../utils/nutrition';
import { resolveAssetUrl } from '../utils/image';

export interface NavItem {
  id: string;
  labelTh: string;
  labelEn: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

interface SidebarLayoutProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function getNavIcon(id: string) {
  switch (id) {
    case 'dashboard':
      return <LayoutDashboard className="w-4 h-4" />;
    case 'bmr':
      return <Calculator className="w-4 h-4" />;
    case 'foods':
      return <Search className="w-4 h-4" />;
    case 'foods-db':
      return <Database className="w-4 h-4" />;
    case 'diary':
      return <UtensilsCrossed className="w-4 h-4" />;
    case 'water':
      return <Droplets className="w-4 h-4" />;
    case 'aiscan':
      return <Camera className="w-4 h-4" />;
    case 'ai-scan-admin':
      return <ScanSearch className="w-4 h-4" />;
    case 'meal-plan':
      return <ClipboardList className="w-4 h-4" />;
    case 'notifications':
      return <Bell className="w-4 h-4" />;
    case 'clients':
    case 'members':
      return <Users className="w-4 h-4" />;
    case 'system-audit':
      return <ShieldCheck className="w-4 h-4" />;
    case 'profile':
    default:
      return <UserCircle2 className="w-4 h-4" />;
  }
}

export function SidebarLayout({
  activeTab,
  onSelectTab,
  navItems,
  children,
}: SidebarLayoutProps) {
  const { currentUser, logout, clearAllData, db, liveAlert, dismissLiveAlert } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  if (!currentUser) return null;

  const unreadCount = db.notifications.filter(
    (n) => n.recipientId === currentUser.id && !n.read
  ).length;

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const roleInfo = ROLE_LABELS[currentUser.role] ?? ROLE_LABELS.user;

  const handleSelect = (id: string) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  const handleCopyId = () => {
    try {
      navigator.clipboard?.writeText(currentUser.publicId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <img
              src={resolveAssetUrl('/assets/aistudio/image_975fe71d.png')}
              alt="KcalVibe Logo"
              className="w-9 h-9 rounded-full object-contain shrink-0"
            />
            <span className="text-base font-bold text-slate-900 tracking-tight">
              KcalVibe
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
            aria-label="ปิดเมนู"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Profile + Copyable Public ID */}
        <div className="px-5 py-4 border-b border-slate-100 space-y-2.5">
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            className="w-full flex items-center gap-3 text-left group cursor-pointer rounded-lg p-1 -m-1 hover:bg-slate-50 transition-colors"
            title="เปิดหน้าโปรไฟล์ของฉัน"
          >
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">
                {(currentUser.name || 'KV').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-700">
                {currentUser.name}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 truncate">
                {roleInfo.th} · แก้ไขโปรไฟล์
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCopyId}
            className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 hover:border-blue-300 rounded-lg transition-colors cursor-pointer"
            title="คัดลอกรหัส ID เพื่อนำไปเชื่อมต่อกับเทรนเนอร์/ลูกเทรน"
          >
            <span className="font-mono font-semibold text-blue-700">
              ID: {currentUser.publicId}
            </span>
            {copiedId ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <Check className="w-3 h-3" /> คัดลอกแล้ว
              </span>
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0">{item.icon}</span>
                  <div className="truncate">
                    <div className="text-sm leading-tight truncate">{item.labelTh}</div>
                    <div
                      className={`text-[11px] leading-tight truncate ${
                        isActive ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {item.labelEn}
                    </div>
                  </div>
                </div>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-blue-700 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1.5">
          <button
            type="button"
            onClick={clearAllData}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>ล้างข้อมูลทั้งหมด (Clear)</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>ออกจากระบบ (Logout)</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="เปิดเมนูนำทาง"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                  <span>{roleInfo.en}</span>
                  <span aria-hidden="true">/</span>
                  <span>{activeNav?.labelEn}</span>
                </div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {activeNav?.labelTh}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleSelect('notifications')}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bell className="w-4 h-4 text-blue-600" />
                <span className="hidden sm:inline">แจ้งเตือน</span>
                {unreadCount > 0 && (
                  <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                    ({unreadCount})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>สลับบัญชี</span>
              </button>
            </div>
          </div>
        </header>

        {/* Live Water / Meal Reminder Toast */}
        {liveAlert && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
            <div
              className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
                liveAlert.type === 'water'
                  ? 'bg-blue-50 border-blue-200 text-blue-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {liveAlert.type === 'water' ? (
                  <Droplets className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                ) : (
                  <Bell className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-bold">{liveAlert.title}</div>
                  <div className="text-xs mt-0.5 opacity-90">{liveAlert.message}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissLiveAlert}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="ปิดการแจ้งเตือน"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
