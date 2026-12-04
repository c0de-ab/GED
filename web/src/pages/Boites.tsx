// Écran « Boîtes d'archives » : les boîtes à ranger d'abord, puis les autres avec leur emplacement ;
// pour chacune, ses documents, et l'ajout d'un document.
import type { Boite } from '@ged/commun';
import { Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { lireBoites } from '@/api/salle';
import { Bandeau } from '@/composants/Bandeau';
import { EnTeteTableau } from '@/composants/EnTeteTableau';
import { Pagination } from '@/composants/Pagination';
import { Button } from '@/composants/ui/button';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { FenetreAjouterDocument } from './boites/FenetreAjouterDocument';
import { FenetreCreerBoite } from './boites/FenetreCreerBoite';
import { FenetreRanger } from './boites/FenetreRanger';

type Fenetre =
  { genre: 'creer' } | { genre: 'ranger'; boite: Boite } | { genre: 'document'; boite: Boite };

export function Boites() {
  useTitre('Boîtes');
  const [page, setPage] = useState(1);
  const charger = useCallback(() => lireBoites(page), [page]);
  const { etat, donnees, recharger } = useChargement(charger);
  const [fenetre, setFenetre] = useState<Fenetre | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Après une action, la liste est relue par un GET : l'écran ne devine jamais le résultat.
  function terminer(texte: string) {
    setFenetre(null);
    setMessage(texte);
    recharger();
  }

  return (
    <div className="flex max-w-[1100px] flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <h1 className="text-headline-lg text-navy">Boîtes d&apos;archives</h1>
        <Button
          onClick={() => {
            setMessage(null);
            setFenetre({ genre: 'creer' });
          }}
        >
          <Plus size={18} aria-hidden="true" />
          Créer une boîte
        </Button>
      </header>

      {message !== null && <Bandeau ton="succes">{message}</Bandeau>}
      {etat === 'erreur' && (
        <Bandeau ton="erreur">La liste des boîtes n&apos;a pas pu être chargée.</Bandeau>
      )}
      {donnees !== undefined && donnees.total === 0 && (
        <p className="text-body-md text-on-surface-variant">
          Aucune boîte pour l&apos;instant. Créez la première pour commencer à ranger vos documents.
        </p>
      )}
      {donnees !== undefined && donnees.total > 0 && (
        <section className="overflow-hidden rounded-lg border border-outline-subtle bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Boîtes, celles à ranger en premier</caption>
              <EnTeteTableau
                colonnes={['Référence', 'Libellé', 'Emplacement', 'Documents']}
                avecActions
              />
              <tbody>
                {donnees.elements.map((boite) => (
                  <tr key={boite.id} className="hover:bg-surface-subtle">
                    <td className="px-lg py-md text-body-md font-medium text-on-surface tabular-nums">
                      {boite.code}
                    </td>
                    <td className="px-lg py-md text-body-md text-on-surface-variant">
                      {boite.intitule}
                    </td>
                    <td className="px-lg py-md text-body-md tabular-nums">
                      {boite.emplacement === null ? (
                        <span className="inline-flex rounded-full bg-warning-container px-sm py-xs text-label-sm text-on-warning-container">
                          À ranger
                        </span>
                      ) : (
                        boite.emplacement.code
                      )}
                    </td>
                    <td className="px-lg py-md text-body-md tabular-nums">
                      {boite.nbDocuments === 0 ? (
                        <span className="text-on-surface-variant">0</span>
                      ) : (
                        <Link
                          to={`/recherche?boite=${String(boite.id)}`}
                          aria-label={`${String(boite.nbDocuments)} documents : boîte ${boite.code}`}
                          className="text-primary hover:underline"
                        >
                          {boite.nbDocuments}
                        </Link>
                      )}
                    </td>
                    <td className="px-lg py-md">
                      <div className="flex justify-end gap-sm">
                        <Button
                          taille="petite"
                          variant="contour"
                          aria-label={`Ajouter un document : boîte ${boite.code}`}
                          onClick={() => {
                            setMessage(null);
                            setFenetre({ genre: 'document', boite });
                          }}
                        >
                          Ajouter un document
                        </Button>
                        <Button
                          taille="petite"
                          variant={boite.emplacement === null ? 'principal' : 'contour'}
                          aria-label={`${boite.emplacement === null ? 'Ranger' : 'Déplacer'} : boîte ${boite.code}`}
                          onClick={() => {
                            setMessage(null);
                            setFenetre({ genre: 'ranger', boite });
                          }}
                        >
                          {boite.emplacement === null ? 'Ranger' : 'Déplacer'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={donnees} nomDesElements="boîtes" allerA={setPage} />
        </section>
      )}

      {fenetre?.genre === 'creer' && (
        <FenetreCreerBoite
          fermer={() => {
            setFenetre(null);
          }}
          reussir={terminer}
        />
      )}
      {fenetre?.genre === 'document' && (
        <FenetreAjouterDocument
          boite={fenetre.boite}
          fermer={() => {
            setFenetre(null);
          }}
          reussir={terminer}
        />
      )}
      {fenetre?.genre === 'ranger' && (
        <FenetreRanger
          boite={fenetre.boite}
          fermer={() => {
            setFenetre(null);
          }}
          reussir={terminer}
          relireListe={recharger}
        />
      )}
    </div>
  );
}
