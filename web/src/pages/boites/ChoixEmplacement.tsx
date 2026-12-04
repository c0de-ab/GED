// Choix d'un emplacement libre : le rack, puis le niveau, puis un emplacement libre de ce niveau.
// La valeur choisie : null sans rack (la boîte reste, ou redevient, « à ranger ») ; undefined
// quand un rack est choisi mais pas encore son emplacement, ce que le formulaire refuse.
export type Choix = number | null | undefined;
import type { RackDetail } from '@ged/commun';
import { useCallback, useState } from 'react';
import { lireRack, lireRacks } from '@/api/salle';
import { ChampListe } from '@/composants/ChampListe';
import { useChargement } from '@/hooks/useChargement';

// Les 50 premiers racks : bien assez pour une salle ; au-delà, une recherche sera nécessaire.
const lirePremiersRacks = () => lireRacks(1);

export function ChoixEmplacement({
  emplacementId,
  choisir,
  libelleSansRack,
  erreur,
}: {
  emplacementId: Choix;
  choisir: (emplacementId: Choix) => void;
  // « À ranger plus tard » à la création, « Retirer de son emplacement » pour une boîte rangée.
  libelleSansRack: string;
  erreur: string | undefined;
}) {
  const racks = useChargement(lirePremiersRacks);
  const [rackId, setRackId] = useState<number | null>(null);
  const [niveau, setNiveau] = useState(1);
  const chargerRack = useCallback(
    () => (rackId === null ? Promise.resolve(null) : lireRack(rackId)),
    [rackId],
  );
  const rack = useChargement<RackDetail | null>(chargerRack).donnees ?? null;

  const emplacementsDuNiveau = (rack?.emplacements ?? []).filter((e) => e.niveau === niveau);
  const libres = emplacementsDuNiveau.filter((e) => e.boite === null);

  return (
    <fieldset className="flex flex-col gap-md">
      <legend className="sr-only">Emplacement</legend>
      <ChampListe
        nom="rack"
        libelle="Rack"
        // Tant qu'aucun rack n'est choisi, la liste des emplacements n'existe pas : l'erreur vient ici.
        erreur={rack === null ? erreur : undefined}
        valeur={rackId === null ? '' : String(rackId)}
        onChange={(valeur) => {
          setRackId(valeur === '' ? null : Number(valeur));
          setNiveau(1);
          choisir(valeur === '' ? null : undefined);
        }}
        options={[
          { valeur: '', libelle: libelleSansRack },
          ...(racks.donnees?.elements ?? []).map((r) => ({
            valeur: String(r.id),
            libelle: `Rack ${r.code}`,
          })),
        ]}
      />
      {rack !== null && (
        <>
          <ChampListe
            nom="niveau"
            libelle="Niveau"
            valeur={String(niveau)}
            onChange={(valeur) => {
              setNiveau(Number(valeur));
              choisir(undefined);
            }}
            options={Array.from({ length: rack.nbNiveaux }, (_, index) => ({
              valeur: String(index + 1),
              libelle: `Niveau ${String(index + 1)}`,
            }))}
          />
          <ChampListe
            nom="emplacement"
            libelle="Emplacement libre"
            valeur={typeof emplacementId === 'number' ? String(emplacementId) : ''}
            onChange={(valeur) => {
              choisir(Number(valeur));
            }}
            erreur={erreur}
            options={[
              {
                valeur: '',
                libelle:
                  libres.length === 0
                    ? 'Aucun emplacement libre à ce niveau'
                    : 'Choisissez un emplacement',
                desactivee: true,
              },
              ...libres.map((e) => ({ valeur: String(e.id), libelle: e.code })),
            ]}
          />
        </>
      )}
    </fieldset>
  );
}
