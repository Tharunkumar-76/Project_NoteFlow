import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// Generate a stable, vibrant color from a string
function hashColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash % 360);
  return `hsl(${hue}, 65%, 55%)`;
}

function hslToHex(hsl: string): string {
  const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (!match) return '#6366f1';
  const h = parseInt(match[1]) / 360;
  const s = parseInt(match[2]) / 100;
  const l = parseInt(match[3]) / 100;

  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };

  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  const toHex = (x: number) => {
    const hex = Math.round(x * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export async function GET(req: NextRequest) {
  try {
    // Fetch all subjects with aggregated stats
    const nodesSql = `
      SELECT 
        s.id, s.name, s.course_code, s.department,
        u.name AS faculty_name,
        (SELECT COUNT(*) FROM notes n WHERE n.subject_id = s.id) AS note_count,
        (SELECT COUNT(*) FROM enrollments e WHERE e.subject_id = s.id) AS student_count
      FROM subjects s
      LEFT JOIN users u ON s.faculty_id = u.id
      ORDER BY s.name ASC
    `;
    const nodes = await query<any[]>(nodesSql);

    // Fetch all connections
    const edgesSql = `
      SELECT subject_a_id AS source, subject_b_id AS target, connection_type, description 
      FROM subject_connections
    `;
    const edges = await query<any[]>(edgesSql);

    return NextResponse.json({ 
      nodes: nodes.map(n => ({ 
        id: n.id.toString(), 
        title: n.name, 
        code: n.course_code, 
        color: hslToHex(hashColor(n.course_code + n.name)),
        department: n.department || '',
        faculty: n.faculty_name || '',
        noteCount: Number(n.note_count) || 0,
        studentCount: Number(n.student_count) || 0,
      })),
      links: edges.map(e => ({ 
        source: e.source.toString(), 
        target: e.target.toString(), 
        type: e.connection_type,
        description: e.description || '',
      }))
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
