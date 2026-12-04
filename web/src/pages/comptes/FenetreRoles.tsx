// Fenêtre « Attribuer les rôles » : activer, réactiver ou modifier les rôles d'un compte.
import type { CompteAdministre, Role } from '@ged/commun';
import { ROLES, ROLES_INCOMPATIBLES } from '@ged/commun/regles';
import { useState, type SubmitEvent } from 'react';
import { modifierCompte } from '@/api/utilisateurs';
import { Bandeau } from '@/composants/Bandeau';
import { BoutonPrincipal } from '@/composants/BoutonPrincipal';
import { Button } from '@/composants/ui/button';
import { Checkbox } from '@/composants/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/composants/ui/dialog';
import { Label } from '@/composants/ui/label';
import { useEnvoi } from '@/hooks/useEnvoi';
import { LIBELLES_ROLES } from '@/libelles';

// Un rôle est indisponible quand un rôle déjà coché lui est incompatible ; la liste des paires
// vient du domaine de l'API, l'écran ne la réécrit pas.
function estIndisponible(role: Role, coches: readonly Role[]): boolean {
  return ROLES_INCOMPATIBLES.some(
    ({ roles }) =>
      roles.includes(role) && roles.some((autre) => autre !== role && coches.includes(autre)),
  );
}

export function FenetreRoles({
  compte,
  action,
  fermer,
  reussir,
}: {
  compte: CompteAdministre;
  action: 'ACTIVER' | 'CHANGER_ROLES';
  fermer: () => void;
  reussir: (message: string) => void;
}) {
  // Un compte en attente n'a pas de rôle : Demandeur est proposé, comme dans la maquette.
  const [coches, setCoches] = useState<Role[]>(
    compte.roles.length > 0 ? compte.roles : ['DEMANDEUR'],
  );
  const envoi = useEnvoi();

  function basculer(role: Role, coche: boolean) {
    setCoches(coche ? [...coches, role] : coches.filter((autre) => autre !== role));
  }

  async function enregistrer(evenement: SubmitEvent) {
    evenement.preventDefault();
    const reussi = await envoi.envoyer(async () => {
      await modifierCompte(compte.id, { action, roles: coches });
    });
    if (!reussi) return;
    if (action === 'CHANGER_ROLES') reussir('Rôles enregistrés.');
    else reussir(compte.statut === 'DESACTIVE' ? 'Compte réactivé.' : 'Compte activé.');
  }

  return (
    <Dialog
      open
      onOpenChange={(ouverte) => {
        if (!ouverte) fermer();
      }}
    >
      <DialogContent>
        <DialogTitle>Attribuer les rôles</DialogTitle>
        <DialogDescription>
          Compte de {compte.nom} ({compte.email}).
        </DialogDescription>
        {envoi.erreursGenerales.map((erreur) => (
          <Bandeau key={erreur.message} ton="erreur">
            {erreur.message}
          </Bandeau>
        ))}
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
                    basculer(role, coche === true);
                  }}
                />
                <Label htmlFor={`role-${role}`} className="text-body-md">
                  {LIBELLES_ROLES[role]}
                </Label>
              </div>
            ))}
          </fieldset>
          <div id="regle-roles" className="text-body-md text-on-surface-variant">
            {ROLES_INCOMPATIBLES.map(({ message }) => (
              <p key={message}>{message}</p>
            ))}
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
    </Dialog>
  );
}
