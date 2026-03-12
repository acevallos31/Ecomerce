import type { User } from './mockData.js';

export type AdminPermission =
  | 'admin.dashboard.view'
  | 'admin.users.view'
  | 'admin.users.role.update'
  | 'admin.users.delete'
  | 'admin.rewards.view'
  | 'admin.rewards.create'
  | 'admin.marketplace.view'
  | 'admin.marketplace.products.create'
  | 'admin.marketplace.products.update'
  | 'admin.marketplace.products.delete'
  | 'admin.marketplace.products.reset'
  | 'admin.marketplace.orders.updateStatus'
  | 'admin.permissions.manage';

export type AdminPermissionModule = 'general' | 'usuarios' | 'recompensas' | 'marketplace' | 'seguridad';

export interface AdminPermissionDefinition {
  key: AdminPermission;
  module: AdminPermissionModule;
  label: string;
  description: string;
}

const ADMIN_PERMISSIONS_STORAGE_KEY = 'ecolant_admin_permissions_v1';

export const ADMIN_PERMISSION_DEFINITIONS: AdminPermissionDefinition[] = [
  {
    key: 'admin.dashboard.view',
    module: 'general',
    label: 'Ver panel administrativo',
    description: 'Permite acceder al panel principal del administrador.',
  },
  {
    key: 'admin.users.view',
    module: 'usuarios',
    label: 'Ver usuarios',
    description: 'Permite visualizar el listado de usuarios del sistema.',
  },
  {
    key: 'admin.users.role.update',
    module: 'usuarios',
    label: 'Actualizar rol de usuario',
    description: 'Permite cambiar rol de cuentas existentes.',
  },
  {
    key: 'admin.users.delete',
    module: 'usuarios',
    label: 'Eliminar usuarios',
    description: 'Permite eliminar usuarios del sistema.',
  },
  {
    key: 'admin.rewards.view',
    module: 'recompensas',
    label: 'Ver recompensas',
    description: 'Permite consultar el catalogo de recompensas.',
  },
  {
    key: 'admin.rewards.create',
    module: 'recompensas',
    label: 'Crear recompensas',
    description: 'Permite crear nuevas recompensas.',
  },
  {
    key: 'admin.marketplace.view',
    module: 'marketplace',
    label: 'Ver modulo marketplace',
    description: 'Permite acceder al modulo de administracion del marketplace.',
  },
  {
    key: 'admin.marketplace.products.create',
    module: 'marketplace',
    label: 'Crear productos marketplace',
    description: 'Permite publicar nuevos productos en marketplace.',
  },
  {
    key: 'admin.marketplace.products.update',
    module: 'marketplace',
    label: 'Editar productos marketplace',
    description: 'Permite modificar informacion de productos.',
  },
  {
    key: 'admin.marketplace.products.delete',
    module: 'marketplace',
    label: 'Eliminar productos marketplace',
    description: 'Permite eliminar productos del marketplace.',
  },
  {
    key: 'admin.marketplace.products.reset',
    module: 'marketplace',
    label: 'Resetear catalogo marketplace',
    description: 'Permite regenerar el catalogo completo del marketplace.',
  },
  {
    key: 'admin.marketplace.orders.updateStatus',
    module: 'marketplace',
    label: 'Actualizar estado de ventas',
    description: 'Permite cambiar estado operativo de pedidos.',
  },
  {
    key: 'admin.permissions.manage',
    module: 'seguridad',
    label: 'Gestionar permisos de admins',
    description: 'Permite asignar y revocar permisos de otros administradores.',
  },
];

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = ADMIN_PERMISSION_DEFINITIONS.map((permission) => permission.key);

const isAdminPermission = (value: string): value is AdminPermission => {
  return ALL_ADMIN_PERMISSIONS.includes(value as AdminPermission);
};

const readPermissionsMap = (): Record<string, AdminPermission[]> => {
  try {
    const raw = localStorage.getItem(ADMIN_PERMISSIONS_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }

    return Object.entries(parsed).reduce<Record<string, AdminPermission[]>>((acc, [adminId, permissions]) => {
      if (!Array.isArray(permissions)) {
        return acc;
      }

      const sanitized = permissions
        .filter((permission): permission is string => typeof permission === 'string')
        .filter((permission): permission is AdminPermission => isAdminPermission(permission));

      if (sanitized.length > 0) {
        acc[adminId] = Array.from(new Set(sanitized));
      }

      return acc;
    }, {});
  } catch {
    return {};
  }
};

const writePermissionsMap = (permissionsMap: Record<string, AdminPermission[]>) => {
  localStorage.setItem(ADMIN_PERMISSIONS_STORAGE_KEY, JSON.stringify(permissionsMap));
};

export const getAdminPermissionsForUserId = (userId: string): AdminPermission[] => {
  const permissionsMap = readPermissionsMap();
  const storedPermissions = permissionsMap[userId];

  if (!Array.isArray(storedPermissions) || storedPermissions.length === 0) {
    return [...ALL_ADMIN_PERMISSIONS];
  }

  return Array.from(new Set(storedPermissions));
};

export const getAdminPermissionsForUser = (user: User | null): AdminPermission[] => {
  if (!user || user.type !== 'admin') {
    return [];
  }

  return getAdminPermissionsForUserId(user.id);
};

export const setAdminPermissionsForUser = (userId: string, permissions: AdminPermission[]) => {
  const permissionsMap = readPermissionsMap();
  const sanitized = Array.from(
    new Set(
      permissions.filter((permission): permission is AdminPermission => isAdminPermission(permission)),
    ),
  );

  permissionsMap[userId] = sanitized;
  writePermissionsMap(permissionsMap);
};

export const canPerformAdminAction = (
  currentPermissions: AdminPermission[],
  requiredPermissions?: AdminPermission[],
): boolean => {
  if (!requiredPermissions || requiredPermissions.length === 0) {
    return true;
  }

  const currentPermissionSet = new Set(currentPermissions);
  return requiredPermissions.every((permission) => currentPermissionSet.has(permission));
};

export const listPermissionsByModule = () => {
  return ADMIN_PERMISSION_DEFINITIONS.reduce<Record<AdminPermissionModule, AdminPermissionDefinition[]>>(
    (acc, permission) => {
      acc[permission.module].push(permission);
      return acc;
    },
    {
      general: [],
      usuarios: [],
      recompensas: [],
      marketplace: [],
      seguridad: [],
    },
  );
};