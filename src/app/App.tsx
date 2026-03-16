import { Routes, Route, Navigate } from 'react-router';
import { useAuth } from './contexts/AuthContext.js';
import LoginPage from './pages/LoginPage.js';
import MarketplacePage from './pages/MarketplacePage.js';
import CollectorMarketplacePage from './pages/CollectorMarketplacePage.js';
import AdminMarketplacePage from './pages/AdminMarketplacePage.js';
import AdminModulePage from './pages/AdminModulePage.js';
import UserProfilePage from './pages/UserProfilePage.js';
import ProtectedRoute from './components/ProtectedRoute.js';
import AdminLayout from './components/AdminLayout.js';

export default function App() {
  const { user, loading } = useAuth();

  const getHomeByRole = () => {
    if (!user) return '/';
    if (user.type === 'admin') return '/admin';
    if (user.type === 'collector') return '/collector/marketplace';
    return '/marketplace';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={getHomeByRole()} replace /> : <LoginPage />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedTypes={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute allowedTypes={['admin']} requiredPermissions={['admin.dashboard.view']}>
              <AdminModulePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="marketplace"
          element={
            <ProtectedRoute allowedTypes={['admin']} requiredPermissions={['admin.marketplace.view']}>
              <AdminMarketplacePage />
            </ProtectedRoute>
          }
        />
      </Route>
      
      {/* Customer Marketplace */}
      <Route
        path="/marketplace"
        element={
          <ProtectedRoute allowedTypes={['cliente']}>
            <MarketplacePage />
          </ProtectedRoute>
        }
      />

      {/* Collector Marketplace */}
      <Route
        path="/collector/marketplace"
        element={
          <ProtectedRoute allowedTypes={['collector']}>
            <CollectorMarketplacePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <UserProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to={getHomeByRole()} replace />} />
    </Routes>
  );
}
