// Écran « Salle d'archives » : une carte par rack, avec son occupation.
import type { RackResume } from '@ged/commun';
import { Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { lireRacks } from '@/api/salle';
import { Bandeau } from '@/composants/Bandeau';
import { Pagination } from '@/composants/Pagination';
import { Button } from '@/composants/ui/button';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { FenetreCreerRack } from './salle/FenetreCreerRack';

export function Salle() {
  useTitre('Salle');
  const [page, setPage] = useState(1);
  const charger = useCallback(() => lireRacks(page), [page]);
  const { etat, donnees, recharger } = useChargement(charger);
  const [creation, setCreation] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex max-w-[1100px] flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="text-headline-lg text-navy">Salle d&apos;archives</h1>
          <p className="text-body-md text-on-surface-variant">Occupation des racks.</p>
        </div>
        <Button
          onClick={() => {
            setMessage(null);
            setCreation(true);
          }}
        >
          <Plus size={18} aria-hidden="true" />
          Créer un rack
        </Button>
      </header>

      {message !== null && <Bandeau ton="succes">{message}</Bandeau>}
      {etat === 'erreur' && <Bandeau ton="erreur">La salle n&apos;a pas pu être chargée.</Bandeau>}
      {donnees !== undefined && donnees.total === 0 && (
        <p className="text-body-md text-on-surface-variant">
          Aucun rack pour l&apos;instant. Créez le premier pour décrire la salle.
        </p>
      )}
      {donnees !== undefined && donnees.total > 0 && (
        <>
          <ul className="grid gap-md sm:grid-cols-2 lg:grid-cols-3">
            {donnees.elements.map((rack) => (
              <li key={rack.id}>
                <CarteRack rack={rack} />
              </li>
            ))}
          </ul>
          <div className="overflow-hidden rounded-lg border border-outline-subtle bg-surface">
            <Pagination page={donnees} nomDesElements="racks" allerA={setPage} />
          </div>
        </>
      )}

      {creation && (
        <FenetreCreerRack
          fermer={() => {
            setCreation(false);
          }}
          reussir={(texte) => {
            setCreation(false);
            setMessage(texte);
            recharger();
          }}
        />
      )}
    </div>
  );
}

function CarteRack({ rack }: { rack: RackResume }) {
  const taux = Math.round((rack.nbOccupes / rack.nbEmplacements) * 100);
  return (
    <Link
      to={`/salle/racks/${String(rack.id)}`}
      className="flex flex-col gap-sm rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm hover:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
    >
      <div className="flex items-center justify-between gap-sm">
        <h2 className="text-headline-md text-navy">Rack {rack.code}</h2>
        <span className="rounded-full bg-primary-container px-sm py-xs text-label-sm text-on-primary-container tabular-nums">
          {rack.nbOccupes} / {rack.nbEmplacements} occupés
        </span>
      </div>
      <p className="text-body-md text-on-surface-variant">
        {rack.nbNiveaux} niveaux · {rack.emplacementsParNiveau} emplacements par niveau
      </p>
      <div
        role="meter"
        aria-label={`Occupation du rack ${rack.code}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={taux}
        className="h-[6px] overflow-hidden rounded-full bg-surface-subtle"
      >
        <div className="h-full bg-primary" style={{ width: `${String(taux)}%` }} />
      </div>
    </Link>
  );
}
