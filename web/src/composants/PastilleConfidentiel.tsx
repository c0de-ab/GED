// Pastille « Confidentiel » : un cadenas et le mot, jamais la couleur seule.
import { Lock } from 'lucide-react';

export function PastilleConfidentiel() {
  return (
    <span className="inline-flex items-center gap-xs rounded-full bg-warning-container px-sm py-xs text-label-sm text-on-warning-container">
      <Lock size={14} aria-hidden="true" />
      Confidentiel
    </span>
  );
}
