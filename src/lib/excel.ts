import * as fs from 'fs';
import * as xlsx from 'xlsx';
import path from 'path';

let cachedData: any[] | null = null;
let lastLoadTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export function getSectionForUser(studentId: string): string | null {
  try {
    const filePath = path.join(process.cwd(), 'FME Registrations WS2526.xlsx');
    
    // Check if cache is valid
    const now = Date.now();
    if (!cachedData || (now - lastLoadTime > CACHE_DURATION)) {
      const buffer = fs.readFileSync(filePath);
      const wb = xlsx.read(buffer);
      cachedData = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      lastLoadTime = now;
      console.log(`[excel] Cache refreshed at ${new Date(now).toISOString()}`);
    }
    
    const key = studentId.trim().toLowerCase();

    for (const row of cachedData as any[]) {
      if (row.StudentID && String(row.StudentID).trim().toLowerCase() === key) {
        return String(row.Slot).trim();
      }
    }

    return null;
  } catch (error) {
    console.error('[excel] Failed to read FME Registrations WS2526.xlsx:', error);
    return null;
  }
}

