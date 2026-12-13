import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import MobileBottomNav from './MobileBottomNav';
import SwiggyOrderPopup from './SwiggyOrderPopup';

const DashboardLayout = ({ links }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          links={links}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-24 md:pb-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>

        </main>

      </div>

      <MobileBottomNav
        links={links}
        onOpenMore={() => setSidebarOpen(true)}
      />

      <SwiggyOrderPopup />
    </div>

  );
};

export default DashboardLayout;
