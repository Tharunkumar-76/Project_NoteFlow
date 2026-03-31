/**
 * Unified document parser for NoteFlow RAG system.
 * Uses officeparser v6 — the best Node.js library for document text extraction.
 *
 * Supports: PDF, DOCX, PPTX, XLSX, ODT, ODP, RTF
 *
 * Features:
 *  - AST-based parsing with full structure preservation
 *  - Rich metadata extraction (author, dates, etc.)
 *  - Native pdf.js for high-quality PDF text extraction
 *  - Proper OOXML parsing for DOCX/PPTX
 */

import { OfficeParser } from 'officeparser';
import type { OfficeParserAST } from 'officeparser';
import pdfParse from 'pdf-parse';

export interface ParsedDocument {
  text: string;
  pageCount: number;
  format: string;
  metadata?: {
    author?: string;
    title?: string;
    createdDate?: string;
  };
}

const SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.xlsx', '.odt', '.odp', '.rtf'];

export function getFileExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  if (dotIndex === -1) return '';
  return filename.slice(dotIndex).toLowerCase();
}

export function isSupportedFile(filename: string): boolean {
  return SUPPORTED_EXTENSIONS.includes(getFileExtension(filename));
}

export function getSupportedFormatsDisplay(): string {
  return SUPPORTED_EXTENSIONS.map((ext) => ext.replace('.', '').toUpperCase()).join(', ');
}

/**
 * Parse any supported document format and extract text using officeparser.
 *
 * officeparser v6 uses:
 *  - Mozilla pdf.js (latest) for PDFs — best open-source PDF text extraction
 *  - Full OOXML parsing for DOCX/PPTX — preserves structure, headings, tables
 *  - ODF parsing for OpenDocument formats
 */
export async function parseDocument(buffer: Buffer, filename: string): Promise<ParsedDocument> {
  const ext = getFileExtension(filename);

  if (!isSupportedFile(filename)) {
    throw new Error(
      `Unsupported file format "${ext}". Supported formats: ${getSupportedFormatsDisplay()}`
    );
  }

  const format = ext.replace('.', '');

  try {
    if (ext === '.pdf') {
      // Use pdf-parse for PDFs to avoid officeparser ESM loader issues on Windows
      const pdfData = await pdfParse(buffer);
      const text = pdfData.text;
      
      if (!text || text.trim().length === 0) {
        return {
          text: '',
          pageCount: pdfData.numpages || 0,
          format,
          metadata: pdfData.info ? {
            title: String(pdfData.info.Title || ''),
            author: String(pdfData.info.Author || ''),
            createdDate: String(pdfData.info.CreationDate || '')
          } : undefined
        };
      }

      return {
        text,
        pageCount: pdfData.numpages || Math.max(1, Math.ceil(text.length / 3000)),
        format,
        metadata: pdfData.info ? {
          title: String(pdfData.info.Title || ''),
          author: String(pdfData.info.Author || ''),
          createdDate: String(pdfData.info.CreationDate || '')
        } : undefined
      };
    }

    // officeparser v6 accepts Buffer directly and returns a rich AST for Office documents
    const ast: OfficeParserAST = await OfficeParser.parseOffice(buffer, {
      includeRawContent: false,
    });

    // Extract plain text from the AST
    const text = ast.toText();

    if (!text || text.trim().length === 0) {
      return {
        text: '',
        pageCount: 0,
        format,
      };
    }

    // Estimate page count from metadata or content length
    let pageCount = 1;
    if (ast.metadata) {
      // For PDFs, officeparser gives page info in the AST structure
      const meta = ast.metadata as Record<string, unknown>;
      if (meta.pages && typeof meta.pages === 'number') {
        pageCount = meta.pages;
      } else if (meta.slides && typeof meta.slides === 'number') {
        pageCount = meta.slides;
      } else {
        // Estimate: ~3000 characters per page
        pageCount = Math.max(1, Math.ceil(text.length / 3000));
      }
    } else {
      pageCount = Math.max(1, Math.ceil(text.length / 3000));
    }

    // Extract metadata if available
    const metadata: ParsedDocument['metadata'] = {};
    if (ast.metadata) {
      const meta = ast.metadata as Record<string, unknown>;
      if (meta.author) metadata.author = String(meta.author);
      if (meta.title) metadata.title = String(meta.title);
      if (meta.created) metadata.createdDate = String(meta.created);
    }

    return {
      text,
      pageCount,
      format,
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
    };
  } catch (error) {
    // Re-throw with better context if it's not our own error
    if (error instanceof Error && error.message.includes('Could not extract')) {
      throw error;
    }
    throw new Error(
      `Failed to parse ${format.toUpperCase()} file: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
