// Écran d'inscription : le compte créé attend qu'un administrateur l'active.
import { Circle, CircleCheck, Lock, Mail, User } from 'lucide-react';
import { LONGUEUR_MINIMALE_MOT_DE_PASSE } from '@ged/commun/regles';
import { useState, type SubmitEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { sInscrire } from '../api/auth';
import { Bandeau } from '../composants/Bandeau';
import { variantesBouton } from '../composants/ui/button';
import { BoutonPrincipal } from '../composants/BoutonPrincipal';
import { CarteAcces } from '../composants/CarteAcces';
import { Champ } from '../composants/Champ';
import { ErreursGenerales } from '../composants/ErreursGenerales';
import { useEnvoi } from '../hooks/useEnvoi';
import { useTitre } from '../hooks/useTitre';
import { useSession } from '../session/Session';

export function Inscription() {
  const { utilisateur } = useSession();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [enregistree, setEnregistree] = useState(false);
  const envoi = useEnvoi();

  useTitre('Créer un compte');

  if (utilisateur !== null) return <Navigate to="/" replace />;

  async function inscrire(evenement: SubmitEvent) {
    evenement.preventDefault();
    if ((await envoi.envoyer(() => sInscrire(nom, email, motDePasse))).reussi) setEnregistree(true);
  }

  const regleRespectee = motDePasse.length >= LONGUEUR_MINIMALE_MOT_DE_PASSE;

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
          <Link to="/connexion" className={variantesBouton({ variant: 'contour' })}>
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <>
          <ErreursGenerales erreurs={envoi.erreursGenerales} />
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
              placeholder="Ex. Youssef El Amrani"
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
              placeholder="prenom.nom@exemple.com"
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
                  {LONGUEUR_MINIMALE_MOT_DE_PASSE} caractères au moins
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
