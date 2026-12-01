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


type PhotoGroup =
  | "sportShoes" | "sportBottles" | "sportBalls" | "sportFitness" | "sportGear" | "sportClothing"
  | "homeFurniture" | "homeDecor" | "homeKitchen" | "homeTextiles"
  | "mensClothing" | "mensShoes" | "fashionAccessories"
  | "techAudio" | "techComputers" | "techPhones" | "techWearables" | "techCameras" | "techSmartHome";

const productPhotos: Record<PhotoGroup, string[]> = {
  sportShoes: [
    "1719523677291-a395426c1a87",
    "1786379582186-83ef57a1c420",
    "1738958668282-4c7446241e9e",
    "1676312834443-06c9ec87c8f7",
    "1542291026-7eec264c27ff",
    "1606107557195-0e29a4b5b4aa",
    "1637437757614-6491c8e915b5",
  ],
  sportBottles: [
    "1625708458528-802ec79b1ed8",
    "1615830477327-2e4ea7353903",
    "1523362628745-0c100150b504",
    "1605714312496-01e90cb509cc",
  ],
  sportBalls: [
    "1542652694-40abf526446e",
    "1614632537190-23e4146777db",
    "1505666287802-931dc83a0dc3",
  ],
  sportFitness: [
    "1754839004013-0276d56bc0e7",
    "1758875570600-8daf8d2f05f3",
    "1562771241-2e852edfce63",
    "1590239926044-4131f5d0654d",
  ],
  sportGear: [
    "1622560480654-d96214fdc887",
    "1553062407-98eeb64c6a62",
    "1676312834443-06c9ec87c8f7",
  ],
  sportClothing: [
    "1761896904104-334cad0f5d3b",
    "1761896902115-49793a359daf",
    "1714317437445-785581e4ff7a",
    "1760013531865-89ff324f83a6",
  ],
  homeFurniture: [
    "1723468351078-2bc2f8fc3a70",
    "1703962169473-54f6013756fa",
    "1729603453958-0e7222540051",
    "1759722669019-04b59f386fa5",
    "1597696929736-6d13bed8e6a8",
    "1750306956241-521124641c73",
    "1682774774505-2496b7107727",
  ],
  homeDecor: [
    "1607200458363-5e0e78254101",
    "1784901392739-c17de5ebeb59",
    "1607200711767-5f91ad860ae0",
    "1580064141068-f42c18d153f5",
    "1671798747351-db00b633ff96",
    "1714942179079-4fddb552d41d",
    "1655151418942-2bf9df1cfdf3",
    "1753932847231-7949af383b98",
    "1759847365004-8c17665602a6",
  ],
  homeKitchen: [
    "1760269734155-b6bb8c41dad6",
    "1793078479552-eb98223c2ad8",
    "1516646227334-6102731f3c25",
    "1514942179079-4fddb552d41d",
    "1759847365004-8c17665602a6",
  ],
  homeTextiles: [
    "1723468351078-2bc2f8fc3a70",
    "1703962169473-54f6013756fa",
    "1607200711767-5f91ad860ae0",
  ],
  mensClothing: [
    "1761896904104-334cad0f5d3b",
    "1761896902115-49793a359daf",
    "1714317437445-785581e4ff7a",
    "1760013531865-89ff324f83a6",
    "1543322748-33df6d3db806",
    "1635274605638-d44babc08a4f",
    "1623658580851-3b25bf83b4ea",
  ],
  mensShoes: [
    "1719523677291-a395426c1a87",
    "1603808033192-082d6919d3e1",
    "1603808033176-9d134e6f2c74",
    "1604671801908-6f0c6a092c05",
    "1582588678413-dbf45f4823e9",
  ],
  fashionAccessories: [
    "1761896904104-334cad0f5d3b",
    "1761896902115-49793a359daf",
    "1543322748-33df6d3db806",
    "1714317437445-785581e4ff7a",
  ],
  techAudio: [
    "1770292170233-5d9e235ec739",
    "1755182529034-189a6051faae",
    "1739764575613-ecc078ed173d",
    "1628202926206-c63a34b1618f",
    "1564286026068-768c72de7855",
    "1567928513899-997d98489fbd",
    "1505740420928-5e560c06d30e",
    "1599955051125-571f47e04316",
  ],
  techComputers: [
    "1645669141400-4f3f0350585a",
    "1577375729078-820d5283031c",
    "1705508216613-be1715a31212",
    "1712728267659-c68266df4fd0",
    "1498049794561-7780e7231661",
    "1517336714731-489689fd1ca8",
    "1560671582-7668ca55fdc8",
  ],
  techPhones: [
    "1712728267659-c68266df4fd0",
    "1511707171634-5f897ff02aa9",
    "1543322748-33df6d3db806",
    "1585060544812-6b45742d762f",
  ],
  techWearables: [
    "1523275335684-37898b6baf30",
    "1524805444758-089113d48a6d",
    "1544117519-31a4b719223d",
    "1637756856692-9428bed9466c",
  ],
  techCameras: [
    "1516035069371-29a1b244cc32",
    "1510127034890-1e5899e485ef",
    "1473968512647-3e447244af8f",
    "1599664223843-3e5a00ca76fd",
  ],
  techSmartHome: [
    "1712728267659-c68266df4fd0",
    "1498049794561-7780e7231661",
    "1517336714731-489689fd1ca8",
  ],
};

function stablePhotoIndex(value: string, length: number): number {
  let hash = 2166136261;
  for (const character of slugify(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % length;
}

function getPhotoGroup(category: DemoProduct["category"], name: string): PhotoGroup {
  const normalized = slugify(name);

  if (/halter|kettlebell|poids|dumbbell/.test(normalized)) return "sportFitness";

  if (category === "Sport") {
    if (/chauss|sneaker|run-aero/.test(normalized)) return "sportShoes";
    if (/gourde|bidon/.test(normalized)) return "sportBottles";
    if (/ballon/.test(normalized)) return "sportBalls";
    if (/sac|casque-velo|batons/.test(normalized)) return "sportGear";
    if (/kettlebell|halter|halt|corde|bande|tapis|rouleau|genou|barre|step|disque|poids|roue|boxe/.test(normalized)) return "sportFitness";
    if (/short|t-shirt|pantalon|veste|maillot|coupe-vent/.test(normalized)) return "sportClothing";
    return "sportGear";
  }

  if (category === "Maison") {
    if (/mug|cafe|cafet|theiere|planche|ustensile|poele|huile|conservation|couteaux|cuisine/.test(normalized)) return "homeKitchen";
    if (/canape|fauteuil|chaise|table|bureau|etagere|bibliotheque|porte-manteau|miroir-mural/.test(normalized)) return "homeFurniture";
    if (/coussin|plaid|housse|rideau|serviette|peignoir|drap|couette|oreiller|linge|tapis/.test(normalized)) return "homeTextiles";
    return "homeDecor";
  }

  if (category === "Mode") {
    if (/derby|baskets|sneakers|chaussures|bottines|mocassins/.test(normalized)) return "mensShoes";
    if (/montre|bracelet|collier|boucles|lunettes|ceinture|portefeuille|sac|pochette|cravate|gants|bonnet|casquette|echarpe|parapluie|chaussettes/.test(normalized)) return "fashionAccessories";
    return "mensClothing";
  }

  if (/ecouteurs|casque|enceinte|audio|son|radio|micro/.test(normalized)) return "techAudio";
  if (/montre|bracelet-fitness/.test(normalized)) return "techWearables";
  if (/camera|appareil-photo|objectif|trepied|drone|dashcam|action/.test(normalized)) return "techCameras";
  if (/smartphone|telephone|tablette|liseuse|gps/.test(normalized)) return "techPhones";
  if (/ampoule|prise|robot|routeur|repeteur/.test(normalized)) return "techSmartHome";
  if (/clavier|souris|ecran|webcam|ordinateur|support-ordinateur|usb|ssd|cle-usb|station|projecteur|tv-box|imprimante|manette|tapis-souris/.test(normalized)) return "techComputers";
  return "techComputers";
}

function productImage(category: DemoProduct["category"], name: string): DemoProduct["image"] {
  const group = getPhotoGroup(category, name);
  const photoIds = productPhotos[group];
  const photoId = photoIds[stablePhotoIndex(name, photoIds.length)];
  return {
    url: `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1000&q=82`,
    alt: `Visuel illustratif du produit ${name}, photographie de produit sans modèle humain`,
  };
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
      "T-shirt DryFit Manches Longues", "Pantalon Motion", "Veste Training", "Tapis Fitness Pro",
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
      "Jean Slim", "Jogging Urban", "Pantalon Cargo", "Chemise Manches Longues", "Veste Longue",
      "Pull Col Montant", "Chemise Flanelle", "Polo Manches Longues", "Pantalon Droit",
      "Veste Tailleur", "Costume Modern", "Chemise Lin", "Cardigan Soft",
      "Gilet Sans Manches", "Écharpe Laine", "Bonnet Côtelé", "Casquette Logo",
      "Ceinture Cuir", "Portefeuille Compact", "Sac Cabas", "Sac Bandoulière",
      "Sac à Dos City", "Sacoche Crossbody", "Baskets Street", "Sneakers Canvas",
      "Bottines Cuir", "Chaussures Ville Cuir", "Mocassins Classic", "Chaussettes Coton Pack",
      "Lunettes Soleil", "Montre Minimal", "Bracelet Acier", "Collier Fin",
      "Boucles d'Oreilles", "Pochette Soirée", "Cravate Soie", "Gants Cuir",
      "Parapluie Compact",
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

export const demoProducts: DemoProduct[] = catalogs.flatMap((catalog) => {
  // Keep the original catalog and add a second clearly labeled collection
  // edition so every category contains 100 distinct, stable products.
  const expandedNames = [
    ...catalog.names,
    ...catalog.names.map((name) => `${name} - Série 2`),
  ];

  return expandedNames.map((name, index) => {
    const seedKey =
      legacySeedKeys[name] ??
      `demo-${slugify(catalog.category)}-${String(index + 1).padStart(3, "0")}-${slugify(name)}`;
    const image = productImage(catalog.category, name);

    return {
      seedKey,
      name,
      brand: catalog.brand,
      category: catalog.category,
      priceCents: catalog.basePrice + ((index * 1937 + 719) % catalog.priceSpread),
      description: catalog.descriptions[index % catalog.descriptions.length],
      hue: hueCycle[index % hueCycle.length],
      stock: 8 + ((index * 7 + 3) % 53),
      image,
    };
  });
});

if (demoProducts.length !== 400) {
  throw new Error(`Le catalogue doit contenir 400 produits, reçu: ${demoProducts.length}`);
}

for (const category of ["Sport", "Maison", "Mode", "Électronique"] as const) {
  const count = demoProducts.filter((product) => product.category === category).length;
  if (count !== 100) {
    throw new Error(`La catégorie ${category} doit contenir 100 produits, reçu: ${count}`);
  }
}

if (new Set(demoProducts.map((product) => product.seedKey)).size !== 400) {
  throw new Error("Les seedKey du catalogue doivent être uniques.");
}
