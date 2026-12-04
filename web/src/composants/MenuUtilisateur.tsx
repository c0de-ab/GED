// Menu de l'utilisateur dans l'en-tête : changer son mot de passe, se déconnecter.
import { ChevronDown, KeyRound, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { seDeconnecter } from '../api/auth';
import { useSession } from '../session/Session';

const ENTREE =
  'flex w-full items-center gap-sm px-md py-sm text-body-md text-on-surface hover:bg-surface-subtle';

export function MenuUtilisateur({ nom }: { nom: string }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const { relire } = useSession();
  const naviguer = useNavigate();

  // Échap, ou un clic hors du menu, le ferme.
  useEffect(() => {
    function surTouche(evenement: KeyboardEvent) {
      if (evenement.key === 'Escape') setOuvert(false);
    }
    function surClic(evenement: PointerEvent) {
      if (evenement.target instanceof Node && !zone.current?.contains(evenement.target)) {
        setOuvert(false);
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
    <div ref={zone} className="relative">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls="menu-utilisateur"
        onClick={() => {
          setOuvert(!ouvert);
        }}
        className="inline-flex items-center gap-xs rounded-md px-sm py-xs text-label-lg hover:bg-navy-muted focus-visible:ring-2 focus-visible:ring-on-navy focus-visible:outline-none"
      >
        {nom}
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {ouvert && (
        <div
          id="menu-utilisateur"
          className="absolute right-0 z-40 mt-xs w-[240px] rounded-lg border border-outline-subtle bg-surface py-xs shadow-sm"
        >
          <Link
            to="/mot-de-passe"
            className={ENTREE}
            onClick={() => {
              setOuvert(false);
            }}
          >
            <KeyRound size={18} aria-hidden="true" />
            Changer mon mot de passe
          </Link>
          <button type="button" className={ENTREE} onClick={() => void deconnecter()}>
            <LogOut size={18} aria-hidden="true" />
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
