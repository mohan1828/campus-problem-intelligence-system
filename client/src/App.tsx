import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import ProblemClusters from './pages/ProblemClusters';
import DigitalTwin from './pages/DigitalTwin';
import ComplaintDNA from './pages/ComplaintDNA';
import RippleImpact from './pages/RippleImpact';
import Analytics from './pages/Analytics';
import StudentPortal from './pages/StudentPortal';
import StaffPortal from './pages/StaffPortal';

function ProtectedRoute({
  allowedRoles,
  fallbackPath,
  children,
}: {
  allowedRoles: string[];
  fallbackPath: string;
  children: React.ReactNode;
}) {
  const { user } = useStore();
  if (!user) return <Navigate to="/" replace />;
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={fallbackPath} replace />;
  }
  return <>{children}</>;
}

function App() {
  const { user, token, isLoading, verifySessionAndSync } = useStore();

  useEffect(() => {
    if (token) {
      verifySessionAndSync();
    }
  }, [token, verifySessionAndSync]);

  if (!user || !token) {
    return <Login />;
  }

  const getDefaultRoute = () => {
    if (user?.role === 'STUDENT') return '/student';
    if (user?.role === 'STAFF') return '/staff';
    return '/dashboard';
  };

  const defaultRoute = getDefaultRoute();

  if (isLoading && !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Verifying session...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to={defaultRoute} replace />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} fallbackPath={defaultRoute}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/clusters"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} fallbackPath={defaultRoute}>
              <ProblemClusters />
            </ProtectedRoute>
          }
        />
        <Route
          path="/twin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} fallbackPath={defaultRoute}>
              <DigitalTwin />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dna"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} fallbackPath={defaultRoute}>
              <ComplaintDNA />
            </ProtectedRoute>
          }
        />
        <Route
          path="/impact"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} fallbackPath={defaultRoute}>
              <RippleImpact />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} fallbackPath={defaultRoute}>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['STUDENT']} fallbackPath={defaultRoute}>
              <StudentPortal />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']} fallbackPath={defaultRoute}>
              <StaffPortal />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={defaultRoute} replace />} />
      </Routes>
    </Layout>
  );
}

export default App;
