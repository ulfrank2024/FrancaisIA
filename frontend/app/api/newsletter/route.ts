import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendBrevo } from '../../../lib/email';
import { addToNewsletter, brevoKey } from '../../../lib/brevo-newsletter';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// Enregistre l'abonné dans la liste Brevo « Newsletter RéussirTCF »
async function saveContact(email: string): Promise<boolean> {
  if (!brevoKey()) { console.error('[Newsletter] BREVO_API_KEY manquant'); return false; }
  try { await addToNewsletter(email); return true; }
  catch (err) { console.error('[Newsletter] Erreur contact Brevo:', err); return false; }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Email invalide' }, { status: 422 });
  }
  const { email } = parsed.data;

  const saved = await saveContact(email).catch(err => { console.error('[Newsletter] Brevo:', err); return false; });

  // Les envois sont attendus : sinon Vercel peut couper la fonction avant qu'ils partent
  const results = await Promise.allSettled([
    sendBrevo({
      to:      process.env.ADMIN_EMAIL?.trim() ?? '',
      subject: `[Newsletter] Nouvel abonné : ${email}`,
      html: `
        <h2 style="color:#111827;margin:0 0 20px">📧 Nouvel abonné newsletter</h2>
        <div style="background:#f9fafb;border-left:4px solid #dc2626;padding:16px 20px;border-radius:0 8px 8px 0">
          <p style="margin:0;font-size:18px;font-weight:700;color:#374151">${esc(email)}</p>
        </div>
        <p style="color:#6b7280;font-size:13px;margin-top:16px">${saved ? 'Ajouté à la liste Brevo « Newsletter RéussirTCF » (visible dans l’admin → Abonnements).' : '⚠️ Non enregistré dans Brevo : ajoute-le à la main.'}</p>
      `,
    }),
    sendBrevo({
      to:      email,
      subject: 'Bienvenue dans la newsletter RéussirTCF 🍁',
      html: `
        <h2 style="color:#111827;margin:0 0 8px">Merci pour ton inscription !</h2>
        <p style="color:#6b7280;margin:0 0 16px">Tu recevras nos conseils pour le TCF Canada, les nouvelles séries de questions et les dates importantes.</p>
        <p style="color:#6b7280;margin:0 0 24px">En attendant, entraîne-toi gratuitement sur chaque épreuve :</p>
        <a href="https://reussir-tcf.ca/register" style="display:inline-block;background:#dc2626;color:#fff;font-weight:700;padding:12px 24px;border-radius:10px;text-decoration:none">Commencer gratuitement →</a>
        <p style="color:#9ca3af;font-size:12px;margin-top:24px">Pour te désinscrire, réponds simplement à cet e-mail ou écris à support@reussir-tcf.ca.</p>
      `,
      replyTo: 'support@reussir-tcf.ca',
    }),
  ]);
  results.forEach(r => { if (r.status === 'rejected') console.error('[Newsletter] Envoi e-mail:', r.reason); });

  const adminOk = results[0].status === 'fulfilled';
  if (!saved && !adminOk) {
    return NextResponse.json({ error: 'Inscription impossible pour le moment, réessaie plus tard.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
