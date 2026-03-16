import { useMemo, useState, type ComponentType } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Button } from './ui/button.js';
import { useAuth } from '../contexts/AuthContext.js';
import { LayoutDashboard, Store, Menu, X, ShieldCheck, LogOut, UserCircle2 } from 'lucide-react';

interface MenuItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  requiredPermissions: Array<'admin.dashboard.view' | 'admin.marketplace.view'>;
}

const menuItems: MenuItem[] = [
  {
    to: '/admin',
    label: 'Panel de control',
    icon: LayoutDashboard,
    requiredPermissions: ['admin.dashboard.view'],
  },
  {
    to: '/admin/marketplace',
    label: 'Marketplace',
    icon: Store,
    requiredPermissions: ['admin.marketplace.view'],
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasPermission, signout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const availableMenuItems = useMemo(
    () => menuItems.filter((item) => hasPermission(item.requiredPermissions)),
    [hasPermission],
  );

  const handleSignout = async () => {
    await signout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="md:hidden sticky top-0 z-40 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-700">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-cyan-300" />
          <span className="font-semibold">Admin Ecomerce</span>
        </div>
        <Button variant="outline" className="border-slate-600 text-white bg-transparent" onClick={() => setMobileOpen((prev) => !prev)}>
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </Button>
      </div>

      <div className="flex min-h-screen">
        <aside
          className={[
            'fixed md:static inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-100 border-r border-slate-800 transition-transform duration-200',
            mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          ].join(' ')}
        >
          <div className="h-full flex flex-col">
            <div className="px-5 py-5 border-b border-slate-800">
              <p className="text-xs uppercase tracking-wide text-slate-400">Administracion</p>
              <h1 className="text-lg font-semibold mt-1 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cyan-300" />
                Ecomerce Control
              </h1>
              <p className="text-xs text-slate-400 mt-2">{user?.name || 'Administrador'}</p>
              <p className="text-xs text-slate-500">{user?.email || 'Sin correo'}</p>
            </div>

            <nav className="flex-1 p-3 space-y-2">
              {availableMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={[
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                      isActive
                        ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/50'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent',
                    ].join(' ')}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}

              {availableMenuItems.length === 0 && (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  Tu cuenta no tiene modulos administrativos asignados.
                </div>
              )}
            </nav>

            <div className="p-3 border-t border-slate-800">
              <Button
                variant="outline"
                className="w-full mb-2 border-slate-600 text-slate-100 bg-transparent hover:bg-slate-800"
                onClick={() => navigate('/profile')}
              >
                <UserCircle2 className="w-4 h-4 mr-2" /> Mi perfil
              </Button>
              <Button variant="destructive" className="w-full" onClick={() => void handleSignout()}>
                <LogOut className="w-4 h-4 mr-2" /> Cerrar sesion
              </Button>
            </div>
          </div>
        </aside>

        <main className="flex-1 md:ml-0">
          <div className="max-w-[1500px] mx-auto p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
