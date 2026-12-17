import React, { Component, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application runtime error:', error);
  }

  handleResetStorage = () => {
    try {
      localStorage.removeItem('kcalvibe_simulator_clean_v2');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-sm">
            <h1 className="text-lg font-bold text-slate-900">
              พบข้อผิดพลาดในการแสดงผลระบบ
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              ระบบตรวจพบข้อมูลเดิมที่ไม่สมบูรณ์หรือข้อผิดพลาดชั่วคราว คุณสามารถลองรีเฟรชหน้าเว็บหรือรีเซ็ตข้อมูลในเครื่องเพื่อเริ่มต้นใหม่ได้
            </p>
            {this.state.errorMessage && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-600 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                รีเฟรชหน้าเว็บ
              </button>
              <button
                type="button"
                onClick={this.handleResetStorage}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                รีเซ็ตข้อมูลและเริ่มใหม่
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
