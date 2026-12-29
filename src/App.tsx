import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';

// Pages
import { HomePage } from './pages/HomePage';
import { FactoryDirectoryPage } from './pages/FactoryDirectoryPage';
import { FactoryDetailPage } from './pages/FactoryDetailPage';
import { FactoryRegisterPage } from './pages/FactoryRegisterPage';
import { SupplierRegisterPage } from './pages/SupplierRegisterPage';
import { SupplierDirectoryPage } from './pages/SupplierDirectoryPage';
import { RfqPage } from './pages/RfqPage';
import { JobsPage } from './pages/JobsPage';
import { InsightsPage } from './pages/InsightsPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { BuyerDashboard } from './pages/dashboard/BuyerDashboard';
import { FactoryDashboard } from './pages/dashboard/FactoryDashboard';
import { SupplierDashboard } from './pages/dashboard/SupplierDashboard';
import { AdminPage } from './pages/AdminPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export const App: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen selection:bg-lime-accent selection:text-rmg-950">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/factories" element={<FactoryDirectoryPage />} />
          <Route path="/factories/register" element={<FactoryRegisterPage />} />
          <Route path="/factories/edit/:id" element={<FactoryRegisterPage />} />
          <Route path="/factories/:slug" element={<FactoryDetailPage />} />
          <Route path="/suppliers" element={<SupplierDirectoryPage />} />
          <Route path="/suppliers/register" element={<SupplierRegisterPage />} />
          <Route path="/suppliers/edit/:id" element={<SupplierRegisterPage />} />
          <Route path="/rfqs" element={<RfqPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<RegisterPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Dashboards & Admin */}
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/dashboard/buyer" element={<BuyerDashboard />} />
          <Route path="/dashboard/factory" element={<FactoryDashboard />} />
          <Route path="/dashboard/supplier" element={<SupplierDashboard />} />
          <Route path="/dashboard/admin" element={<AdminPage />} />

          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

export default App;
