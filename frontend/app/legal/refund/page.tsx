import LegalLayout from '../../../components/LegalLayout';

export const metadata = { title: 'Politique de remboursement et d’annulation — RéussirTCF' };

const SUPPORT = 'support@reussir-tcf.ca';

export default function RefundPage() {
  return (
    <LegalLayout
      title="Remboursement et annulation"
      subtitle="Toutes les ventes sont finales — voici comment annuler un abonnement"
      icon="💳"
      lastUpdated="19 décembre 2026"
    >
      <div className="space-y-10 text-slate-700 text-sm leading-relaxed">

        <div className="bg-slate-900 rounded-3xl p-8 text-white text-center">
          <div className="text-4xl mb-3">🧾</div>
          <h2 className="text-2xl font-black mb-2">Toutes les ventes sont finales</h2>
          <p className="text-slate-300 max-w-lg mx-auto">
            RéussirTCF est un contenu numérique accessible immédiatement après le paiement. Nous n&apos;accordons
            <strong className="text-white"> aucun remboursement</strong>, total ou partiel. Avant d&apos;acheter, vous pouvez tester
            gratuitement la plateforme avec le plan Gratuit.
          </p>
        </div>

        <Section title="1. Champ d'application">
          <p>Cette politique s&apos;applique à toutes les offres payantes : Découverte (paiement unique, 7 jours), Mensuel et Pack 3 mois (abonnements), ainsi qu&apos;à tout ancien plan encore actif. Elle complète nos <a href="/legal/terms" className="text-red-600 underline">conditions d&apos;utilisation</a>.</p>
        </Section>

        <Section title="2. Aucun remboursement">
          <p>Aucun remboursement n&apos;est accordé, notamment dans les cas suivants :</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>période entamée, partiellement utilisée ou non utilisée ;</li>
            <li>abonnement renouvelé automatiquement faute d&apos;annulation dans les délais ;</li>
            <li>changement d&apos;avis, manque de temps ou absence d&apos;utilisation ;</li>
            <li>résultat insatisfaisant au TCF Canada ou refus d&apos;une démarche d&apos;immigration ;</li>
            <li>désaccord avec une correction ou une note générée par l&apos;intelligence artificielle ;</li>
            <li>incompatibilité de votre appareil, de votre navigateur ou de votre connexion internet ;</li>
            <li>suspension ou suppression du compte pour non-respect des conditions d&apos;utilisation.</li>
          </ul>
        </Section>

        <Section title="3. Seule exception : erreur de facturation">
          <p>
            Si vous avez été facturé par erreur de notre part (par exemple <strong>deux fois pour la même période</strong>, ou un
            montant différent du prix affiché), écrivez-nous à <Mail /> dans les <strong>30 jours</strong> suivant le prélèvement,
            avec la date et le montant. Après vérification, le montant prélevé en trop est remboursé sur le moyen de paiement
            d&apos;origine (délai bancaire de 5 à 10 jours ouvrables).
          </p>
        </Section>

        <Section title="4. Annuler un abonnement">
          <div className="space-y-3">
            {[
              { step: '1', text: `Écrivez à ${SUPPORT} depuis l’adresse e-mail de votre compte, avec l’objet « Annulation ».` },
              { step: '2', text: 'Faites-le au moins 48 heures avant la date de renouvellement indiquée dans vos réglages ou sur votre dernier reçu.' },
              { step: '3', text: 'Nous confirmons l’annulation par e-mail. Aucun nouveau prélèvement n’aura lieu.' },
              { step: '4', text: 'Votre accès reste actif jusqu’à la fin de la période déjà payée, puis votre compte repasse au plan Gratuit.' },
            ].map(item => (
              <div key={item.step} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">{item.step}</div>
                <p className="text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="text-slate-500">L&apos;offre Découverte est un paiement unique : elle ne se renouvelle pas et n&apos;a pas besoin d&apos;être annulée.</p>
        </Section>

        <Section title="5. Contestation de paiement">
          <p>
            Contactez-nous avant toute contestation auprès de votre banque. Une contestation injustifiée entraîne la suspension
            immédiate du compte ; nous transmettrons à la banque les preuves d&apos;achat et d&apos;utilisation du service.
          </p>
        </Section>

        <Section title="6. Vos droits légaux">
          <p className="text-slate-500">Cette politique ne limite pas les droits que la loi vous accorde et auxquels il est impossible de renoncer, notamment ceux prévus par la Loi sur la protection du consommateur du Québec.</p>
        </Section>

        <div className="bg-slate-900 text-white rounded-2xl p-6 text-center">
          <p className="font-bold mb-1">Annulation ou erreur de facturation</p>
          <a href={`mailto:${SUPPORT}`} className="text-red-400 hover:text-red-300 transition-colors font-bold text-lg">{SUPPORT}</a>
        </div>

      </div>
    </LegalLayout>
  );
}

function Mail() {
  return <a href={`mailto:${SUPPORT}`} className="text-red-600 hover:underline font-medium">{SUPPORT}</a>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-black text-slate-900 mb-4 pb-2 border-b border-slate-100">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
