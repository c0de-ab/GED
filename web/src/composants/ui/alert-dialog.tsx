// Fenêtre de confirmation (shadcn/ui, sur Radix) : elle ne se ferme pas par un clic à côté,
// il faut choisir entre annuler et confirmer.
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import {
  CLASSES_DESCRIPTION,
  CLASSES_FENETRE,
  CLASSES_FOND,
  CLASSES_PIED,
  CLASSES_TITRE,
} from '@/composants/ui/dialog';

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogCancel = AlertDialogPrimitive.Cancel;

export function AlertDialogContent(props: ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay className={CLASSES_FOND} />
      <AlertDialogPrimitive.Content className={CLASSES_FENETRE} {...props} />
    </AlertDialogPrimitive.Portal>
  );
}

export function AlertDialogTitle(props: ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return <AlertDialogPrimitive.Title className={CLASSES_TITRE} {...props} />;
}

export function AlertDialogDescription(
  props: ComponentProps<typeof AlertDialogPrimitive.Description>,
) {
  return <AlertDialogPrimitive.Description className={CLASSES_DESCRIPTION} {...props} />;
}

export function AlertDialogFooter(props: ComponentProps<'div'>) {
  return <div className={CLASSES_PIED} {...props} />;
}

// Une confirmation affichée dès qu'elle est rendue ; Annuler appelle fermer.
export function AlertDialogOuvert({
  fermer,
  children,
}: {
  fermer: () => void;
  children: ReactNode;
}) {
  return (
    <AlertDialog
      open
      onOpenChange={(ouverte) => {
        if (!ouverte) fermer();
      }}
    >
      {children}
    </AlertDialog>
  );
}
