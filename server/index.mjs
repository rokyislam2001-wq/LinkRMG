import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './env.mjs';
import { isStaffRole, hasPermission } from './rbac.mjs';
import {
  createSignedFileToken,
  verifySignedFileToken,
  checkRateLimit,
} from './security.mjs';
import {
  getDb,
  getActorById,
  getActorFromSessionToken,
  revokeSessionToken,
  getBootstrapData,
  getProfiles,
  signupProfile,
  authenticateProfile,
  verifyMfaLoginChallenge,
  upsertProfile,
  updateProfileAdmin,
  checkDuplicateFactory,
  createFactory,
  updateFactory,
  updateFactoryVerification,
  verifyCertification,
  verifyFactoryDocument,
  createSupplier,
  addSupplierProduct,
  updateSupplierVerification,
  createRfq,
  updateRfqStatus,
  createQuotation,
  updateQuotationStatus,
  createInquiry,
  updateInquiryStatus,
  getSavedFactoryIds,
  toggleSavedFactory,
  createJob,
  updateJobStatus,
  createJobApplication,
  markNotificationRead,
  resetDatabase,
  writeAuditLog,
} from './db.mjs';
import {
  getSiteSettings,
  updateSiteSettings,
  getAdminOverviewStats,
  getAdminReportsData,
  listAdminAccounts,
  createStaffAdminAccount,
  updateStaffAdminAccount,
  revokeOrRemoveAdmin,
  editUserAccount,
  deleteUserAccount,
  editFactoryAdmin,
  recommendEntityDecision,
  deleteFactoryAdmin,
  editSupplierAdmin,
  deleteSupplierAdmin,
  listBuyersAdmin,
  verifyBuyerAdmin,
  listAllVerificationDocuments,
  reviewEntityDocument,
  addEntityDocument,
  beginMfaSetup,
  enableMfaSetup,
  disableMfaSetup,
  listActiveStaffSessions,
  revokeStaffSession,
  exportAdminCsvReport,
} from './adminOps.mjs';
import { validateAndStoreUpload, resolveUploadedFile } from './uploads.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-user-id',
    ...extraHeaders,
  });
  res.end(body);
}

const MAX_BODY_BYTES = 16 * 1024 * 1024;

async function readBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error('Request payload too large (max 16 MB).');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'local';
}

function extractBearerToken(req) {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function requireStaffPermission(db, sessionActor, permission, req, res, actionLabel = 'Restricted Action') {
  if (!sessionActor) {
    sendJson(res, 401, { error: 'Authentication required. Please sign in with an active session token.' });
    return false;
  }
  if (!isStaffRole(sessionActor.role)) {
    writeAuditLog(db, {
      actorId: sessionActor.id,
      actorEmail: sessionActor.email,
      actorName: sessionActor.fullName,
      actorRole: sessionActor.role,
      action: `Denied ${actionLabel}`,
      entityType: 'security',
      entityId: req.url || '/',
      actionResult: 'denied',
      details: `Non-staff role (${sessionActor.role}) attempted privileged operation.`,
      ipAddress: getClientIp(req),
    });
    sendJson(res, 403, { error: 'Forbidden: staff authorization required.' });
    return false;
  }
  if (permission === '__SUPER_ADMIN_ONLY__') {
    if (sessionActor.role !== 'super_admin') {
      writeAuditLog(db, {
        actorId: sessionActor.id,
        actorEmail: sessionActor.email,
        actorName: sessionActor.fullName,
        actorRole: sessionActor.role,
        action: `Denied ${actionLabel}`,
        entityType: 'security',
        entityId: req.url || '/',
        actionResult: 'denied',
        details: `Super Admin privileges required; attempted by ${sessionActor.role}.`,
        ipAddress: getClientIp(req),
      });
      sendJson(res, 403, { error: 'Forbidden: restricted exclusively to the Super Admin owner.' });
      return false;
    }
    return true;
  }
  if (permission && !hasPermission(sessionActor, permission)) {
    writeAuditLog(db, {
      actorId: sessionActor.id,
      actorEmail: sessionActor.email,
      actorName: sessionActor.fullName,
      actorRole: sessionActor.role,
      action: `Denied ${actionLabel}`,
      entityType: 'security',
      entityId: req.url || '/',
      actionResult: 'denied',
      details: `Missing required permission "${permission}".`,
      ipAddress: getClientIp(req),
    });
    sendJson(res, 403, { error: `Forbidden: missing permission "${permission}".` });
    return false;
  }
  return true;
}

function serveStaticFile(req, res, pathname) {
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

export function createApiServer({ dbPath, serveStatic = false } = {}) {
  const db = getDb(dbPath);

  return http.createServer(async (req, res) => {
    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-user-id',
        });
        res.end();
        return;
      }

      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const { pathname, searchParams } = url;
      const clientIp = getClientIp(req);
      const reqMeta = {
        ipAddress: clientIp,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 180),
      };

      const bearerToken = extractBearerToken(req);
      const sessionActor = bearerToken ? getActorFromSessionToken(db, bearerToken) : null;

      // Legacy non-staff fallback ONLY (x-user-id NEVER grants staff/admin/moderator privileges!)
      const headerUserId = req.headers['x-user-id'] ? String(req.headers['x-user-id']) : undefined;
      const queryUserId = searchParams.get('userId') || undefined;
      const rawLegacyActor = !sessionActor ? getActorById(db, headerUserId || queryUserId) : null;
      const legacyNonStaffActor = rawLegacyActor && !isStaffRole(rawLegacyActor.role) ? rawLegacyActor : null;
      const requester = sessionActor || legacyNonStaffActor;

      if (pathname === '/api/health' && req.method === 'GET') {
        const counts = {
          factories: db.prepare('SELECT COUNT(*) AS c FROM factories').get().c,
          suppliers: db.prepare('SELECT COUNT(*) AS c FROM suppliers').get().c,
          buyerRequests: db.prepare('SELECT COUNT(*) AS c FROM buyer_requests').get().c,
          profiles: db.prepare('SELECT COUNT(*) AS c FROM profiles').get().c,
        };
        sendJson(res, 200, { status: 'ok', engine: 'sqlite', counts });
        return;
      }

      if (pathname === '/api/settings/public' && req.method === 'GET') {
        const s = getSiteSettings(db);
        sendJson(res, 200, {
          platformName: s.platformName,
          tagline: s.tagline,
          maintenanceMode: s.maintenanceMode,
          allowPublicRegistration: s.allowPublicRegistration,
          certExpiryAlertDays: s.certExpiryAlertDays,
          supportEmail: s.supportEmail,
        });
        return;
      }

      if (pathname === '/api/bootstrap' && req.method === 'GET') {
        const buyerId = searchParams.get('buyerId') || undefined;
        sendJson(res, 200, getBootstrapData(db, buyerId, requester));
        return;
      }

      if (pathname === '/api/uploads' && req.method === 'POST') {
        const body = await readBody(req);
        const rawBodyActor = getActorById(db, body.userId);
        const actor = requester || (rawBodyActor && !isStaffRole(rawBodyActor.role) ? rawBodyActor : null);
        const result = validateAndStoreUpload(db, body, actor);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 201, result.file);
        return;
      }

      if (pathname === '/api/files/signed-url' && req.method === 'POST') {
        const body = await readBody(req);
        const fileId = String(body.fileId || '').trim();
        if (!fileId) {
          sendJson(res, 400, { error: 'fileId is required.' });
          return;
        }
        const resolved = resolveUploadedFile(db, fileId, { requirePrivateAccess: true, actor: requester });
        if (resolved.error) {
          sendJson(res, resolved.status, { error: resolved.error });
          return;
        }
        if (isStaffRole(requester?.role) && !hasPermission(requester, 'documents.review') && !hasPermission(requester, 'factories.view')) {
          sendJson(res, 403, { error: 'Forbidden: documents.review permission required.' });
          return;
        }
        const token = createSignedFileToken(
          { fileId, userId: requester.id, download: Boolean(body.download) },
          300
        );
        sendJson(res, 200, {
          url: `/api/files/signed/${encodeURIComponent(fileId)}?token=${encodeURIComponent(token)}`,
          expiresInSeconds: 300,
        });
        return;
      }

      const signedFileMatch = pathname.match(/^\/api\/files\/signed\/([^/]+)$/);
      if (signedFileMatch && req.method === 'GET') {
        const fileId = decodeURIComponent(signedFileMatch[1]);
        const token = searchParams.get('token') || '';
        const payload = verifySignedFileToken(token);
        if (!payload || payload.fileId !== fileId) {
          sendJson(res, 401, { error: 'Signed document URL is invalid or expired.' });
          return;
        }
        const tokenActor = getActorById(db, payload.userId);
        const resolved = resolveUploadedFile(db, fileId, { requirePrivateAccess: true, actor: tokenActor });
        if (resolved.error) {
          sendJson(res, resolved.status, { error: resolved.error });
          return;
        }
        const disposition = payload.download ? 'attachment' : 'inline';
        const safeFilename = path.basename(resolved.row.original_name).replace(/["\r\n]/g, '_');
        res.writeHead(200, {
          'Content-Type': resolved.row.mime_type,
          'Content-Length': resolved.row.size_bytes,
          'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        });
        fs.createReadStream(resolved.fullPath).pipe(res);
        return;
      }

      const publicFileMatch = pathname.match(/^\/api\/files\/public\/([^/]+)$/);
      if (publicFileMatch && req.method === 'GET') {
        const fileId = decodeURIComponent(publicFileMatch[1]);
        const resolved = resolveUploadedFile(db, fileId, { requirePrivateAccess: false, actor: requester });
        if (resolved.error) {
          sendJson(res, resolved.status, { error: resolved.error });
          return;
        }
        res.writeHead(200, {
          'Content-Type': resolved.row.mime_type,
          'Content-Length': resolved.row.size_bytes,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=86400',
        });
        fs.createReadStream(resolved.fullPath).pipe(res);
        return;
      }

      const privateFileMatch = pathname.match(/^\/api\/files\/private\/([^/]+)$/);
      if (privateFileMatch && req.method === 'GET') {
        const fileId = decodeURIComponent(privateFileMatch[1]);
        const resolved = resolveUploadedFile(db, fileId, { requirePrivateAccess: true, actor: requester });
        if (resolved.error) {
          sendJson(res, resolved.status, { error: resolved.error });
          return;
        }
        const disposition = searchParams.get('download') === '1' ? 'attachment' : 'inline';
        const safeFilename = path.basename(resolved.row.original_name).replace(/["\r\n]/g, '_');
        res.writeHead(200, {
          'Content-Type': resolved.row.mime_type,
          'Content-Length': resolved.row.size_bytes,
          'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        });
        fs.createReadStream(resolved.fullPath).pipe(res);
        return;
      }

      if (pathname === '/api/profiles' && req.method === 'GET') {
        sendJson(res, 200, getProfiles(db, requester));
        return;
      }

      if (pathname === '/api/auth/me' && req.method === 'GET') {
        if (!sessionActor) {
          sendJson(res, 401, { error: 'Not authenticated.' });
          return;
        }
        sendJson(res, 200, { user: sessionActor });
        return;
      }

      if (pathname === '/api/auth/signup' && req.method === 'POST') {
        const body = await readBody(req);
        const result = signupProfile(db, body, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 201, { ...result.user, token: result.token });
        return;
      }

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const settings = getSiteSettings(db);
        const rl = checkRateLimit(`login:${clientIp}`, settings.maxLoginAttemptsPerWindow || 25, 15 * 60 * 1000);
        if (!rl.allowed) {
          sendJson(res, 429, {
            error: `Too many login attempts. Try again in ${rl.retryAfterSec} seconds.`,
          }, { 'Retry-After': String(rl.retryAfterSec) });
          return;
        }
        const body = await readBody(req);
        const result = authenticateProfile(db, body, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        if (result.mfaRequired) {
          sendJson(res, 200, {
            mfaRequired: true,
            mfaChallengeToken: result.mfaChallengeToken,
            email: result.email,
            role: result.role,
          });
          return;
        }
        sendJson(res, 200, { ...result.user, token: result.token });
        return;
      }

      if (pathname === '/api/auth/mfa/verify' && req.method === 'POST') {
        const rl = checkRateLimit(`mfa:${clientIp}`, 15, 15 * 60 * 1000);
        if (!rl.allowed) {
          sendJson(res, 429, { error: `Too many 2FA attempts. Wait ${rl.retryAfterSec} seconds.` });
          return;
        }
        const body = await readBody(req);
        const result = verifyMfaLoginChallenge(db, body, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, { ...result.user, token: result.token });
        return;
      }

      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        if (bearerToken) {
          revokeSessionToken(db, bearerToken);
        }
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === '/api/profiles' && req.method === 'POST') {
        const body = await readBody(req);
        if (!body.email) {
          sendJson(res, 400, { error: 'email is required' });
          return;
        }
        sendJson(res, 201, upsertProfile(db, body, requester));
        return;
      }

      const profilePatchMatch = pathname.match(/^\/api\/profiles\/([^/]+)$/);
      if (profilePatchMatch && req.method === 'PATCH') {
        const profileId = decodeURIComponent(profilePatchMatch[1]);
        const body = await readBody(req);
        const neededPerm = body.role !== undefined ? '__SUPER_ADMIN_ONLY__' : 'users.suspend';
        if (!requireStaffPermission(db, sessionActor, neededPerm, req, res, 'User Role/Status Update')) {
          return;
        }
        const result = updateProfileAdmin(db, profileId, body, sessionActor);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, { profile: result.profile, auditLog: result.auditLog });
        return;
      }

      // ---------- Dedicated Admin & Governance API (/api/admin/*) ----------

      if (pathname === '/api/admin/overview' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, null, req, res, 'Overview Dashboard')) return;
        sendJson(res, 200, getAdminOverviewStats(db));
        return;
      }

      if (pathname === '/api/admin/reports' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, 'reports.view', req, res, 'Reports & Analytics')) return;
        sendJson(res, 200, getAdminReportsData(db));
        return;
      }

      if (pathname === '/api/admin/export' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, 'reports.export', req, res, 'CSV Report Export')) return;
        const dataset = searchParams.get('dataset') || 'factories';
        const result = exportAdminCsvReport(db, dataset, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${result.filename}"`,
          'Cache-Control': 'private, no-store',
        });
        res.end(result.csv);
        return;
      }

      if (pathname === '/api/admin/users' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, 'users.view', req, res, 'User Directory')) return;
        sendJson(res, 200, { users: getProfiles(db, sessionActor) });
        return;
      }

      const adminUserMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
      if (adminUserMatch && req.method === 'PATCH') {
        const userId = decodeURIComponent(adminUserMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'users.edit', req, res, 'Edit User')) return;
        const body = await readBody(req);
        const result = editUserAccount(db, userId, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (adminUserMatch && req.method === 'DELETE') {
        const userId = decodeURIComponent(adminUserMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'users.delete', req, res, 'Delete User')) return;
        const result = deleteUserAccount(db, userId, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Super Admin Exclusive: Manage Admin & Moderator Accounts
      if (pathname === '/api/admin/admins' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'List Admins')) return;
        sendJson(res, 200, { admins: listAdminAccounts(db) });
        return;
      }
      if (pathname === '/api/admin/admins' && req.method === 'POST') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Create Admin')) return;
        const rl = checkRateLimit(`admin-create:${sessionActor.id}`, 30, 15 * 60 * 1000);
        if (!rl.allowed) {
          sendJson(res, 429, { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec} seconds.` });
          return;
        }
        const body = await readBody(req);
        const result = createStaffAdminAccount(db, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 201, result);
        return;
      }
      const adminStaffMatch = pathname.match(/^\/api\/admin\/admins\/([^/]+)$/);
      if (adminStaffMatch && req.method === 'PATCH') {
        const targetId = decodeURIComponent(adminStaffMatch[1]);
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Update Admin Permissions')) return;
        const body = await readBody(req);
        const result = updateStaffAdminAccount(db, targetId, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (adminStaffMatch && req.method === 'DELETE') {
        const targetId = decodeURIComponent(adminStaffMatch[1]);
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Revoke Admin')) return;
        const deleteAccount = searchParams.get('deleteAccount') === '1';
        const result = revokeOrRemoveAdmin(db, targetId, { deleteAccount }, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Factories Admin Management (Edit, Delete, Moderator Recommend)
      const adminFactoryMatch = pathname.match(/^\/api\/admin\/factories\/([^/]+)$/);
      if (adminFactoryMatch && req.method === 'PATCH') {
        const factoryId = decodeURIComponent(adminFactoryMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'factories.edit', req, res, 'Edit Factory')) return;
        const body = await readBody(req);
        const result = editFactoryAdmin(db, factoryId, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (adminFactoryMatch && req.method === 'DELETE') {
        const factoryId = decodeURIComponent(adminFactoryMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'factories.delete', req, res, 'Delete Factory')) return;
        const result = deleteFactoryAdmin(db, factoryId, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Suppliers Admin Management
      const adminSupplierMatch = pathname.match(/^\/api\/admin\/suppliers\/([^/]+)$/);
      if (adminSupplierMatch && req.method === 'PATCH') {
        const supplierId = decodeURIComponent(adminSupplierMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'suppliers.edit', req, res, 'Edit Supplier')) return;
        const body = await readBody(req);
        const result = editSupplierAdmin(db, supplierId, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (adminSupplierMatch && req.method === 'DELETE') {
        const supplierId = decodeURIComponent(adminSupplierMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'suppliers.delete', req, res, 'Delete Supplier')) return;
        const result = deleteSupplierAdmin(db, supplierId, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Moderator & Staff Recommendations
      if (pathname === '/api/admin/recommend' && req.method === 'POST') {
        if (!requireStaffPermission(db, sessionActor, 'documents.review', req, res, 'Submit Review Recommendation')) return;
        const body = await readBody(req);
        const result = recommendEntityDecision(db, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Buyers Management
      if (pathname === '/api/admin/buyers' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, 'buyers.view', req, res, 'Buyer Directory')) return;
        sendJson(res, 200, { buyers: listBuyersAdmin(db) });
        return;
      }
      const adminBuyerVerifyMatch = pathname.match(/^\/api\/admin\/buyers\/([^/]+)\/verification$/);
      if (adminBuyerVerifyMatch && req.method === 'PATCH') {
        const buyerId = decodeURIComponent(adminBuyerVerifyMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'buyers.approve', req, res, 'Verify Buyer')) return;
        const body = await readBody(req);
        const result = verifyBuyerAdmin(db, buyerId, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      if (pathname === '/api/buyers/documents' && req.method === 'POST') {
        const body = await readBody(req);
        const result = addEntityDocument(db, body, requester);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 201, result);
        return;
      }

      // Unified Documents & Certificates Desk
      if (pathname === '/api/admin/documents' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, 'documents.review', req, res, 'Documents Review')) return;
        sendJson(res, 200, { documents: listAllVerificationDocuments(db) });
        return;
      }
      const entityDocVerifyMatch = pathname.match(/^\/api\/admin\/documents\/([^/]+)\/verification$/);
      if (entityDocVerifyMatch && req.method === 'PATCH') {
        const docId = decodeURIComponent(entityDocVerifyMatch[1]);
        if (!requireStaffPermission(db, sessionActor, 'documents.review', req, res, 'Review Entity Document')) return;
        const body = await readBody(req);
        const result = reviewEntityDocument(db, docId, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Website & Security Settings
      if (pathname === '/api/admin/settings' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, 'settings.manage', req, res, 'Read Website Settings')) return;
        sendJson(res, 200, { settings: getSiteSettings(db) });
        return;
      }
      if (pathname === '/api/admin/settings' && req.method === 'PATCH') {
        const body = await readBody(req);
        const isSecurityOnly = Object.keys(body || {}).every(
          (k) => k === 'sessionTimeoutHours' || k === 'maxLoginAttemptsPerWindow'
        );
        const perm = isSecurityOnly ? 'security.manage' : 'settings.manage';
        if (!requireStaffPermission(db, sessionActor, perm, req, res, 'Update Site Settings')) return;
        const result = updateSiteSettings(db, body, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // Super Admin MFA & Session Management
      if (pathname === '/api/admin/security/mfa/setup' && req.method === 'POST') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'MFA Setup')) return;
        const result = beginMfaSetup(db, sessionActor);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (pathname === '/api/admin/security/mfa/enable' && req.method === 'POST') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Enable MFA')) return;
        const body = await readBody(req);
        const result = enableMfaSetup(db, sessionActor, body.code, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (pathname === '/api/admin/security/mfa/disable' && req.method === 'POST') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Disable MFA')) return;
        const body = await readBody(req);
        const result = disableMfaSetup(db, sessionActor, body.code, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      if (pathname === '/api/admin/security/sessions' && req.method === 'GET') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'List Sessions')) return;
        const result = listActiveStaffSessions(db, sessionActor);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }
      const revokeSessionMatch = pathname.match(/^\/api\/admin\/security\/sessions\/([^/]+)$/);
      if (revokeSessionMatch && req.method === 'DELETE') {
        const sessionId = decodeURIComponent(revokeSessionMatch[1]);
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Revoke Session')) return;
        const result = revokeStaffSession(db, sessionId, sessionActor, reqMeta);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      // ---------- Existing Resource Routes (with RBAC Enforcement) ----------

      if (pathname === '/api/factories/check-duplicate' && req.method === 'GET') {
        const dup = checkDuplicateFactory(db, {
          name: searchParams.get('name') || '',
          registrationNumber: searchParams.get('registrationNumber') || '',
          district: searchParams.get('district') || '',
          excludeId: searchParams.get('excludeId') || '',
        });
        sendJson(res, 200, dup);
        return;
      }

      if (pathname === '/api/factories' && req.method === 'POST') {
        const body = await readBody(req);
        const { actor, ...factory } = body;
        const rawFallbackActor = getActorById(db, actor?.id || factory.ownerId);
        const safeFallbackActor = rawFallbackActor && !isStaffRole(rawFallbackActor.role) ? rawFallbackActor : null;
        const verifiedActor =
          requester ||
          safeFallbackActor ||
          (actor ? { ...actor, role: isStaffRole(actor.role) ? 'buyer' : actor.role } : null);
        const result = createFactory(db, factory, verifiedActor);
        if (result?.error) {
          sendJson(res, result.status || 400, { error: result.error, duplicate: result.duplicate });
          return;
        }
        sendJson(res, 201, result);
        return;
      }

      const certVerifyMatch = pathname.match(/^\/api\/factories\/([^/]+)\/certifications\/([^/]+)\/verification$/);
      if (certVerifyMatch && req.method === 'PATCH') {
        const factoryId = decodeURIComponent(certVerifyMatch[1]);
        const certId = decodeURIComponent(certVerifyMatch[2]);
        const body = await readBody(req);
        const perm =
          body.status === 'verified'
            ? 'factories.approve'
            : body.status === 'rejected'
              ? 'factories.reject'
              : 'documents.review';
        if (!requireStaffPermission(db, sessionActor, perm, req, res, 'Verify Certification')) return;
        const result = verifyCertification(db, factoryId, certId, body.status, body.remarks, sessionActor);
        if (!result) {
          sendJson(res, 404, { error: 'Certification not found' });
          return;
        }
        if (result.error) {
          sendJson(res, result.status || 400, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      const docVerifyMatch = pathname.match(/^\/api\/factories\/([^/]+)\/documents\/([^/]+)\/verification$/);
      if (docVerifyMatch && req.method === 'PATCH') {
        const factoryId = decodeURIComponent(docVerifyMatch[1]);
        const docId = decodeURIComponent(docVerifyMatch[2]);
        const body = await readBody(req);
        if (!requireStaffPermission(db, sessionActor, 'documents.review', req, res, 'Verify Document')) return;
        const result = verifyFactoryDocument(db, factoryId, docId, body.status, body.remarks, sessionActor);
        if (!result) {
          sendJson(res, 404, { error: 'Document not found' });
          return;
        }
        if (result.error) {
          sendJson(res, result.status || 400, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      const factoryVerificationMatch = pathname.match(/^\/api\/factories\/([^/]+)\/verification$/);
      if (factoryVerificationMatch && req.method === 'PATCH') {
        const factoryId = decodeURIComponent(factoryVerificationMatch[1]);
        const body = await readBody(req);
        const neededPerm =
          body.status === 'verified'
            ? 'factories.approve'
            : body.status === 'rejected' || body.status === 'suspended'
              ? 'factories.reject'
              : 'documents.review';
        if (!requireStaffPermission(db, sessionActor, neededPerm, req, res, 'Factory Verification')) return;
        const result = updateFactoryVerification(db, factoryId, body.status, body.auditNote, sessionActor);
        if (!result) {
          sendJson(res, 404, { error: 'Factory not found' });
          return;
        }
        if (result.error) {
          sendJson(res, result.status || 400, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      const factoryMatch = pathname.match(/^\/api\/factories\/([^/]+)$/);
      if (factoryMatch && req.method === 'PUT') {
        const factoryId = decodeURIComponent(factoryMatch[1]);
        const body = await readBody(req);
        const rawFallback = getActorById(db, body.ownerId);
        const safeFallback = rawFallback && !isStaffRole(rawFallback.role) ? rawFallback : null;
        const verifiedActor = requester || safeFallback;
        const result = updateFactory(db, { ...body, id: factoryId }, verifiedActor);
        if (result?.error) {
          sendJson(res, result.status || 400, { error: result.error, duplicate: result.duplicate });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      if (pathname === '/api/suppliers' && req.method === 'POST') {
        const body = await readBody(req);
        sendJson(res, 201, createSupplier(db, body));
        return;
      }

      const supplierProductMatch = pathname.match(/^\/api\/suppliers\/([^/]+)\/products$/);
      if (supplierProductMatch && req.method === 'POST') {
        const supplierId = decodeURIComponent(supplierProductMatch[1]);
        const body = await readBody(req);
        sendJson(res, 201, addSupplierProduct(db, supplierId, body));
        return;
      }

      const supplierVerificationMatch = pathname.match(/^\/api\/suppliers\/([^/]+)\/verification$/);
      if (supplierVerificationMatch && req.method === 'PATCH') {
        const supplierId = decodeURIComponent(supplierVerificationMatch[1]);
        const body = await readBody(req);
        const neededPerm =
          body.status === 'under_review' || body.status === 'needs_correction'
            ? 'documents.review'
            : 'suppliers.approve';
        if (!requireStaffPermission(db, sessionActor, neededPerm, req, res, 'Supplier Verification')) return;
        const result = updateSupplierVerification(db, supplierId, body.status, body.auditNote, sessionActor);
        if (!result) {
          sendJson(res, 404, { error: 'Supplier not found' });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      if (pathname === '/api/rfqs' && req.method === 'POST') {
        const body = await readBody(req);
        sendJson(res, 201, createRfq(db, body));
        return;
      }

      const rfqPatchMatch = pathname.match(/^\/api\/rfqs\/([^/]+)$/);
      if (rfqPatchMatch && req.method === 'PATCH') {
        const rfqId = decodeURIComponent(rfqPatchMatch[1]);
        const body = await readBody(req);
        if (!requireStaffPermission(db, sessionActor, 'content.manage', req, res, 'Update RFQ Status')) return;
        const result = updateRfqStatus(db, rfqId, body.status, sessionActor);
        if (!result) {
          sendJson(res, 404, { error: 'RFQ not found' });
          return;
        }
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      if (pathname === '/api/quotations' && req.method === 'POST') {
        const body = await readBody(req);
        sendJson(res, 201, createQuotation(db, body));
        return;
      }

      const quoteMatch = pathname.match(/^\/api\/quotations\/([^/]+)$/);
      if (quoteMatch && req.method === 'PATCH') {
        const quoteId = decodeURIComponent(quoteMatch[1]);
        const body = await readBody(req);
        updateQuotationStatus(db, quoteId, body.status);
        sendJson(res, 200, { id: quoteId, status: body.status });
        return;
      }

      if (pathname === '/api/inquiries' && req.method === 'POST') {
        const body = await readBody(req);
        sendJson(res, 201, createInquiry(db, body));
        return;
      }

      const inquiryMatch = pathname.match(/^\/api\/inquiries\/([^/]+)$/);
      if (inquiryMatch && req.method === 'PATCH') {
        const inquiryId = decodeURIComponent(inquiryMatch[1]);
        const body = await readBody(req);
        updateInquiryStatus(db, inquiryId, body.status);
        sendJson(res, 200, { id: inquiryId, status: body.status });
        return;
      }

      if (pathname === '/api/saved-factories' && req.method === 'GET') {
        const buyerId = searchParams.get('buyerId');
        sendJson(res, 200, buyerId ? getSavedFactoryIds(db, buyerId) : []);
        return;
      }

      if (pathname === '/api/saved-factories/toggle' && req.method === 'POST') {
        const body = await readBody(req);
        if (!body.buyerId || !body.factoryId) {
          sendJson(res, 400, { error: 'buyerId and factoryId are required' });
          return;
        }
        sendJson(res, 200, { savedFactoryIds: toggleSavedFactory(db, body.buyerId, body.factoryId) });
        return;
      }

      if (pathname === '/api/jobs' && req.method === 'POST') {
        const body = await readBody(req);
        sendJson(res, 201, createJob(db, body));
        return;
      }

      const jobPatchMatch = pathname.match(/^\/api\/jobs\/([^/]+)$/);
      if (jobPatchMatch && req.method === 'PATCH') {
        const jobId = decodeURIComponent(jobPatchMatch[1]);
        const body = await readBody(req);
        if (!requireStaffPermission(db, sessionActor, 'content.manage', req, res, 'Update Job Status')) return;
        const result = updateJobStatus(db, jobId, body.status, sessionActor);
        if (!result) {
          sendJson(res, 404, { error: 'Job not found' });
          return;
        }
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      if (pathname === '/api/applications' && req.method === 'POST') {
        const body = await readBody(req);
        sendJson(res, 201, createJobApplication(db, body));
        return;
      }

      const notifReadMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
      if (notifReadMatch && req.method === 'PATCH') {
        const notificationId = decodeURIComponent(notifReadMatch[1]);
        const readAt = markNotificationRead(db, notificationId);
        sendJson(res, 200, { id: notificationId, readAt });
        return;
      }

      if (pathname === '/api/reset' && req.method === 'POST') {
        if (!requireStaffPermission(db, sessionActor, '__SUPER_ADMIN_ONLY__', req, res, 'Database Seed Reset')) return;
        const body = await readBody(req);
        sendJson(res, 200, resetDatabase(db, body.buyerId));
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'API endpoint not found' });
        return;
      }

      if (serveStatic) {
        serveStaticFile(req, res, pathname);
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      console.error('API Server Error:', err);
      sendJson(res, err?.status || 500, { error: err?.message || 'Internal Server Error' });
    }
  });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const port = Number(process.env.PORT || 3001);
  const serveStatic = process.argv.includes('--serve-static');
  const server = createApiServer({ serveStatic });
  server.listen(port, () => {
    console.log(`LinkRMG SQLite API server listening on http://localhost:${port}`);
  });
}
