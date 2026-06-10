import { Link } from 'react-router-dom'
import { MainLayout } from '@/components/layout/Layout'

export function PrivacyPage() {
  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 py-10 text-sm text-gray-700 leading-relaxed">
        <h1 className="text-2xl font-black text-black mb-2">Politique de confidentialité</h1>
        <p className="text-xs text-gray-400 mb-8">Dernière mise à jour : juin 2026</p>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">1. Données collectées</h2>
          <p>
            Nous collectons les données nécessaires au fonctionnement du service : identité, email, téléphone,
            annonces, messages, documents KYC et données techniques (logs, appareil).
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">2. Finalités</h2>
          <ul className="list-disc list-inside space-y-1">
            <li>Création et gestion de votre compte</li>
            <li>Vérification d&apos;identité et modération</li>
            <li>Messagerie entre acheteurs et vendeurs</li>
            <li>Sécurité, prévention de la fraude et support</li>
          </ul>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">3. Hébergement</h2>
          <p>
            Les données sont hébergées via Supabase (infrastructure cloud sécurisée). Les documents KYC sont stockés
            dans des espaces privés, accessibles uniquement aux personnes autorisées.
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">4. Vos droits</h2>
          <p>
            Vous pouvez accéder, rectifier ou demander la suppression de vos données en nous contactant. Vous pouvez
            supprimer votre compte depuis les paramètres ou en écrivant au support DEALUP.
          </p>
        </section>

        <section className="space-y-4 mb-8">
          <h2 className="text-base font-black text-black">5. Cookies</h2>
          <p>
            DEALUP utilise des cookies et stockage local pour maintenir votre session et vos préférences (thème,
            favoris). Vous pouvez les effacer depuis les paramètres de votre navigateur.
          </p>
        </section>

        <Link to="/" className="text-sm font-bold text-black hover:underline">
          ← Retour à l&apos;accueil
        </Link>
      </div>
    </MainLayout>
  )
}
