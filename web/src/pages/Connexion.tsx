// Écran de connexion : e-mail et mot de passe ; une fois connecté, retour à la page demandée.
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { seConnecter } from '../api/auth';
import { Bandeau } from '../composants/Bandeau';
import { BoutonPrincipal } from '../composants/BoutonPrincipal';
import { CarteAcces } from '../composants/CarteAcces';
import { Champ } from '../composants/Champ';
import { useEnvoi } from '../hooks/useEnvoi';
import { useSession } from '../session/Session';

export function Connexion() {
  const { utilisateur, relire } = useSession();
  // L'état de navigation n'a pas de type sûr : pageDemandee le vérifie.
  const etatNavigation: unknown = useLocation().state;
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [aideOubli, setAideOubli] = useState(false);
  const envoi = useEnvoi();

  if (utilisateur !== null) return <Navigate to={pageDemandee(etatNavigation)} replace />;

  async function connecter(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (await envoi.envoyer(() => seConnecter(email, motDePasse))) relire();
  }

  return (
    <CarteAcces
      question="Nouveau collaborateur ?"
      lien={{ vers: '/inscription', libelle: 'Créer un compte' }}
    >
      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between gap-sm">
          <h1 className="text-headline-lg text-navy">Connexion</h1>
          <span className="inline-flex items-center gap-xs rounded-full bg-primary-container px-sm py-xs text-on-primary-container">
            <ShieldCheck size={16} aria-hidden="true" />
            <span className="text-label-sm">Accès interne</span>
          </span>
        </div>
        <p className="text-body-md text-on-surface-variant">
          Consultez les contrats numérisés et localisez les originaux papier dans la salle
          d&apos;archives.
        </p>
      </div>

      {envoi.erreursGenerales.map((erreur) => (
        // 403 : le compte existe mais attend son activation, ou il est désactivé.
        <Bandeau key={erreur.message} ton={envoi.statut === 403 ? 'attente' : 'erreur'}>
          {erreur.message}
        </Bandeau>
      ))}
      {aideOubli && (
        <Bandeau ton="info">
          Contactez un administrateur pour réinitialiser votre mot de passe.
        </Bandeau>
      )}

      <form
        onSubmit={(evenement) => void connecter(evenement)}
        noValidate
        className="flex flex-col gap-md"
      >
        <Champ
          nom="email"
          libelle="Adresse e-mail professionnelle"
          type="email"
          icone={Mail}
          autoComplete="email"
          placeholder="prenom.nom@exemple.fr"
          valeur={email}
          onChange={setEmail}
          erreur={envoi.erreurDuChamp('email')}
        />
        <Champ
          nom="motDePasse"
          libelle="Mot de passe"
          type="password"
          icone={Lock}
          autoComplete="current-password"
          affichable
          valeur={motDePasse}
          onChange={setMotDePasse}
          erreur={envoi.erreurDuChamp('motDePasse')}
          aCoteDuLibelle={
            <button
              type="button"
              onClick={() => {
                setAideOubli(true);
              }}
              className="rounded-md text-label-md text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              Mot de passe oublié ?
            </button>
          }
        />
        <div className="mt-sm">
          <BoutonPrincipal
            libelle="Se connecter"
            libelleEnCours="Connexion en cours…"
            enCours={envoi.enCours}
            pleineLargeur
          />
        </div>
      </form>
    </CarteAcces>
  );
}

// La page protégée qui a renvoyé ici ; l'accueil sinon.
function pageDemandee(etat: unknown): string {
  if (typeof etat === 'object' && etat !== null && 'depuis' in etat) {
    const { depuis } = etat;
    if (typeof depuis === 'string' && depuis.startsWith('/')) return depuis;
  }
  return '/';
}
