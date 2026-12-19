import LegalLayout from '../../../components/LegalLayout';

export const metadata = { title: "Conditions d'utilisation — RéussirTCF" };

const SUPPORT = 'support@reussir-tcf.ca';

export default function TermsPage() {
  return (
    <LegalLayout
      title="Conditions d'utilisation"
      subtitle="Les règles qui encadrent l'utilisation de RéussirTCF et l'achat de nos offres"
      icon="📋"
      lastUpdated="19 décembre 2026"
    >
      <div className="space-y-10 text-slate-700 text-sm leading-relaxed">

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <p className="text-amber-800 font-medium">
            En créant un compte, en utilisant la plateforme ou en effectuant un paiement, vous acceptez les présentes conditions
            dans leur intégralité, ainsi que notre <a href="/legal/privacy" className="underline">politique de confidentialité</a> et
            notre <a href="/legal/refund" className="underline">politique de remboursement</a>. Si vous n&apos;êtes pas d&apos;accord,
            n&apos;utilisez pas le service.
          </p>
        </div>

        <Section title="1. Qui sommes-nous">
          <p>
            RéussirTCF (« RéussirTCF », « nous ») est un service en ligne de préparation au test TCF Canada, accessible à l&apos;adresse
            reussir-tcf.ca et exploité depuis le Canada. Pour toute question : <Mail />.
          </p>
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-slate-600 font-medium">
              ⚠️ RéussirTCF est un service <strong>indépendant</strong>. Il n&apos;est ni affilié, ni approuvé, ni mandaté par France
              Éducation International (organisme qui conçoit le TCF), par Immigration, Réfugiés et Citoyenneté Canada (IRCC), ni par
              aucun gouvernement ou centre d&apos;examen. Nos exercices sont des contenus d&apos;entraînement : ce ne sont pas des
              sujets officiels.
            </p>
          </div>
        </Section>

        <Section title="2. Le service">
          <p>
            RéussirTCF propose des exercices d&apos;entraînement aux quatre épreuves du TCF Canada (compréhension orale, compréhension
            écrite, expression écrite, expression orale), des corrections générées par intelligence artificielle, des simulations
            d&apos;examen et un suivi de progression.
          </p>
          <p>
            Le contenu, les fonctionnalités et le nombre d&apos;exercices peuvent évoluer, être ajoutés, modifiés ou retirés à tout
            moment, sans que cela ouvre droit à un remboursement ou à une indemnité.
          </p>
        </Section>

        <Section title="3. Aucune garantie de résultat">
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2">
            <p className="text-red-900">
              RéussirTCF est un <strong>outil d&apos;entraînement</strong>. Nous ne garantissons <strong>aucun résultat</strong> :
              ni score, ni niveau NCLC ou CECRL, ni réussite au TCF Canada, ni obtention d&apos;un visa, d&apos;un permis, de la
              résidence permanente ou de la citoyenneté.
            </p>
            <p className="text-red-900">
              Les scores, niveaux et estimations affichés sur la plateforme sont <strong>indicatifs</strong> et ne préjugent pas du
              résultat obtenu à l&apos;examen officiel. Vous restez seul responsable de votre préparation, de votre inscription à
              l&apos;examen et de vos démarches d&apos;immigration.
            </p>
          </div>
        </Section>

        <Section title="4. Corrections par intelligence artificielle">
          <p>
            Les corrections, notes, explications et conseils de « Sophie » sont produits automatiquement par un modèle
            d&apos;intelligence artificielle. Ils peuvent comporter des <strong>erreurs, imprécisions ou omissions</strong> et ne
            remplacent ni un examinateur officiel, ni un enseignant. Ils vous sont fournis à titre indicatif, sans garantie
            d&apos;exactitude.
          </p>
        </Section>

        <Section title="5. Votre compte">
          <ul className="list-disc pl-5 space-y-2">
            <li>Vous devez avoir <strong>au moins 16 ans</strong> pour créer un compte.</li>
            <li>Vous devez fournir des informations exactes et une adresse e-mail valide.</li>
            <li><strong>Un compte = une personne.</strong> Le partage, la revente, le prêt ou l&apos;utilisation simultanée d&apos;un compte par plusieurs personnes sont interdits.</li>
            <li>Vous êtes responsable de la confidentialité de vos identifiants et de toute activité réalisée depuis votre compte.</li>
          </ul>
        </Section>

        <Section title="6. Offres, prix et paiement">
          <SubSection title="6.1 Offres">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
              {[
                { plan: 'Découverte', price: '9,99 $ CA', detail: 'Paiement unique · 7 jours d’accès complet · sans renouvellement' },
                { plan: 'Mensuel', price: '19,99 $ CA / mois', detail: 'Abonnement renouvelé automatiquement chaque mois' },
                { plan: 'Pack 3 mois', price: '44,99 $ CA / 3 mois', detail: 'Abonnement renouvelé automatiquement tous les 3 mois' },
              ].map(p => (
                <div key={p.plan} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="font-black text-slate-900">{p.plan}</div>
                  <div className="text-red-600 font-bold">{p.price}</div>
                  <p className="mt-1 text-xs text-slate-500">{p.detail}</p>
                </div>
              ))}
            </div>
            <p className="mt-3">Le détail de chaque offre est présenté sur la <a href="/pricing" className="text-red-600 underline">page des tarifs</a>. Les prix sont en dollars canadiens. Les taxes éventuellement applicables s&apos;ajoutent au prix affiché.</p>
          </SubSection>
          <SubSection title="6.2 Paiement">
            <p>Les paiements sont traités par notre prestataire <strong>Stripe</strong>. Nous n&apos;avons jamais accès à vos numéros de carte. L&apos;accès est activé dès la confirmation du paiement.</p>
          </SubSection>
          <SubSection title="6.3 Renouvellement automatique et annulation">
            <p>
              Les offres Mensuel et Pack 3 mois sont <strong>renouvelées et prélevées automatiquement</strong> à la fin de chaque
              période, au tarif en vigueur, jusqu&apos;à annulation. Pour annuler, écrivez à <Mail /> depuis l&apos;adresse de votre
              compte <strong>au moins 48 heures avant</strong> la date de renouvellement. L&apos;annulation arrête les prélèvements
              futurs ; votre accès reste actif jusqu&apos;à la fin de la période déjà payée.
            </p>
          </SubSection>
          <SubSection title="6.4 Modification des prix">
            <p>Nous pouvons modifier nos prix à tout moment. Pour un abonnement en cours, le nouveau prix ne s&apos;applique qu&apos;à partir du renouvellement suivant, après vous en avoir informé par e-mail.</p>
          </SubSection>
          <SubSection title="6.5 Codes promotionnels">
            <p>Les codes promotionnels (par exemple LANCEMENT) sont limités à une utilisation par personne, n&apos;ont aucune valeur monétaire, ne sont pas cumulables et peuvent être modifiés ou retirés à tout moment.</p>
          </SubSection>
        </Section>

        <Section title="7. Aucun remboursement">
          <div className="bg-slate-900 text-white rounded-xl p-5 space-y-2">
            <p className="font-bold">Toutes les ventes sont finales.</p>
            <p className="text-slate-300">
              Le service est un contenu numérique fourni immédiatement après le paiement. Aucun remboursement, total ou partiel,
              n&apos;est accordé, notamment pour : une période entamée ou non utilisée, un abonnement renouvelé faute d&apos;annulation
              dans les délais, un changement d&apos;avis, l&apos;absence d&apos;utilisation, un résultat insatisfaisant à
              l&apos;examen, ou une suspension de compte pour non-respect des présentes conditions.
            </p>
          </div>
          <p>Seule exception : une <strong>erreur de facturation de notre part</strong> (par exemple un double prélèvement), qui sera corrigée. Voir la <a href="/legal/refund" className="text-red-600 underline">politique de remboursement</a>.</p>
        </Section>

        <Section title="8. Contestations de paiement (rétrofacturations)">
          <p>
            Avant de contester un paiement auprès de votre banque, contactez-nous à <Mail /> : la plupart des problèmes se règlent
            rapidement. Toute contestation injustifiée ou abusive entraîne la <strong>suspension immédiate du compte</strong>. Nous
            nous réservons le droit de fournir à la banque les preuves d&apos;achat et d&apos;utilisation du service et de réclamer
            les montants dus ainsi que les frais engagés.
          </p>
        </Section>

        <Section title="9. Propriété intellectuelle">
          <p>Les contenus de la plateforme (questions, textes, audios, corrections, design, logo, code) sont protégés par le droit d&apos;auteur et appartiennent à RéussirTCF ou à ses concédants. Votre achat vous donne un droit d&apos;accès personnel, non exclusif et non transférable, pour la durée payée.</p>
          <p>Il est <strong>interdit</strong> de :</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>copier, enregistrer, capturer, télécharger, reproduire, publier ou revendre tout ou partie des contenus ;</li>
            <li>extraire des données au moyen de robots ou de scripts (scraping) ;</li>
            <li>contourner les mesures de protection de la plateforme ou des examens ;</li>
            <li>utiliser les contenus pour créer un service concurrent ou entraîner un modèle d&apos;intelligence artificielle.</li>
          </ul>
        </Section>

        <Section title="10. Utilisation acceptable">
          <ul className="list-disc pl-5 space-y-1">
            <li>Utiliser le service à des fins personnelles et légales uniquement.</li>
            <li>Ne pas tenter de pirater, surcharger, tester les failles ou perturber la plateforme.</li>
            <li>Ne pas soumettre de contenu illégal, haineux, harcelant ou portant atteinte aux droits d&apos;autrui.</li>
            <li>Ne pas créer plusieurs comptes pour contourner les limites de l&apos;offre gratuite.</li>
          </ul>
        </Section>

        <Section title="11. Suspension et résiliation">
          <p>
            Nous pouvons suspendre ou supprimer un compte, <strong>sans préavis et sans remboursement</strong>, en cas de violation
            des présentes conditions, de fraude, de partage de compte, de contestation abusive de paiement ou d&apos;atteinte à la
            sécurité de la plateforme. Vous pouvez demander la suppression de votre compte à tout moment à <Mail />.
          </p>
        </Section>

        <Section title="12. Disponibilité du service">
          <p>
            Le service est fourni « <strong>tel quel</strong> » et « <strong>selon disponibilité</strong> ». Nous faisons de notre
            mieux pour qu&apos;il fonctionne correctement, mais nous ne garantissons pas qu&apos;il sera ininterrompu, exempt
            d&apos;erreurs ou compatible avec tous les appareils. Des interruptions peuvent survenir (maintenance, panne d&apos;un
            prestataire, problème de réseau, force majeure) sans ouvrir droit à indemnité.
          </p>
        </Section>

        <Section title="13. Limitation de responsabilité">
          <div className="bg-slate-50 rounded-xl p-4 space-y-2">
            <p>Dans toute la mesure permise par la loi :</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>RéussirTCF n&apos;est pas responsable des dommages indirects, accessoires ou consécutifs, notamment la perte de chance, l&apos;échec à un examen, le refus ou le retard d&apos;une demande d&apos;immigration, la perte de revenus ou de données ;</li>
              <li>nous ne sommes pas responsables des décisions que vous prenez sur la base des scores, estimations ou corrections affichés ;</li>
              <li>notre responsabilité totale, toutes causes confondues, est limitée au montant que vous nous avez payé au cours des <strong>3 mois</strong> précédant l&apos;événement.</li>
            </ul>
          </div>
        </Section>

        <Section title="14. Indemnisation">
          <p>Vous vous engagez à indemniser RéussirTCF de toute réclamation, perte ou dépense (y compris des frais juridiques raisonnables) résultant de votre violation des présentes conditions ou d&apos;une utilisation illicite du service.</p>
        </Section>

        <Section title="15. Programme ambassadeur">
          <p>Les commissions des ambassadeurs sont calculées sur les montants réellement encaissés. Une commission peut être annulée en cas de remboursement, de contestation de paiement, d&apos;auto-parrainage ou de fraude. Nous pouvons modifier ou mettre fin au programme à tout moment.</p>
        </Section>

        <Section title="16. Modifications des conditions">
          <p>Nous pouvons modifier ces conditions. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour. En cas de changement important, nous vous en informerons par e-mail ou sur le site. Continuer à utiliser le service après la modification vaut acceptation.</p>
        </Section>

        <Section title="17. Droit applicable">
          <p>
            Les présentes conditions sont régies par les lois de la province de <strong>Québec</strong> et les lois fédérales du
            Canada qui s&apos;y appliquent. Si une clause est jugée invalide, les autres restent en vigueur.
          </p>
          <p className="text-slate-500">
            Rien dans les présentes conditions ne limite les droits que la loi vous accorde et auxquels il est impossible de renoncer
            (notamment, pour les consommateurs du Québec, ceux prévus par la Loi sur la protection du consommateur).
          </p>
        </Section>

        <div className="bg-slate-900 text-white rounded-2xl p-6 text-center">
          <p className="font-bold mb-2">Une question sur ces conditions ?</p>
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
