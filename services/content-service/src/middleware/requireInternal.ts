import { Request, Response, NextFunction } from 'express';
import { timingSafeEqual } from 'crypto';

// Le service n'accepte que les appels portant la clé interne partagée
// (ajoutée par l'api-gateway et par les routes serveur du frontend).
// Sans elle, n'importe qui pourrait appeler le service en direct et
// forger les en-têtes x-user-id / x-user-plan.
export function requireInternal(req: Request, res: Response, next: NextFunction): void {
  if (req.path === '/health') { next(); return; }

  const secret = process.env.INTERNAL_SECRET?.trim();
  const given  = req.headers['x-internal-key'];
  if (!secret || typeof given !== 'string' || !safeEqual(given.trim(), secret)) {
    res.status(403).json({ error: 'Accès interdit.' });
    return;
  }
  next();
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
