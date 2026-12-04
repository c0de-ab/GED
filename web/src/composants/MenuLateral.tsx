// Menu latéral : les pages permises par les rôles de la personne ; tiroir sur mobile.
import type { Role } from '@ged/commun';
import { House, Package, Search, UsersRound, Warehouse, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';

// Les pages du menu, et le rôle qui les voit (aucun : tout le monde). Chaque étape y ajoute les siennes.
const PAGES: { vers: string; libelle: string; icone: LucideIcon; role?: Role }[] = [
  { vers: '/', libelle: 'Accueil', icone: House },
  { vers: '/recherche', libelle: 'Recherche', icone: Search },
  { vers: '/salle', libelle: 'Salle', icone: Warehouse, role: 'ARCHIVISTE' },
  { vers: '/boites', libelle: 'Boîtes', icone: Package, role: 'ARCHIVISTE' },
  { vers: '/comptes', libelle: 'Comptes', icone: UsersRound, role: 'ADMIN' },
];

export function MenuLateral({
  roles,
  tiroirOuvert,
  fermerTiroir,
}: {
  roles: readonly Role[];
  tiroirOuvert: boolean;
  fermerTiroir: () => void;
}) {
  return (
    <aside
      id="menu-lateral"
      className={`${tiroirOuvert ? 'fixed inset-y-0 top-[56px] left-0 z-20 flex' : 'hidden'} w-[240px] shrink-0 flex-col gap-xs border-r border-outline-subtle bg-surface p-md lg:static lg:flex`}
    >
      <nav aria-label="Navigation principale" className="flex flex-col gap-xs">
        {PAGES.filter((page) => page.role === undefined || roles.includes(page.role)).map(
          ({ vers, libelle, icone: Icone }) => (
            <NavLink
              key={vers}
              to={vers}
              // « / » est le début de toutes les adresses : sans end, Accueil serait actif partout.
              end={vers === '/'}
              onClick={fermerTiroir}
              className="flex items-center gap-sm rounded-md px-md py-sm text-label-lg text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface aria-[current=page]:bg-primary-container aria-[current=page]:text-on-primary-container"
            >
              <Icone size={20} aria-hidden="true" />
              {libelle}
            </NavLink>
          ),
        )}
      </nav>
    </aside>
  );
}
