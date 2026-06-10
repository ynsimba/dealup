import { Link } from 'react-router-dom'
import { MainLayout } from '@/components/layout/Layout'

export function TermsPage() {
  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 py-10 text-sm text-gray-700 leading-relaxed">
        <h1 className="text-2xl font-black text-black mb-2">Conditions d&apos;utilisation</h1>
        <p className="text-xs text-gray-400 mb-8">Dernière mise à jour : juin 2026</p>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">1. Objet</h2>
          <p>
            DEALUP est une plateforme de petites annonces permettant de publier, consulter et contacter des vendeurs
            pour l&apos;achat ou la location de biens. Les transactions se concluent directement entre utilisateurs ;
            DEALUP n&apos;est pas partie au contrat de vente.
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">2. Compte et vérification</h2>
          <p>
            L&apos;inscription est réservée aux personnes majeures. La vérification d&apos;identité (KYC) est requise
            pour publier des annonces et contacter les vendeurs. Vous êtes responsable de la confidentialité de vos
            identifiants.
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">3. Annonces</h2>
          <p>
            Les annonces doivent être exactes, légales et ne pas porter atteinte aux droits de tiers. DEALUP peut
            modérer, refuser ou retirer tout contenu non conforme. Les vendeurs restent seuls responsables des produits
            proposés.
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">4. Paiements</h2>
          <p>
            À ce jour, DEALUP ne gère pas les paiements en ligne. Tout échange financier s&apos;effectue hors plateforme,
            sous votre entière responsabilité. Des fonctionnalités de paiement pourront être ajoutées ultérieurement.
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">5. Responsabilité</h2>
          <p>
            DEALUP met en relation les utilisateurs mais ne garantit pas la qualité, la légalité ou la disponibilité
            des annonces. En cas de litige entre utilisateurs, contactez le support ou utilisez la fonction de
            signalement.
          </p>
        </section>

        <Link to="/" className="text-sm font-bold text-black hover:underline">
          ← Retour à l&apos;accueil
        </Link>
      </div>
    </MainLayout>
  )
}
