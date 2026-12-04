// Le mot de passe provisoire, affiché une seule fois à l'administrateur après une réinitialisation.
import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Bandeau } from '@/composants/Bandeau';
import { Button } from '@/composants/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/composants/ui/dialog';

export function FenetreMotDePasse({
  nom,
  motDePasse,
  fermer,
}: {
  nom: string;
  motDePasse: string;
  fermer: () => void;
}) {
  const [copie, setCopie] = useState(false);

  async function copier() {
    await navigator.clipboard.writeText(motDePasse);
    setCopie(true);
  }

  return (
    <Dialog
      open
      onOpenChange={(ouverte) => {
        if (!ouverte) fermer();
      }}
    >
      <DialogContent>
        <DialogTitle>Mot de passe provisoire</DialogTitle>
        <DialogDescription>Pour {nom}.</DialogDescription>
        <div className="flex items-center justify-between gap-sm rounded-md border border-outline bg-surface-subtle px-md py-sm">
          <span className="text-headline-md text-navy tabular-nums select-all">{motDePasse}</span>
          <Button variant="contour" taille="petite" onClick={() => void copier()}>
            <Copy size={16} aria-hidden="true" />
            {copie ? 'Copié' : 'Copier'}
          </Button>
        </div>
        <Bandeau ton="attente">
          Ce mot de passe ne sera plus affiché. Transmettez-le en main propre.
        </Bandeau>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="contour">Fermer</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
