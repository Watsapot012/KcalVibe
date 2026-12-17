import React, { useEffect, useMemo, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginView } from './components/LoginView';
import { NavItem, SidebarLayout, getNavIcon } from './components/SidebarLayout';
import { UserDashboardView } from './components/UserDashboardView';
import { BmrTdeeView } from './components/BmrTdeeView';
import { FoodSearchView } from './components/FoodSearchView';
import { FoodDiaryView } from './components/FoodDiaryView';
import { AiScanSimulatorView } from './components/AiScanSimulatorView';
import { WaterTrackerView } from './components/WaterTrackerView';
import { MealPlannerView } from './components/MealPlannerView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import {
  TrainerClientsManager,
  TrainerDashboardOverview,
  TrainerMealPlanBuilder,
} from './components/TrainerWorkspace';
import {
  AdminAiScanManager,
  AdminDashboardOverview,
  AdminFoodDatabaseManager,
  AdminSystemAuditView,
  AdminUsersManager,
} from './components/AdminWorkspace';

function AuthenticatedApp() {
  const { currentUser, db } = useApp();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string>('');

  useEffect(() => {
    setActiveTab('dashboard');
  }, [currentUser?.id, currentUser?.role]);

  const unreadNotifs = useMemo(() => {
    if (!currentUser) return 0;
    return db.notifications.filter(
      (n) => n.recipientId === currentUser.id && !n.read
    ).length;
  }, [db.notifications, currentUser]);

  if (!currentUser) {
    return <LoginView />;
  }

  let navItems: NavItem[] = [];

  if (currentUser.role === 'admin') {
    navItems = [
      { id: 'dashboard', labelTh: 'แดชบอร์ดผู้ดูแลระบบ', labelEn: 'Admin Dashboard', icon: getNavIcon('dashboard') },
      { id: 'members', labelTh: 'จัดการสมาชิก & เทรนเนอร์', labelEn: 'Members & Services', icon: getNavIcon('members') },
      { id: 'foods-db', labelTh: 'ฐานข้อมูลอาหาร & โภชนาการ', labelEn: 'Food & Nutrition DB', icon: getNavIcon('foods-db') },
      { id: 'ai-scan-admin', labelTh: 'จัดการระบบ AI Scan', labelEn: 'AI Scan Control', icon: getNavIcon('ai-scan-admin') },
      { id: 'system-audit', labelTh: 'ตรวจสอบและดูแลระบบ', labelEn: 'System Audit', icon: getNavIcon('system-audit') },
      { id: 'profile', labelTh: 'โปรไฟล์ผู้ดูแลระบบ', labelEn: 'Admin Profile', icon: getNavIcon('profile') },
    ];
  } else if (currentUser.role === 'user') {
    navItems = [
      { id: 'dashboard', labelTh: 'แดชบอร์ดภาพรวม', labelEn: 'Dashboard', icon: getNavIcon('dashboard') },
      { id: 'diary', labelTh: 'บันทึกอาหารประจำวัน', labelEn: 'Food Diary', icon: getNavIcon('diary') },
      { id: 'meal-plan', labelTh: 'จัดตารางอาหาร & โค้ช', labelEn: 'Meal Plans & Coach', icon: getNavIcon('meal-plan') },
      { id: 'water', labelTh: 'การดื่มน้ำ & แจ้งเตือน', labelEn: 'Water & Reminders', icon: getNavIcon('water') },
      { id: 'foods', labelTh: 'เมนูอาหารของฉัน', labelEn: 'Food Menus', icon: getNavIcon('foods') },
      { id: 'bmr', labelTh: 'คำนวณ BMR & TDEE', labelEn: 'BMR / TDEE', icon: getNavIcon('bmr') },
      { id: 'aiscan', labelTh: 'สแกนอาหาร AI Scan', labelEn: 'AI Food Scan', icon: getNavIcon('aiscan') },
      {
        id: 'notifications',
        labelTh: 'แจ้งเตือน & คำแนะนำ',
        labelEn: 'Alerts & Advice',
        icon: getNavIcon('notifications'),
        badgeCount: unreadNotifs,
      },
      { id: 'profile', labelTh: 'โปรไฟล์ของฉัน', labelEn: 'My Profile', icon: getNavIcon('profile') },
    ];
  } else {
    navItems = [
      { id: 'dashboard', labelTh: 'แดชบอร์ดเทรนเนอร์', labelEn: 'Trainer Overview', icon: getNavIcon('dashboard') },
      { id: 'clients', labelTh: 'ลูกเทรน & ข้อมูลรายวัน', labelEn: 'Clients Daily Data', icon: getNavIcon('clients') },
      { id: 'meal-plan', labelTh: 'ส่งตารางอาหารให้ลูกเทรน', labelEn: 'Send Meal Plan', icon: getNavIcon('meal-plan') },
      { id: 'foods', labelTh: 'บันทึกเมนูอาหาร', labelEn: 'Food Menus', icon: getNavIcon('foods') },
      {
        id: 'notifications',
        labelTh: 'การแจ้งเตือน',
        labelEn: 'Notifications',
        icon: getNavIcon('notifications'),
        badgeCount: unreadNotifs,
      },
      { id: 'profile', labelTh: 'โปรไฟล์ของฉัน', labelEn: 'Trainer Profile', icon: getNavIcon('profile') },
    ];
  }

  const renderContent = () => {
    if (currentUser.role === 'admin') {
      switch (activeTab) {
        case 'members':
          return <AdminUsersManager />;
        case 'foods-db':
          return <AdminFoodDatabaseManager />;
        case 'ai-scan-admin':
          return <AdminAiScanManager />;
        case 'system-audit':
          return <AdminSystemAuditView />;
        case 'profile':
          return <ProfileView key={currentUser.id} />;
        default:
          return <AdminDashboardOverview onNavigate={setActiveTab} />;
      }
    }

    if (currentUser.role === 'user') {
      switch (activeTab) {
        case 'diary':
          return <FoodDiaryView />;
        case 'meal-plan':
          return <MealPlannerView />;
        case 'water':
          return <WaterTrackerView />;
        case 'foods':
          return <FoodSearchView />;
        case 'bmr':
          return <BmrTdeeView />;
        case 'aiscan':
          return <AiScanSimulatorView />;
        case 'notifications':
          return <NotificationsView />;
        case 'profile':
          return <ProfileView key={currentUser.id} />;
        default:
          return <UserDashboardView onNavigate={setActiveTab} />;
      }
    }

    switch (activeTab) {
      case 'clients':
        return (
          <TrainerClientsManager
            selectedClientId={selectedClientId}
            onSelectClientId={setSelectedClientId}
          />
        );
      case 'meal-plan':
        return (
          <TrainerMealPlanBuilder
            selectedClientId={selectedClientId}
            onSelectClientId={setSelectedClientId}
          />
        );
      case 'foods':
        return <FoodSearchView />;
      case 'notifications':
        return <NotificationsView />;
      case 'profile':
        return <ProfileView key={currentUser.id} />;
      default:
        return (
          <TrainerDashboardOverview
            onSelectClientAndGo={(cid, tab) => {
              setSelectedClientId(cid);
              setActiveTab(tab);
            }}
          />
        );
    }
  };

  return (
    <SidebarLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      navItems={navItems}
    >
      {renderContent()}
    </SidebarLayout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AuthenticatedApp />
    </AppProvider>
  );
}
