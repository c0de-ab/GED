// Écran « Administration des comptes » : la liste, et la fenêtre de l'action choisie.
import type { ActionAvecRoles, ActionCompte, ActionSansRoles, CompteAdministre } from '@ged/commun';
import { attribueDesRoles } from '@ged/commun/regles';
import { useCallback, useState } from 'react';
import { lireComptes } from '@/api/utilisateurs';
import { Bandeau } from '@/composants/Bandeau';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { ConfirmationCompte } from './comptes/ConfirmationCompte';
import { FenetreMotDePasse } from './comptes/FenetreMotDePasse';
import { FenetreRoles } from './comptes/FenetreRoles';
import { TableauComptes } from './comptes/TableauComptes';

type Fenetre =
  | { genre: 'roles'; compte: CompteAdministre; action: ActionAvecRoles }
  | { genre: 'confirmation'; compte: CompteAdministre; action: ActionSansRoles }
  | { genre: 'motDePasse'; compte: CompteAdministre; motDePasse: string; message: string };

export function Comptes() {
  useTitre('Comptes');
  const [page, setPage] = useState(1);
  const charger = useCallback(() => lireComptes(page), [page]);
  const { etat, donnees, recharger } = useChargement(charger);
  const [fenetre, setFenetre] = useState<Fenetre | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function ouvrir(compte: CompteAdministre, action: ActionCompte) {
    setMessage(null);
    setFenetre(
      attribueDesRoles(action)
        ? { genre: 'roles', compte, action }
        : { genre: 'confirmation', compte, action },
    );
  }

  // Après une action, la liste est relue par un GET : l'écran ne devine jamais le résultat.
  function terminer(texte: string) {
    setFenetre(null);
    setMessage(texte);
    recharger();
  }

  const fermer = () => {
    setFenetre(null);
  };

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
        <TableauComptes page={donnees} allerA={setPage} ouvrir={ouvrir} />
      )}

      {fenetre?.genre === 'roles' && (
        <FenetreRoles
          compte={fenetre.compte}
          action={fenetre.action}
          fermer={fermer}
          reussir={terminer}
          relireListe={recharger}
        />
      )}
      {fenetre?.genre === 'confirmation' && (
        <ConfirmationCompte
          compte={fenetre.compte}
          action={fenetre.action}
          fermer={fermer}
          relireListe={recharger}
          reussir={(texte, motDePasse) => {
            if (motDePasse === null) {
              terminer(texte);
              return;
            }
            // Le mot de passe s'affiche d'abord ; le message de réussite, une fois la fenêtre fermée.
            setFenetre({ genre: 'motDePasse', compte: fenetre.compte, motDePasse, message: texte });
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
            setMessage(fenetre.message);
          }}
        />
      )}
    </div>
  );
}
