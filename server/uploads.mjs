import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isStaffRole } from './rbac.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultUploadRoot = path.resolve(__dirname, '..', 'uploads');

const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const DOC_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

function detectMagicType(buffer) {
  if (!buffer || buffer.length < 5) return null;

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mime: 'application/pdf', ext: '.pdf' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }

  return null;
}

export function getUploadDirs(uploadRoot = process.env.LINKRMG_UPLOAD_DIR || defaultUploadRoot) {
  const publicDir = path.join(uploadRoot, 'public');
  const privateDir = path.join(uploadRoot, 'private');
  fs.mkdirSync(publicDir, { recursive: true });
  fs.mkdirSync(privateDir, { recursive: true });
  return { uploadRoot, publicDir, privateDir };
}

export function validateAndStoreUpload(db, payload, actor) {
  if (!actor) {
    return { error: 'Authentication required to upload files.', status: 401 };
  }

  const purpose = String(payload.purpose || 'general');
  const isPrivate = Boolean(payload.isPrivate);
  const originalName = path.basename(String(payload.filename || 'file')).slice(0, 180);
  const declaredMime = String(payload.mimeType || '').toLowerCase().trim();
  const base64Raw = String(payload.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');

  if (!base64Raw) {
    return { error: 'File payload is empty.', status: 400 };
  }

  const buffer = Buffer.from(base64Raw, 'base64');
  if (buffer.length === 0) {
    return { error: 'Invalid base64 file content.', status: 400 };
  }

  const detected = detectMagicType(buffer);
  if (!detected) {
    return {
      error: 'Unsupported or corrupted file format. Only PNG, JPG, WEBP, and PDF files are allowed.',
      status: 400,
    };
  }

  const imageOnlyPurposes = new Set(['logo', 'gallery', 'machinery_photo', 'cert_image']);
  const pdfOnlyPurposes = new Set(['profile_pdf', 'brochure', 'cert_pdf']);

  if (imageOnlyPurposes.has(purpose) && !IMAGE_MIME_TYPES.has(detected.mime)) {
    return { error: 'Only PNG, JPG, or WEBP images are allowed for this upload.', status: 400 };
  }

  if (pdfOnlyPurposes.has(purpose) && detected.mime !== 'application/pdf') {
    return { error: 'Only valid PDF documents are allowed for this upload.', status: 400 };
  }

  if (!DOC_MIME_TYPES.has(detected.mime)) {
    return { error: 'Unsupported MIME type.', status: 400 };
  }

  if (declaredMime && declaredMime !== 'image/jpg' && declaredMime !== detected.mime) {
    // Allow image/jpg alias for image/jpeg, otherwise require detected signature match
    if (!(declaredMime === 'image/jpeg' && detected.mime === 'image/jpeg')) {
      return {
        error: `File content (${detected.mime}) does not match declared type (${declaredMime}).`,
        status: 400,
      };
    }
  }

  const maxAllowed = detected.mime === 'application/pdf' ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
  if (buffer.length > maxAllowed) {
    const maxMb = Math.round(maxAllowed / (1024 * 1024));
    return { error: `File exceeds maximum allowed size of ${maxMb} MB.`, status: 413 };
  }

  if (payload.factoryId) {
    const fac = db.prepare('SELECT owner_id FROM factories WHERE id = ?').get(payload.factoryId);
    if (fac && !isStaffRole(actor.role) && fac.owner_id !== actor.id) {
      return { error: 'Forbidden: you do not own this factory.', status: 403 };
    }
  }

  const fileId = `file-${crypto.randomUUID()}`;
  const storedName = `${fileId}${detected.ext}`;
  const { publicDir, privateDir } = getUploadDirs();
  const targetPath = path.join(isPrivate ? privateDir : publicDir, storedName);
  fs.writeFileSync(targetPath, buffer);

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO uploaded_files (
      id, owner_id, factory_id, purpose, is_private, original_name,
      stored_name, mime_type, size_bytes, sha256, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    fileId,
    actor.id,
    payload.factoryId ?? null,
    purpose,
    isPrivate ? 1 : 0,
    originalName,
    storedName,
    detected.mime,
    buffer.length,
    sha256,
    createdAt
  );

  return {
    status: 201,
    file: {
      id: fileId,
      ownerId: actor.id,
      factoryId: payload.factoryId ?? undefined,
      purpose,
      isPrivate,
      originalName,
      mimeType: detected.mime,
      sizeBytes: buffer.length,
      url: isPrivate ? `/api/files/private/${fileId}` : `/api/files/public/${fileId}`,
      createdAt,
    },
  };
}

export function resolveUploadedFile(db, fileId, { requirePrivateAccess = false, actor = null } = {}) {
  const row = db.prepare('SELECT * FROM uploaded_files WHERE id = ?').get(fileId);
  if (!row) return { status: 404, error: 'File not found.' };

  if (Boolean(row.is_private) !== requirePrivateAccess && requirePrivateAccess === false && row.is_private === 1) {
    return { status: 403, error: 'Private documents cannot be accessed via public endpoints.' };
  }

  if (row.is_private === 1) {
    if (!actor) {
      return { status: 401, error: 'Authentication required to access private document.' };
    }
    let hasAccess = isStaffRole(actor.role) || row.owner_id === actor.id;
    if (!hasAccess && row.factory_id) {
      const fac = db.prepare('SELECT owner_id FROM factories WHERE id = ?').get(row.factory_id);
      if (fac && fac.owner_id === actor.id) {
        hasAccess = true;
      }
    }
    if (!hasAccess) {
      return { status: 403, error: 'Forbidden: unauthorized document access.' };
    }
  }

  const { publicDir, privateDir } = getUploadDirs();
  const baseDir = row.is_private === 1 ? privateDir : publicDir;
  const fullPath = path.join(baseDir, path.basename(row.stored_name));
  if (!fs.existsSync(fullPath)) {
    return { status: 404, error: 'Stored file missing on disk.' };
  }

  return {
    status: 200,
    row,
    fullPath,
  };
}
