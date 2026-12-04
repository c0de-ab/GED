// Le tableau des comptes : une ligne par compte, un bouton par action reçue de l'API.
import type { ActionCompte, CompteAdministre, Page } from '@ged/commun';
import { Pagination } from '@/composants/Pagination';
import { PastilleStatut } from '@/composants/PastilleStatut';
import { Button } from '@/composants/ui/button';
import { listeDesRoles } from '@/libelles';
import { BOUTONS, boutonsDuCompte } from './boutons';

type Ouvrir = (compte: CompteAdministre, action: ActionCompte) => void;

export function TableauComptes({
  page,
  allerA,
  ouvrir,
}: {
  page: Page<CompteAdministre>;
  allerA: (page: number) => void;
  ouvrir: Ouvrir;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-outline-subtle bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Comptes, en attente d&apos;activation en premier</caption>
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
            {page.elements.map((compte) => (
              <LigneCompte key={compte.id} compte={compte} ouvrir={ouvrir} />
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} nomDesElements="comptes" allerA={allerA} />
    </section>
  );
}

function LigneCompte({ compte, ouvrir }: { compte: CompteAdministre; ouvrir: Ouvrir }) {
  const enAttente = compte.statut === 'EN_ATTENTE';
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
          {boutonsDuCompte(compte).map((action) => {
            const { libelle, variante } = BOUTONS[action];
            return (
              <Button
                key={action}
                taille="petite"
                // Seul le bouton d'un compte en attente est plein : c'est l'action attendue.
                variant={variante === 'principal' && !enAttente ? 'contour' : variante}
                // Un lecteur d'écran distingue « Désactiver Moussa Traoré » d'une ligne à l'autre.
                aria-label={`${libelle(compte)} : ${compte.nom}`}
                onClick={() => {
                  ouvrir(compte, action);
                }}
              >
                {libelle(compte)}
              </Button>
            );
          })}
        </div>
      </td>
    </tr>
  );
}
