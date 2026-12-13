import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import {
  LayoutDashboard,
  ClipboardList,
  User as UserIcon,
  BellRing,
  Wrench,
  History,
  DollarSign,
  Users,
  BarChart3,
  Package,
  Laptop,
  CreditCard,
  HelpCircle,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import { getRoleHomePath } from './utils/helpers';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';

import UserDashboard from './pages/user/Dashboard';
import ItemForm from './pages/user/ItemForm';
import MyOrders from './pages/user/MyOrders';
import OrderDetail from './pages/user/OrderDetail';
import MyDevices from './pages/user/MyDevices';
import Payments from './pages/user/Payments';
import Support from './pages/user/Support';
import UserProfile from './pages/user/Profile';

import TechnicianDashboard from './pages/technician/Dashboard';
import TechnicianRequests from './pages/technician/Requests';
import ActiveOrder from './pages/technician/ActiveOrder';
import TechnicianHistory from './pages/technician/History';
import TechnicianEarnings from './pages/technician/Earnings';
import TechnicianProfile from './pages/technician/Profile';

import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminTechnicians from './pages/admin/Technicians';
import AdminOrders from './pages/admin/Orders';
import AdminServiceItems from './pages/admin/ServiceItems';
import AdminReports from './pages/admin/Reports';

const USER_LINKS = [
  { to: '/dashboard', label: 'Book Service', icon: LayoutDashboard, end: true },
  { to: '/my-orders', label: 'My Orders', icon: ClipboardList },
  { to: '/my-devices', label: 'My Devices', icon: Laptop },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/support', label: 'Support', icon: HelpCircle },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

const TECH_LINKS = [
  { to: '/technician', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/technician/requests', label: 'Incoming Requests', icon: BellRing },
  { to: '/technician/active', label: 'Active Job', icon: Wrench },
  { to: '/technician/history', label: 'Order History', icon: History },
  { to: '/technician/earnings', label: 'Earnings', icon: DollarSign },
  { to: '/technician/profile', label: 'Profile & Skills', icon: UserIcon },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/technicians', label: 'Technicians', icon: Wrench },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/items', label: 'Service Items', icon: Package },
  { to: '/admin/reports', label: 'Reports & CSV', icon: BarChart3 },
];

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/" element={<RootRedirect />} />

            <Route path="/login" element={<Login />} />

            <Route path="/register" element={<Register />} />

            <Route path="/forgot-password" element={<ForgotPassword />} />

            <Route element={<ProtectedRoute allowedRoles={['user']} />}>

              <Route element={<DashboardLayout links={USER_LINKS} />}>

                <Route path="/dashboard" element={<UserDashboard />} />

                <Route path="/book/:itemId" element={<ItemForm />} />

                <Route path="/my-orders" element={<MyOrders />} />

                <Route path="/orders/:id" element={<OrderDetail />} />

                <Route path="/my-devices" element={<MyDevices />} />

                <Route path="/payments" element={<Payments />} />

                <Route path="/support" element={<Support />} />

                <Route path="/profile" element={<UserProfile />} />

              </Route>

            </Route>

            <Route element={<ProtectedRoute allowedRoles={['technician']} />}>

              <Route element={<DashboardLayout links={TECH_LINKS} />}>

                <Route path="/technician" element={<TechnicianDashboard />} />

                <Route
                  path="/technician/requests"
                  element={<TechnicianRequests />}
                />

                <Route path="/technician/active" element={<ActiveOrder />} />

                <Route
                  path="/technician/history"
                  element={<TechnicianHistory />}
                />

                <Route
                  path="/technician/earnings"
                  element={<TechnicianEarnings />}
                />

                <Route
                  path="/technician/profile"
                  element={<TechnicianProfile />}
                />

              </Route>

            </Route>

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>

              <Route element={<DashboardLayout links={ADMIN_LINKS} />}>

                <Route path="/admin" element={<AdminDashboard />} />

                <Route path="/admin/users" element={<AdminUsers />} />

                <Route path="/admin/technicians" element={<AdminTechnicians />} />

                <Route path="/admin/orders" element={<AdminOrders />} />

                <Route path="/admin/items" element={<AdminServiceItems />} />

                <Route path="/admin/reports" element={<AdminReports />} />

              </Route>

            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />

          </Routes>

        </BrowserRouter>

      </SocketProvider>

    </AuthProvider>

  );
}

export default App;
