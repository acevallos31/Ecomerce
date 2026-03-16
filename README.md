# Marketplace Base

Base de código independiente para una aplicación de Marketplace con soporte para múltiples tipos de usuarios.

## Características

- ✅ Sistema de autenticación (Cliente, Recolector, Admin)
- ✅ Módulo administrativo central (/admin)
- ✅ Marketplace para clientes (compra de llantas)
- ✅ Dashboard de entregas para recolectores
- ✅ Panel de administración de productos
- ✅ Componentes UI reutilizables
- ✅ Integración con API Supabase

## Estructura del Proyecto

```
marketplace-base/
├── src/
│   ├── app/
│   │   ├── pages/          # Páginas principales
│   │   ├── components/     # Componentes reutilizables
│   │   ├── contexts/       # React Contexts (Auth)
│   │   ├── services/       # API calls
│   │   ├── mockData.ts     # Tipos e interfaces
│   │   └── App.tsx         # Componente raíz
│   ├── styles/             # CSS global y tailwind
│   ├── main.tsx            # Entrypoint
│   └── routes.ts           # Configuración de rutas
├── utils/
│   └── supabase/           # Configuración Supabase
├── vite.config.ts          # Configuración Vite
├── tsconfig.json           # Configuración TypeScript
└── package.json            # Dependencias
```

## Instalación

```bash
# Instalar dependencias
npm.cmd install

# Configurar variables de entorno
# Crear archivo .env.local con:
# VITE_SUPABASE_PROJECT_ID=tu_project_id
# VITE_SUPABASE_ANON_KEY=tu_anon_key
# VITE_API_BASE_URL=https://tu-domain.supabase.co/functions/v1/server
```

## Desarrollo

```bash
# Iniciar servidor de desarrollo
npm.cmd run dev

# Compilar para producción
npm.cmd run build

# Preview de build
npm.cmd run preview
```

## Tipos de Usuario

### Cliente (cliente)
- Acceso a `/marketplace`
- Compra de llantas/productos
- Visualiza carrito y órdenes
- Elige entre recolector o punto de entrega

### Recolector (collector)
- Acceso a `/collector/marketplace`
- Visualiza entregas disponibles
- Recibe pagos por entregas
- Genera comprobantes PDF

### Administrador (admin)
- Acceso a `/admin`
- Dashboard con métricas de usuarios, productos y órdenes
- Gestión de usuarios (cambio de rol y eliminación)
- Gestión de recompensas (creación y catálogo)
- Acceso a `/admin/marketplace`
- Gestión de productos
- Control de inventario
- Configuración del sistema

## Credenciales Demo

- **Cliente**: cliente@test.com / 123456
- **Recolector**: collector@test.com / 123456
- **Admin**: admin@test.com / 123456

## Dependencias Principales

- **React 19** - Framework UI
- **React Router** - Navegación
- **TypeScript** - Type safety
- **Tailwind CSS** - Estilos
- **Radix UI** - Componentes base
- **Sonner** - Toasts
- **Lucide React** - Iconos
- **jsPDF** - Generación de PDFs

## API Service

El servicio `api.ts` contiene métodos para:
- Autenticación (signin, signup, logout)
- Productos del marketplace
- Órdenes de compra
- Entregas del recolector
- Panel de administración

Ver `src/app/services/api.ts` para detalle completo.

## Base de Datos (Supabase)

- Migraciones iniciales disponibles en `supabase/migrations/`.
- Guia de orden y criterios de seguridad en `supabase/README.md`.
- Incluye base normalizada, permisos por accion, auditoria y politicas RLS.

## Próximos Pasos

1. **Configurar Supabase**:
   - Crea un proyecto en supabase.com
   - Obtén tu Project ID y Anon Key
   - Copia `utils/supabase/info.tsx` y actualiza valores

2. **Backend Functions**:
   - Copia las funciones de Supabase desde `supabase/functions/`
   - Despliega con `supabase functions deploy`

3. **Base de Datos**:
   - Ejecuta migraciones SQL desde `supabase/migrations/`

4. **Personalización**:
   - Actualiza colores en `src/styles/theme.css`
   - Modifica componentes según necesidad
   - Expande tipos en `mockData.ts`

## Licencia

Este código es parte del proyecto EcolLant.
