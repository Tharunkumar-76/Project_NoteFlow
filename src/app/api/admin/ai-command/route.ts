import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import { HfInference } from '@huggingface/inference';
import { logAdminAction } from '../audit/route';
import { getPlatformSettings } from '@/lib/settings';
import { getClientIp, rateLimitByTier, createRateLimitResponse } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validationError } from '@/lib/validators';

const hf = new HfInference(process.env.HF_API_TOKEN);
const CHAT_MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    // Rate limit: 15 AI requests per minute per admin
    const ip = getClientIp(req);
    const limiter = await rateLimitByTier('admin-ai', String(admin.id), 'ADMIN_AI');
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/admin/ai-command');
      return createRateLimitResponse(limiter.retryAfterMs, 'Too many AI commands. Please wait before trying again.');
    }
    
    const flags = await getPlatformSettings();
    if (!flags.ai_features) {
      return NextResponse.json({ error: 'Global AI features are disabled by administrator setting.' }, { status: 403 });
    }

    const body = await req.json();

    // Validate and sanitize command (max 500 chars)
    const commandV = validateString(body.command, 'Command', { minLength: 1, maxLength: 500 });
    if (!commandV.valid) return validationError(commandV.error!);
    const command = commandV.value;

    const systemPrompt = `You are the Admin AI assistant for NoteFlow. Your job is to parse a natural language command from the admin into a structured JSON object representing the action to take. 
Return ONLY raw JSON. Do not include markdown formatting like \`\`\`json. DO NOT add any other text or explanation.

Here are the available action types and their expected JSON formats:

1. NAVIGATE: Navigating to different admin pages.
   JSON: { "action": "NAVIGATE", "path": "<url_path>" }
   Valid paths: '/admin-dashboard', '/users', '/subjects', '/content', '/reports', '/broadcast', '/activity', '/audit', '/admin-dashboard/settings'.
   Example command: "take me to users", "show activity log", "audit trail please"

2. TOGGLE_SETTING: Turning platform flags on or off.
   JSON: { "action": "TOGGLE_SETTING", "key": "<setting_key>", "value": <boolean> }
   Valid keys: 'maintenance_mode', 'phase2_features', 'ai_features', 'enable_notes', 'enable_doubts', 'enable_events', 'enable_hub', 'enable_leaderboard', 'enable_timer', 'enable_quick_notes', 'enable_groups', 'enable_bookmarks', 'enable_revision', 'enable_planner'.
   Example command: "enable maintenance mode", "turn off phase 2", "activate notes module"

3. BROADCAST: Sending a global broadcast message to all users.
   JSON: { "action": "BROADCAST", "title": "<extracted_short_title>", "message": "<extracted_message>" }
   Example command: "send a broadcast that the server will restart in 10 minutes", "tell everyone happy holidays"

If the command does not match any of these intents, return: { "action": "UNKNOWN", "message": "I didn't understand that command." }`;

    let responseStr = '';
    const stream = hf.chatCompletionStream({
      model: CHAT_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Admin command: ${command}` }
      ],
      max_tokens: 500,
      temperature: 0.1,
    });

    for await (const chunk of stream) {
      if (chunk.choices[0]?.delta?.content) {
        responseStr += chunk.choices[0].delta.content;
      }
    }

    const cleanedJsonStr = responseStr.replace(/```json\\n?/g, '').replace(/```\\n?/g, '').trim();

    let parsedAction;
    try {
      parsedAction = JSON.parse(cleanedJsonStr);
    } catch {
      console.error("Failed to parse AI JSON response:", responseStr);
      return NextResponse.json({ error: 'Failed to interpret command reliably.' }, { status: 500 });
    }

    await logAdminAction(admin.id, 'USE_AI_COMMAND', `Executed: "${command}" -> Resolved: ${parsedAction.action}`);

    return NextResponse.json({ success: true, parsedAction });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('AI Command Error:', error);
    return NextResponse.json({ error: 'Server error processing AI command' }, { status: 500 });
  }
}
