// Pied d'une liste paginée : où l'on en est, et les pages précédente et suivante.
import type { Page } from '@ged/commun';
import { Button } from '@/composants/ui/button';

export function Pagination<T>({
  page: { page, limite, total },
  nomDesElements,
  allerA,
}: {
  page: Page<T>;
  // Au pluriel : « comptes », « documents ».
  nomDesElements: string;
  allerA: (page: number) => void;
}) {
  const nombreDePages = Math.max(1, Math.ceil(total / limite));
  return (
    <footer className="flex items-center justify-between border-t border-outline-subtle px-lg py-md">
      <span className="text-label-md text-on-surface-variant tabular-nums">
        Page {page} sur {nombreDePages} · {total} {nomDesElements}
      </span>
      <div className="flex items-center gap-xs">
        {page > 1 && (
          <Button
            variant="contour"
            taille="petite"
            onClick={() => {
              allerA(page - 1);
            }}
          >
            Précédent
          </Button>
        )}
        {page < nombreDePages && (
          <Button
            variant="contour"
            taille="petite"
            onClick={() => {
              allerA(page + 1);
            }}
          >
            Suivant
          </Button>
        )}
      </div>
    </footer>
  );
}
