// Écran d'inscription : le compte créé attend qu'un administrateur l'active.
import { Circle, CircleCheck, Lock, Mail, User } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { sInscrire } from '../api/auth';
import { Bandeau } from '../composants/Bandeau';
import { BoutonPrincipal } from '../composants/BoutonPrincipal';
import { CarteAcces } from '../composants/CarteAcces';
import { Champ } from '../composants/Champ';
import { useEnvoi } from '../hooks/useEnvoi';
import { useSession } from '../session/Session';

// Repris de la règle de l'API, pour cocher l'aide pendant la saisie ; l'API reste juge.
const LONGUEUR_MINIMALE = 12;

export function Inscription() {
  const { utilisateur } = useSession();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [enregistree, setEnregistree] = useState(false);
  const envoi = useEnvoi();

  if (utilisateur !== null) return <Navigate to="/" replace />;

  async function inscrire(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (await envoi.envoyer(() => sInscrire(nom, email, motDePasse))) setEnregistree(true);
  }

  const regleRespectee = motDePasse.length >= LONGUEUR_MINIMALE;

  return (
    <CarteAcces question="Déjà inscrit ?" lien={{ vers: '/connexion', libelle: 'Se connecter' }}>
      <div className="flex flex-col gap-xs">
        <h1 className="text-headline-lg text-navy">Créer un compte</h1>
        <p className="text-body-md text-on-surface-variant">
          Demandez un accès interne pour consulter les contrats et suivre les originaux.
        </p>
      </div>

      {enregistree ? (
        <div className="flex flex-col gap-md">
          <Bandeau ton="succes">
            <p className="font-medium">
              Inscription enregistrée. Un administrateur doit activer votre compte.
            </p>
            <p>Vous pourrez vous connecter dès que vos droits auront été attribués.</p>
          </Bandeau>
          <Link
            to="/connexion"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-outline bg-surface px-md py-sm text-label-lg text-navy hover:bg-surface-subtle lg:min-h-[40px]"
          >
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <>
          {envoi.erreursGenerales.map((erreur) => (
            <Bandeau key={erreur.message} ton="erreur">
              {erreur.message}
            </Bandeau>
          ))}
          <form
            onSubmit={(evenement) => void inscrire(evenement)}
            noValidate
            className="flex flex-col gap-md"
          >
            <Champ
              nom="nom"
              libelle="Nom complet"
              type="text"
              icone={User}
              autoComplete="name"
              placeholder="Ex. Awa Diallo"
              valeur={nom}
              onChange={setNom}
              erreur={envoi.erreurDuChamp('nom')}
            />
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
              autoComplete="new-password"
              placeholder="Choisissez un mot de passe"
              affichable
              valeur={motDePasse}
              onChange={setMotDePasse}
              erreur={envoi.erreurDuChamp('motDePasse')}
              aide={
                <span
                  className={`flex items-center gap-xs pt-xs ${regleRespectee ? 'text-success' : ''}`}
                >
                  {regleRespectee ? (
                    <CircleCheck size={16} aria-hidden="true" />
                  ) : (
                    <Circle size={16} aria-hidden="true" />
                  )}
                  {LONGUEUR_MINIMALE} caractères au moins
                  {regleRespectee && <span className="sr-only"> : respecté</span>}
                </span>
              }
            />
            <Bandeau ton="info">
              Un administrateur vérifie votre demande et active votre profil avant votre première
              connexion.
            </Bandeau>
            <BoutonPrincipal
              libelle="Créer mon compte"
              libelleEnCours="Envoi en cours…"
              enCours={envoi.enCours}
              pleineLargeur
            />
          </form>
        </>
      )}
    </CarteAcces>
  );
}
