// Le client transforme toute réponse d'erreur en ErreurAppel lisible par les formulaires.
import { describe, expect, it, vi } from 'vitest';
import { envoyer, ErreurAppel } from '../src/api/client';

function repondre(reponse: Response | Error) {
  vi.stubGlobal('fetch', () =>
    reponse instanceof Error ? Promise.reject(reponse) : Promise.resolve(reponse),
  );
}

async function echecDe(promesse: Promise<unknown>): Promise<ErreurAppel> {
  const erreur: unknown = await promesse.catch((raison: unknown) => raison);
  if (!(erreur instanceof ErreurAppel)) throw new Error('Une ErreurAppel était attendue.');
  return erreur;
}

describe('envoyer', () => {
  it("lit les erreurs au format de l'API", async () => {
    const erreurs = [{ code: '400', champ: 'email', message: "L'e-mail n'est pas valide." }];
    repondre(new Response(JSON.stringify({ erreurs }), { status: 400 }));

    const echec = await echecDe(envoyer('POST', '/api/auth/inscription', {}));

    expect(echec.statut).toBe(400);
    expect(echec.erreurs).toEqual(erreurs);
  });

  it("donne un message clair quand la réponse n'est pas au format de l'API", async () => {
    repondre(new Response('<html>Bad Gateway</html>', { status: 502 }));

    const echec = await echecDe(envoyer('GET', '/api/auth/moi'));

    expect(echec.erreurs).toEqual([
      { code: '502', message: 'Une erreur inattendue est survenue. Réessayez dans un instant.' },
    ]);
  });

  it('signale un serveur qui ne répond pas', async () => {
    repondre(new TypeError('Failed to fetch'));

    const echec = await echecDe(envoyer('GET', '/api/auth/moi'));

    expect(echec.statut).toBe(0);
    expect(echec.message).toBe('Le serveur ne répond pas. Réessayez dans un instant.');
  });
});
