// Cloudflare Worker: endpoint seguro de autenticação para uploads ImageKit.
// Configure as variáveis/segredos no painel Cloudflare:
// IMAGEKIT_PRIVATE_KEY (Secret), FIREBASE_WEB_API_KEY (Variable),
// ADMIN_UID (Variable), ALLOWED_ORIGIN (Variable).
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || origin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Vary": "Origin"
    };
    if (request.method === "OPTIONS") return new Response(null, {headers});
    if (request.method !== "GET") return new Response("Method not allowed", {status:405, headers});
    if (!env.IMAGEKIT_PRIVATE_KEY || !env.FIREBASE_WEB_API_KEY || !env.ADMIN_UID) {
      return Response.json({error:"Worker secrets/configuration missing"}, {status:500, headers});
    }
    const authHeader = request.headers.get("Authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) return Response.json({error:"Missing Firebase ID token"}, {status:401, headers});

    // Valida o ID token e identifica o usuário pelo endpoint oficial do Firebase.
    const check = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({idToken})
    });
    if (!check.ok) return Response.json({error:"Invalid Firebase session"}, {status:401, headers});
    const identity = await check.json();
    const user = identity.users && identity.users[0];
    if (!user || user.localId !== env.ADMIN_UID) {
      return Response.json({error:"Not authorized"}, {status:403, headers});
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now()/1000) + 10*60;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(env.IMAGEKIT_PRIVATE_KEY),
      {name:"HMAC", hash:"SHA-1"}, false, ["sign"]);
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(token + expire));
    const signature = [...new Uint8Array(signatureBuffer)].map(b=>b.toString(16).padStart(2,"0")).join("");
    return Response.json({token, expire, signature}, {headers});
  }
};
