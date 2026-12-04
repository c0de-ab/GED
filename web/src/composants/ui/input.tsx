// Zone de saisie et liste de choix du système de design (shadcn/ui, habillées au thème).
import type { ComponentProps } from 'react';
import { cn } from '@/composants/ui/classes';

// Le même aspect pour une saisie et une liste de choix : elles se côtoient dans les formulaires.
const CLASSES_SAISIE = cn(
  'min-h-[44px] w-full rounded-md border border-outline bg-surface px-md py-sm text-body-lg text-on-surface placeholder:text-on-surface-variant lg:min-h-[40px]',
  'focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none',
  'aria-invalid:border-error disabled:opacity-60',
);

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(CLASSES_SAISIE, className)} {...props} />;
}

// Liste native : accessible au clavier et sur mobile sans rien ajouter.
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select data-slot="select" className={cn(CLASSES_SAISIE, className)} {...props} />;
}
