import { NextResponse } from 'next/server';

interface UpdateItem {
  title: string;
  url: string;
  category: 'news' | 'announcement' | 'event';
}

// Revalidate every hour — keeps data fresh daily without hammering the site
export const revalidate = 3600;

export async function GET() {
  try {
    const res = await fetch('https://www.veltech.edu.in/', {
      next: { revalidate: 3600 },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch Vel Tech website: ${res.status}`);
    }

    const html = await res.text();

    const news = extractNews(html);
    const announcements = extractAnnouncements(html);
    const events = extractEvents(html);

    return NextResponse.json(
      {
        news,
        announcements,
        events,
        lastUpdated: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
        },
      }
    );
  } catch (error) {
    console.error('College updates scrape error:', error);
    return NextResponse.json(
      {
        news: [],
        announcements: [],
        events: [],
        lastUpdated: new Date().toISOString(),
        error: 'Failed to fetch updates',
      },
      { status: 500 }
    );
  }
}

/**
 * Extract news items from the "Vel Tech News" section.
 * The news section contains h3 tags with anchor links.
 */
function extractNews(html: string): UpdateItem[] {
  const items: UpdateItem[] = [];

  // Look for the "Vel Tech News" section — news items are in <h3><a href="...">Title</a></h3> pattern
  // within the elementor section that contains "Vel Tech News"
  const newsSection = html.match(
    /Vel\s*Tech\s*News[\s\S]*?(?=Online\s*Applications?\s*open|class="elementor-element.*?announcements|$)/i
  );

  if (newsSection) {
    const linkRegex = /<h3[^>]*>\s*<a[^>]*href="(https:\/\/www\.veltech\.edu\.in\/[^"]+)"[^>]*>([^<]+)<\/a>\s*<\/h3>/gi;
    let match;
    while ((match = linkRegex.exec(newsSection[0])) !== null) {
      const url = match[1].trim();
      const title = decodeHTMLEntities(match[2].trim());
      // Deduplicate — website often repeats the same link
      if (title && url && !items.some((i) => i.url === url)) {
        items.push({ title, url, category: 'news' });
      }
    }
  }

  // Fallback: broader pattern for news links
  if (items.length === 0) {
    const broadRegex = /<a[^>]*href="(https:\/\/www\.veltech\.edu\.in\/(?!events\/|category\/|wp-content\/)[^"#]+\/?)"[^>]*>\s*([^<]{20,})\s*<\/a>/gi;
    let match;
    const seen = new Set<string>();
    while ((match = broadRegex.exec(html)) !== null && items.length < 6) {
      const url = match[1].trim();
      const title = decodeHTMLEntities(match[2].trim());
      if (
        title &&
        url &&
        !seen.has(url) &&
        !title.includes('Read More') &&
        !title.includes('Apply Now') &&
        !title.includes('READ MORE') &&
        title.length > 15
      ) {
        seen.add(url);
        items.push({ title, url, category: 'news' });
      }
    }
  }

  return items.slice(0, 6);
}

/**
 * Extract announcements from the "Announcements" / "Circular" sections.
 */
function extractAnnouncements(html: string): UpdateItem[] {
  const items: UpdateItem[] = [];

  // Find the announcements section
  const announcementSection = html.match(
    />\s*Announcements\s*<[\s\S]*?(?=>\s*Circular\s*<|Chancellor\s*Message|class="elementor-element.*?chancellor|$)/i
  );

  if (announcementSection) {
    const linkRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*([^<]+)\s*<\/a>/gi;
    let match;
    const seen = new Set<string>();
    while ((match = linkRegex.exec(announcementSection[0])) !== null) {
      const url = match[1].trim();
      const title = decodeHTMLEntities(match[2].trim());
      if (title && url && !seen.has(url) && title.length > 5) {
        seen.add(url);
        items.push({ title, url, category: 'announcement' });
      }
    }
  }

  // Also grab circulars
  const circularSection = html.match(
    />\s*Circular\s*<[\s\S]*?(?=Chancellor\s*Message|Vice\s*Chancellor|class="elementor-element.*?chancellor|$)/i
  );

  if (circularSection) {
    const linkRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*([^<]+)\s*<\/a>/gi;
    let match;
    const seen = new Set<string>(items.map((i) => i.url));
    while ((match = linkRegex.exec(circularSection[0])) !== null) {
      const url = match[1].trim();
      const title = decodeHTMLEntities(match[2].trim());
      if (title && url && !seen.has(url) && title.length > 5) {
        seen.add(url);
        items.push({ title: `📋 ${title}`, url, category: 'announcement' });
      }
    }
  }

  return items.slice(0, 10);
}

/**
 * Extract events from the "Whats happening on campus" section.
 */
function extractEvents(html: string): UpdateItem[] {
  const items: UpdateItem[] = [];

  const eventsSection = html.match(
    /Whats?\s*happening\s*on\s*campus[\s\S]*?(?=>\s*Academics\s*<|class="elementor-element.*?academics|$)/i
  );

  if (eventsSection) {
    const linkRegex = /<a[^>]*href="(https:\/\/www\.veltech\.edu\.in\/events\/[^"]+)"[^>]*>\s*([^<]+)\s*<\/a>/gi;
    let match;
    const seen = new Set<string>();
    while ((match = linkRegex.exec(eventsSection[0])) !== null) {
      const url = match[1].trim();
      const title = decodeHTMLEntities(match[2].trim());
      if (
        title &&
        url &&
        !seen.has(url) &&
        !title.includes('Read More') &&
        !title.includes('View More') &&
        !title.includes('Old Events') &&
        title.length > 5
      ) {
        seen.add(url);
        items.push({ title, url, category: 'event' });
      }
    }
  }

  // Fallback: grab event links from the whole page
  if (items.length === 0) {
    const eventRegex = /<a[^>]*href="(https:\/\/www\.veltech\.edu\.in\/events\/[^"]+)"[^>]*>\s*([^<]{10,})\s*<\/a>/gi;
    let match;
    const seen = new Set<string>();
    while ((match = eventRegex.exec(html)) !== null && items.length < 8) {
      const url = match[1].trim();
      const title = decodeHTMLEntities(match[2].trim());
      if (
        title &&
        url &&
        !seen.has(url) &&
        !title.includes('Read More') &&
        !title.includes('View More') &&
        !title.includes('Old Events')
      ) {
        seen.add(url);
        items.push({ title, url, category: 'event' });
      }
    }
  }

  return items.slice(0, 8);
}

function decodeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8211;/g, '–')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8230;/g, '…')
    .replace(/&#x2019;/g, "'")
    .replace(/&#8364;/g, '€')
    .replace(/&#8377;/g, '₹')
    .replace(/&#038;/g, '&')
    .replace(/&#0?38;/g, '&')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}
