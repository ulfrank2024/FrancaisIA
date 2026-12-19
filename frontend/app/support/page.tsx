import { redirect } from 'next/navigation';

// URL d'assistance publique (Stripe, reçus) → page de contact
export default function SupportPage() {
  redirect('/legal/contact');
}
