import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getDb,
  getBootstrapData,
  getProfiles,
  signupProfile,
  authenticateProfile,
  upsertProfile,
  updateProfileAdmin,
  createFactory,
  updateFactory,
  updateFactoryVerification,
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
} from './db.mjs';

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

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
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
          'Access-Control-Allow-Headers': 'Content-Type',
        });
        res.end();
        return;
      }

      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const { pathname, searchParams } = url;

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

      if (pathname === '/api/bootstrap' && req.method === 'GET') {
        const buyerId = searchParams.get('buyerId') || undefined;
        sendJson(res, 200, getBootstrapData(db, buyerId));
        return;
      }

      if (pathname === '/api/profiles' && req.method === 'GET') {
        sendJson(res, 200, getProfiles(db));
        return;
      }

      if (pathname === '/api/auth/signup' && req.method === 'POST') {
        const body = await readBody(req);
        const result = signupProfile(db, body);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 201, result.user);
        return;
      }

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const body = await readBody(req);
        const result = authenticateProfile(db, body);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, result.user);
        return;
      }

      if (pathname === '/api/profiles' && req.method === 'POST') {
        const body = await readBody(req);
        if (!body.email) {
          sendJson(res, 400, { error: 'email is required' });
          return;
        }
        sendJson(res, 201, upsertProfile(db, body));
        return;
      }

      const profilePatchMatch = pathname.match(/^\/api\/profiles\/([^/]+)$/);
      if (profilePatchMatch && req.method === 'PATCH') {
        const profileId = decodeURIComponent(profilePatchMatch[1]);
        const body = await readBody(req);
        const result = updateProfileAdmin(db, profileId, body, body.actor);
        if (result.error) {
          sendJson(res, result.status, { error: result.error });
          return;
        }
        sendJson(res, 200, { profile: result.profile, auditLog: result.auditLog });
        return;
      }

      if (pathname === '/api/factories' && req.method === 'POST') {
        const body = await readBody(req);
        const { actor, ...factory } = body;
        sendJson(res, 201, createFactory(db, factory, actor));
        return;
      }

      const factoryVerificationMatch = pathname.match(/^\/api\/factories\/([^/]+)\/verification$/);
      if (factoryVerificationMatch && req.method === 'PATCH') {
        const factoryId = decodeURIComponent(factoryVerificationMatch[1]);
        const body = await readBody(req);
        const result = updateFactoryVerification(db, factoryId, body.status, body.auditNote, body.actor);
        if (!result) {
          sendJson(res, 404, { error: 'Factory not found' });
          return;
        }
        sendJson(res, 200, result);
        return;
      }

      const factoryMatch = pathname.match(/^\/api\/factories\/([^/]+)$/);
      if (factoryMatch && req.method === 'PUT') {
        const factoryId = decodeURIComponent(factoryMatch[1]);
        const body = await readBody(req);
        sendJson(res, 200, updateFactory(db, { ...body, id: factoryId }));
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
        const result = updateSupplierVerification(db, supplierId, body.status, body.auditNote, body.actor);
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
        const result = updateRfqStatus(db, rfqId, body.status, body.actor);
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
        const result = updateJobStatus(db, jobId, body.status, body.actor);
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
      sendJson(res, 500, { error: err?.message || 'Internal Server Error' });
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
