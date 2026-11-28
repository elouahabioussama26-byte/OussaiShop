export type DemoProduct = {
  seedKey: string;
  name: string;
  brand: string;
  category: "Sport" | "Maison" | "Mode" | "Électronique";
  priceCents: number;
  description: string;
  hue: "forest" | "sand" | "ink" | "clay";
  stock: number;
  image: { url: string; alt: string };
};

type CatalogConfig = {
  category: DemoProduct["category"];
  brand: string;
  hue: DemoProduct["hue"];
  basePrice: number;
  priceSpread: number;
  names: string[];
  imageIds: string[];
  descriptions: string[];
};

const legacySeedKeys: Record<string, string> = {
  "Run Aero 2": "run-aero-2",
  "Sac Trail 20 L": "sac-trail-20l",
  "Ballon Match": "ballon-match",
  "Gourde Isotherme": "gourde-isotherme",
  "Montre Pulse": "montre-pulse",
  "Tapis Studio": "tapis-studio",
  "Casque Atelier": "casque-atelier",
  "Lampe Bureau Nord": "lampe-bureau-nord",
  "Coupe-vent Côte": "coupe-vent-cote",
  "Enceinte Pocket": "enceinte-pocket",
  "Derby Ville": "derby-ville",
  "Haltères 2 × 4 kg": "halteres-2x4kg",
};

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const catalogs: CatalogConfig[] = [
  {
    category: "Sport",
    brand: "Oussai Sport",
    hue: "forest",
    basePrice: 1290,
    priceSpread: 18800,
    names: [
      "Run Aero 2", "Sac Trail 20 L", "Ballon Match", "Gourde Isotherme",
      "Chaussures Sprint Flex", "Veste Running Wind", "Short Performance",
      "T-shirt DryFit", "Legging Motion", "Brassière Active", "Tapis Fitness Pro",
      "Kettlebell 8 kg", "Corde à sauter Speed", "Bandes élastiques Set",
      "Rouleau de massage", "Sac de sport Urban", "Gants Fitness Grip",
      "Genouillères Support", "Ceinture Running", "Lunettes Sport UV",
      "Casque Vélo Aero", "Gants Cyclisme", "Maillot Vélo", "Pompe Vélo Compact",
      "Bidon Vélo 750 ml", "Tapis Yoga Zen", "Blocs Yoga Cork", "Sangle Yoga Stretch",
      "Ballon Pilates 65 cm", "Roue Abdominale Core", "Barre de Traction Door",
      "Step Fitness", "Disques 2,5 kg", "Haltères Ajustables", "Poids Chevilles 1 kg",
      "Chronomètre Coach", "Montre Cardio Move", "Lampe Frontale Trail",
      "Bâtons Randonnée", "Veste Imperméable Trek", "Chaussures Randonnée",
      "Sac Hydratation 5 L", "Serviette Microfibre", "Raquette Padel",
      "Ballon Basketball Pro", "Ballon Volley", "Gants Boxe", "Pattes d'Ours Boxe",
      "Cônes d'Entraînement", "Gilet Réfléchissant",
    ],
    imageIds: [
      "1542291026-7eec264c27ff", "1534438327276-14e5300c3a48",
      "1517836357463-d25dfeac3438", "1461896836934-ffe607ba8211",
      "1571019613454-1cb2f99b2d8b", "1583454110551-21f2fa2afe61",
      "1518611012118-696072aa579a", "1517963628607-235ccdd5476c",
      "1599058917212-d750089bc07f", "1593079831268-3381b0db4a77",
    ],
    descriptions: [
      "Un équipement polyvalent pensé pour les entraînements réguliers et les sorties actives.",
      "Une conception confortable et résistante, adaptée à un usage sportif au quotidien.",
      "Un accessoire pratique avec une finition soignée pour accompagner vos séances.",
      "Un essentiel pour bouger librement, à la salle comme en plein air.",
      "Un modèle fonctionnel qui associe confort, maintien et liberté de mouvement.",
    ],
  },
  {
    category: "Maison",
    brand: "Oussai Home",
    hue: "sand",
    basePrice: 990,
    priceSpread: 42000,
    names: [
      "Tapis Studio", "Lampe Bureau Nord", "Haltères 2 × 4 kg",
      "Coussin Lin Naturel", "Vase Céramique Sable", "Lampe de Chevet Alba",
      "Plaid Coton Doux", "Housse de Coussin Terra", "Miroir Mural Ovale",
      "Table Basse Noma", "Chaise Scandinave", "Bureau Compact",
      "Étagère Modulable", "Bibliothèque Oak", "Fauteuil Relax", "Canapé 2 Places",
      "Table d'Appoint", "Tapis Salon Berbère", "Rideau Occultant",
      "Panier Rangement", "Boîte Organisateur", "Porte-Manteau Bois",
      "Horloge Murale Minimal", "Cadres Photo Set", "Plante Artificielle Ficus",
      "Pot de Fleurs Céramique", "Diffuseur Parfum", "Bougie Ambre",
      "Serviettes Bain Set", "Peignoir Coton", "Tapis de Bain", "Distributeur Savon",
      "Porte-Brosse à Dents", "Miroir Salle de Bain LED", "Draps Percale",
      "Couette Légère", "Oreiller Mémoire", "Panier à Linge", "Corbeille Papier",
      "Mug Céramique", "Service à Café 4 pièces", "Théière en Verre",
      "Planche à Découper", "Set Ustensiles Cuisine", "Poêle Antiadhésive",
      "Bouteille à Huile", "Boîtes de Conservation", "Organiseur de Tiroir",
      "Coffret Couteaux Cuisine", "Cafetière Espresso",
    ],
    imageIds: [
      "1600210492486-724fe5c67fb0", "1600607687939-ce8a6c25118c",
      "1600585154340-be6161a56a0c", "1616486338812-3dadae4b4ace",
      "1618221195710-dd6b41faaea6", "1616486029423-aaa4789e8c9a",
      "1615874694520-474822394e73", "1617104678098-de229db51175",
      "1600566753086-00f18fb6b3ea", "1600607687920-4e2a09cf159d",
    ],
    descriptions: [
      "Une pièce facile à intégrer dans votre intérieur, avec des lignes sobres et intemporelles.",
      "Un essentiel de la maison qui associe fonctionnalité, confort et finition soignée.",
      "Un objet pensé pour rendre votre espace plus agréable et mieux organisé.",
      "Une solution pratique au quotidien, conçue pour s'harmoniser avec différents styles.",
      "Un design simple et chaleureux pour apporter une touche utile à votre intérieur.",
    ],
  },
  {
    category: "Mode",
    brand: "Oussai Mode",
    hue: "ink",
    basePrice: 1490,
    priceSpread: 36000,
    names: [
      "Coupe-vent Côte", "Derby Ville", "T-shirt Essential", "Chemise Oxford",
      "Polo Classic", "Pull Col Rond", "Sweat Minimal", "Veste Denim",
      "Blouson Bomber", "Manteau Long", "Pantalon Chino", "Jean Straight",
      "Jean Slim", "Jogging Urban", "Short Coton", "Robe Midi", "Robe Chemise",
      "Jupe Plissée", "Blouse Fluide", "Top Côtelé", "Legging Daily",
      "Veste Tailleur", "Costume Modern", "Chemise Lin", "Cardigan Soft",
      "Gilet Sans Manches", "Écharpe Laine", "Bonnet Côtelé", "Casquette Logo",
      "Ceinture Cuir", "Portefeuille Compact", "Sac Cabas", "Sac Bandoulière",
      "Sac à Dos City", "Sacoche Crossbody", "Baskets Street", "Sneakers Canvas",
      "Bottines Cuir", "Sandales Cuir", "Mocassins Classic", "Chaussettes Coton Pack",
      "Lunettes Soleil", "Montre Minimal", "Bracelet Acier", "Collier Fin",
      "Boucles d'Oreilles", "Pochette Soirée", "Cravate Soie", "Gants Cuir",
      "Parapluie Compact",
    ],
    imageIds: [
      "1483985988355-763728e1935b", "1490481651871-ab68de25d43d",
      "1529139574466-a303027c1d8b", "1523381210434-271e8be1f52b",
      "1503342217505-b0a15ec3261c", "1544441893-675973e31985",
      "1515886657613-9f3515b0c78f", "1525507119028-ed4c629a60a3",
      "1434389677669-e08b4cac3105", "1551232864-3f0890e580d9",
    ],
    descriptions: [
      "Une pièce facile à porter, pensée pour composer des tenues confortables au quotidien.",
      "Une coupe soignée et un style polyvalent pour accompagner différentes occasions.",
      "Un essentiel du dressing qui privilégie le confort et des finitions discrètes.",
      "Un modèle sobre à associer facilement avec vos basiques préférés.",
      "Une pièce pratique qui apporte une touche actuelle à votre garde-robe.",
    ],
  },
  {
    category: "Électronique",
    brand: "Oussai Tech",
    hue: "clay",
    basePrice: 1990,
    priceSpread: 85000,
    names: [
      "Montre Pulse", "Casque Atelier", "Enceinte Pocket", "Smartphone Nova 5G",
      "Écouteurs Sans Fil Air", "Clavier Mécanique", "Souris Ergonomique",
      "Écran 27 Pouces", "Webcam HD", "Micro USB Studio", "Support Ordinateur",
      "Chargeur USB-C 65 W", "Batterie Externe 20 000 mAh", "Câble USB-C 2 m",
      "Hub USB-C 7-en-1", "Station d'Accueil", "Disque SSD 1 To", "Clé USB 128 Go",
      "Routeur Wi-Fi 6", "Répéteur Wi-Fi", "Caméra IP", "Ampoule Connectée",
      "Prise Intelligente", "Lampe LED Bureau", "Tablette 10 Pouces", "Liseuse",
      "Appareil Photo Compact", "Trépied Photo", "Objectif 50 mm",
      "Stabilisateur Smartphone", "Drone Mini", "Projecteur Full HD", "TV Box 4K",
      "Manette Gaming", "Clavier Gaming", "Casque Gaming", "Tapis Souris XL",
      "Console Portable", "Montre Connectée Sport", "Bracelet Fitness",
      "Enceinte Bluetooth Mini", "Barre de Son", "Radio Internet", "Aspirateur Robot",
      "Caméra Action", "Dashcam Auto", "Chargeur Sans Fil",
      "Support Téléphone Voiture", "GPS Vélo", "Imprimante Compacte",
    ],
    imageIds: [
      "1517336714731-489689fd1ca8", "1511707171634-5f897ff02aa9",
      "1505740420928-5e560c06d30e", "1523275335684-37898b6baf30",
      "1496181133206-80ce9b88a853", "1525547719571-a2d4ac8945e2",
      "1546868871-7041f2a55e12", "1592899677977-9c10ca588bbd",
      "1583394838336-acd977736f90", "1606041008023-472dfb5e530f",
    ],
    descriptions: [
      "Un accessoire connecté conçu pour simplifier vos usages numériques au quotidien.",
      "Un appareil pratique qui associe fonctionnalités utiles et prise en main intuitive.",
      "Une solution compacte et polyvalente pour le travail, les loisirs ou la maison.",
      "Une conception moderne avec des fonctions essentielles et une utilisation simple.",
      "Un équipement fiable pour compléter votre espace numérique et rester connecté.",
    ],
  },
];

const hueCycle: DemoProduct["hue"][] = ["forest", "sand", "ink", "clay"];

export const demoProducts: DemoProduct[] = catalogs.flatMap((catalog) =>
  catalog.names.map((name, index) => {
    const seedKey =
      legacySeedKeys[name] ??
      `demo-${slugify(catalog.category)}-${String(index + 1).padStart(2, "0")}-${slugify(name)}`;
    const imageId = catalog.imageIds[index % catalog.imageIds.length];

    return {
      seedKey,
      name,
      brand: catalog.brand,
      category: catalog.category,
      priceCents: catalog.basePrice + ((index * 1937 + 719) % catalog.priceSpread),
      description: catalog.descriptions[index % catalog.descriptions.length],
      hue: hueCycle[index % hueCycle.length],
      stock: 8 + ((index * 7 + 3) % 53),
      image: {
        url: `https://images.unsplash.com/photo-${imageId}?auto=format&fit=crop&w=1000&q=82`,
        alt: `Photo illustrative de ${name}`,
      },
    };
  }),
);

if (demoProducts.length !== 200) {
  throw new Error(`Le catalogue doit contenir 200 produits, reçu: ${demoProducts.length}`);
}

for (const category of ["Sport", "Maison", "Mode", "Électronique"] as const) {
  const count = demoProducts.filter((product) => product.category === category).length;
  if (count !== 50) {
    throw new Error(`La catégorie ${category} doit contenir 50 produits, reçu: ${count}`);
  }
}

if (new Set(demoProducts.map((product) => product.seedKey)).size !== 200) {
  throw new Error("Les seedKey du catalogue doivent être uniques.");
}
