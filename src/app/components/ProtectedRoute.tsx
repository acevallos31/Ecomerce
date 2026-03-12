import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext.js';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AdminPermission } from '../permissions.js';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedTypes?: Array<'generator' | 'collector' | 'admin' | 'cliente'>;
  requiredPermissions?: AdminPermission[];
}

export default function ProtectedRoute({ children, allowedTypes, requiredPermissions }: ProtectedRouteProps) {
  const { user, loading, hasPermission } = useAuth();
  const navigate = useNavigate();

  const lacksActionPermission = !!user && user.type === 'admin' && !hasPermission(requiredPermissions);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/', { replace: true });
      return;
    }

    if (!loading && user && allowedTypes && !allowedTypes.includes(user.type)) {
      navigate('/', { replace: true });
      return;
    }

    if (!loading && user && user.type === 'admin' && requiredPermissions && !hasPermission(requiredPermissions)) {
      navigate('/admin', { replace: true });
    }
  }, [user, loading, navigate, allowedTypes, requiredPermissions, hasPermission]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || (allowedTypes && !allowedTypes.includes(user.type)) || lacksActionPermission) {
    return null;
  }

  return <>{children}</>;
}
