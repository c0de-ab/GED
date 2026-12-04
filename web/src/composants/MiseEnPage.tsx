// Mise en page des écrans connectés : en-tête bleu marine avec le menu de l'utilisateur,
// menu latéral (tiroir sur mobile), puis le contenu de la page.
import type { Role, UtilisateurConnecte } from '@ged/commun';
import {
  ChevronDown,
  House,
  KeyRound,
  LogOut,
  Menu,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { seDeconnecter } from '../api/auth';
import { useSession } from '../session/Session';
import { Logo } from './Logo';

// Les pages du menu, et le rôle qui les voit (aucun : tout le monde). Chaque étape y ajoute les siennes.
const PAGES: { vers: string; libelle: string; icone: LucideIcon; role?: Role }[] = [
  { vers: '/', libelle: 'Accueil', icone: House },
  { vers: '/comptes', libelle: 'Comptes', icone: UsersRound, role: 'ADMIN' },
];

const ENTREE_MENU =
  'flex w-full items-center gap-sm px-md py-sm text-body-md text-on-surface hover:bg-surface-subtle';

export function MiseEnPage({
  utilisateur: { nom, roles },
  children,
}: {
  utilisateur: UtilisateurConnecte;
  children: ReactNode;
}) {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [tiroirOuvert, setTiroirOuvert] = useState(false);
  const zoneMenu = useRef<HTMLDivElement>(null);
  const { relire } = useSession();
  const naviguer = useNavigate();

  // Échap ferme les menus ; un clic hors du menu utilisateur le ferme aussi.
  useEffect(() => {
    function surTouche(evenement: KeyboardEvent) {
      if (evenement.key !== 'Escape') return;
      setMenuOuvert(false);
      setTiroirOuvert(false);
    }
    function surClic(evenement: PointerEvent) {
      if (evenement.target instanceof Node && !zoneMenu.current?.contains(evenement.target)) {
        setMenuOuvert(false);
      }
    }
    document.addEventListener('keydown', surTouche);
    document.addEventListener('pointerdown', surClic);
    return () => {
      document.removeEventListener('keydown', surTouche);
      document.removeEventListener('pointerdown', surClic);
    };
  }, []);

  async function deconnecter() {
    // Même si l'appel échoue, la session relue dit où l'on en est vraiment.
    await seDeconnecter().catch(() => undefined);
    relire();
    void naviguer('/connexion');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 flex h-[56px] shrink-0 items-center justify-between bg-navy px-lg text-on-navy">
        <div className="flex items-center gap-md">
          <button
            type="button"
            aria-label="Ouvrir le menu"
            aria-expanded={tiroirOuvert}
            aria-controls="menu-lateral"
            onClick={() => {
              setTiroirOuvert(!tiroirOuvert);
            }}
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-md hover:bg-navy-muted lg:hidden"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Link to="/">
            <Logo />
          </Link>
        </div>
        <div ref={zoneMenu} className="relative">
          <button
            type="button"
            aria-expanded={menuOuvert}
            aria-controls="menu-utilisateur"
            onClick={() => {
              setMenuOuvert(!menuOuvert);
            }}
            className="inline-flex items-center gap-xs rounded-md px-sm py-xs text-label-lg hover:bg-navy-muted focus-visible:ring-2 focus-visible:ring-on-navy focus-visible:outline-none"
          >
            {nom}
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          {menuOuvert && (
            <div
              id="menu-utilisateur"
              className="absolute right-0 z-40 mt-xs w-[240px] rounded-lg border border-outline-subtle bg-surface py-xs shadow-sm"
            >
              <Link
                to="/mot-de-passe"
                className={ENTREE_MENU}
                onClick={() => {
                  setMenuOuvert(false);
                }}
              >
                <KeyRound size={18} aria-hidden="true" />
                Changer mon mot de passe
              </Link>
              <button type="button" className={ENTREE_MENU} onClick={() => void deconnecter()}>
                <LogOut size={18} aria-hidden="true" />
                Se déconnecter
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="flex flex-1">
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
                  end
                  onClick={() => {
                    setTiroirOuvert(false);
                  }}
                  className="flex items-center gap-sm rounded-md px-md py-sm text-label-lg text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface aria-[current=page]:bg-primary-container aria-[current=page]:text-on-primary-container"
                >
                  <Icone size={20} aria-hidden="true" />
                  {libelle}
                </NavLink>
              ),
            )}
          </nav>
        </aside>
        <main className="flex-1 p-md lg:p-xl">{children}</main>
      </div>
    </div>
  );
}
