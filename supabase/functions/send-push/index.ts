import { timingSafeEqual } from 'node:crypto'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const encoder = new TextEncoder();
const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' };

function sameCredential(presented: string, expected: string): boolean {
    const a = encoder.encode(presented);
    const b = encoder.encode(expected);
    return a.byteLength === b.byteLength && timingSafeEqual(a, b);
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
            status: 405, headers: { ...jsonHeaders, Allow: 'POST, OPTIONS' },
        });
    }

    // Only trusted backend callers using the existing service credential may send.
    // Fail closed before reading any payload or making provider requests.
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!serviceKey) {
        return new Response(JSON.stringify({ error: 'Server configuration error' }), {
            status: 503, headers: jsonHeaders,
        });
    }
    const authorization = req.headers.get('Authorization') ?? '';
    if (!sameCredential(authorization, `Bearer ${serviceKey}`)) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401, headers: jsonHeaders,
        });
    }

    try {
        const { deal_id, title, message, image_url, send_after } = await req.json();

        if (!title || !message) {
            return new Response(JSON.stringify({ error: 'Missing title or message' }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const ONESIGNAL_APP_ID = Deno.env.get('ONESIGNAL_APP_ID');
        const ONESIGNAL_REST_API_KEY = Deno.env.get('ONESIGNAL_REST_API_KEY');

        if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
            console.error('OneSignal credentials missing');
            return new Response(JSON.stringify({ error: 'Server configuration error' }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        console.log(`Sending push for deal: ${deal_id} - "${title}"${send_after ? ` (Scheduled: ${send_after})` : ''}`);

        const response = await fetch('https://onesignal.com/api/v1/notifications', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`
            },
            body: JSON.stringify({
                app_id: ONESIGNAL_APP_ID,
                included_segments: ['All'], // Send to all subscribed users
                headings: { en: title },
                contents: { en: message },
                data: { dealId: deal_id }, // Deep linking data
                big_picture: image_url, // For expanded notification view
                android_accent_color: 'A435F0', // Match brand color
                small_icon: 'ic_stat_onesignal_default',
                send_after: send_after || undefined // Optional scheduling
            })
        });

        const result = await response.json();

        if (!response.ok) {
            console.error('OneSignal API Error:', result);
            throw new Error(result.errors?.[0] || 'Failed to send notification');
        }

        return new Response(JSON.stringify({ success: true, result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })

    } catch (error) {
        console.error('send-push error:', error);
        return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Notification failed' }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
    }
})
