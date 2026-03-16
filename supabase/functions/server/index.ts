// @ts-nocheck
// deno-lint-ignore-file
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') || SERVICE_ROLE_KEY;
const SUPERADMIN_EMAIL = 'acevallos31@gmail.com';
const SUPERADMIN_PASSWORD = 'P@ssw0rd100%%%';

// Supabase client con service_role — llama a public.fn_* via rpc(), sin PostgREST directo al schema app
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const jsonHeaders = (origin: string | null) => ({
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
});

const json = (status: number, payload: unknown, origin: string | null) =>
  new Response(JSON.stringify(payload), { status, headers: jsonHeaders(origin) });

const extractPath = (url: string) => {
  const pathname = new URL(url).pathname;
  return pathname.replace(/^\/functions\/v1\/server/, '').replace(/^\/server/, '') || '/';
};

const mapUser = (row: any) => ({
  id: String(row?.id || ''),
  name: String(row?.full_name || 'Usuario'),
  email: String(row?.email || ''),
  phone: String(row?.phone || ''),
  type: String(row?.role || 'cliente'),
  points: Number(row?.points_balance || 0),
  level: String(row?.level_name || 'Eco Starter'),
  avatar: row?.avatar_url || undefined,
  address: row?.address || undefined,
  isActive: row?.is_active !== false,
  createdAt: row?.created_at,
});

const mapReward = (r: any) => ({
  id: r.id,
  title: r.title,
  description: r.description,
  pointsCost: Number(r.points_cost || 0),
  category: r.category || '',
  available: Boolean(r.is_available),
  createdAt: r.created_at,
});

const mapMarketplaceProduct = (p: any) => ({
  id: p.id,
  name: p.name,
  description: p.description || '',
  tireType: p.tire_type || '',
  tireBrand: p.tire_brand || undefined,
  tireModel: p.tire_model || undefined,
  tireSize: p.tire_size || undefined,
  tireCondition: p.tire_condition || undefined,
  marketType: p.market_type || 'resale',
  sellerType: p.seller_type || 'point',
  collectorId: p.collector_id || null,
  collectorName: p.collector_name || null,
  pointId: p.point_id || null,
  pointName: p.point_name || null,
  pointAddress: p.point_address || null,
  price: Number(p.unit_price || 0),
  stock: Number(p.stock_qty || 0),
  active: Boolean(p.is_active),
  photoUrl: p.photo_url || undefined,
  createdAt: p.created_at,
  updatedAt: p.updated_at,
});

const mapMarketplaceOrder = (o: any) => ({
  id: o.id,
  productId: o.product_id || '',
  productName: o.product_name || 'Producto',
  buyerId: o.buyer_id,
  buyerName: o.buyer_name || undefined,
  buyerAddress: o.buyer_address || undefined,
  quantity: Number(o.quantity || 0),
  unitPrice: Number(o.unit_price || 0),
  totalAmount: Number(o.total_amount || 0),
  status: o.status || 'pending',
  fulfillmentType: o.fulfillment_type || 'point',
  collectorId: o.collector_id || null,
  collectorName: o.collector_name || null,
  pointId: o.point_id || null,
  pointName: o.point_name || null,
  cardLast4: o.card_last4 || undefined,
  notes: o.notes || undefined,
  createdAt: o.created_at,
  updatedAt: o.updated_at,
});

const defaultCollectorRates = [
  { id: 'cr-automovil-buena', tireType: 'Automóvil', tireCondition: 'buena', baseRatePerKm: 4.5, minPayment: 35, bonusPoints: 15, isActive: true },
  { id: 'cr-automovil-excelente', tireType: 'Automóvil', tireCondition: 'excelente', baseRatePerKm: 5.2, minPayment: 40, bonusPoints: 20, isActive: true },
  { id: 'cr-camion-buena', tireType: 'Camión', tireCondition: 'buena', baseRatePerKm: 7.2, minPayment: 60, bonusPoints: 35, isActive: true },
  { id: 'cr-motocicleta-buena', tireType: 'Motocicleta', tireCondition: 'buena', baseRatePerKm: 3.0, minPayment: 25, bonusPoints: 10, isActive: true },
];

const defaultGeneratorRates = [
  { id: 'gr-automovil-buena', tireType: 'Automóvil', tireCondition: 'buena', pointsPerTire: 45, cashPerTire: 22, minPointsOnCash: 10, isActive: true },
  { id: 'gr-automovil-excelente', tireType: 'Automóvil', tireCondition: 'excelente', pointsPerTire: 60, cashPerTire: 30, minPointsOnCash: 15, isActive: true },
  { id: 'gr-camion-buena', tireType: 'Camión', tireCondition: 'buena', pointsPerTire: 95, cashPerTire: 48, minPointsOnCash: 20, isActive: true },
];

const getBearer = (req: Request) => {
  const auth = req.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return '';
  return auth.slice(7).trim();
};

const getAuthUser = async (accessToken: string) => {
  if (!accessToken) return null;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) return null;
  return await response.json();
};

const verifyCurrentPassword = async (email: string, currentPassword: string) => {
  const tokenResp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({ email, password: currentPassword }),
  });

  const tokenData = await tokenResp.json().catch(() => ({}));
  return {
    ok: tokenResp.ok && Boolean(tokenData?.access_token),
    details: tokenData,
  };
};

const getOrderById = async (orderId: string) => {
  const { data, error } = await supabase.rpc('fn_admin_list_marketplace_orders');
  if (error) return { row: null, error };
  const row = (data || []).find((o: any) => String(o?.id || '') === orderId) || null;
  return { row, error: null };
};

// Verifica que el token pertenece a un admin
const requireAdmin = async (req: Request) => {
  const token = getBearer(req);
  const authUser = await getAuthUser(token);
  if (!authUser?.id) return null;
  const { data } = await supabase.rpc('fn_get_user_role', { p_user_id: authUser.id });
  const role = Array.isArray(data) ? data[0]?.role : data?.role;
  if (role !== 'admin') return null;
  return authUser;
};

const ensureSuperadmin = async () => {
  // Buscar en auth.users via wrapper SQL (listUsers puede omitir registros malformados)
  const { data: authRows } = await supabase.rpc('fn_find_auth_user_id', { p_email: SUPERADMIN_EMAIL });
  const existingId = Array.isArray(authRows) ? authRows[0]?.id : authRows?.id;

  let adminId: string;

  if (existingId) {
    adminId = existingId;
    const { error: updateAuthError } = await supabase.auth.admin.updateUserById(adminId, {
      password: SUPERADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { name: 'Super Admin', type: 'admin' },
    });
    // Si la Auth API no reconoce el usuario (registro malformado), limpiar y recrear
    if (updateAuthError) {
      await supabase.rpc('fn_cleanup_orphaned_auth_user', { p_email: SUPERADMIN_EMAIL });
      const { data: created, error: createError } = await supabase.auth.admin.createUser({
        email: SUPERADMIN_EMAIL,
        password: SUPERADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: { name: 'Super Admin', type: 'admin' },
      });
      if (createError || !created?.user?.id) {
        throw new Error(`No se pudo recrear superadmin: ${createError?.message || 'sin detalle'}`);
      }
      adminId = created.user.id;
    }
  } else {
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email: SUPERADMIN_EMAIL,
      password: SUPERADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { name: 'Super Admin', type: 'admin' },
    });
    if (createError || !created?.user?.id) {
      throw new Error(`No se pudo crear superadmin: ${createError?.message || 'sin detalle'}`);
    }
    adminId = created.user.id;
  }

  // Upsert en app.users via wrapper SQL
  const { error: upsertError } = await supabase.rpc('fn_upsert_superadmin', {
    p_id: adminId,
    p_email: SUPERADMIN_EMAIL,
  });
  if (upsertError) throw new Error(`No se pudo sincronizar app.users: ${upsertError.message}`);
};

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');

  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: jsonHeaders(origin) });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json(500, { error: 'Missing required environment variables' }, origin);
  }

  const path = extractPath(req.url);

  try {

    // ─── AUTH ──────────────────────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/auth/session') {
      const accessToken = getBearer(req);
      const authUser = await getAuthUser(accessToken);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const { data, error } = await supabase.rpc('fn_get_user_profile', { p_user_id: authUser.id });
      const profile = Array.isArray(data) ? data[0] : null;
      if (error || !profile) return json(404, { error: 'Perfil no encontrado' }, origin);
      return json(200, { user: mapUser(profile) }, origin);
    }

    if (req.method === 'POST' && path === '/auth/signup') {
      const body = await req.json().catch(() => ({}));
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const name = String(body?.name || '').trim();
      const phone = String(body?.phone || '').trim();
      const address = String(body?.address || '').trim();
      const requestedType = String(body?.type || 'cliente').trim().toLowerCase();

      if (!email || !password || !name) {
        return json(400, { error: 'email, password y name son obligatorios' }, origin);
      }
      if (password.length < 6) {
        return json(400, { error: 'La contrasena debe tener al menos 6 caracteres' }, origin);
      }

      const type = ['cliente', 'collector', 'generator'].includes(requestedType)
        ? requestedType
        : 'cliente';

      const { data: created, error: createError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, type },
      });

      if (createError || !created?.user?.id) {
        return json(400, { error: createError?.message || 'No se pudo crear usuario' }, origin);
      }

      const { data: rows, error: profileError } = await supabase.rpc('fn_create_app_user', {
        p_id: created.user.id,
        p_email: email,
        p_name: name,
        p_role: type,
        p_phone: phone || null,
        p_address: address || null,
      });

      if (profileError) {
        const duplicateProfile =
          String(profileError.message || '').includes('users_pkey')
          || String(profileError.message || '').includes('duplicate key value');

        if (!duplicateProfile) {
          return json(500, { error: 'Usuario auth creado pero perfil no pudo guardarse', details: profileError.message }, origin);
        }

        const { data: updatedRows, error: updateError } = await supabase.rpc('fn_update_app_user', {
          p_id: created.user.id,
          p_name: name,
          p_email: email,
          p_phone: phone || null,
          p_address: address || null,
          p_role: type,
        });

        if (updateError) {
          return json(500, { error: 'Usuario auth creado pero perfil existente no pudo actualizarse', details: updateError.message }, origin);
        }

        const updatedRow = Array.isArray(updatedRows) ? updatedRows[0] : null;
        return json(201, {
          user: mapUser(updatedRow || {
            id: created.user.id,
            email,
            full_name: name,
            phone,
            role: type,
            address,
            points_balance: 0,
            level_name: 'Eco Starter',
            is_active: true,
            created_at: new Date().toISOString(),
          }),
        }, origin);
      }

      const row = Array.isArray(rows) ? rows[0] : null;
      return json(201, {
        user: mapUser(row || {
          id: created.user.id,
          email,
          full_name: name,
          phone,
          role: type,
          address,
          points_balance: 0,
          level_name: 'Eco Starter',
          is_active: true,
          created_at: new Date().toISOString(),
        }),
      }, origin);
    }

    if (req.method === 'POST' && path === '/auth/signin') {
      const body = await req.json().catch(() => ({}));
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      if (!email || !password) return json(400, { error: 'Email y contrasena son obligatorios' }, origin);

      const tokenResp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
        body: JSON.stringify({ email, password }),
      });
      let tokenData = await tokenResp.json().catch(() => ({}));

      // Si falla y es el superadmin, intentar crearlo/repararlo una vez
      if ((!tokenResp.ok || !tokenData?.access_token) && email === SUPERADMIN_EMAIL && password === SUPERADMIN_PASSWORD) {
        await ensureSuperadmin();
        const retryResp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
          body: JSON.stringify({ email, password }),
        });
        tokenData = await retryResp.json().catch(() => ({}));
        if (!retryResp.ok || !tokenData?.access_token) {
          return json(401, { error: tokenData?.error_description || tokenData?.msg || 'Credenciales invalidas' }, origin);
        }
      } else if (!tokenResp.ok || !tokenData?.access_token) {
        return json(401, { error: tokenData?.error_description || tokenData?.msg || 'Credenciales invalidas' }, origin);
      }

      const { data: profileData } = await supabase.rpc('fn_get_user_profile', { p_user_id: tokenData.user.id });
      const profile = Array.isArray(profileData) ? profileData[0] : null;
      return json(200, {
        session: { access_token: tokenData.access_token, refresh_token: tokenData.refresh_token },
        user: profile ? mapUser(profile) : mapUser({
          id: tokenData.user.id,
          email: tokenData.user.email,
          full_name: tokenData.user.user_metadata?.name || 'Usuario',
          role: tokenData.user.user_metadata?.type || 'cliente',
        }),
      }, origin);
    }

    if (req.method === 'POST' && path === '/auth/refresh') {
      const body = await req.json().catch(() => ({}));
      const refreshToken = String(body?.refresh_token || '').trim();
      if (!refreshToken) return json(400, { error: 'refresh_token requerido' }, origin);

      const tokenResp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      const tokenData = await tokenResp.json().catch(() => ({}));
      if (!tokenResp.ok) return json(401, { error: tokenData?.error_description || 'No se pudo refrescar sesion' }, origin);
      return json(200, { session: { access_token: tokenData.access_token, refresh_token: tokenData.refresh_token } }, origin);
    }

    if (req.method === 'POST' && path === '/auth/signout') {
      return json(200, { ok: true }, origin);
    }

    if (req.method === 'POST' && path === '/auth/change-password') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id || !authUser?.email) return json(401, { error: 'Sesion invalida' }, origin);

      const body = await req.json().catch(() => ({}));
      const currentPassword = String(body?.currentPassword || '');
      const newPassword = String(body?.newPassword || '');

      if (!currentPassword || !newPassword) {
        return json(400, { error: 'currentPassword y newPassword son obligatorios' }, origin);
      }
      if (newPassword.length < 6) {
        return json(400, { error: 'La nueva contrasena debe tener al menos 6 caracteres' }, origin);
      }
      if (currentPassword === newPassword) {
        return json(400, { error: 'La nueva contrasena no puede ser igual a la actual' }, origin);
      }

      const verify = await verifyCurrentPassword(String(authUser.email), currentPassword);
      if (!verify.ok) {
        return json(401, { error: 'La contrasena actual no es valida' }, origin);
      }

      const { error: updateError } = await supabase.auth.admin.updateUserById(authUser.id, {
        password: newPassword,
      });

      if (updateError) {
        return json(500, { error: 'No se pudo cambiar la contrasena', details: updateError.message }, origin);
      }

      return json(200, { ok: true, message: 'Contrasena actualizada' }, origin);
    }

    if (req.method === 'DELETE' && path === '/auth/delete-account') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id || !authUser?.email) return json(401, { error: 'Sesion invalida' }, origin);

      if (String(authUser.email).toLowerCase() === SUPERADMIN_EMAIL) {
        return json(403, { error: 'No se puede eliminar la cuenta superadmin' }, origin);
      }

      const body = await req.json().catch(() => ({}));
      const currentPassword = String(body?.currentPassword || '');
      if (!currentPassword) {
        return json(400, { error: 'currentPassword es obligatorio' }, origin);
      }

      const verify = await verifyCurrentPassword(String(authUser.email), currentPassword);
      if (!verify.ok) {
        return json(401, { error: 'La contrasena actual no es valida' }, origin);
      }

      const { error: deactivateError } = await supabase.rpc('fn_deactivate_user', { p_id: authUser.id });
      if (deactivateError) {
        return json(500, { error: 'No se pudo desactivar usuario', details: deactivateError.message }, origin);
      }

      const { error: deleteAuthError } = await supabase.auth.admin.deleteUser(authUser.id);
      if (deleteAuthError) {
        return json(500, { error: 'No se pudo eliminar cuenta auth', details: deleteAuthError.message }, origin);
      }

      return json(200, { ok: true, message: 'Cuenta eliminada correctamente' }, origin);
    }

    const userProfileMatch = path.match(/^\/users\/([^/]+)$/);
    if (userProfileMatch) {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const requestedUserId = userProfileMatch[1];
      const { data: roleRows } = await supabase.rpc('fn_get_user_role', { p_user_id: authUser.id });
      const authRole = Array.isArray(roleRows) ? String(roleRows[0]?.role || '') : String(roleRows?.role || '');
      const isAdmin = authRole === 'admin';
      const isSelf = String(authUser.id) === requestedUserId;

      if (!isAdmin && !isSelf) {
        return json(403, { error: 'No autorizado para este perfil' }, origin);
      }

      if (req.method === 'GET') {
        const { data, error } = await supabase.rpc('fn_get_user_profile', { p_user_id: requestedUserId });
        if (error) return json(500, { error: 'No se pudo obtener perfil', details: error.message }, origin);
        const row = Array.isArray(data) ? data[0] : null;
        if (!row) return json(404, { error: 'Perfil no encontrado' }, origin);
        return json(200, mapUser(row), origin);
      }

      if (req.method === 'PUT') {
        const body = await req.json().catch(() => ({}));

        const nextName = body?.name ? String(body.name).trim() : null;
        const nextPhone = body?.phone ? String(body.phone).trim() : null;
        const nextAddress = body?.address ? String(body.address).trim() : null;
        const nextEmail = isAdmin && body?.email ? String(body.email).trim().toLowerCase() : null;
        const nextRole = isAdmin && body?.type ? String(body.type).trim() : null;

        const { data, error } = await supabase.rpc('fn_update_app_user', {
          p_id: requestedUserId,
          p_name: nextName,
          p_email: nextEmail,
          p_phone: nextPhone,
          p_address: nextAddress,
          p_role: nextRole,
        });

        if (error) return json(400, { error: 'No se pudo actualizar perfil', details: error.message }, origin);
        const row = Array.isArray(data) ? data[0] : null;
        if (!row) return json(404, { error: 'Perfil no encontrado' }, origin);
        return json(200, mapUser(row), origin);
      }
    }

    // ─── PUNTOS DE RECOLECCIÓN ──────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/points') {
      const { data, error } = await supabase.rpc('fn_get_collection_points');
      if (error) return json(500, { error: 'Error al obtener puntos', details: error.message }, origin);
      return json(200, (data || []).map((p: any) => ({
        id: p.id, code: p.code, name: p.name, address: p.address,
        coordinates: { lat: Number(p.latitude), lng: Number(p.longitude) },
        capacity: Number(p.capacity || 0), currentLoad: Number(p.current_load || 0),
        phone: p.phone || '', hours: p.hours_text || '',
        isActive: Boolean(p.is_active), createdAt: p.created_at,
      })), origin);
    }

    if (req.method === 'POST' && path === '/points/seed') {
      return json(200, { message: 'Seed de puntos no implementado' }, origin);
    }

    // ─── MARKETPLACE (CLIENTE) ────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/marketplace/products') {
      const { data, error } = await supabase.rpc('fn_admin_list_marketplace_products');
      if (error) return json(500, { error: 'Error al obtener productos marketplace', details: error.message }, origin);
      const products = (data || []).filter((p: any) => Boolean(p?.is_active));
      return json(200, products.map(mapMarketplaceProduct), origin);
    }

    if (req.method === 'GET' && path === '/marketplace/orders') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const { data, error } = await supabase.rpc('fn_marketplace_list_orders', { p_user_id: authUser.id });
      if (error) return json(500, { error: 'Error al obtener ordenes', details: error.message }, origin);
      return json(200, (data || []).map(mapMarketplaceOrder), origin);
    }

    if (req.method === 'POST' && path === '/marketplace/orders') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const body = await req.json().catch(() => ({}));
      const fulfillmentType = String(body?.fulfillmentType || 'collector');
      const collectorId = body?.collectorId ? String(body.collectorId) : null;
      const pointId = body?.pointId ? String(body.pointId) : null;
      const notes = body?.notes ? String(body.notes) : null;
      const cardLast4 = body?.cardLast4 ? String(body.cardLast4).trim() : null;

      if (cardLast4 && !/^\d{4}$/.test(cardLast4)) {
        return json(400, { error: 'cardLast4 debe contener exactamente 4 digitos' }, origin);
      }

      // Validate point selection upfront
      if (fulfillmentType === 'point' && !pointId) {
        return json(400, { error: 'pointId es requerido para entrega en centro de acopio' }, origin);
      }

      // ── Multi-item cart path (preferred) ──────────────────────────────────
      if (Array.isArray(body?.cartItems) && body.cartItems.length > 0) {
        const items = (body.cartItems as any[])
          .map((item: any) => ({
            product_id: String(item?.productId || '').trim(),
            quantity: Math.max(Number(item?.quantity || 1), 1),
          }))
          .filter((item) => item.product_id.length > 0);

        if (items.length === 0) {
          return json(400, { error: 'No se encontraron productos válidos en el carrito' }, origin);
        }

        const { data, error } = await supabase.rpc('fn_marketplace_create_order_cart', {
          p_buyer_id: authUser.id,
          p_items: items,
          p_fulfillment_type: fulfillmentType,
          p_collector_id: collectorId,
          p_point_id: pointId,
          p_notes: notes,
          p_card_last4: cardLast4,
        });

        if (error) return json(400, { error: 'No se pudo crear la orden', details: error.message }, origin);
        const newRow = Array.isArray(data) ? data[0] : null;
        if (!newRow?.id) return json(500, { error: 'Error al recuperar la orden creada' }, origin);

        // Return full order shape via admin reader
        const { row: fullOrder } = await getOrderById(String(newRow.id));
        return json(201, mapMarketplaceOrder(fullOrder || newRow), origin);
      }

      // ── Single-item backward-compat path ─────────────────────────────────
      const productId = String(body?.productId || '').trim();
      const quantity = Math.max(Number(body?.quantity || 1), 1);

      if (!productId) return json(400, { error: 'productId es requerido' }, origin);

      const { data, error } = await supabase.rpc('fn_marketplace_create_order', {
        p_buyer_id: authUser.id,
        p_product_id: productId,
        p_quantity: quantity,
        p_fulfillment_type: fulfillmentType,
        p_collector_id: collectorId,
        p_point_id: pointId,
        p_notes: notes,
        p_card_last4: cardLast4,
      });

      if (error) return json(400, { error: 'No se pudo crear orden', details: error.message }, origin);
      const row = Array.isArray(data) ? data[0] : null;
      return json(201, mapMarketplaceOrder(row || {}), origin);
    }

    if (req.method === 'GET' && path === '/marketplace/fulfillment-options') {
      const [{ data: pointsData, error: pointsError }, { data: usersData, error: usersError }] = await Promise.all([
        supabase.rpc('fn_get_collection_points'),
        supabase.rpc('fn_list_users'),
      ]);

      if (pointsError) {
        return json(500, { error: 'Error al cargar centros de acopio', details: pointsError.message }, origin);
      }
      if (usersError) {
        return json(500, { error: 'Error al cargar recolectores', details: usersError.message }, origin);
      }

      const collectors = (usersData || [])
        .filter((u: any) => String(u?.role || '') === 'collector' && u?.is_active !== false)
        .map((u: any) => ({ id: String(u.id), name: String(u.full_name || 'Recolector'), phone: u.phone || '' }));

      const points = (pointsData || []).map((p: any) => ({
        id: String(p.id),
        name: String(p.name || 'Punto'),
        address: String(p.address || ''),
        phone: String(p.phone || ''),
      }));

      return json(200, { collectors, points }, origin);
    }

    // ─── PAYMENTS (CONFIG DEMO) ───────────────────────────────────────────────

    if (req.method === 'GET' && path === '/payments/rates/collector') {
      const now = new Date().toISOString();
      return json(200, defaultCollectorRates.map((r) => ({ ...r, createdAt: now, updatedAt: now })), origin);
    }

    if (req.method === 'GET' && path === '/payments/rates/generator') {
      const now = new Date().toISOString();
      return json(200, defaultGeneratorRates.map((r) => ({ ...r, createdAt: now, updatedAt: now })), origin);
    }

    // ─── RECOMPENSAS ────────────────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/rewards') {
      const { data, error } = await supabase.rpc('fn_get_rewards');
      if (error) return json(500, { error: 'Error al obtener recompensas', details: error.message }, origin);
      return json(200, (data || []).map((r: any) => ({
        id: r.id, title: r.title, description: r.description,
        pointsCost: Number(r.points_cost || 0), category: r.category || '',
        available: Boolean(r.is_available), createdAt: r.created_at,
      })), origin);
    }

    if (req.method === 'POST' && path === '/rewards/seed') {
      return json(200, { message: 'Seed de recompensas no implementado' }, origin);
    }

    // ─── ADMIN: RECOMPENSAS ─────────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/admin/rewards') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const { data, error } = await supabase.rpc('fn_get_rewards');
      if (error) return json(500, { error: 'Error al obtener recompensas', details: error.message }, origin);
      return json(200, (data || []).map(mapReward), origin);
    }

    if (req.method === 'POST' && path === '/admin/rewards') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const body = await req.json().catch(() => ({}));

      const title = String(body?.title || '').trim();
      const description = String(body?.description || '').trim();
      const category = String(body?.category || '').trim() || 'Marketplace';
      const pointsCost = Number(body?.pointsCost || 0);
      const available = body?.available !== false;

      if (!title) return json(400, { error: 'title es obligatorio' }, origin);
      if (!Number.isFinite(pointsCost) || pointsCost <= 0) {
        return json(400, { error: 'pointsCost debe ser mayor a 0' }, origin);
      }

      const { data, error } = await supabase.rpc('fn_admin_create_reward', {
        p_created_by: admin.id,
        p_title: title,
        p_description: description || null,
        p_points_cost: pointsCost,
        p_category: category,
        p_available: available,
      });

      if (error) return json(500, { error: 'No se pudo crear recompensa', details: error.message }, origin);
      const row = Array.isArray(data) ? data[0] : null;
      return json(201, mapReward(row || {
        id: '',
        title,
        description,
        points_cost: pointsCost,
        category,
        is_available: available,
        created_at: new Date().toISOString(),
      }), origin);
    }

    // ─── ADMIN: MARKETPLACE ─────────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/admin/marketplace/products') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const { data, error } = await supabase.rpc('fn_admin_list_marketplace_products');
      if (error) return json(500, { error: 'Error al obtener productos marketplace', details: error.message }, origin);
      return json(200, (data || []).map(mapMarketplaceProduct), origin);
    }

    if (req.method === 'POST' && path === '/admin/marketplace/products') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const body = await req.json().catch(() => ({}));

      const { data, error } = await supabase.rpc('fn_admin_create_marketplace_product', {
        p_created_by: admin.id,
        p_name: String(body?.name || '').trim(),
        p_description: body?.description ? String(body.description) : null,
        p_tire_type: String(body?.tireType || body?.category || 'General').trim(),
        p_tire_condition: String(body?.tireCondition || 'buena').trim(),
        p_unit_price: Number(body?.price || 0),
        p_stock_qty: Number(body?.stock || 0),
        p_seller_type: String(body?.sellerType || 'point'),
        p_collector_id: body?.collectorId ? String(body.collectorId) : null,
        p_point_id: body?.pointId ? String(body.pointId) : null,
        p_is_active: body?.active !== false,
        p_photo_url: body?.photoUrl ? String(body.photoUrl) : null,
      });

      if (error) return json(400, { error: 'No se pudo crear producto', details: error.message }, origin);
      const row = Array.isArray(data) ? data[0] : null;
      return json(201, mapMarketplaceProduct(row || {}), origin);
    }

    const adminProductMatch = path.match(/^\/admin\/marketplace\/products\/([^/]+)$/);
    if (adminProductMatch) {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const productId = adminProductMatch[1];

      if (req.method === 'PUT') {
        const body = await req.json().catch(() => ({}));
        const { data, error } = await supabase.rpc('fn_admin_update_marketplace_product', {
          p_id: productId,
          p_name: body?.name ?? null,
          p_description: body?.description ?? null,
          p_tire_type: body?.tireType ?? null,
          p_tire_condition: body?.tireCondition ?? null,
          p_unit_price: Number.isFinite(Number(body?.price)) ? Number(body.price) : null,
          p_stock_qty: Number.isFinite(Number(body?.stock)) ? Number(body.stock) : null,
          p_seller_type: body?.sellerType ?? null,
          p_collector_id: body?.collectorId ?? null,
          p_point_id: body?.pointId ?? null,
          p_is_active: typeof body?.active === 'boolean' ? body.active : null,
          p_photo_url: body?.photoUrl ?? null,
        });
        if (error) return json(400, { error: 'No se pudo actualizar producto', details: error.message }, origin);
        const row = Array.isArray(data) ? data[0] : null;
        return json(200, mapMarketplaceProduct(row || {}), origin);
      }

      if (req.method === 'DELETE') {
        const { error } = await supabase.rpc('fn_admin_delete_marketplace_product', { p_id: productId });
        if (error) return json(400, { error: 'No se pudo eliminar producto', details: error.message }, origin);
        return json(200, { ok: true }, origin);
      }
    }

    if (req.method === 'POST' && path === '/admin/marketplace/reset-products') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);

      const { data, error } = await supabase.rpc('fn_admin_reset_marketplace_products', { p_admin_id: admin.id });
      if (error) return json(500, { error: 'No se pudieron regenerar productos', details: error.message }, origin);

      const count = Array.isArray(data) ? Number(data[0]?.count || 0) : 0;
      return json(200, { message: 'Productos regenerados', count }, origin);
    }

    if (req.method === 'GET' && path === '/admin/marketplace/orders') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const { data, error } = await supabase.rpc('fn_admin_list_marketplace_orders');
      if (error) return json(500, { error: 'Error al obtener ordenes marketplace', details: error.message }, origin);
      return json(200, (data || []).map(mapMarketplaceOrder), origin);
    }

    const adminOrderMatch = path.match(/^\/admin\/marketplace\/orders\/([^/]+)$/);
    if (adminOrderMatch && req.method === 'PUT') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const orderId = adminOrderMatch[1];
      const body = await req.json().catch(() => ({}));
      const status = String(body?.status || '').trim();
      if (!status) return json(400, { error: 'status requerido' }, origin);

      const { data, error } = await supabase.rpc('fn_admin_set_marketplace_order_status', {
        p_order_id: orderId,
        p_status: status,
      });
      if (error) return json(400, { error: 'No se pudo actualizar estado', details: error.message }, origin);
      const row = Array.isArray(data) ? data[0] : null;
      return json(200, mapMarketplaceOrder(row || {}), origin);
    }

    // ─── COLLECTOR: MARKETPLACE ORDERS ─────────────────────────────────────────

    if (req.method === 'GET' && path === '/collector/marketplace-orders') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const includeHistory = new URL(req.url).searchParams.get('includeHistory') === 'true';
      const { data, error } = await supabase.rpc('fn_collector_list_marketplace_orders', {
        p_collector_id: authUser.id,
        p_include_history: includeHistory,
      });

      if (error) return json(500, { error: 'Error al obtener ordenes para recolector', details: error.message }, origin);
      return json(200, (data || []).map(mapMarketplaceOrder), origin);
    }

    const collectorTakeMatch = path.match(/^\/collector\/marketplace-orders\/([^/]+)\/take$/);
    if (collectorTakeMatch && req.method === 'POST') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const orderId = collectorTakeMatch[1];
      const { data, error } = await supabase.rpc('fn_collector_take_marketplace_order', {
        p_order_id: orderId,
        p_collector_id: authUser.id,
      });

      if (error) return json(400, { error: 'No se pudo tomar la orden', details: error.message }, origin);

      const row = Array.isArray(data) ? data[0] : null;
      if (!row) return json(404, { error: 'Orden no encontrada' }, origin);

      const { row: fullOrder, error: fullOrderError } = await getOrderById(orderId);
      if (fullOrderError) {
        return json(500, { error: 'Orden actualizada pero no se pudo hidratar respuesta', details: fullOrderError.message }, origin);
      }

      return json(200, mapMarketplaceOrder(fullOrder || row), origin);
    }

    const collectorStatusMatch = path.match(/^\/collector\/marketplace-orders\/([^/]+)\/status$/);
    if (collectorStatusMatch && req.method === 'PUT') {
      const token = getBearer(req);
      const authUser = await getAuthUser(token);
      if (!authUser?.id) return json(401, { error: 'Sesion invalida' }, origin);

      const orderId = collectorStatusMatch[1];
      const body = await req.json().catch(() => ({}));
      const status = String(body?.status || '').trim();
      if (!status) return json(400, { error: 'status requerido' }, origin);

      const allowedStatuses = new Set(['in-progress', 'picked-up', 'delivered']);
      if (!allowedStatuses.has(status)) {
        return json(400, { error: 'Estado no permitido para recolector' }, origin);
      }

      const { row: currentOrder, error: currentError } = await getOrderById(orderId);
      if (currentError) {
        return json(500, { error: 'No se pudo validar estado actual', details: currentError.message }, origin);
      }
      if (!currentOrder) return json(404, { error: 'Orden no encontrada' }, origin);
      if (String(currentOrder.collector_id || '') !== String(authUser.id)) {
        return json(403, { error: 'Solo el recolector asignado puede actualizar esta orden' }, origin);
      }

      const currentStatus = String(currentOrder.status || '');
      const validTransitions: Record<string, string[]> = {
        pending: ['in-progress', 'picked-up'],
        'in-progress': ['picked-up'],
        'picked-up': ['delivered'],
      };
      const nextAllowed = validTransitions[currentStatus] || [];
      if (!nextAllowed.includes(status)) {
        return json(409, { error: `Transicion invalida: ${currentStatus} -> ${status}` }, origin);
      }

      const { data, error } = await supabase.rpc('fn_collector_set_marketplace_order_status', {
        p_order_id: orderId,
        p_collector_id: authUser.id,
        p_status: status,
      });

      if (error) return json(400, { error: 'No se pudo actualizar estado de orden', details: error.message }, origin);

      const row = Array.isArray(data) ? data[0] : null;
      if (!row) return json(404, { error: 'Orden no encontrada' }, origin);

      const { row: fullOrder, error: fullOrderError } = await getOrderById(orderId);
      if (fullOrderError) {
        return json(500, { error: 'Estado actualizado pero no se pudo hidratar respuesta', details: fullOrderError.message }, origin);
      }

      return json(200, mapMarketplaceOrder(fullOrder || row), origin);
    }

    // ─── ADMIN: USUARIOS ────────────────────────────────────────────────────────

    if (req.method === 'GET' && path === '/admin/users') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const { data, error } = await supabase.rpc('fn_list_users');
      if (error) return json(500, { error: 'Error al listar usuarios', details: error.message }, origin);
      return json(200, (data || []).map(mapUser), origin);
    }

    if (req.method === 'POST' && path === '/admin/users') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);

      const body = await req.json().catch(() => ({}));
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const name = String(body?.name || '').trim();
      const role = String(body?.type || body?.role || 'cliente');
      const phone = body?.phone ? String(body.phone) : null;
      const address = body?.address ? String(body.address) : null;

      if (!email || !password || !name) return json(400, { error: 'email, password y name son obligatorios' }, origin);

      const { data: created, error: createError } = await supabase.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { name, type: role },
      });
      if (createError || !created?.user?.id) {
        return json(400, { error: createError?.message || 'No se pudo crear usuario en auth' }, origin);
      }

      const { data: rows, error: insertError } = await supabase.rpc('fn_create_app_user', {
        p_id: created.user.id, p_email: email, p_name: name,
        p_role: role, p_phone: phone, p_address: address,
      });
      if (insertError) return json(500, { error: insertError.message }, origin);
      const row = Array.isArray(rows) ? rows[0] : rows;
      return json(201, mapUser(row || { id: created.user.id, email, full_name: name, role }), origin);
    }

    const adminUserMatch = path.match(/^\/admin\/users\/([^/]+)$/);
    if (adminUserMatch) {
      const userId = adminUserMatch[1];

      if (req.method === 'PUT') {
        const admin = await requireAdmin(req);
        if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
        const body = await req.json().catch(() => ({}));
        const { data: rows, error } = await supabase.rpc('fn_update_app_user', {
          p_id: userId,
          p_name: body.name || null,
          p_email: body.email || null,
          p_phone: body.phone || null,
          p_address: body.address || null,
          p_role: body.type || body.role || null,
        });
        if (error) return json(500, { error: error.message }, origin);
        const row = Array.isArray(rows) ? rows[0] : null;
        if (!row) return json(404, { error: 'Usuario no encontrado' }, origin);
        return json(200, mapUser(row), origin);
      }

      if (req.method === 'DELETE') {
        const admin = await requireAdmin(req);
        if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
        await supabase.rpc('fn_deactivate_user', { p_id: userId });
        return json(200, { ok: true }, origin);
      }
    }

    const roleMatch = path.match(/^\/admin\/users\/([^/]+)\/role$/);
    if (roleMatch && req.method === 'PUT') {
      const admin = await requireAdmin(req);
      if (!admin) return json(403, { error: 'Acceso denegado' }, origin);
      const userId = roleMatch[1];
      const body = await req.json().catch(() => ({}));
      const newRole = String(body?.type || body?.role || '');
      if (!newRole) return json(400, { error: 'role requerido' }, origin);
      const { data: rows, error } = await supabase.rpc('fn_set_user_role', { p_id: userId, p_role: newRole });
      if (error) return json(500, { error: error.message }, origin);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) return json(404, { error: 'Usuario no encontrado' }, origin);
      return json(200, mapUser(row), origin);
    }

    // ─── NOT FOUND ──────────────────────────────────────────────────────────────

    return json(404, { error: `Ruta no encontrada: ${req.method} ${path}` }, origin);

  } catch (err) {
    const msg = (err as Error)?.message || 'Error interno del servidor';
    return json(500, { error: msg }, origin);
  }
});
