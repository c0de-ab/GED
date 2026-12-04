// Écran d'un rack : la grille de ses emplacements, niveau 1 en bas comme dans la salle.
import type { EmplacementDuRack, RackDetail } from '@ged/commun';
import { ArrowLeft } from 'lucide-react';
import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { lireRack } from '@/api/salle';
import { Bandeau } from '@/composants/Bandeau';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';

export function Rack() {
  const id = Number(useParams().id);
  const charger = useCallback(() => lireRack(id), [id]);
  const { etat, donnees } = useChargement(charger);
  useTitre(donnees === undefined ? 'Rack' : `Rack ${donnees.code}`);

  return (
    <div className="flex max-w-[1100px] flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <Link
          to="/salle"
          className="inline-flex items-center gap-xs self-start text-label-md text-primary hover:underline"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Retour à la salle
        </Link>
        <h1 className="text-headline-lg text-navy">
          {donnees === undefined ? 'Rack' : `Rack ${donnees.code} — Emplacements`}
        </h1>
      </div>
      {etat === 'erreur' && <Bandeau ton="erreur">Ce rack est introuvable.</Bandeau>}
      {donnees !== undefined && <GrilleRack rack={donnees} />}
    </div>
  );
}

function GrilleRack({ rack }: { rack: RackDetail }) {
  // Du plus haut niveau au niveau 1 : on lit la grille comme on regarde le rack.
  const niveaux = Array.from({ length: rack.nbNiveaux }, (_, index) => rack.nbNiveaux - index);
  return (
    <section className="flex flex-col gap-md rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm">
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-xs">
          <caption className="sr-only">
            Emplacements du rack {rack.code}, du niveau le plus haut au niveau 1
          </caption>
          <tbody>
            {niveaux.map((niveau) => (
              <tr key={niveau}>
                <th
                  scope="row"
                  className="pr-md text-left text-label-md whitespace-nowrap text-on-surface-variant"
                >
                  Niveau {niveau}
                </th>
                {rack.emplacements
                  .filter((emplacement) => emplacement.niveau === niveau)
                  .map((emplacement) => (
                    <CaseEmplacement key={emplacement.id} emplacement={emplacement} />
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex gap-lg text-label-md text-on-surface-variant">
        <span className="inline-flex items-center gap-xs">
          <span
            aria-hidden="true"
            className="size-[12px] rounded-sm border border-outline bg-surface"
          />
          Libre
        </span>
        <span className="inline-flex items-center gap-xs">
          <span aria-hidden="true" className="size-[12px] rounded-sm bg-primary-container" />
          Occupé
        </span>
      </p>
    </section>
  );
}

function CaseEmplacement({ emplacement }: { emplacement: EmplacementDuRack }) {
  const occupe = emplacement.boite !== null;
  return (
    <td
      className={`min-w-[88px] rounded-md border px-sm py-xs text-center tabular-nums ${
        occupe
          ? 'border-primary-container bg-primary-container text-on-primary-container'
          : 'border-outline bg-surface text-on-surface-variant'
      }`}
    >
      <span className="block text-label-sm">E{emplacement.numero}</span>
      <span className="block text-label-md">{emplacement.boite?.code ?? 'Libre'}</span>
    </td>
  );
}
