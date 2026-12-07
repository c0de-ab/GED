// Écran « Recherche de documents » : les critères vivent dans l'adresse de la page, qui se
// partage, se recharge et revient intacte après la fiche d'un document.
import { X } from 'lucide-react';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { ErreurAppel } from '@/api/client';
import { chercherDocuments } from '@/api/documents';
import { Bandeau } from '@/composants/Bandeau';
import { Pagination } from '@/composants/Pagination';
import { Button } from '@/composants/ui/button';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { FormulaireRecherche } from './recherche/FormulaireRecherche';
import { TableauDocuments } from './recherche/TableauDocuments';

export function Recherche() {
  useTitre('Recherche');
  const [criteres, setCriteres] = useSearchParams();
  const requete = criteres.toString();
  const charger = useCallback(() => chercherDocuments(new URLSearchParams(requete)), [requete]);
  const { etat, donnees, erreur } = useChargement(charger);

  function changer(modifier: (nouveaux: URLSearchParams) => void) {
    const nouveaux = new URLSearchParams(requete);
    modifier(nouveaux);
    setCriteres(nouveaux);
  }

  return (
    <div className="flex max-w-[1100px] flex-col gap-lg">
      <h1 className="text-headline-lg text-navy">Recherche de documents</h1>
      {/* key : quand l'adresse change (filtre retiré, retour arrière), le formulaire la relit. */}
      <FormulaireRecherche key={requete} criteres={criteres} chercher={setCriteres} />
      <FiltresVenusDUnLien
        client={criteres.get('client')}
        avecBoite={criteres.has('boite')}
        retirer={(nom) => {
          changer((nouveaux) => {
            nouveaux.delete(nom);
            nouveaux.delete('page');
          });
        }}
      />

      {etat === 'erreur' && (
        <Bandeau ton="erreur">
          {erreur instanceof ErreurAppel && erreur.statut === 400
            ? erreur.message
            : "La recherche n'a pas pu aboutir. Réessayez dans un instant."}
        </Bandeau>
      )}
      {donnees !== undefined && donnees.total === 0 && (
        <section className="flex flex-col items-start gap-sm rounded-lg border border-outline-subtle bg-surface p-lg">
          <h2 className="text-title-md text-on-surface">Aucun document trouvé</h2>
          <p className="text-body-md text-on-surface-variant">
            Aucun document ne correspond à ces critères. Élargissez la recherche ou retirez un
            filtre.
          </p>
          {requete !== '' && (
            <Button
              variant="contour"
              onClick={() => {
                setCriteres(new URLSearchParams());
              }}
            >
              Réinitialiser les filtres
            </Button>
          )}
        </section>
      )}
      {donnees !== undefined && donnees.total > 0 && (
        <section className="overflow-hidden rounded-lg border border-outline-subtle bg-surface shadow-sm">
          <TableauDocuments documents={donnees.elements} />
          <Pagination
            page={donnees}
            nomDesElements="documents"
            allerA={(page) => {
              changer((nouveaux) => {
                nouveaux.set('page', String(page));
              });
            }}
          />
        </section>
      )}
    </div>
  );
}

// Le client et la boîte n'ont pas de champ : ils arrivent par un lien (fiche d'un document,
// liste des boîtes). Chacun se retire d'un clic.
function FiltresVenusDUnLien({
  client,
  avecBoite,
  retirer,
}: {
  client: string | null;
  avecBoite: boolean;
  retirer: (nom: 'client' | 'boite') => void;
}) {
  const filtres = [
    ...(client === null ? [] : [{ nom: 'client' as const, libelle: `Client : ${client}` }]),
    ...(avecBoite ? [{ nom: 'boite' as const, libelle: 'Une seule boîte' }] : []),
  ];
  if (filtres.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-sm" aria-label="Filtres appliqués">
      {filtres.map(({ nom, libelle }) => (
        <li
          key={nom}
          className="inline-flex items-center gap-xs rounded-full bg-primary-container py-xs pr-xs pl-md text-label-md text-on-primary-container"
        >
          {libelle}
          <button
            type="button"
            aria-label={`Retirer le filtre ${libelle}`}
            onClick={() => {
              retirer(nom);
            }}
            className="inline-flex size-[28px] items-center justify-center rounded-full hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
