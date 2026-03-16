# Supabase Database Setup

Este directorio contiene migraciones SQL iniciales para un esquema robusto y modular.

## Principios aplicados

- ACID: uso de claves foraneas, transacciones y restricciones de integridad.
- SOLID y modularidad: separacion por modulos y compatibilidad con arquitectura puertos/adaptadores.
- Normalizacion: tablas separadas por responsabilidades (usuarios, catalogo, ordenes, permisos, auditoria).
- Seguridad: Row Level Security (RLS), funciones para verificar permisos por accion y politicas por rol.

## Orden de ejecucion

1. `0001_extensions_and_types.sql`
2. `0002_core_tables.sql`
3. `0003_marketplace_tables.sql`
4. `0004_rewards_permissions_audit.sql`
5. `0005_functions_and_triggers.sql`
6. `0006_rls_policies.sql`
7. `0007_bootstrap_first_admin.sql` (opcional, editar email antes de ejecutar)
8. `0008_seed_superadmin_user.sql` (crea/asegura superadmin en Auth + app)
9. `0009_enforce_superadmin_credentials.sql` (fuerza password/rol del superadmin)

## Notas de portabilidad

- El diseno relacional se puede portar a PostgreSQL propio, MySQL o SQL Server.
- Las politicas RLS de Supabase pueden traducirse a capa API/middleware en motores sin RLS equivalente.
- Evitar dependencias de proveedor en la capa de dominio; esta carpeta debe verse como adaptador de infraestructura.
