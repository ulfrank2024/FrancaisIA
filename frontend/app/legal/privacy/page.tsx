import LegalLayout from '../../../components/LegalLayout';

export const metadata = { title: 'Politique de confidentialité — RéussirTCF' };

const SUPPORT = 'support@reussir-tcf.ca';

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Politique de confidentialité"
      subtitle="Quelles données nous collectons, pourquoi, avec qui nous les partageons et comment nous les protégeons"
      icon="🔒"
      lastUpdated="19 décembre 2026"
    >
      <div className="space-y-10 text-slate-700 text-sm leading-relaxed">

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
          <p className="text-slate-700 font-medium">
            Cette politique s&apos;applique au site reussir-tcf.ca et à la plateforme RéussirTCF. Elle est rédigée conformément à la
            Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE) et à la Loi sur la
            protection des renseignements personnels dans le secteur privé du Québec (Loi 25).
          </p>
        </div>

        <Section title="1. Responsable de la protection des renseignements personnels">
          <p>
            Le responsable de la protection des renseignements personnels de RéussirTCF est le fondateur et exploitant du service.
            Pour toute question ou demande : <Mail /> (objet : « Confidentialité »).
          </p>
        </Section>

        <Section title="2. Données que nous collectons">
          <SubSection title="2.1 Compte">
            <ul className="list-disc pl-5 space-y-1">
              <li>Adresse e-mail, nom, et photo de profil si vous vous connectez avec Google ou un autre fournisseur</li>
              <li>Identifiant technique de compte</li>
              <li>Réponses du questionnaire d&apos;accueil (objectif, date d&apos;examen prévue)</li>
            </ul>
          </SubSection>
          <SubSection title="2.2 Utilisation de la plateforme">
            <ul className="list-disc pl-5 space-y-1">
              <li>Réponses aux exercices, scores, historique et durée des sessions</li>
              <li>Textes que vous rédigez et transcriptions de vos réponses orales soumis pour correction</li>
              <li>Messages échangés avec la tutrice IA, avis et réponses aux sondages</li>
            </ul>
          </SubSection>
          <SubSection title="2.3 Paiement">
            <p>Les paiements sont traités par <strong>Stripe</strong>. Nous ne voyons et ne conservons <strong>jamais</strong> votre numéro de carte. Nous conservons uniquement : l&apos;offre achetée, les dates d&apos;abonnement, le montant, et l&apos;identifiant client Stripe.</p>
          </SubSection>
          <SubSection title="2.4 Données techniques">
            <ul className="list-disc pl-5 space-y-1">
              <li>Pages visitées et événements d&apos;utilisation (statistiques internes)</li>
              <li>Adresse IP, type de navigateur et d&apos;appareil, enregistrés dans les journaux techniques de nos hébergeurs</li>
              <li>Code de parrainage si vous arrivez par le lien d&apos;un ambassadeur</li>
            </ul>
          </SubSection>
        </Section>

        <Section title="3. Pourquoi nous les utilisons">
          <ul className="list-disc pl-5 space-y-1">
            <li>Créer et sécuriser votre compte, fournir le service et les corrections</li>
            <li>Activer votre offre, gérer les paiements, renouvellements et annulations</li>
            <li>Afficher votre progression et personnaliser vos exercices</li>
            <li>Vous envoyer les e-mails liés à votre compte (confirmation, reçu, rappel d&apos;expiration)</li>
            <li>Vous envoyer notre infolettre, uniquement si vous vous y êtes inscrit (désabonnement possible à tout moment)</li>
            <li>Calculer les commissions du programme ambassadeur</li>
            <li>Améliorer la plateforme, prévenir la fraude, le partage de compte et les abus</li>
            <li>Respecter nos obligations légales et fiscales</li>
          </ul>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <p className="text-emerald-800 font-semibold">✅ Nous ne vendons pas vos renseignements personnels et nous n&apos;affichons pas de publicité ciblée.</p>
          </div>
        </Section>

        <Section title="4. Prestataires et lieux de stockage">
          <p>Nous faisons appel aux prestataires suivants, qui traitent les données pour notre compte et uniquement pour ces finalités :</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  <th className="text-left p-3 font-bold text-slate-700">Prestataire</th>
                  <th className="text-left p-3 font-bold text-slate-700">Rôle</th>
                  <th className="text-left p-3 font-bold text-slate-700">Localisation</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { who: 'Clerk', role: 'Inscription, connexion et gestion des comptes', where: 'États-Unis' },
                  { who: 'Stripe', role: 'Paiements et facturation', where: 'États-Unis / Canada' },
                  { who: 'Vercel', role: 'Hébergement du site et des services', where: 'États-Unis' },
                  { who: 'Neon (sur AWS)', role: 'Base de données (progression, abonnements)', where: 'États-Unis' },
                  { who: 'Groq', role: 'Intelligence artificielle : correction des textes et réponses de la tutrice', where: 'États-Unis' },
                  { who: 'Brevo', role: 'Envoi des e-mails transactionnels et de l’infolettre', where: 'France (Union européenne)' },
                ].map((r, i) => (
                  <tr key={r.who} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="p-3 font-medium text-slate-800">{r.who}</td>
                    <td className="p-3 text-slate-600">{r.role}</td>
                    <td className="p-3 text-slate-500">{r.where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Vos renseignements peuvent donc être stockés ou traités <strong>à l&apos;extérieur du Québec et du Canada</strong>, où
            ils peuvent être soumis aux lois locales. Nous choisissons des prestataires reconnus qui appliquent des mesures de
            sécurité adaptées. Nous ne communiquons des renseignements à une autorité que lorsque la loi l&apos;exige.
          </p>
        </Section>

        <Section title="5. Cookies et stockage local">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  <th className="text-left p-3 font-bold text-slate-700">Élément</th>
                  <th className="text-left p-3 font-bold text-slate-700">Finalité</th>
                  <th className="text-left p-3 font-bold text-slate-700">Durée</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { type: 'Session de connexion (Clerk)', purpose: 'Vous garder connecté de façon sécurisée', duration: 'Session / selon Clerk' },
                  { type: 'Code de parrainage', purpose: 'Attribuer votre inscription à un ambassadeur', duration: '30 jours' },
                  { type: 'Stockage local du navigateur', purpose: 'Offre choisie avant inscription, affichage unique du sondage', duration: 'Jusqu’à effacement' },
                ].map((row, i) => (
                  <tr key={row.type} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="p-3 font-medium text-slate-800">{row.type}</td>
                    <td className="p-3 text-slate-600">{row.purpose}</td>
                    <td className="p-3 text-slate-500">{row.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Nous n&apos;utilisons pas de cookies publicitaires ni de traceurs de réseaux sociaux.</p>
        </Section>

        <Section title="6. Durée de conservation">
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Compte et progression</strong> : tant que votre compte existe ; supprimés dans les 30 jours suivant une demande de suppression</li>
            <li><strong>Données de paiement et de facturation</strong> : 7 ans (obligations fiscales canadiennes)</li>
            <li><strong>Journaux techniques</strong> : selon les durées de nos hébergeurs, en général quelques semaines</li>
          </ul>
        </Section>

        <Section title="7. Sécurité">
          <ul className="list-disc pl-5 space-y-1">
            <li>Communications chiffrées (HTTPS)</li>
            <li>Mots de passe et authentification gérés par Clerk : nous ne stockons aucun mot de passe</li>
            <li>Accès aux bases de données et aux outils d&apos;administration limité au responsable du service</li>
            <li>Services internes protégés par une clé secrète et limitation du nombre de requêtes</li>
          </ul>
          <p>Aucun système n&apos;est infaillible. En cas d&apos;incident de confidentialité présentant un risque de préjudice sérieux, nous vous en informerons, ainsi que les autorités compétentes, comme l&apos;exige la loi.</p>
        </Section>

        <Section title="8. Vos droits">
          <p>Vous pouvez à tout moment demander :</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>l&apos;accès</strong> à vos renseignements personnels et une copie dans un format courant ;</li>
            <li><strong>la rectification</strong> de renseignements inexacts ;</li>
            <li><strong>la suppression</strong> de votre compte et de vos données (sous réserve des obligations légales de conservation) ;</li>
            <li><strong>le retrait de votre consentement</strong>, par exemple à l&apos;infolettre.</li>
          </ul>
          <p>
            Écrivez à <Mail /> depuis l&apos;adresse de votre compte. Nous répondons dans un délai de <strong>30 jours</strong>.
            Si vous n&apos;êtes pas satisfait de notre réponse, vous pouvez vous adresser à la Commission d&apos;accès à
            l&apos;information du Québec ou au Commissariat à la protection de la vie privée du Canada.
          </p>
        </Section>

        <Section title="9. Âge minimum">
          <p>Le service est destiné aux personnes de 16 ans et plus. Nous ne collectons pas sciemment de renseignements sur des enfants de moins de 16 ans.</p>
        </Section>

        <Section title="10. Modifications">
          <p>Nous pouvons mettre à jour cette politique. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour. En cas de changement important, nous vous en informerons par e-mail ou sur le site.</p>
        </Section>

        <div className="bg-slate-900 text-white rounded-2xl p-6 text-center">
          <p className="font-bold mb-2">Questions sur vos renseignements personnels ?</p>
          <a href={`mailto:${SUPPORT}`} className="text-red-400 hover:text-red-300 transition-colors font-semibold">{SUPPORT}</a>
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

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <h3 className="text-sm font-bold text-slate-800 mb-2">{title}</h3>
      {children}
    </div>
  );
}
