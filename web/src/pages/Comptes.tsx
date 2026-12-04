// Écran « Administration des comptes » : les comptes en attente d'abord, un bouton par action
// que l'API autorise.
import type { ActionCompte, CompteAdministre } from '@ged/commun';
import { useCallback, useState } from 'react';
import { lireComptes } from '@/api/utilisateurs';
import { Bandeau } from '@/composants/Bandeau';
import { Pagination } from '@/composants/Pagination';
import { PastilleStatut } from '@/composants/PastilleStatut';
import { Button } from '@/composants/ui/button';
import { useChargement } from '@/hooks/useChargement';
import { listeDesRoles } from '@/libelles';
import { ConfirmationCompte } from './comptes/ConfirmationCompte';
import { FenetreMotDePasse } from './comptes/FenetreMotDePasse';
import { FenetreRoles } from './comptes/FenetreRoles';

type Fenetre =
  | { genre: 'roles'; compte: CompteAdministre; action: 'ACTIVER' | 'CHANGER_ROLES' }
  | {
      genre: 'confirmation';
      compte: CompteAdministre;
      action: 'DESACTIVER' | 'REINITIALISER_MOT_DE_PASSE';
    }
  | { genre: 'motDePasse'; compte: CompteAdministre; motDePasse: string };

// L'ordre d'affichage des boutons, l'action qui retire l'accès en dernier ; l'API décide
// lesquels apparaissent.
const ORDRE_DES_BOUTONS: ActionCompte[] = [
  'ACTIVER',
  'CHANGER_ROLES',
  'REINITIALISER_MOT_DE_PASSE',
  'DESACTIVER',
];

function libelleDuBouton(action: ActionCompte, compte: CompteAdministre): string {
  if (action === 'ACTIVER') return compte.statut === 'DESACTIVE' ? 'Réactiver' : 'Activer';
  if (action === 'CHANGER_ROLES') return 'Modifier les rôles';
  if (action === 'DESACTIVER') return 'Désactiver';
  return 'Réinitialiser le mot de passe';
}

export function Comptes() {
  const [page, setPage] = useState(1);
  const charger = useCallback(() => lireComptes(page), [page]);
  const { etat, donnees, recharger } = useChargement(charger);
  const [fenetre, setFenetre] = useState<Fenetre | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function ouvrir(compte: CompteAdministre, action: ActionCompte) {
    setMessage(null);
    if (action === 'ACTIVER' || action === 'CHANGER_ROLES')
      setFenetre({ genre: 'roles', compte, action });
    else setFenetre({ genre: 'confirmation', compte, action });
  }

  // Après une action, la liste est relue par un GET : l'écran ne devine jamais le résultat.
  function terminer(texte: string) {
    setFenetre(null);
    setMessage(texte);
    recharger();
  }

  return (
    <div className="flex max-w-[1100px] flex-col gap-lg">
      <header className="flex flex-col gap-xs">
        <h1 className="text-headline-lg text-navy">Administration des comptes</h1>
        <p className="text-body-md text-on-surface-variant">
          Les comptes en attente d&apos;activation apparaissent en haut de la liste.
        </p>
      </header>

      {message !== null && <Bandeau ton="succes">{message}</Bandeau>}
      {etat === 'erreur' && (
        <Bandeau ton="erreur">
          La liste des comptes n&apos;a pas pu être chargée. Rechargez la page.
        </Bandeau>
      )}

      {donnees === undefined ? (
        etat === 'chargement' && <p className="text-body-md text-on-surface-variant">Chargement…</p>
      ) : (
        <section className="overflow-hidden rounded-lg border border-outline-subtle bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-subtle bg-surface-subtle">
                <tr>
                  {['Nom', 'E-mail', 'Statut', 'Rôles'].map((titre) => (
                    <th
                      key={titre}
                      scope="col"
                      className="px-lg py-md text-label-md text-on-surface-variant"
                    >
                      {titre}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="px-lg py-md text-right text-label-md text-on-surface-variant"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {donnees.elements.map((compte) => (
                  <LigneCompte key={compte.id} compte={compte} ouvrir={ouvrir} />
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={donnees} nomDesElements="comptes" allerA={setPage} />
        </section>
      )}

      {fenetre?.genre === 'roles' && (
        <FenetreRoles
          compte={fenetre.compte}
          action={fenetre.action}
          fermer={() => {
            setFenetre(null);
          }}
          reussir={terminer}
        />
      )}
      {fenetre?.genre === 'confirmation' && (
        <ConfirmationCompte
          compte={fenetre.compte}
          action={fenetre.action}
          fermer={() => {
            setFenetre(null);
          }}
          desactive={() => {
            terminer('Compte désactivé.');
          }}
          reinitialise={(motDePasse) => {
            setFenetre({ genre: 'motDePasse', compte: fenetre.compte, motDePasse });
            recharger();
          }}
        />
      )}
      {fenetre?.genre === 'motDePasse' && (
        <FenetreMotDePasse
          nom={fenetre.compte.nom}
          motDePasse={fenetre.motDePasse}
          fermer={() => {
            setFenetre(null);
            setMessage('Mot de passe réinitialisé.');
          }}
        />
      )}
    </div>
  );
}

function LigneCompte({
  compte,
  ouvrir,
}: {
  compte: CompteAdministre;
  ouvrir: (compte: CompteAdministre, action: ActionCompte) => void;
}) {
  const enAttente = compte.statut === 'EN_ATTENTE';
  const actions = ORDRE_DES_BOUTONS.filter((action) => compte.actions.includes(action));
  return (
    <tr
      className={
        enAttente
          ? 'bg-warning-container/20 hover:bg-warning-container/30'
          : 'hover:bg-surface-subtle'
      }
    >
      <td
        className={`px-lg py-md text-body-md font-medium ${enAttente ? 'text-navy' : 'text-on-surface'}`}
      >
        {compte.nom}
      </td>
      <td className="px-lg py-md text-body-md text-on-surface-variant">{compte.email}</td>
      <td className="px-lg py-md">
        <PastilleStatut statut={compte.statut} />
      </td>
      <td className="px-lg py-md text-body-md text-on-surface">
        {compte.roles.length === 0 ? 'Aucun rôle' : listeDesRoles(compte.roles)}
      </td>
      <td className="px-lg py-md text-right">
        <div className="inline-flex items-center gap-xs">
          {actions.map((action) => (
            <Button
              key={action}
              taille="petite"
              variant={action === 'DESACTIVER' ? 'danger' : enAttente ? 'principal' : 'contour'}
              onClick={() => {
                ouvrir(compte, action);
              }}
            >
              {libelleDuBouton(action, compte)}
            </Button>
          ))}
        </div>
      </td>
    </tr>
  );
}
