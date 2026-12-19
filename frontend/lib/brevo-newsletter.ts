// Liste Brevo « Newsletter RéussirTCF » : retrouvée par son nom, créée au besoin.
// BREVO_NEWSLETTER_LIST_ID (facultatif) permet d'imposer une liste précise.
const LIST_NAME = 'Newsletter RéussirTCF';
let cachedListId: number | null = null;

export function brevoKey(): string {
  return (process.env.BREVO_API_KEY ?? '').trim();
}

async function brevo(path: string, init?: RequestInit) {
  const res = await fetch(`https://api.brevo.com/v3${path}`, {
    ...init,
    headers: { 'api-key': brevoKey(), 'Content-Type': 'application/json', accept: 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`Brevo ${path} ${res.status}: ${data.message ?? text}`);
  return data;
}

export async function getNewsletterListId(): Promise<number> {
  const forced = Number(process.env.BREVO_NEWSLETTER_LIST_ID?.trim());
  if (Number.isFinite(forced) && forced > 0) return forced;
  if (cachedListId) return cachedListId;

  const lists = await brevo('/contacts/lists?limit=50&offset=0');
  const found = (lists.lists ?? []).find((l: { name: string; id: number }) => l.name === LIST_NAME);
  if (found) return (cachedListId = found.id);

  const folders = await brevo('/contacts/folders?limit=10&offset=0');
  const folderId = folders.folders?.[0]?.id ?? (await brevo('/contacts/folders', { method: 'POST', body: JSON.stringify({ name: 'RéussirTCF' }) })).id;
  const created = await brevo('/contacts/lists', { method: 'POST', body: JSON.stringify({ name: LIST_NAME, folderId }) });
  return (cachedListId = created.id);
}

export interface NewsletterSubscriber { email: string; subscribedAt: string; blacklisted: boolean }

export async function listNewsletterSubscribers(): Promise<{ total: number; subscribers: NewsletterSubscriber[] }> {
  const id = await getNewsletterListId();
  const data = await brevo(`/contacts/lists/${id}/contacts?limit=500&offset=0&sort=desc`);
  const subscribers = (data.contacts ?? []).map((c: { email: string; createdAt: string; listUnsubscribed?: number[]; emailBlacklisted?: boolean }) => ({
    email: c.email,
    subscribedAt: c.createdAt,
    blacklisted: Boolean(c.emailBlacklisted || c.listUnsubscribed?.includes(id)),
  }));
  return { total: data.count ?? subscribers.length, subscribers };
}

export async function addToNewsletter(email: string): Promise<void> {
  const listId = await getNewsletterListId();
  try {
    await brevo('/contacts', { method: 'POST', body: JSON.stringify({ email, updateEnabled: true, listIds: [listId] }) });
  } catch (err) {
    // Contact déjà existant : on l'ajoute simplement à la liste
    if (String(err).includes('duplicate')) {
      await brevo(`/contacts/lists/${listId}/contacts/add`, { method: 'POST', body: JSON.stringify({ emails: [email] }) });
      return;
    }
    throw err;
  }
}
