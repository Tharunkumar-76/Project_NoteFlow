/**
 * Centralized Input Validation & Sanitization Library for NoteFlow.
 *
 * Provides strict validation for all user inputs entering the system:
 * - Text sanitization (XSS/script injection prevention)
 * - Type-safe validation for strings, integers, enums, emails, URLs, dates, colors
 * - File upload validation with magic-byte signature verification
 * - Filename sanitization to prevent path traversal and command injection
 */

import { NextResponse } from 'next/server';

// ─── Text Sanitization ──────────────────────────────────────────────────────

/**
 * Strip HTML tags, script content, and dangerous patterns from user text.
 * Prevents stored XSS and script injection.
 */
export function sanitizeText(input: string): string {
  if (typeof input !== 'string') return '';

  return input
    // Remove <script>...</script> blocks (including multiline)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    // Remove event handler attributes (onclick, onerror, onload, etc.)
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi, '')
    // Remove javascript: protocol links
    .replace(/javascript\s*:/gi, '')
    // Remove data: protocol (can execute scripts)
    .replace(/data\s*:\s*text\/html/gi, '')
    // Remove vbscript: protocol
    .replace(/vbscript\s*:/gi, '')
    // Remove all HTML tags
    .replace(/<[^>]*>/g, '')
    // Remove null bytes (used to bypass filters)
    .replace(/\0/g, '')
    // Normalize whitespace
    .trim();
}

// ─── Validation Result Type ─────────────────────────────────────────────────

export interface ValidationResult<T = string> {
  valid: boolean;
  value: T;
  error?: string;
}

// ─── String Validation ──────────────────────────────────────────────────────

interface StringValidationOpts {
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  sanitize?: boolean; // defaults to true
}

export function validateString(
  input: unknown,
  fieldName: string,
  opts: StringValidationOpts = {}
): ValidationResult<string> {
  const { minLength = 1, maxLength = 10000, pattern, patternMessage, sanitize = true } = opts;

  if (input === null || input === undefined || typeof input !== 'string') {
    return { valid: false, value: '', error: `${fieldName} must be a string` };
  }

  let value = input.trim();

  if (sanitize) {
    value = sanitizeText(value);
  }

  if (value.length < minLength) {
    return { valid: false, value, error: `${fieldName} must be at least ${minLength} characters` };
  }

  if (value.length > maxLength) {
    return { valid: false, value, error: `${fieldName} must be at most ${maxLength} characters` };
  }

  if (pattern && !pattern.test(value)) {
    return { valid: false, value, error: patternMessage || `${fieldName} contains invalid characters` };
  }

  return { valid: true, value };
}

// ─── Integer Validation ─────────────────────────────────────────────────────

interface IntValidationOpts {
  min?: number;
  max?: number;
}

export function validateInt(
  input: unknown,
  fieldName: string,
  opts: IntValidationOpts = {}
): ValidationResult<number> {
  const { min, max } = opts;

  const num = typeof input === 'string' ? parseInt(input, 10) : Number(input);

  if (isNaN(num) || !isFinite(num) || num !== Math.floor(num)) {
    return { valid: false, value: 0, error: `${fieldName} must be a valid integer` };
  }

  if (min !== undefined && num < min) {
    return { valid: false, value: num, error: `${fieldName} must be at least ${min}` };
  }

  if (max !== undefined && num > max) {
    return { valid: false, value: num, error: `${fieldName} must be at most ${max}` };
  }

  return { valid: true, value: num };
}

// ─── Enum Validation ────────────────────────────────────────────────────────

export function validateEnum<T extends string>(
  input: unknown,
  fieldName: string,
  allowedValues: readonly T[]
): ValidationResult<T> {
  if (typeof input !== 'string' || !allowedValues.includes(input as T)) {
    return {
      valid: false,
      value: allowedValues[0],
      error: `${fieldName} must be one of: ${allowedValues.join(', ')}`,
    };
  }
  return { valid: true, value: input as T };
}

// ─── Numeric ID Validation ──────────────────────────────────────────────────

export function validateId(
  input: unknown,
  fieldName: string
): ValidationResult<number> {
  return validateInt(input, fieldName, { min: 1 });
}

// ─── Email Validation ───────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(
  input: unknown,
  fieldName: string = 'Email'
): ValidationResult<string> {
  if (typeof input !== 'string') {
    return { valid: false, value: '', error: `${fieldName} must be a string` };
  }

  const value = input.trim().toLowerCase();

  if (!EMAIL_REGEX.test(value)) {
    return { valid: false, value, error: `${fieldName} is not a valid email address` };
  }

  if (value.length > 254) {
    return { valid: false, value, error: `${fieldName} is too long` };
  }

  return { valid: true, value };
}

// ─── Color Validation ───────────────────────────────────────────────────────

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function validateColor(
  input: unknown,
  fieldName: string = 'Color'
): ValidationResult<string> {
  if (typeof input !== 'string') {
    return { valid: false, value: '#000000', error: `${fieldName} must be a string` };
  }

  const value = input.trim();
  if (!HEX_COLOR_REGEX.test(value)) {
    return { valid: false, value, error: `${fieldName} must be a valid hex color (e.g. #ff0000)` };
  }

  return { valid: true, value };
}

// ─── URL Validation ─────────────────────────────────────────────────────────

export function validateUrl(
  input: unknown,
  fieldName: string = 'URL'
): ValidationResult<string> {
  if (typeof input !== 'string') {
    return { valid: false, value: '', error: `${fieldName} must be a string` };
  }

  const value = input.trim();

  // Check for dangerous protocols
  if (/^(javascript|data|vbscript):/i.test(value)) {
    return { valid: false, value, error: `${fieldName} contains a disallowed protocol` };
  }

  try {
    new URL(value);
    return { valid: true, value };
  } catch {
    return { valid: false, value, error: `${fieldName} is not a valid URL` };
  }
}

// ─── Date Validation ────────────────────────────────────────────────────────

export function validateDate(
  input: unknown,
  fieldName: string = 'Date'
): ValidationResult<string> {
  if (typeof input !== 'string') {
    return { valid: false, value: '', error: `${fieldName} must be a string` };
  }

  const value = input.trim();
  const date = new Date(value);

  if (isNaN(date.getTime())) {
    return { valid: false, value, error: `${fieldName} is not a valid date` };
  }

  return { valid: true, value };
}

// ─── Boolean Validation ─────────────────────────────────────────────────────

export function validateBoolean(
  input: unknown,
  fieldName: string
): ValidationResult<boolean> {
  if (typeof input === 'boolean') {
    return { valid: true, value: input };
  }

  if (input === 'true') return { valid: true, value: true };
  if (input === 'false') return { valid: true, value: false };

  return { valid: false, value: false, error: `${fieldName} must be a boolean` };
}

// ─── Array Validation ───────────────────────────────────────────────────────

export function validateArray<T>(
  input: unknown,
  fieldName: string,
  opts: { maxLength?: number; itemValidator?: (item: unknown) => boolean } = {}
): ValidationResult<T[]> {
  const { maxLength = 100, itemValidator } = opts;

  if (!Array.isArray(input)) {
    return { valid: false, value: [], error: `${fieldName} must be an array` };
  }

  if (input.length > maxLength) {
    return { valid: false, value: [], error: `${fieldName} must have at most ${maxLength} items` };
  }

  if (itemValidator) {
    for (let i = 0; i < input.length; i++) {
      if (!itemValidator(input[i])) {
        return { valid: false, value: [], error: `${fieldName}[${i}] is invalid` };
      }
    }
  }

  return { valid: true, value: input as T[] };
}

// ─── File Upload Validation ─────────────────────────────────────────────────

// Magic byte signatures for file type verification
const MAGIC_BYTES: Record<string, { offset: number; bytes: number[] }[]> = {
  // PDF: starts with %PDF
  '.pdf': [{ offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }],
  // ZIP-based formats (DOCX, PPTX, XLSX, ODT, ODP): start with PK (ZIP header)
  '.docx': [{ offset: 0, bytes: [0x50, 0x4B, 0x03, 0x04] }],
  '.pptx': [{ offset: 0, bytes: [0x50, 0x4B, 0x03, 0x04] }],
  '.xlsx': [{ offset: 0, bytes: [0x50, 0x4B, 0x03, 0x04] }],
  '.odt': [{ offset: 0, bytes: [0x50, 0x4B, 0x03, 0x04] }],
  '.odp': [{ offset: 0, bytes: [0x50, 0x4B, 0x03, 0x04] }],
  // JPEG: starts with FF D8 FF
  '.jpg': [{ offset: 0, bytes: [0xFF, 0xD8, 0xFF] }],
  '.jpeg': [{ offset: 0, bytes: [0xFF, 0xD8, 0xFF] }],
  // PNG: starts with 89 50 4E 47
  '.png': [{ offset: 0, bytes: [0x89, 0x50, 0x4E, 0x47] }],
  // GIF: starts with GIF87a or GIF89a
  '.gif': [{ offset: 0, bytes: [0x47, 0x49, 0x46, 0x38] }],
  // WebP: starts with RIFF....WEBP
  '.webp': [{ offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }],
  // RTF: starts with {\rtf
  '.rtf': [{ offset: 0, bytes: [0x7B, 0x5C, 0x72, 0x74, 0x66] }],
};

interface FileValidationOpts {
  allowedExtensions: string[];       // e.g. ['.pdf', '.docx']
  maxSizeBytes: number;              // e.g. 50 * 1024 * 1024
  checkMagicBytes?: boolean;         // defaults to true
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedName: string;
  extension: string;
}

/**
 * Validate a file upload for safe handling.
 * Checks: extension allowlist, file size, and magic-byte signature.
 */
export function validateFileUpload(
  file: File,
  buffer: Buffer,
  opts: FileValidationOpts
): FileValidationResult {
  const { allowedExtensions, maxSizeBytes, checkMagicBytes = true } = opts;

  // Extract and validate extension
  const originalName = file.name || '';
  const dotIndex = originalName.lastIndexOf('.');
  const extension = dotIndex !== -1 ? originalName.slice(dotIndex).toLowerCase() : '';

  if (!extension || !allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File type not allowed. Accepted formats: ${allowedExtensions.map(e => e.replace('.', '').toUpperCase()).join(', ')}`,
      sanitizedName: '',
      extension: '',
    };
  }

  // Check file size
  if (buffer.length > maxSizeBytes) {
    const maxMB = Math.round(maxSizeBytes / (1024 * 1024));
    return {
      valid: false,
      error: `File too large. Maximum size is ${maxMB}MB`,
      sanitizedName: '',
      extension,
    };
  }

  // Check file is not empty
  if (buffer.length === 0) {
    return {
      valid: false,
      error: 'File is empty',
      sanitizedName: '',
      extension,
    };
  }

  // Verify magic bytes match the claimed file type
  if (checkMagicBytes) {
    const expectedSignatures = MAGIC_BYTES[extension];
    if (expectedSignatures) {
      const matches = expectedSignatures.some(sig => {
        if (buffer.length < sig.offset + sig.bytes.length) return false;
        return sig.bytes.every((byte, i) => buffer[sig.offset + i] === byte);
      });

      if (!matches) {
        return {
          valid: false,
          error: `File content does not match its extension (${extension}). The file may be corrupted or mislabeled.`,
          sanitizedName: '',
          extension,
        };
      }
    }
  }

  // Sanitize filename
  const sanitizedName = sanitizeFileName(originalName);

  return { valid: true, sanitizedName, extension };
}

// ─── Filename Sanitization ──────────────────────────────────────────────────

/**
 * Sanitize a filename to prevent path traversal and command injection.
 * Strips directory separators, null bytes, and special shell characters.
 */
export function sanitizeFileName(name: string): string {
  if (typeof name !== 'string') return 'unnamed';

  return name
    // Remove directory traversal
    .replace(/\.\./g, '')
    // Remove path separators
    .replace(/[/\\]/g, '')
    // Remove null bytes
    .replace(/\0/g, '')
    // Replace special characters with underscores (keep alphanumeric, dots, hyphens)
    .replace(/[^a-zA-Z0-9.\-_]/g, '_')
    // Remove leading dots (hidden files)
    .replace(/^\.+/, '')
    // Ensure not empty
    || 'unnamed';
}

// ─── Convenience: Quick validation error response ───────────────────────────

/**
 * Helper to create a 400 error JSON response for validation failures.
 * For use in Next.js API routes.
 */
export function validationError(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

// ─── Optional String Validation (for non-required fields) ───────────────────

/**
 * Validate an optional string field. Returns null if input is nullish/empty.
 * Otherwise validates and sanitizes it.
 */
export function validateOptionalString(
  input: unknown,
  fieldName: string,
  opts: StringValidationOpts = {}
): ValidationResult<string | null> {
  if (input === null || input === undefined || input === '') {
    return { valid: true, value: null };
  }
  const result = validateString(input, fieldName, { ...opts, minLength: 0 });
  if (!result.valid) return { valid: false, value: null, error: result.error };
  return { valid: true, value: result.value || null };
}

/**
 * Validate an optional integer field. Returns null if input is nullish/empty.
 */
export function validateOptionalInt(
  input: unknown,
  fieldName: string,
  opts: IntValidationOpts = {}
): ValidationResult<number | null> {
  if (input === null || input === undefined || input === '') {
    return { valid: true, value: null };
  }
  const result = validateInt(input, fieldName, opts);
  if (!result.valid) return { valid: false, value: null, error: result.error };
  return { valid: true, value: result.value };
}
