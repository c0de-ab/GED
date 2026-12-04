// Bouton du système de design (shadcn/ui, habillé au thème) : un seul bouton plein par écran.
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/composants/ui/classes';

export const variantesBouton = cva(
  'inline-flex shrink-0 items-center justify-center gap-sm whitespace-nowrap rounded-md transition-colors duration-120 ease-out focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-70',
  {
    variants: {
      variant: {
        // L'action principale de l'écran.
        principal: 'bg-primary text-on-primary hover:bg-navy',
        contour: 'border border-outline bg-surface text-on-surface hover:bg-surface-subtle',
        // Action qui retire quelque chose (désactiver) : discrète dans la liste…
        danger: 'border border-outline bg-surface text-error hover:bg-error-container/40',
        // … et pleine dans la fenêtre qui la confirme.
        destructif: 'bg-error text-on-error hover:bg-error/90',
      },
      taille: {
        normale: 'min-h-[44px] px-md py-sm text-label-lg lg:min-h-[40px]',
        // Boutons d'une ligne de tableau.
        petite: 'min-h-[36px] px-sm py-xs text-label-md',
      },
    },
    defaultVariants: { variant: 'principal', taille: 'normale' },
  },
);

export function Button({
  className,
  variant,
  taille,
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof variantesBouton>) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(variantesBouton({ variant, taille }), className)}
      {...props}
    />
  );
}
