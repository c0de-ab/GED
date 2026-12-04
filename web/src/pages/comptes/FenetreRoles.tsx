// Fenêtre « Attribuer les rôles » : activer, réactiver ou modifier les rôles d'un compte.
import type { ActionAvecRoles, CompteAdministre, Role } from '@ged/commun';
import { ROLES, ROLES_INCOMPATIBLES } from '@ged/commun/regles';
import { useState, type SubmitEvent } from 'react';
import { modifierCompte } from '@/api/utilisateurs';
import { BoutonPrincipal } from '@/composants/BoutonPrincipal';
import { ErreursGenerales } from '@/composants/ErreursGenerales';
import { Button } from '@/composants/ui/button';
import { Checkbox } from '@/composants/ui/checkbox';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogOuvert,
  DialogTitle,
} from '@/composants/ui/dialog';
import { Label } from '@/composants/ui/label';
import { useEnvoi } from '@/hooks/useEnvoi';
import { LIBELLES_ROLES } from '@/libelles';

const REUSSITES: Record<ActionAvecRoles, (compte: CompteAdministre) => string> = {
  ACTIVER: (compte) => (compte.statut === 'DESACTIVE' ? 'Compte réactivé.' : 'Compte activé.'),
  CHANGER_ROLES: () => 'Rôles enregistrés.',
};

// Un rôle est indisponible quand un rôle déjà coché lui est incompatible ; la liste des paires
// vient du domaine de l'API, l'écran ne la réécrit pas.
function estIndisponible(role: Role, coches: readonly Role[]): boolean {
  return ROLES_INCOMPATIBLES.some(
    ({ roles }) =>
      roles.includes(role) && roles.some((autre) => autre !== role && coches.includes(autre)),
  );
}

// Quand toutes les paires sont interdites, une seule phrase le dit mieux que la liste des paires.
const UN_SEUL_ROLE = ROLES.every((role) =>
  ROLES.every((autre) => autre === role || estIndisponible(role, [autre])),
);

export function FenetreRoles({
  compte,
  action,
  fermer,
  reussir,
  relireListe,
}: {
  compte: CompteAdministre;
  action: ActionAvecRoles;
  fermer: () => void;
  reussir: (message: string) => void;
  relireListe: () => void;
}) {
  // Rien de coché d'avance pour un compte en attente : un seul rôle est permis, l'administrateur
  // le choisit.
  const [coches, setCoches] = useState<Role[]>(compte.roles);
  const envoi = useEnvoi();

  async function enregistrer(evenement: SubmitEvent) {
    evenement.preventDefault();
    const resultat = await envoi.envoyer(() =>
      modifierCompte(compte.id, { action, roles: coches }),
    );
    if (resultat.reussi) reussir(REUSSITES[action](compte));
    // 409 : quelqu'un a changé ce compte entre-temps ; la liste relue montre son état réel.
    else if (resultat.statut === 409) relireListe();
  }

  return (
    <DialogOuvert fermer={fermer}>
      <DialogContent>
        <DialogTitle>Attribuer les rôles</DialogTitle>
        <DialogDescription>
          Compte de {compte.nom} ({compte.email}).
        </DialogDescription>
        <ErreursGenerales erreurs={envoi.erreursGenerales} />
        <form
          onSubmit={(evenement) => void enregistrer(evenement)}
          className="flex flex-col gap-md"
        >
          <fieldset className="flex flex-col gap-sm" aria-describedby="regle-roles">
            <legend className="sr-only">Rôles</legend>
            {ROLES.map((role) => (
              <div key={role} className="flex items-center gap-sm">
                <Checkbox
                  id={`role-${role}`}
                  checked={coches.includes(role)}
                  disabled={estIndisponible(role, coches)}
                  onCheckedChange={(coche) => {
                    setCoches(
                      coche === true ? [...coches, role] : coches.filter((autre) => autre !== role),
                    );
                  }}
                />
                <Label htmlFor={`role-${role}`} className="text-body-md">
                  {LIBELLES_ROLES[role]}
                </Label>
              </div>
            ))}
          </fieldset>
          <div id="regle-roles" className="text-body-md text-on-surface-variant">
            {UN_SEUL_ROLE ? (
              <p>Pour l&apos;instant, un compte n&apos;a qu&apos;un seul rôle.</p>
            ) : (
              ROLES_INCOMPATIBLES.map(({ message }) => <p key={message}>{message}</p>)
            )}
          </div>
          {envoi.erreurDuChamp('roles') !== undefined && (
            <p className="text-label-md text-error">{envoi.erreurDuChamp('roles')}</p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="contour">Annuler</Button>
            </DialogClose>
            <BoutonPrincipal
              libelle="Enregistrer"
              libelleEnCours="Enregistrement…"
              enCours={envoi.enCours}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </DialogOuvert>
  );
}
