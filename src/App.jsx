import React from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';

function AppContent() {
  const { user, isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F5F0E6] flex flex-col items-center justify-center font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="w-16 h-16 rounded-3xl bg-[#1E3B2F] text-white flex items-center justify-center text-3xl shadow-xl shadow-[#1E3B2F]/20 mb-4 animate-bounce">
          🦌
        </div>
        <div className="flex items-center gap-2 text-sm font-bold text-[#1E3B2F]">
          <div className="w-4 h-4 border-2 border-[#1E3B2F]/30 border-t-[#1E3B2F] rounded-full animate-spin"></div>
          <span>Memuat Sistem NesaMate Admin...</span>
        </div>
      </div>
    );
  }

  // Route guard: only authenticated users with admin role can access dashboard (PRD F1.2 & F1.4)
  if (!user || !isAdmin) {
    return <LoginPage />;
  }

  return <DashboardPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
