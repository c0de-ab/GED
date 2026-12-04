// Le mot de passe provisoire, affiché une seule fois à l'administrateur après une réinitialisation.
import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Bandeau } from '@/composants/Bandeau';
import { Button } from '@/composants/ui/button';
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogOuvert,
  AlertDialogTitle,
} from '@/composants/ui/alert-dialog';

export function FenetreMotDePasse({
  nom,
  motDePasse,
  fermer,
}: {
  nom: string;
  motDePasse: string;
  fermer: () => void;
}) {
  const [copie, setCopie] = useState<'pas encore' | 'faite' | 'impossible'>('pas encore');
  // Le presse-papiers n'existe qu'en HTTPS ou sur localhost : ailleurs, on sélectionne à la main.
  const copieDisponible = 'clipboard' in navigator;

  async function copier() {
    try {
      await navigator.clipboard.writeText(motDePasse);
      setCopie('faite');
    } catch {
      setCopie('impossible');
    }
  }

  return (
    // Fenêtre de confirmation : ni un clic à côté ni Échap ne la ferment, seul « Fermer » le fait,
    // car le mot de passe ne sera plus jamais affiché.
    <AlertDialogOuvert fermer={fermer}>
      <AlertDialogContent
        onEscapeKeyDown={(evenement) => {
          evenement.preventDefault();
        }}
      >
        <AlertDialogTitle>Mot de passe provisoire</AlertDialogTitle>
        <AlertDialogDescription>Pour {nom}.</AlertDialogDescription>
        <div className="flex items-center justify-between gap-sm rounded-md border border-outline bg-surface-subtle px-md py-sm">
          <span className="text-headline-md text-navy tabular-nums select-all">{motDePasse}</span>
          {copieDisponible && (
            <Button variant="contour" taille="petite" onClick={() => void copier()}>
              <Copy size={16} aria-hidden="true" />
              {copie === 'faite' ? 'Copié' : 'Copier'}
            </Button>
          )}
        </div>
        {(!copieDisponible || copie === 'impossible') && (
          <p className="text-label-md text-on-surface-variant">
            Copie automatique impossible ici : sélectionnez le mot de passe pour le copier.
          </p>
        )}
        <Bandeau ton="attente">
          Ce mot de passe ne sera plus affiché. Transmettez-le en main propre.
        </Bandeau>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="contour">Fermer</Button>
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialogOuvert>
  );
}
