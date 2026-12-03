// Le hook de chargement passe par ses trois états et sait relire.
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useChargement } from '../src/hooks/useChargement';

describe('useChargement', () => {
  it('passe de « chargement » à « pret » avec les données', async () => {
    const charger = () => Promise.resolve('données');
    const { result } = renderHook(() => useChargement(charger));

    expect(result.current.etat).toBe('chargement');
    await waitFor(() => {
      expect(result.current.etat).toBe('pret');
    });
    expect(result.current.donnees).toBe('données');
  });

  it('passe à « erreur » quand le chargement échoue', async () => {
    const panne = new Error('panne');
    const charger = () => Promise.reject(panne);
    const { result } = renderHook(() => useChargement(charger));

    await waitFor(() => {
      expect(result.current.etat).toBe('erreur');
    });
    expect(result.current.erreur).toBe(panne);
  });

  it('relit les données à la demande, en gardant les anciennes entre-temps', async () => {
    let numero = 0;
    const charger = () => Promise.resolve(++numero);
    const { result } = renderHook(() => useChargement(charger));
    await waitFor(() => {
      expect(result.current.donnees).toBe(1);
    });

    act(() => {
      result.current.recharger();
    });

    expect(result.current.donnees).toBe(1);
    await waitFor(() => {
      expect(result.current.donnees).toBe(2);
    });
  });
});
