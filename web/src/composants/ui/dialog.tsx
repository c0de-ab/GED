// Fenêtre du système de design (shadcn/ui, sur Radix) : le focus reste dedans, Échap la ferme,
// et il revient au bouton qui l'a ouverte.
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/composants/ui/classes';

export const Dialog = DialogPrimitive.Root;

// Classes partagées avec AlertDialog : fond assombri et carte centrée de la maquette.
export const CLASSES_FOND =
  'fixed inset-0 z-50 bg-navy/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0';
export const CLASSES_FENETRE =
  'fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-md rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm duration-200 focus:outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95';
export const CLASSES_TITRE = 'text-headline-md text-navy';
export const CLASSES_DESCRIPTION = 'text-body-md text-on-surface-variant';
export const CLASSES_PIED = 'flex justify-end gap-sm pt-xs';

export function DialogContent({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={CLASSES_FOND} />
      <DialogPrimitive.Content className={cn(CLASSES_FENETRE, className)} {...props} />
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn(CLASSES_TITRE, className)} {...props} />;
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn(CLASSES_DESCRIPTION, className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(CLASSES_PIED, className)} {...props} />;
}

export const DialogClose = DialogPrimitive.Close;

// Une fenêtre affichée dès qu'elle est rendue ; la fermer (Échap, clic à côté) appelle fermer.
export function DialogOuvert({ fermer, children }: { fermer: () => void; children: ReactNode }) {
  return (
    <Dialog
      open
      onOpenChange={(ouverte) => {
        if (!ouverte) fermer();
      }}
    >
      {children}
    </Dialog>
  );
}
