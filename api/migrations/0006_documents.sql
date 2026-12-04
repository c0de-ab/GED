-- Les documents : chaque fiche pointe vers sa boîte (l'original) et vers son PDF (la copie).

-- Recherche sans tenir compte des accents : « societe » trouve « Société ».
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE documents (
  id bigint GENERATED ALWAYS AS IDENTITY CONSTRAINT pk_documents PRIMARY KEY,
  titre text NOT NULL,
  type text NOT NULL
    CONSTRAINT ck_documents_type CHECK (type IN ('CONTRAT_PRESTATION', 'AVENANT', 'BON_COMMANDE')),
  date_document date NOT NULL,
  client text NOT NULL,
  confidentiel boolean NOT NULL DEFAULT false,
  -- Nom généré par le serveur, jamais celui envoyé par l'utilisateur.
  fichier_pdf text NOT NULL CONSTRAINT uq_documents_fichier_pdf UNIQUE,
  -- Obligatoire : on sait toujours où se trouve l'original.
  boite_id bigint NOT NULL CONSTRAINT fk_documents_boite REFERENCES boites (id),
  cree_le timestamptz NOT NULL DEFAULT now()
);

-- La page d'une boîte et le nombre de documents par boîte cherchent par boîte.
CREATE INDEX ix_documents_boite ON documents (boite_id);
