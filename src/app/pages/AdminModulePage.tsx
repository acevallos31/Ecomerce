import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../contexts/AuthContext.js';
import { adminAPI, marketplaceAPI } from '../services/api.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { Textarea } from '../components/ui/textarea.js';
import { Badge } from '../components/ui/badge.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs.js';
import { Loader2, ShieldCheck, Users, Package, ShoppingBag, Gift, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import {
  getAdminPermissionsForUserId,
  listPermissionsByModule,
  type AdminPermission,
} from '../permissions.js';

type AdminUserType = 'generator' | 'collector' | 'admin' | 'cliente';

interface AdminUser {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  type: AdminUserType;
  address?: string;
}

interface AdminReward {
  id: string;
  title: string;
  description?: string;
  pointsCost: number;
  category?: string;
  available?: boolean;
}

const roleLabel: Record<AdminUserType, string> = {
  generator: 'Generador',
  collector: 'Recolector',
  admin: 'Administrador',
  cliente: 'Cliente',
};

export default function AdminModulePage() {
  const { user, hasPermission, updateAdminPermissions } = useAuth();

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [rewards, setRewards] = useState<AdminReward[]>([]);
  const [productsCount, setProductsCount] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  const [filterRole, setFilterRole] = useState<'all' | AdminUserType>('all');
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserAddress, setNewUserAddress] = useState('');
  const [newUserType, setNewUserType] = useState<AdminUserType>('cliente');

  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardDesc, setNewRewardDesc] = useState('');
  const [newRewardCategory, setNewRewardCategory] = useState('Marketplace');
  const [newRewardPoints, setNewRewardPoints] = useState('100');
  const [creatingReward, setCreatingReward] = useState(false);

  const [selectedAdminId, setSelectedAdminId] = useState<string>('');
  const [employeeCodeQuery, setEmployeeCodeQuery] = useState('');
  const [showEmployeeOptions, setShowEmployeeOptions] = useState(false);
  const [permissionDraft, setPermissionDraft] = useState<AdminPermission[]>([]);
  const [savingPermissions, setSavingPermissions] = useState(false);

  const canViewUsers = hasPermission(['admin.users.view']);
  const canUpdateUserRole = hasPermission(['admin.users.role.update']);
  const canDeleteUsers = hasPermission(['admin.users.delete']);
  const canViewRewards = hasPermission(['admin.rewards.view']);
  const canCreateRewards = hasPermission(['admin.rewards.create']);
  const canViewSummary = hasPermission(['admin.dashboard.view']);
  const canManagePermissions = hasPermission(['admin.permissions.manage']);

  const permissionsByModule = useMemo(() => listPermissionsByModule(), []);

  const loadAdminData = async () => {
    try {
      setLoading(true);

      const [usersData, rewardsData, productsData, ordersData] = await Promise.all([
        adminAPI.getUsers(),
        adminAPI.getRewards(),
        marketplaceAPI.adminGetProducts(),
        marketplaceAPI.adminGetOrders(),
      ]);

      const safeUsers = Array.isArray(usersData) ? usersData : [];
      const safeRewards = Array.isArray(rewardsData) ? rewardsData : [];
      const safeProducts = Array.isArray(productsData) ? productsData : [];
      const safeOrders = Array.isArray(ordersData) ? ordersData : [];

      setUsers(safeUsers);
      setRewards(safeRewards);
      setProductsCount(safeProducts.length);
      setOrdersCount(safeOrders.length);
      setPendingOrdersCount(
        safeOrders.filter((item: any) => ['available', 'pending', 'in-progress'].includes(String(item?.status))).length,
      );
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo cargar el modulo administrativo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, []);

  const filteredUsers = useMemo(() => {
    if (filterRole === 'all') return users;
    return users.filter((item) => item.type === filterRole);
  }, [users, filterRole]);

  const adminUsers = useMemo(() => users.filter((item) => item.type === 'admin'), [users]);

  const filteredAdminUsers = useMemo(() => {
    const query = employeeCodeQuery.trim().toLowerCase();
    if (!query) return adminUsers.slice(0, 25);

    return adminUsers
      .filter((item) => {
        const code = String(item.id || '').toLowerCase();
        const email = String(item.email || '').toLowerCase();
        const name = String(item.name || '').toLowerCase();
        return code.includes(query) || email.includes(query) || name.includes(query);
      })
      .slice(0, 25);
  }, [adminUsers, employeeCodeQuery]);

  useEffect(() => {
    if (adminUsers.length === 0) {
      setSelectedAdminId('');
      setPermissionDraft([]);
      return;
    }

    if (!selectedAdminId || !adminUsers.some((item) => item.id === selectedAdminId)) {
      setSelectedAdminId(adminUsers[0].id);
    }
  }, [adminUsers, selectedAdminId]);

  useEffect(() => {
    if (!selectedAdminId) return;
    setPermissionDraft(getAdminPermissionsForUserId(selectedAdminId));
  }, [selectedAdminId]);

  useEffect(() => {
    if (!selectedAdminId) {
      setEmployeeCodeQuery('');
      return;
    }

    const selectedAdmin = adminUsers.find((item) => item.id === selectedAdminId);
    if (selectedAdmin) {
      setEmployeeCodeQuery(selectedAdmin.id);
    }
  }, [adminUsers, selectedAdminId]);

  const userCountsByType = useMemo(() => {
    return users.reduce(
      (acc, item) => {
        const role = item.type as AdminUserType;
        if (acc[role] !== undefined) acc[role] += 1;
        return acc;
      },
      { generator: 0, collector: 0, admin: 0, cliente: 0 } as Record<AdminUserType, number>,
    );
  }, [users]);

  const defaultTab = useMemo(() => {
    if (canViewUsers) return 'usuarios';
    if (canViewRewards) return 'recompensas';
    if (canManagePermissions) return 'permisos';
    return 'resumen';
  }, [canManagePermissions, canViewRewards, canViewUsers]);

  const handleUpdateRole = async (userId: string, type: AdminUserType) => {
    if (!canUpdateUserRole) {
      toast.error('No tienes permiso para actualizar roles');
      return;
    }

    try {
      setUpdatingRoleId(userId);
      await adminAPI.updateUserRole(userId, type);
      setUsers((prev) => prev.map((row) => (row.id === userId ? { ...row, type } : row)));
      toast.success('Rol actualizado');
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo actualizar el rol');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!canDeleteUsers) {
      toast.error('No tienes permiso para eliminar usuarios');
      return;
    }

    const confirmed = window.confirm('Esta accion eliminara al usuario. Deseas continuar?');
    if (!confirmed) return;

    try {
      setDeletingUserId(userId);
      await adminAPI.deleteUser(userId);
      setUsers((prev) => prev.filter((item) => item.id !== userId));
      toast.success('Usuario eliminado');
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo eliminar el usuario');
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleCreateUser = async () => {
    if (!canUpdateUserRole) {
      toast.error('No tienes permiso para crear usuarios');
      return;
    }

    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
      toast.error('Nombre, email y contrasena son obligatorios');
      return;
    }

    if (newUserPassword.length < 8) {
      toast.error('La contrasena debe tener al menos 8 caracteres');
      return;
    }

    try {
      setCreatingUser(true);
      await adminAPI.createUser({
        name: newUserName.trim(),
        email: newUserEmail.trim().toLowerCase(),
        password: newUserPassword,
        phone: newUserPhone.trim() || undefined,
        address: newUserAddress.trim() || undefined,
        type: newUserType,
      });

      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserPhone('');
      setNewUserAddress('');
      setNewUserType('cliente');

      toast.success('Usuario creado exitosamente');
      await loadAdminData();
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo crear el usuario');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleCreateReward = async () => {
    if (!canCreateRewards) {
      toast.error('No tienes permiso para crear recompensas');
      return;
    }

    const points = Number(newRewardPoints);

    if (!newRewardTitle.trim()) {
      toast.error('Debes ingresar un titulo para la recompensa');
      return;
    }

    if (!Number.isFinite(points) || points <= 0) {
      toast.error('Los puntos deben ser mayores a 0');
      return;
    }

    try {
      setCreatingReward(true);
      const created = await adminAPI.createReward({
        title: newRewardTitle.trim(),
        description: newRewardDesc.trim(),
        category: newRewardCategory.trim() || 'Marketplace',
        pointsCost: points,
        available: true,
      });

      setRewards((prev) => [created as AdminReward, ...prev]);
      setNewRewardTitle('');
      setNewRewardDesc('');
      setNewRewardCategory('Marketplace');
      setNewRewardPoints('100');
      toast.success('Recompensa creada');
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo crear la recompensa');
    } finally {
      setCreatingReward(false);
    }
  };

  const togglePermission = (permission: AdminPermission) => {
    setPermissionDraft((prev) => {
      if (prev.includes(permission)) {
        return prev.filter((item) => item !== permission);
      }
      return [...prev, permission];
    });
  };

  const handleSavePermissions = async () => {
    if (!canManagePermissions || !selectedAdminId) {
      toast.error('No tienes permiso para editar permisos administrativos');
      return;
    }

    if (permissionDraft.length === 0) {
      toast.error('Debes dejar al menos un permiso asignado');
      return;
    }

    try {
      setSavingPermissions(true);
      updateAdminPermissions(selectedAdminId, permissionDraft);
      toast.success('Permisos actualizados');
    } finally {
      setSavingPermissions(false);
    }
  };

  const handleEmployeeCodeInput = (value: string) => {
    setEmployeeCodeQuery(value);
    setShowEmployeeOptions(true);

    const exactMatch = adminUsers.find((item) => item.id.toLowerCase() === value.trim().toLowerCase());
    if (exactMatch) {
      setSelectedAdminId(exactMatch.id);
    }
  };

  const handleEmployeeOptionSelect = (adminId: string) => {
    setSelectedAdminId(adminId);
    const selectedAdmin = adminUsers.find((item) => item.id === adminId);
    setEmployeeCodeQuery(selectedAdmin?.id || adminId);
    setShowEmployeeOptions(false);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-background rounded-lg border">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Panel Administrativo</p>
          <h1 className="text-2xl md:text-3xl font-semibold flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-primary" />
            Centro de control
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Sesion actual: {user?.name || 'Administrador'}
          </p>
        </div>

        {hasPermission(['admin.marketplace.view']) && (
          <Link to="/admin/marketplace">
            <Button variant="outline">Gestionar Marketplace</Button>
          </Link>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Usuarios</CardDescription>
            <CardTitle className="text-2xl">{users.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Registrados en la plataforma</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Productos marketplace</CardDescription>
            <CardTitle className="text-2xl">{productsCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Publicados por puntos y recolectores</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Ordenes marketplace</CardDescription>
            <CardTitle className="text-2xl">{ordersCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Historico total de pedidos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Ordenes pendientes</CardDescription>
            <CardTitle className="text-2xl">{pendingOrdersCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Necesitan seguimiento operativo</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList>
          {canViewUsers && (
            <TabsTrigger value="usuarios" className="gap-2">
              <Users className="h-4 w-4" /> Usuarios
            </TabsTrigger>
          )}
          {canViewRewards && (
            <TabsTrigger value="recompensas" className="gap-2">
              <Gift className="h-4 w-4" /> Recompensas
            </TabsTrigger>
          )}
          {canManagePermissions && (
            <TabsTrigger value="permisos" className="gap-2">
              <KeyRound className="h-4 w-4" /> Permisos
            </TabsTrigger>
          )}
          {canViewSummary && (
            <TabsTrigger value="resumen" className="gap-2">
              <Package className="h-4 w-4" /> Resumen operativo
            </TabsTrigger>
          )}
        </TabsList>

        {canViewUsers && (
          <TabsContent value="usuarios" className="space-y-4">
            {canUpdateUserRole && (
              <Card>
                <CardHeader>
                  <CardTitle>Crear usuario administrativo o operativo</CardTitle>
                  <CardDescription>
                    Registra cuentas desde el sistema para administradores, recolectores, generadores o clientes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="new-user-name">Nombre completo</Label>
                    <Input
                      id="new-user-name"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Ejemplo: Ana Cevallos"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-user-email">Email</Label>
                    <Input
                      id="new-user-email"
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="usuario@dominio.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-user-password">Contrasena inicial</Label>
                    <Input
                      id="new-user-password"
                      type="password"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="Minimo 8 caracteres"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-user-type">Tipo de usuario</Label>
                    <select
                      id="new-user-type"
                      value={newUserType}
                      onChange={(e) => setNewUserType(e.target.value as AdminUserType)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="admin">Administrador</option>
                      <option value="collector">Recolector</option>
                      <option value="generator">Generador</option>
                      <option value="cliente">Cliente</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-user-phone">Telefono (opcional)</Label>
                    <Input
                      id="new-user-phone"
                      value={newUserPhone}
                      onChange={(e) => setNewUserPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-user-address">Direccion (opcional)</Label>
                    <Input
                      id="new-user-address"
                      value={newUserAddress}
                      onChange={(e) => setNewUserAddress(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Button onClick={() => void handleCreateUser()} disabled={creatingUser}>
                      {creatingUser ? 'Creando usuario...' : 'Crear usuario'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>Gestion de usuarios</CardTitle>
                  <CardDescription>Actualiza roles y administra cuentas</CardDescription>
                </div>

                <div className="w-full md:w-56">
                  <Label htmlFor="role-filter" className="mb-2">Filtrar por rol</Label>
                  <select
                    id="role-filter"
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value as 'all' | AdminUserType)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="all">Todos</option>
                    <option value="admin">Administrador</option>
                    <option value="cliente">Cliente</option>
                    <option value="collector">Recolector</option>
                    <option value="generator">Generador</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {filteredUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay usuarios para mostrar.</p>
                ) : (
                  filteredUsers.map((item) => (
                    <div key={item.id} className="rounded-lg border p-3 md:p-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="font-medium">{item.name || 'Sin nombre'}</p>
                          <p className="text-sm text-muted-foreground">{item.email || 'Sin email'}</p>
                          <p className="text-xs text-muted-foreground">ID: {item.id}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">{roleLabel[item.type] || item.type}</Badge>
                          <select
                            defaultValue={item.type}
                            onChange={(e) => void handleUpdateRole(item.id, e.target.value as AdminUserType)}
                            className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                            disabled={!canUpdateUserRole || updatingRoleId === item.id}
                          >
                            <option value="admin">Administrador</option>
                            <option value="cliente">Cliente</option>
                            <option value="collector">Recolector</option>
                            <option value="generator">Generador</option>
                          </select>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDeleteUser(item.id)}
                            disabled={!canDeleteUsers || deletingUserId === item.id}
                          >
                            {deletingUserId === item.id ? 'Eliminando...' : 'Eliminar'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canViewRewards && (
          <TabsContent value="recompensas" className="space-y-4">
            {canCreateRewards && (
              <Card>
                <CardHeader>
                  <CardTitle>Nueva recompensa</CardTitle>
                  <CardDescription>Crea incentivos para tus usuarios</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="reward-title">Titulo</Label>
                    <Input
                      id="reward-title"
                      value={newRewardTitle}
                      onChange={(e) => setNewRewardTitle(e.target.value)}
                      placeholder="Ejemplo: Cupon de descuento"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reward-category">Categoria</Label>
                    <Input
                      id="reward-category"
                      value={newRewardCategory}
                      onChange={(e) => setNewRewardCategory(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reward-points">Puntos requeridos</Label>
                    <Input
                      id="reward-points"
                      type="number"
                      min={1}
                      value={newRewardPoints}
                      onChange={(e) => setNewRewardPoints(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reward-desc">Descripcion</Label>
                    <Textarea
                      id="reward-desc"
                      value={newRewardDesc}
                      onChange={(e) => setNewRewardDesc(e.target.value)}
                      placeholder="Detalles de la recompensa"
                    />
                  </div>
                  <Button onClick={() => void handleCreateReward()} disabled={creatingReward}>
                    {creatingReward ? 'Creando...' : 'Crear recompensa'}
                  </Button>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Catalogo actual</CardTitle>
                <CardDescription>Recompensas disponibles en el sistema</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {rewards.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay recompensas registradas.</p>
                ) : (
                  rewards.map((reward) => (
                    <div key={reward.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{reward.title}</p>
                        <Badge>{Number(reward.pointsCost || 0)} pts</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{reward.description || 'Sin descripcion'}</p>
                      <p className="text-xs text-muted-foreground mt-1">Categoria: {reward.category || 'General'}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canManagePermissions && (
          <TabsContent value="permisos" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Permisos por administrador</CardTitle>
                <CardDescription>
                  Asigna permisos granulares por accion para cada cuenta admin.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="admin-selector">Administrador</Label>
                  <div className="relative">
                    <Input
                      id="admin-selector"
                      value={employeeCodeQuery}
                      onChange={(e) => handleEmployeeCodeInput(e.target.value)}
                      onFocus={() => setShowEmployeeOptions(true)}
                      onBlur={() => setTimeout(() => setShowEmployeeOptions(false), 120)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && filteredAdminUsers.length > 0) {
                          e.preventDefault();
                          handleEmployeeOptionSelect(filteredAdminUsers[0].id);
                        }
                      }}
                      placeholder="Ingresa codigo de empleado"
                    />

                    {showEmployeeOptions && (
                      <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-input bg-background shadow-md">
                        {filteredAdminUsers.length === 0 ? (
                          <p className="px-3 py-2 text-sm text-muted-foreground">Sin coincidencias</p>
                        ) : (
                          filteredAdminUsers.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className="flex w-full flex-col items-start gap-0.5 border-b border-border px-3 py-2 text-left text-sm last:border-b-0 hover:bg-muted"
                              onClick={() => handleEmployeeOptionSelect(item.id)}
                            >
                              <span className="font-medium">{item.name || 'Sin nombre'}</span>
                              <span className="text-xs text-muted-foreground">Codigo: {item.id}</span>
                              <span className="text-xs text-muted-foreground">{item.email || 'Sin email'}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Escribe el codigo del empleado y selecciona de la lista filtrada.
                  </p>
                </div>

                {Object.entries(permissionsByModule).map(([module, modulePermissions]) => (
                  <div key={module} className="rounded-lg border p-3 space-y-2">
                    <p className="text-sm font-semibold capitalize">Modulo: {module}</p>
                    <div className="space-y-2">
                      {modulePermissions.map((permission) => {
                        const checked = permissionDraft.includes(permission.key);
                        return (
                          <label
                            key={permission.key}
                            className="flex items-start gap-3 rounded-md border border-border p-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(permission.key)}
                              className="mt-1"
                            />
                            <span>
                              <span className="text-sm font-medium block">{permission.label}</span>
                              <span className="text-xs text-muted-foreground block">{permission.description}</span>
                              <span className="text-[11px] text-muted-foreground block">{permission.key}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-2">
                  <Button onClick={() => void handleSavePermissions()} disabled={savingPermissions || !selectedAdminId}>
                    {savingPermissions ? 'Guardando...' : 'Guardar permisos'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setPermissionDraft(getAdminPermissionsForUserId(selectedAdminId))}
                    disabled={!selectedAdminId}
                  >
                    Revertir cambios
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canViewSummary && (
          <TabsContent value="resumen" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" /> Distribucion de usuarios
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p>Administradores: {userCountsByType.admin}</p>
                  <p>Clientes: {userCountsByType.cliente}</p>
                  <p>Recolectores: {userCountsByType.collector}</p>
                  <p>Generadores: {userCountsByType.generator}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5" /> Marketplace
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p>Productos activos: {productsCount}</p>
                  <p>Ordenes totales: {ordersCount}</p>
                  <p>Ordenes por resolver: {pendingOrdersCount}</p>
                  {hasPermission(['admin.marketplace.view']) && (
                    <Link to="/admin/marketplace" className="text-primary hover:underline inline-block mt-2">
                      Ir al modulo de gestion de marketplace
                    </Link>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}