-- La salle d'archives : racks, leurs emplacements, et les boîtes rangées dessus.

CREATE TABLE racks (
  id bigint GENERATED ALWAYS AS IDENTITY CONSTRAINT pk_racks PRIMARY KEY,
  code text NOT NULL CONSTRAINT uq_racks_code UNIQUE,
  -- Fixées à la création : les emplacements sont créés avec le rack et ne changent plus.
  nb_niveaux integer NOT NULL CONSTRAINT ck_racks_nb_niveaux CHECK (nb_niveaux BETWEEN 1 AND 10),
  emplacements_par_niveau integer NOT NULL
    CONSTRAINT ck_racks_emplacements_par_niveau CHECK (emplacements_par_niveau BETWEEN 1 AND 20),
  cree_le timestamptz NOT NULL DEFAULT now()
);

-- Le code d'un emplacement (R2-N3-E5) n'est pas stocké : il se déduit du rack, du niveau et du numéro.
CREATE TABLE emplacements (
  id bigint GENERATED ALWAYS AS IDENTITY CONSTRAINT pk_emplacements PRIMARY KEY,
  rack_id bigint NOT NULL CONSTRAINT fk_emplacements_rack REFERENCES racks (id),
  niveau integer NOT NULL,
  numero integer NOT NULL,
  CONSTRAINT uq_emplacements_position UNIQUE (rack_id, niveau, numero)
);

CREATE TABLE boites (
  id bigint GENERATED ALWAYS AS IDENTITY CONSTRAINT pk_boites PRIMARY KEY,
  code text NOT NULL CONSTRAINT uq_boites_code UNIQUE,
  intitule text NOT NULL,
  -- Vide tant que la boîte n'est pas rangée.
  emplacement_id bigint CONSTRAINT fk_boites_emplacement REFERENCES emplacements (id),
  cree_le timestamptz NOT NULL DEFAULT now(),
  -- R1 : un emplacement ne contient qu'une boîte. Plusieurs boîtes peuvent être « à ranger » :
  -- une contrainte UNIQUE accepte plusieurs valeurs vides.
  CONSTRAINT uq_boite_par_emplacement UNIQUE (emplacement_id)
);
