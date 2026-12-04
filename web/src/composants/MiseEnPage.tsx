// Mise en page des écrans connectés : en-tête bleu marine, menu latéral, puis le contenu.
import type { UtilisateurConnecte } from '@ged/commun';
import { Menu } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from './Logo';
import { MenuLateral } from './MenuLateral';
import { MenuUtilisateur } from './MenuUtilisateur';

export function MiseEnPage({
  utilisateur: { nom, roles },
  children,
}: {
  utilisateur: UtilisateurConnecte;
  children: ReactNode;
}) {
  const [tiroirOuvert, setTiroirOuvert] = useState(false);

  // Échap ferme le tiroir du menu sur mobile.
  useEffect(() => {
    function surTouche(evenement: KeyboardEvent) {
      if (evenement.key === 'Escape') setTiroirOuvert(false);
    }
    document.addEventListener('keydown', surTouche);
    return () => {
      document.removeEventListener('keydown', surTouche);
    };
  }, []);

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
        <MenuUtilisateur nom={nom} />
      </header>
      <div className="flex flex-1">
        <MenuLateral
          roles={roles}
          tiroirOuvert={tiroirOuvert}
          fermerTiroir={() => {
            setTiroirOuvert(false);
          }}
        />
        <main className="flex-1 p-md lg:p-xl">{children}</main>
      </div>
    </div>
  );
}
