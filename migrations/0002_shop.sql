create table if not exists profiles (
  user_id text primary key,
  display_name text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists products (
  id serial primary key,
  name text not null,
  brand text not null default 'Oussai',
  category text not null,
  price_cents integer not null check (price_cents >= 0),
  description text not null,
  hue text not null default 'forest',
  stock integer not null default 24 check (stock >= 0),
  created_by text not null default 'seed',
  created_at timestamptz not null default now()
);

create table if not exists product_views (
  id serial primary key,
  user_id text not null,
  product_id integer not null references products(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists product_views_user_idx on product_views (user_id);
create index if not exists product_views_product_idx on product_views (product_id);

create table if not exists wishlist (
  user_id text not null,
  product_id integer not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists cart_items (
  user_id text not null,
  product_id integer not null references products(id) on delete cascade,
  qty integer not null default 1 check (qty > 0 and qty < 20),
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists reviews (
  id serial primary key,
  user_id text not null,
  product_id integer not null references products(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

insert into products (name, brand, category, price_cents, description, hue, stock, created_by)
select * from (values
  ('Run Aero 2', 'Oussai Sport', 'Sport', 8990, 'Chaussure de running légère, semelle amortie pour les sorties quotidiennes sur route.', 'forest', 40, 'seed'),
  ('Sac Trail 20 L', 'Oussai Outdoor', 'Sport', 5490, 'Sac à dos respirant, poche hydratation et sangles réglables pour les randonnées courtes.', 'sand', 28, 'seed'),
  ('Montre Pulse', 'Oussai Tech', 'Électronique', 12900, 'Montre cardio avec suivi de pas, sommeil et notifications discrètes.', 'ink', 18, 'seed'),
  ('Tapis Studio', 'Oussai Home', 'Maison', 2490, 'Tapis de yoga antidérapant, 5 mm, facile à rouler après la séance.', 'clay', 50, 'seed'),
  ('Casque Atelier', 'Oussai Audio', 'Électronique', 7900, 'Casque circum-aural fermé, son équilibré pour le travail et la musique.', 'forest', 22, 'seed'),
  ('Lampe Bureau Nord', 'Oussai Home', 'Maison', 3900, 'Lampe orientable à lumière chaude, base lestée, idéale pour un bureau calme.', 'sand', 30, 'seed'),
  ('Coupe-vent Côte', 'Oussai Mode', 'Mode', 6900, 'Veste légère déperlante, coupe droite, se range dans sa poche.', 'ink', 26, 'seed'),
  ('Ballon Match', 'Oussai Sport', 'Sport', 1990, 'Ballon taille 5, coutures renforcées, pour terrain synthétique ou gazon.', 'clay', 60, 'seed'),
  ('Gourde Isotherme', 'Oussai Outdoor', 'Sport', 1890, 'Bouteille 750 ml, garde le froid 12 h. Bouchon anti-fuite.', 'forest', 70, 'seed'),
  ('Enceinte Pocket', 'Oussai Audio', 'Électronique', 4590, 'Enceinte compacte, autonomie 10 h, résistante aux éclaboussures.', 'ink', 24, 'seed'),
  ('Derby Ville', 'Oussai Mode', 'Mode', 9900, 'Chaussure de ville en cuir lisse, semelle souple pour la marche urbaine.', 'sand', 16, 'seed'),
  ('Haltères 2 × 4 kg', 'Oussai Home', 'Maison', 3290, 'Paire d''haltères compacts, poignée antiglisse, pour un entraînement à la maison.', 'clay', 34, 'seed')
) as v(name, brand, category, price_cents, description, hue, stock, created_by)
where not exists (select 1 from products);
