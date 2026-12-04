// Bandeau de message du système de design (shadcn/ui, habillé au thème), un ton par usage.
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/composants/ui/classes';

const variantesAlerte = cva('flex items-start gap-sm rounded-md border px-md py-sm text-body-md', {
  variants: {
    ton: {
      erreur: 'border-error/30 bg-error-container text-on-error-container',
      attente: 'border-warning/30 bg-warning-container text-on-warning-container',
      info: 'border-outline bg-surface-subtle text-on-surface',
      succes: 'border-success/30 bg-success-container text-on-success-container',
    },
  },
  defaultVariants: { ton: 'info' },
});

export type TonAlerte = NonNullable<VariantProps<typeof variantesAlerte>['ton']>;

export function Alert({
  className,
  ton,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof variantesAlerte>) {
  return <div data-slot="alert" className={cn(variantesAlerte({ ton }), className)} {...props} />;
}
