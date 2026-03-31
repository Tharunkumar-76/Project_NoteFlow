import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { validateEnum, validateId, validateString, validationError, validateBoolean, validateUrl } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate item_type against strict allowlist
    const VALID_REPORT_TYPES = ['DOUBT', 'ANSWER', 'IDEA', 'GROUP_MESSAGE', 'NOTE'] as const;
    const typeV = validateEnum(body.item_type, 'Item type', VALID_REPORT_TYPES);
    if (!typeV.valid) return validationError(typeV.error!);

    // Validate item_id as integer
    const itemIdV = validateId(body.item_id, 'Item ID');
    if (!itemIdV.valid) return validationError(itemIdV.error!);

    // Reason may be a plain string OR a JSON string containing structured fields
    let reasonToStore: string;
    // structured fields (may be null)
    let categoryVal: string | null = null;
    let detailsVal: string | null = null;
    let severityVal: string | null = null;
    let anonymousVal: boolean | null = null;
    let evidenceUrlVal: string | null = null;

    if (typeof body.reason === 'string') {
      // Try parse JSON payload first (client may send a JSON-stringified object)
      try {
        const parsed = JSON.parse(body.reason);
        if (parsed && typeof parsed === 'object') {
          // Validate structured fields
          const CATEGORY_VALUES = ['INAPPROPRIATE_LANGUAGE', 'HARASSMENT', 'SPAM', 'PLAGIARISM', 'OTHER'] as const;
          const SEVERITY_VALUES = ['LOW', 'MEDIUM', 'HIGH'] as const;

          let category: string | null = null;
          if (parsed.category) {
            const cV = validateEnum(parsed.category, 'Category', CATEGORY_VALUES as any);
            if (!cV.valid) return validationError(cV.error!);
            category = cV.value;
          }

          let details: string | null = null;
          if (parsed.details) {
            const dV = validateString(parsed.details, 'Details', { minLength: 1, maxLength: 2000 });
            if (!dV.valid) return validationError(dV.error!);
            details = dV.value;
          }

          const sev = parsed.severity || 'MEDIUM';
          const sV = validateEnum(sev, 'Severity', SEVERITY_VALUES as any);
          if (!sV.valid) return validationError(sV.error!);

          const anon = parsed.anonymous ?? false;
          const aV = validateBoolean(anon, 'Anonymous');
          if (!aV.valid) return validationError(aV.error!);

          let evidence = null;
          if (parsed.evidence_url) {
            const eV = validateUrl(parsed.evidence_url, 'Evidence URL');
            if (!eV.valid) return validationError(eV.error!);
            evidence = eV.value;
          }

          categoryVal = category;
          detailsVal = details;
          severityVal = sV.value;
          anonymousVal = aV.value;
          evidenceUrlVal = evidence;
          reasonToStore = JSON.stringify({ category, details, severity: sV.value, anonymous: aV.value, evidence_url: evidence, submitted_at: parsed.submitted_at || new Date().toISOString() });
        } else {
          // fallback: treat as plain string
          const reasonV = validateString(body.reason, 'Reason', { minLength: 1, maxLength: 1000 });
          if (!reasonV.valid) return validationError(reasonV.error!);
          reasonToStore = reasonV.value;
        }
      } catch (err) {
        // Not JSON — validate as plain string
        const reasonV = validateString(body.reason, 'Reason', { minLength: 1, maxLength: 1000 });
        if (!reasonV.valid) return validationError(reasonV.error!);
        reasonToStore = reasonV.value;
      }
    } else if (typeof body.reason === 'object' && body.reason !== null) {
      // client sent structured object already (unlikely but supported)
      const parsed = body.reason;
      const CATEGORY_VALUES = ['INAPPROPRIATE_LANGUAGE', 'HARASSMENT', 'SPAM', 'PLAGIARISM', 'OTHER'] as const;
      const SEVERITY_VALUES = ['LOW', 'MEDIUM', 'HIGH'] as const;

      let category: string | null = null;
      if (parsed.category) {
        const cV = validateEnum(parsed.category, 'Category', CATEGORY_VALUES as any);
        if (!cV.valid) return validationError(cV.error!);
        category = cV.value;
      }

      let details: string | null = null;
      if (parsed.details) {
        const dV = validateString(parsed.details, 'Details', { minLength: 1, maxLength: 2000 });
        if (!dV.valid) return validationError(dV.error!);
        details = dV.value;
      }

      const sev = parsed.severity || 'MEDIUM';
      const sV = validateEnum(sev, 'Severity', SEVERITY_VALUES as any);
      if (!sV.valid) return validationError(sV.error!);

      const anon = parsed.anonymous ?? false;
      const aV = validateBoolean(anon, 'Anonymous');
      if (!aV.valid) return validationError(aV.error!);

      let evidence = null;
      if (parsed.evidence_url) {
        const eV = validateUrl(parsed.evidence_url, 'Evidence URL');
        if (!eV.valid) return validationError(eV.error!);
        evidence = eV.value;
      }

      categoryVal = category;
      detailsVal = details;
      severityVal = sV.value;
      anonymousVal = aV.value;
      evidenceUrlVal = evidence;
      reasonToStore = JSON.stringify({ category, details, severity: sV.value, anonymous: aV.value, evidence_url: evidence, submitted_at: parsed.submitted_at || new Date().toISOString() });
    } else {
      return validationError('Reason is required');
    }

    // Insert the report (store legacy reason field and structured columns when present)
    await prisma.reports.create({
      data: {
        reporter_id: session.id,
        item_type: typeV.value as any,
        item_id: itemIdV.value,
        reason: reasonToStore,
        category: categoryVal as any,
        details: detailsVal,
        severity: severityVal as any,
        anonymous: anonymousVal,
        evidence_url: evidenceUrlVal
      }
    });

    return NextResponse.json({ success: true, message: 'Report submitted successfully. We will review it shortly.' });
  } catch (error: any) {
    console.error('Report submission error:', error.message);
    return NextResponse.json({ error: 'Server error submitting report' }, { status: 500 });
  }
}
