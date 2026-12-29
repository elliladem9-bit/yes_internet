// Real destinations, hotels (real names/addresses/coordinates), airlines and clearly labeled
// demo flights used to enrich the platform seed. All prices are in TND.

export const TND_PER_LEGACY_EUR = 3.4;

const u = (id, w = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const img = u;

export const L = (fr, en, ar) => ({ fr, en, ar });

export const destinationGeo = {
  marrakech: {
    latitude: 31.6295,
    longitude: -7.9811,
    gallery: [u('1539020140153-e479b8c22e70'), u('1530789253388-582c481c54b0')],
    attractions: [
      {
        name: L('Place Jemaa el-Fna', 'Jemaa el-Fna Square', 'ساحة جامع الفنا'),
        description: L('Cœur animé de la médina, célèbre pour ses conteurs et ses étals.', 'The lively heart of the medina, famous for storytellers and food stalls.', 'قلب المدينة القديمة النابض بالحياة.'),
        latitude: 31.6258,
        longitude: -7.9891,
      },
      {
        name: L('Jardin Majorelle', 'Majorelle Garden', 'حديقة ماجوريل'),
        description: L('Jardin botanique bleu cobalt et villa art déco.', 'Cobalt-blue botanical garden with an art deco villa.', 'حديقة نباتية شهيرة بألوانها الزرقاء.'),
        latitude: 31.6417,
        longitude: -8.0031,
      },
      {
        name: L('Palais de la Bahia', 'Bahia Palace', 'قصر البهية'),
        description: L('Palais du XIXe siècle aux patios et zelliges raffinés.', '19th-century palace with ornate courtyards and tilework.', 'قصر تاريخي فاخر بزخارف تقليدية.'),
        latitude: 31.6218,
        longitude: -7.9829,
      },
    ],
  },
  istanbul: {
    latitude: 41.0082,
    longitude: 28.9784,
    gallery: [u('1541432901042-2d8bd64b4a9b'), u('1527838832700-5059252407fa')],
    attractions: [
      {
        name: L('Sainte-Sophie', 'Hagia Sophia', 'آيا صوفيا'),
        description: L('Monument emblématique entre Byzance et l’Empire ottoman.', 'Iconic monument spanning Byzantium and the Ottoman era.', 'معلم تاريخي شهير في إسطنبول.'),
        latitude: 41.0086,
        longitude: 28.9802,
      },
      {
        name: L('Mosquée Bleue', 'Blue Mosque', 'المسجد الأزرق'),
        description: L('Mosquée du XVIIe siècle aux six minarets et faïences bleues.', '17th-century mosque with six minarets and blue tiles.', 'مسجد تاريخي بستة مآذن وزخارف زرقاء.'),
        latitude: 41.0054,
        longitude: 28.9768,
      },
      {
        name: L('Grand Bazar', 'Grand Bazaar', 'البازار الكبير'),
        description: L('Marché couvert historique aux mille échoppes.', 'Historic covered market with thousands of stalls.', 'سوق تقليدي كبير مليء بالحرف والمحلات.'),
        latitude: 41.0108,
        longitude: 28.968,
      },
    ],
  },
  paris: {
    latitude: 48.8566,
    longitude: 2.3522,
    gallery: [u('1499856871958-5b9627545d1a'), u('1522093007474-d86e9bf7ba6f')],
    attractions: [
      {
        name: L('Tour Eiffel', 'Eiffel Tower', 'برج إيفل'),
        description: L('Dame de fer offrant un panorama sur tout Paris.', 'The Iron Lady offering panoramic views over Paris.', 'رمز باريس الشهير بإطلالات رائعة.'),
        latitude: 48.8584,
        longitude: 2.2945,
      },
      {
        name: L('Musée du Louvre', 'Louvre Museum', 'متحف اللوفر'),
        description: L('Le plus grand musée d’art au monde.', 'The world’s largest art museum.', 'أكبر متحف فني في العالم.'),
        latitude: 48.8606,
        longitude: 2.3376,
      },
      {
        name: L('Basilique du Sacré-Cœur', 'Sacré-Cœur Basilica', 'كنيسة ساكري كور'),
        description: L('Basilique de Montmartre dominant la capitale.', 'Montmartre basilica overlooking the capital.', 'كنيسة شهيرة على تل مونمارتر.'),
        latitude: 48.8867,
        longitude: 2.3431,
      },
    ],
  },
  dubai: {
    latitude: 25.2048,
    longitude: 55.2708,
    gallery: [u('1518684079-3c830dcef090'), u('1512100356356-de1b84283e18')],
    attractions: [
      {
        name: L('Burj Khalifa', 'Burj Khalifa', 'برج خليفة'),
        description: L('Plus haute tour du monde avec observatoires.', 'The world’s tallest tower with observation decks.', 'أطول برج في العالم.'),
        latitude: 25.1972,
        longitude: 55.2744,
      },
      {
        name: L('Dubai Mall', 'Dubai Mall', 'دبي مول'),
        description: L('Gigantesque centre commercial et aquarium.', 'Massive shopping centre and aquarium.', 'مركز تسوق ضخم وحوض أسماك.'),
        latitude: 25.1985,
        longitude: 55.2796,
      },
      {
        name: L('Marina Beach', 'Marina Beach', 'شاطئ المارينا'),
        description: L('Plage urbaine face aux gratte-ciel.', 'Urban beach facing the skyscrapers.', 'شاطئ عصري أمام ناطحات السحاب.'),
        latitude: 25.0805,
        longitude: 55.1403,
      },
    ],
  },
  bali: {
    latitude: -8.4095,
    longitude: 115.1889,
    gallery: [u('1544644181-1484b3fdfc62'), u('1573790387438-4da905039392')],
    attractions: [
      {
        name: L('Temple d’Uluwatu', 'Uluwatu Temple', 'معبد أولواتو'),
        description: L('Temple perché sur les falaises au-dessus de l’océan.', 'Cliff-top temple above the Indian Ocean.', 'معبد فوق المنحدرات المطلة على المحيط.'),
        latitude: -8.8291,
        longitude: 115.0849,
      },
      {
        name: L('Rizières de Tegallalang', 'Tegallalang Rice Terraces', 'مدرجات أرز تيغالالانغ'),
        description: L('Paysages en terrasses emblématiques d’Ubud.', 'Iconic terraced landscapes near Ubud.', 'مدرجات أرز خلابة قرب أوبود.'),
        latitude: -8.4312,
        longitude: 115.2794,
      },
      {
        name: L('Palais d’Ubud', 'Ubud Palace', 'قصر أوبود'),
        description: L('Palais royal et spectacles de danse traditionnelle.', 'Royal palace with traditional dance performances.', 'قصر ملكي وعروض رقص تقليدية.'),
        latitude: -8.5069,
        longitude: 115.2625,
      },
    ],
  },
  lisbon: {
    latitude: 38.7223,
    longitude: -9.1393,
    gallery: [u('1585208798174-6cedd86e019a'), u('1541849546-216549ae216d')],
    attractions: [
      {
        name: L('Tour de Belém', 'Belém Tower', 'برج بيليم'),
        description: L('Tour fortifiée du XVIe siècle au bord du Tage.', '16th-century fortified tower on the Tagus.', 'برج تاريخي على ضفاف نهر تاجة.'),
        latitude: 38.6916,
        longitude: -9.216,
      },
      {
        name: L('Quartier d’Alfama', 'Alfama District', 'حي ألفاما'),
        description: L('Ruelles pittoresques et points de vue sur la ville.', 'Picturesque lanes and city viewpoints.', 'أزقة تقليدية وإطلالات جميلة.'),
        latitude: 38.7118,
        longitude: -9.13,
      },
      {
        name: L('Place du Commerce', 'Praça do Comércio', 'ساحة كوميرسيو'),
        description: L('Grande place ouverte sur le fleuve.', 'Grand riverside square.', 'ساحة كبيرة مفتوحة على النهر.'),
        latitude: 38.7075,
        longitude: -9.1364,
      },
    ],
  },
  cairo: {
    latitude: 30.0444,
    longitude: 31.2357,
    gallery: [u('1568322445389-f64ac2515020'), u('1503177119275-0aa32b3a9368')],
    attractions: [
      {
        name: L('Pyramides de Gizeh', 'Giza Pyramids', 'أهرامات الجيزة'),
        description: L('Merveilles antiques au sud-ouest du Caire.', 'Ancient wonders southwest of Cairo.', 'من عجائب العالم القديم.'),
        latitude: 29.9792,
        longitude: 31.1342,
      },
      {
        name: L('Sphinx de Gizeh', 'Great Sphinx of Giza', 'أبو الهول'),
        description: L('Statue monumentale veillant sur le plateau.', 'Monumental statue guarding the plateau.', 'تمثال ضخم يحرس الهضبة.'),
        latitude: 29.9753,
        longitude: 31.1376,
      },
      {
        name: L('Musée égyptien du Caire', 'Egyptian Museum', 'المتحف المصري'),
        description: L('Trésors pharaoniques au cœur de la ville.', 'Pharaonic treasures in the city centre.', 'كنوز فرعونية في قلب القاهرة.'),
        latitude: 30.0478,
        longitude: 31.2336,
      },
    ],
  },
  maldives: {
    latitude: 4.1755,
    longitude: 73.5093,
    gallery: [u('1590523277543-a94d2e4eb00b'), u('1544551763-46a013bb70d5')],
    attractions: [
      {
        name: L('Marché aux poissons de Malé', 'Malé Fish Market', 'سوق السمك في ماليه'),
        description: L('Marché local animé au bord du port.', 'Bustling local market by the harbour.', 'سوق محلي نشيط قرب الميناء.'),
        latitude: 4.1777,
        longitude: 73.509,
      },
      {
        name: L('Plage de Hulhumalé', 'Hulhumalé Beach', 'شاطئ هولومالي'),
        description: L('Longue plage de sable blanc et eaux turquoise.', 'Long white-sand beach with turquoise water.', 'شاطئ طويل برمال بيضاء ومياه فيروزية.'),
        latitude: 4.2111,
        longitude: 73.5405,
      },
      {
        name: L('Récif Banana', 'Banana Reef', 'شعاب بنانا'),
        description: L('Site de plongée réputé pour ses coraux.', 'Renowned diving site with vibrant coral.', 'موقع غطس شهير بالشعاب المرجانية.'),
        latitude: 4.247,
        longitude: 73.442,
      },
    ],
  },
  hammamet: {
    latitude: 36.4,
    longitude: 10.6167,
    gallery: [u('1519046904884-53103b34b206'), u('1520454974749-611b7248ffdb')],
    attractions: [
      {
        name: L('Médina et fort de Hammamet', 'Hammamet Medina & Fort', 'مدينة الحمامات القديمة وقلعتها'),
        description: L('Ruelles blanches et remparts face au golfe.', 'Whitewashed lanes and ramparts facing the gulf.', 'أزقة بيضاء وأسوار مطلة على الخليج.'),
        latitude: 36.4003,
        longitude: 10.6148,
      },
      {
        name: L('Plage de Hammamet', 'Hammamet Beach', 'شاطئ الحمامات'),
        description: L('Longue plage de sable fin bordée d’hôtels.', 'Long sandy beach lined with resorts.', 'شاطئ رملي طويل تحيط به المنتجعات.'),
        latitude: 36.3915,
        longitude: 10.5605,
      },
      {
        name: L('Golf Citrus', 'Citrus Golf', 'ملعب سيتريس للغولف'),
        description: L('Parcours de golf international entre oliviers et citronniers.', 'International golf course among olive and citrus trees.', 'ملعب غولف دولي وسط أشجار الزيتون والحمضيات.'),
        latitude: 36.371,
        longitude: 10.532,
      },
    ],
  },
  djerba: {
    latitude: 33.8756,
    longitude: 10.8576,
    gallery: [u('1540202404-a2f29016b523'), u('1510414842594-a61c69b5ae57')],
    attractions: [
      {
        name: L('Houmt Souk', 'Houmt Souk', 'حومة السوق'),
        description: L('Capitale insulaire aux souks colorés.', 'Island capital with colourful souks.', 'عاصمة الجزيرة بأسواقها الملونة.'),
        latitude: 33.8756,
        longitude: 10.8576,
      },
      {
        name: L('Synagogue de la Ghriba', 'El Ghriba Synagogue', 'كنيس الغريبة'),
        description: L('Lieu de pèlerinage historique de l’île.', 'Historic pilgrimage site on the island.', 'موقع ديني تاريخي في الجزيرة.'),
        latitude: 33.812,
        longitude: 10.985,
      },
      {
        name: L('Djerba Explore Park', 'Djerba Explore Park', 'منتزه جربة إكسبلور'),
        description: L('Ferme aux crocodiles et village traditionnel.', 'Crocodile farm and traditional village.', 'مزرعة تماسيح وقرية تقليدية.'),
        latitude: 33.825,
        longitude: 10.935,
      },
    ],
  },
  sousse: {
    latitude: 35.8256,
    longitude: 10.6084,
    gallery: [u('1493558103817-58b2924bce98'), u('1505142468610-359e7d316be0')],
    attractions: [
      {
        name: L('Ribat de Sousse', 'Ribat of Sousse', 'رباط سوسة'),
        description: L('Forteresse médiévale et tour panoramique.', 'Medieval fortress with panoramic tower.', 'قلعة تاريخية وبرج بإطلالة بانورامية.'),
        latitude: 35.828,
        longitude: 10.639,
      },
      {
        name: L('Grande Mosquée de Sousse', 'Great Mosque of Sousse', 'الجامع الكبير بسوسة'),
        description: L('Mosquée fortifiée du IXe siècle.', '9th-century fortified mosque.', 'جامع تاريخي محصن.'),
        latitude: 35.827,
        longitude: 10.636,
      },
      {
        name: L('Port El Kantaoui', 'Port El Kantaoui', 'ميناء القنطاوي'),
        description: L('Marina animée et zone balnéaire.', 'Lively marina and seaside resort area.', 'مارينا سياحية نابضة بالحياة.'),
        latitude: 35.892,
        longitude: 10.594,
      },
    ],
  },
  tunis: {
    latitude: 36.8065,
    longitude: 10.1815,
    gallery: [u('1534113414509-0eec2bfb493f'), u('1602088113235-229c19758e9f')],
    attractions: [
      {
        name: L('Médina de Tunis', 'Tunis Medina', 'المدينة القديمة بتونس'),
        description: L('Patrimoine UNESCO et souks artisanaux.', 'UNESCO heritage site and artisan souks.', 'تراث عالمي وأسواق تقليدية.'),
        latitude: 36.798,
        longitude: 10.171,
      },
      {
        name: L('Musée national du Bardo', 'Bardo National Museum', 'المتحف الوطني بباردو'),
        description: L('Plus riche collection de mosaïques romaines.', 'World’s richest collection of Roman mosaics.', 'أغنى مجموعة من الفسيفساء الرومانية.'),
        latitude: 36.809,
        longitude: 10.134,
      },
      {
        name: L('Sidi Bou Saïd', 'Sidi Bou Said', 'سيدي بوسعيد'),
        description: L('Village bleu et blanc sur les hauteurs.', 'Blue-and-white hilltop village.', 'قرية زرقاء وبيضاء على التلة.'),
        latitude: 36.871,
        longitude: 10.341,
      },
    ],
  },
  antalya: {
    latitude: 36.8969,
    longitude: 30.7133,
    gallery: [u('1502680390469-be75c86b636f'), u('1473116763249-2faaef81ccda')],
    attractions: [
      {
        name: L('Kaleiçi', 'Kaleiçi Old Town', 'كاليتشي البلدة القديمة'),
        description: L('Vieille ville ottomane et port pittoresque.', 'Ottoman old town and picturesque harbour.', 'بلدة عثمانية قديمة وميناء ساحر.'),
        latitude: 36.884,
        longitude: 30.705,
      },
      {
        name: L('Cascades de Düden', 'Düden Waterfalls', 'شلالات دودن'),
        description: L('Chutes spectaculaires plongeant dans la mer.', 'Spectacular falls cascading into the sea.', 'شلالات خلابة تلتقي بالبحر.'),
        latitude: 36.963,
        longitude: 30.783,
      },
      {
        name: L('Plage de Konyaaltı', 'Konyaaltı Beach', 'شاطئ كونيالتي'),
        description: L('Grande plage de galets face aux montagnes.', 'Long pebble beach backed by mountains.', 'شاطئ طويل تحيط به الجبال.'),
        latitude: 36.886,
        longitude: 30.635,
      },
    ],
  },
  cappadoce: {
    latitude: 38.6431,
    longitude: 34.8289,
    gallery: [u('1641128324972-af3212f0f6bd'), u('1476514525535-07fb3b4ae5f1')],
    attractions: [
      {
        name: L('Musée en plein air de Göreme', 'Göreme Open Air Museum', 'متحف غوريم المفتوح'),
        description: L('Églises rupestres et fresques millénaires.', 'Rock-cut churches with ancient frescoes.', 'كنائس منحوتة في الصخر بلوحات جدارية قديمة.'),
        latitude: 38.64,
        longitude: 34.835,
      },
      {
        name: L('Cheminées de fées', 'Fairy Chimneys', 'مداخن الجنيات'),
        description: L('Formations volcaniques uniques de la vallée.', 'Unique volcanic formations of the valley.', 'تشكيلات بركانية فريدة في الوادي.'),
        latitude: 38.645,
        longitude: 34.828,
      },
      {
        name: L('Forteresse d’Uçhisar', 'Uçhisar Castle', 'قلعة أوتشيسار'),
        description: L('Citadelle rocheuse et panorama sur la Cappadoce.', 'Rock citadel with panoramic Cappadocia views.', 'قلعة صخرية بإطلالات بانورامية.'),
        latitude: 38.628,
        longitude: 34.806,
      },
    ],
  },
  rome: {
    latitude: 41.9028,
    longitude: 12.4964,
    gallery: [u('1515542622106-78bda8ba0e5b'), u('1529260830199-42c24126f198')],
    attractions: [
      {
        name: L('Colisée', 'Colosseum', 'الكولوسيوم'),
        description: L('Amphithéâtre antique emblématique de Rome.', 'Iconic ancient Roman amphitheatre.', 'المسرح الروماني الشهير.'),
        latitude: 41.8902,
        longitude: 12.4922,
      },
      {
        name: L('Basilique Saint-Pierre', 'St. Peter’s Basilica', 'كاتدرائية القديس بطرس'),
        description: L('Chef-d’œuvre de la Cité du Vatican.', 'Masterpiece in Vatican City.', 'تحفة فنية في الفاتيكان.'),
        latitude: 41.9022,
        longitude: 12.4539,
      },
      {
        name: L('Fontaine de Trevi', 'Trevi Fountain', 'نافورة تريفي'),
        description: L('Fontaine baroque la plus célèbre d’Italie.', 'Italy’s most famous baroque fountain.', 'أشهر نافورة باروكية في إيطاليا.'),
        latitude: 41.9009,
        longitude: 12.4833,
      },
    ],
  },
  santorini: {
    latitude: 36.4166,
    longitude: 25.4317,
    gallery: [u('1613395877344-13d4a8e0d49e'), u('1508964942454-1a56651d54ac')],
    attractions: [
      {
        name: L('Oia', 'Oia', 'أويا'),
        description: L('Village blanc célèbre pour ses couchers de soleil.', 'Whitewashed village famous for sunsets.', 'قرية بيضاء شهيرة بغروب الشمس.'),
        latitude: 36.4618,
        longitude: 25.376,
      },
      {
        name: L('Fira', 'Fira', 'فيرا'),
        description: L('Capitale de l’île accrochée à la caldeira.', 'Island capital perched on the caldera.', 'عاصمة الجزيرة المطلة على الكالديرا.'),
        latitude: 36.4166,
        longitude: 25.4317,
      },
      {
        name: L('Plage Rouge', 'Red Beach', 'الشاطئ الأحمر'),
        description: L('Plage volcanique aux falaises ocre.', 'Volcanic beach with ochre cliffs.', 'شاطئ بركاني بمنحدرات حمراء.'),
        latitude: 36.348,
        longitude: 25.426,
      },
    ],
  },
};

export const extraDestinations = [
  {
    slug: 'hammamet',
    name: L('Hammamet', 'Hammamet', 'الحمامات'),
    country: L('Tunisie', 'Tunisia', 'تونس'),
    region: 'north_africa',
    bestSeason: 'summer',
    tags: ['beach', 'family', 'honeymoon', 'gastronomy', 'luxury'],
    coverImage: u('1560275619-4662e36fa65c'),
    description: L(
      'Perle du Cap Bon célèbre pour ses plages de sable fin, sa médina fortifiée et ses resorts en bord de mer.',
      'Pearl of Cap Bon, famous for its fine sandy beaches, fortified medina and seafront resorts.',
      'جوهرة الوطن القبلي الشهيرة بشواطئها الرملية ومدينتها العتيقة ومنتجعاتها الساحلية.'
    ),
    highlights: [
      L('Plages de sable fin', 'Fine sandy beaches', 'شواطئ رملية ناعمة'),
      L('Médina et fort historique', 'Historic medina and fort', 'المدينة العتيقة والقلعة'),
      L('Resorts et thalassothérapie', 'Resorts and thalassotherapy', 'منتجعات وعلاج بمياه البحر'),
    ],
    isFeatured: true,
  },
  {
    slug: 'djerba',
    name: L('Djerba', 'Djerba', 'جربة'),
    country: L('Tunisie', 'Tunisia', 'تونس'),
    region: 'north_africa',
    bestSeason: 'spring_autumn',
    tags: ['beach', 'family', 'nature', 'gastronomy', 'culture'],
    coverImage: u('1507525428034-b723cf961d3e'),
    description: L(
      'Île méditerranéenne aux plages paisibles, villages traditionnels et patrimoine multiculturel.',
      'Mediterranean island with peaceful beaches, traditional villages and multicultural heritage.',
      'جزيرة متوسطية هادئة بشواطئها وقراها التقليدية وتراثها المتعدد الثقافات.'
    ),
    highlights: [
      L('Plages de la zone touristique', 'Touristic beach area', 'شواطئ المنطقة السياحية'),
      L('Houmt Souk et artisanat', 'Houmt Souk and crafts', 'حومة السوق والحرف التقليدية'),
      L('Patrimoine de la Ghriba', 'El Ghriba heritage', 'تراث الغريبة'),
    ],
    isFeatured: true,
  },
  {
    slug: 'sousse',
    name: L('Sousse', 'Sousse', 'سوسة'),
    country: L('Tunisie', 'Tunisia', 'تونس'),
    region: 'north_africa',
    bestSeason: 'summer',
    tags: ['beach', 'culture', 'family', 'gastronomy'],
    coverImage: u('1587974928442-77dc3e0dba72'),
    description: L(
      'Cité côtière dynamique inscrite à l’UNESCO, entre médina fortifiée, plages et marina d’El Kantaoui.',
      'Lively UNESCO-listed coastal city combining a fortified medina, beaches and Port El Kantaoui.',
      'مدينة ساحلية نشيطة مدرجة في التراث العالمي تجمع بين المدينة العتيقة والشواطئ ومارينا القنطاوي.'
    ),
    highlights: [
      L('Ribat et médina UNESCO', 'UNESCO medina and Ribat', 'الرباط والمدينة العتيقة'),
      L('Plages et port de plaisance', 'Beaches and marina', 'الشواطئ وميناء الترفيه'),
    ],
    isFeatured: false,
  },
  {
    slug: 'tunis',
    name: L('Tunis', 'Tunis', 'تونس العاصمة'),
    country: L('Tunisie', 'Tunisia', 'تونس'),
    region: 'north_africa',
    bestSeason: 'spring_autumn',
    tags: ['culture', 'city_break', 'gastronomy', 'luxury'],
    coverImage: u('1569959220744-ff553533f492'),
    description: L(
      'Capitale historique mêlant médina millénaire, musées prestigieux et escapades vers Sidi Bou Saïd.',
      'Historic capital blending an ancient medina, prestigious museums and escapes to Sidi Bou Saïd.',
      'العاصمة التاريخية التي تجمع المدينة العتيقة والمتاحف الشهيرة ورحلات سيدي بوسعيد.'
    ),
    highlights: [
      L('Médina de Tunis', 'Tunis Medina', 'المدينة العتيقة'),
      L('Musée du Bardo', 'Bardo Museum', 'متحف باردو'),
      L('Sidi Bou Saïd', 'Sidi Bou Saïd', 'سيدي بوسعيد'),
    ],
    isFeatured: true,
  },
  {
    slug: 'antalya',
    name: L('Antalya', 'Antalya', 'أنطاليا'),
    country: L('Turquie', 'Turkey', 'تركيا'),
    region: 'middle_east',
    bestSeason: 'spring_autumn',
    tags: ['beach', 'family', 'luxury', 'gastronomy', 'culture'],
    coverImage: u('1515238152791-8216bfdf89a7'),
    description: L(
      'Riviera turque aux plages de galets, vieille ville ottomane et cascades spectaculaires.',
      'Turkish Riviera with pebble beaches, Ottoman old town and spectacular waterfalls.',
      'الريفييرا التركية بشواطئها وبلدتها العثمانية القديمة وشلالاتها الساحرة.'
    ),
    highlights: [
      L('Kaleiçi et port', 'Kaleiçi and harbour', 'كاليتشي والميناء'),
      L('Cascades de Düden', 'Düden Waterfalls', 'شلالات دودن'),
      L('Plages de Konyaaltı', 'Konyaaltı beaches', 'شواطئ كونيالتي'),
    ],
    isFeatured: true,
  },
  {
    slug: 'cappadoce',
    name: L('Cappadoce', 'Cappadocia', 'كابادوكيا'),
    country: L('Turquie', 'Turkey', 'تركيا'),
    region: 'middle_east',
    bestSeason: 'spring_autumn',
    tags: ['culture', 'adventure', 'honeymoon', 'luxury'],
    coverImage: u('1570939274717-7eda259b50ed'),
    description: L(
      'Paysages lunaires de cheminées de fées, grottes troglodytes et vols en montgolfière au lever du soleil.',
      'Lunar fairy-chimney landscapes, cave dwellings and sunrise hot-air balloon flights.',
      'مناظر خلابة لمداخن الجنيات ومساكن الكهوف ورحلات المنطاد عند شروق الشمس.'
    ),
    highlights: [
      L('Montgolfières au lever du soleil', 'Sunrise hot-air balloons', 'رحلات المنطاد عند الشروق'),
      L('Vallées et églises rupestres', 'Valleys and rock churches', 'الوديان والكنائس الصخرية'),
    ],
    isFeatured: true,
  },
  {
    slug: 'rome',
    name: L('Rome', 'Rome', 'روما'),
    country: L('Italie', 'Italy', 'إيطاليا'),
    region: 'europe',
    bestSeason: 'spring_autumn',
    tags: ['culture', 'city_break', 'gastronomy', 'honeymoon'],
    coverImage: u('1552832230-c0197dd311b5'),
    description: L(
      'Ville éternelle concentrant trois millénaires d’art, de cuisine italienne et d’architecture baroque.',
      'Eternal city packing three millennia of art, Italian cuisine and baroque architecture.',
      'المدينة الخالدة التي تجمع ثلاثة آلاف عام من الفن والمطبخ الإيطالي والعمارة الباروكية.'
    ),
    highlights: [
      L('Colisée et Forum romain', 'Colosseum and Roman Forum', 'الكولوسيوم والمنتدى الروماني'),
      L('Vatican et Fontaine de Trevi', 'Vatican and Trevi Fountain', 'الفاتيكان ونافورة تريفي'),
    ],
    isFeatured: false,
  },
  {
    slug: 'santorini',
    name: L('Santorin', 'Santorini', 'سانتوريني'),
    country: L('Grèce', 'Greece', 'اليونان'),
    region: 'europe',
    bestSeason: 'summer',
    tags: ['honeymoon', 'beach', 'luxury', 'gastronomy'],
    coverImage: u('1570077188670-e3a8d69ac5ff'),
    description: L(
      'Île des Cyclades aux maisons blanches et coupoles bleues surplombant une caldeira volcanique.',
      'Cycladic island of whitewashed houses and blue domes overlooking a volcanic caldera.',
      'جزيرة سيكلاديز بمنازلها البيضاء وقبابها الزرقاء المطلة على الكالديرا البركانية.'
    ),
    highlights: [
      L('Coucher de soleil à Oia', 'Sunset in Oia', 'غروب الشمس في أويا'),
      L('Plages volcaniques', 'Volcanic beaches', 'الشواطئ البركانية'),
    ],
    isFeatured: true,
  },
];

// Image pools: each hotel receives 3 unique photos (cover, room, dining/spa).
const COVER_IMAGES = [
  { id: '1566073771259-6a8506099945', category: 'exterior', caption: 'Piscine et façade de l’hôtel' },
  { id: '1571896349842-33c89424de2d', category: 'exterior', caption: 'Extérieur de l’hôtel' },
  { id: '1551882547-ff40c63fe5fa', category: 'pool', caption: 'Piscine extérieure' },
  { id: '1542314831-068cd1dbfeeb', category: 'exterior', caption: 'Façade élégante' },
  { id: '1584132967334-10e028bd69f7', category: 'pool', caption: 'Piscine du resort' },
  { id: '1540541338287-41700207dee6', category: 'pool', caption: 'Piscine panoramique' },
  { id: '1520250497591-112f2f40a3f4', category: 'pool', caption: 'Piscine et transats' },
  { id: '1571003123894-1f0594d2b5d9', category: 'exterior', caption: 'Hôtel et jardins' },
  { id: '1587985064135-0366536eab42', category: 'pool', caption: 'Piscine au calme' },
  { id: '1584132915807-fd1f5fbc078f', category: 'pool', caption: 'Espace piscine' },
  { id: '1590073242678-70ee3fc28e8e', category: 'exterior', caption: 'Resort et palmiers' },
  { id: '1559825481-12a05cc00344', category: 'pool', caption: 'Piscine extérieure' },
  { id: '1576013551627-0cc20b96c2a7', category: 'pool', caption: 'Bassin et terrasse' },
  { id: '1561501878-aabd62634533', category: 'pool', caption: 'Piscine à débordement' },
  { id: '1571902943202-507ec2618e8f', category: 'pool', caption: 'Piscine avec vue' },
  { id: '1610641818989-c2051b5e2cfd', category: 'pool', caption: 'Piscine contemporaine' },
  { id: '1613977257363-707ba9348227', category: 'pool', caption: 'Piscine privée' },
  { id: '1613977257592-4871e5fcd7c4', category: 'pool', caption: 'Piscine et lounge' },
  { id: '1563911302283-d2bc129e7570', category: 'pool', caption: 'Piscine du complexe' },
  { id: '1544124094-8aea0374da93', category: 'pool', caption: 'Piscine et jardin tropical' },
  { id: '1611048268330-53de574cae3b', category: 'exterior', caption: 'Réception et façade' },
  { id: '1621293954908-907159247fc8', category: 'exterior', caption: 'Architecture de l’hôtel' },
  { id: '1629140727571-9b5c6f6267b4', category: 'exterior', caption: 'Entrée de l’hôtel' },
  { id: '1631049307264-da0ec9d70304', category: 'exterior', caption: 'Hôtel de charme' },
  { id: '1586611292717-f828b167408c', category: 'exterior', caption: 'Façade et terrasse' },
  { id: '1578774204375-826dc5d996ed', category: 'exterior', caption: 'Hôtel et espaces extérieurs' },
];

const ROOM_IMAGES = [
  '1582719508461-905c673771fd',
  '1590490360182-c33d57733427',
  '1611892440504-42a792e24d32',
  '1618773928121-c32242e63f39',
  '1616594039964-ae9021a400a0',
  '1596394516093-501ba68a0ba6',
  '1561501900-3701fa6a0864',
  '1578683010236-d716f9a3f461',
  '1517840901100-8179e982acb7',
  '1505691723518-36a5ac3be353',
  '1522708323590-d24dbb6b0267',
  '1560448204-e02f11c3d0e2',
  '1582719478250-c89cae4dc85b',
  '1598928506311-c55ded91a20c',
  '1559599101-f09722fb4948',
  '1566665797739-1674de7a421a',
  '1568495248636-6432b97bd949',
  '1540518614846-7eded433c457',
  '1505693416388-ac5ce068fe85',
  '1522771739844-6a9f6d5f14af',
  '1560185007-cde436f6a4d0',
  '1560185127-6ed189bf02f4',
  '1595515106969-1ce29566ff1c',
  '1615874959474-d609969a20ed',
  '1615874694520-474822394e73',
  '1615529182904-14819c35db37',
];

const THIRD_IMAGES = [
  { id: '1517248135467-4c7edcad34c4', category: 'restaurant', caption: 'Restaurant de l’hôtel' },
  { id: '1414235077428-338989a2e8c0', category: 'restaurant', caption: 'Salle de restaurant' },
  { id: '1552566626-52f8b828add9', category: 'restaurant', caption: 'Table gastronomique' },
  { id: '1559339352-11d035aa65de', category: 'restaurant', caption: 'Restaurant élégant' },
  { id: '1550966871-3ed3cdb5ed0c', category: 'restaurant', caption: 'Restaurant et bar' },
  { id: '1592861956120-e524fc739696', category: 'restaurant', caption: 'Espace restauration' },
  { id: '1424847651672-bf20a4b0982b', category: 'restaurant', caption: 'Restaurant chaleureux' },
  { id: '1544148103-0773bf10d330', category: 'restaurant', caption: 'Salle à manger' },
  { id: '1555396273-367ea4eb4db5', category: 'restaurant', caption: 'Restaurant et terrasse' },
  { id: '1514933651103-005eec06c04b', category: 'restaurant', caption: 'Restaurant du soir' },
  { id: '1466978913421-dad2ebd01d17', category: 'restaurant', caption: 'Restaurant panoramique' },
  { id: '1537047902294-62a40c20a6ae', category: 'restaurant', caption: 'Table conviviale' },
  { id: '1600891964092-4316c288032e', category: 'restaurant', caption: 'Spécialités locales' },
  { id: '1600334129128-685c5582fd35', category: 'spa', caption: 'Spa et bien-être' },
  { id: '1540555700478-4be289fbecef', category: 'spa', caption: 'Soins spa' },
  { id: '1544161515-4ab6ce6db874', category: 'spa', caption: 'Massage relaxant' },
  { id: '1519823551278-64ac92734fb1', category: 'spa', caption: 'Espace détente' },
  { id: '1570172619644-dfd03ed5d881', category: 'spa', caption: 'Spa de l’hôtel' },
  { id: '1515377905703-c4788e51af15', category: 'spa', caption: 'Ambiance bien-être' },
  { id: '1507652313519-d4e9174996dd', category: 'spa', caption: 'Soins et massage' },
  { id: '1552693673-1bf958298935', category: 'spa', caption: 'Salle de soins' },
  { id: '1596178065887-1198b6148b2b', category: 'spa', caption: 'Massage relaxant' },
  { id: '1583416750470-965b2707b355', category: 'spa', caption: 'Spa et hammam' },
  { id: '1600334089648-b0d9d3028eb2', category: 'spa', caption: 'Spa contemporain' },
  { id: '1620733723572-11c53f73a416', category: 'spa', caption: 'Institut de beauté' },
  { id: '1584515933487-779824d29309', category: 'spa', caption: 'Détente et soins' },
];

const R = (roomType, name, capacity, bedType, sizeSqm, pricePerNight, totalRooms = 10) => {
  const [fr, en, ar] = [name.fr, name.en, name.ar];
  return {
    name,
    roomType,
    description: L(
      `Chambre ${fr} avec literie confortable, climatisation et équipements modernes.`,
      `${en} room with comfortable bedding, air conditioning and modern amenities.`,
      `غرفة ${ar} مجهزة بأسرة مريحة وتكييف وخدمات عصرية.`
    ),
    capacity,
    bedType,
    sizeSqm,
    pricePerNight,
    totalRooms,
  };
};

export const sampleHotels = [
  {
    slug: 'la-badira-hammamet',
    destinationSlug: 'hammamet',
    name: L('La Badira', 'La Badira', 'لا باديرا'),
    address: 'BP 13, Zone Touristique, 8050 Hammamet, Tunisie',
    district: 'Zone Touristique',
    starRating: 5,
    pricePerNight: 280,
    guestRating: 9.2,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'beach_front', 'bar', 'room_service', 'airport_shuttle', 'breakfast'],
    tags: ['beach', 'luxury', 'honeymoon', 'gastronomy'],
    latitude: 36.3722,
    longitude: 10.5617,
    description: L(
      'Hôtel 5 étoiles en front de mer à Hammamet, réputé pour son spa, sa plage privée et sa table raffinée.',
      'Five-star seafront hotel in Hammamet, known for its spa, private beach and refined dining.',
      'فندق خمس نجوم على شاطئ الحمامات يشتهر بسبا و شاطئ خاص ومطعم راقٍ.'
    ),
    isFeatured: true,
    freeCancellationDays: 3,
    rooms: [
      R('deluxe', L('Chambre Deluxe Vue Mer', 'Deluxe Sea View Room', 'غرفة ديلوكس بإطلالة بحرية'), 2, 'Lit double king size', 40, 280, 18),
      R('suite', L('Suite Junior', 'Junior Suite', 'جناح جونيور'), 2, 'Lit double king size', 60, 320, 10),
      R('villa', L('Villa Privée avec Piscine', 'Private Pool Villa', 'فيلا خاصة مع مسبح'), 4, '2 lits doubles', 120, 620, 3),
    ],
  },
  {
    slug: 'radisson-blu-resort-spa-hammamet',
    destinationSlug: 'hammamet',
    name: L('Radisson Blu Resort & Spa Hammamet', 'Radisson Blu Resort & Spa Hammamet', 'راديسون بلو ريزورت آند سبا الحمامات'),
    address: 'Route Touristique, 8050 Hammamet, Tunisie',
    district: 'Zone Touristique',
    starRating: 5,
    pricePerNight: 210,
    guestRating: 8.9,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'beach_front', 'bar', 'breakfast', 'family_rooms'],
    tags: ['beach', 'family', 'luxury', 'gastronomy'],
    latitude: 36.3918,
    longitude: 10.5645,
    description: L(
      'Resort familial en bord de plage avec piscines, thalassothérapie et animations pour tous les âges.',
      'Family beachfront resort with pools, thalassotherapy and entertainment for all ages.',
      'منتجع عائلي على الشاطئ يضم مسابح ومركز علاج بمياه البحر وأنشطة لجميع الأعمار.'
    ),
    isFeatured: true,
    rooms: [
      R('standard', L('Chambre Standard Double', 'Standard Double Room', 'غرفة قياسية مزدوجة'), 2, 'Lit double', 28, 210, 40),
      R('superior', L('Chambre Supérieure Vue Mer', 'Superior Sea View Room', 'غرفة سوبيريور بإطلالة بحرية'), 2, 'Lit double', 34, 245, 25),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 45, 340, 15),
    ],
  },
  {
    slug: 'hotel-bel-azur-hammamet',
    destinationSlug: 'hammamet',
    name: L('Hotel Bel Azur Thalasso & Bungalows', 'Hotel Bel Azur Thalasso & Bungalows', 'فندق بيل أزور الحمامات'),
    address: 'Avenue de la Paix, Zone Touristique, 8050 Hammamet, Tunisie',
    district: 'Zone Touristique',
    starRating: 4,
    pricePerNight: 145,
    guestRating: 8.4,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'beach_front', 'bar', 'breakfast', 'family_rooms', 'airport_shuttle'],
    tags: ['beach', 'family', 'gastronomy'],
    latitude: 36.393,
    longitude: 10.56,
    description: L(
      'Hôtel 4 étoiles convivial au cœur de la zone touristique de Hammamet, avec piscine, plage privée et bungalows familiaux.',
      'Friendly 4-star hotel in central Hammamet, with pool, private beach and family bungalows.',
      'فندق أربع نجوم في قلب المنطقة السياحية بالحمامات مع مسبح وشاطئ خاص وبungalows عائلية.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Standard', 'Standard Room', 'غرفة قياسية'), 2, 'Lit double', 24, 145, 50),
      R('bungalow', L('Bungalow Familial', 'Family Bungalow', 'بنغالو عائلي'), 4, '1 lit double + 2 lits simples', 42, 220, 20),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double', 28, 170, 20),
    ],
  },
  {
    slug: 'radisson-blu-palace-resort-djerba',
    destinationSlug: 'djerba',
    name: L('Radisson Blu Palace Resort & Thalasso Djerba', 'Radisson Blu Palace Resort & Thalasso Djerba', 'راديسون بلو بالاس ريزورت آند تالاسو جربة'),
    address: 'Route de la Zone Touristique, 4128 Djerba, Tunisie',
    district: 'Zone Touristique',
    starRating: 5,
    pricePerNight: 230,
    guestRating: 8.8,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'beach_front', 'bar', 'gym', 'breakfast', 'family_rooms'],
    tags: ['beach', 'luxury', 'family', 'honeymoon'],
    latitude: 33.8787,
    longitude: 11.022,
    description: L(
      'Palace 5 étoiles en bord de mer à Djerba proposant plage privée, piscines lagunaires et centre de thalassothérapie.',
      'Five-star beachfront palace in Djerba with private beach, lagoon pools and thalassotherapy centre.',
      'قصر خمس نجوم على شاطئ جربة مع شاطئ خاص ومسابح ومركز للعلاج بمياه البحر.'
    ),
    isFeatured: true,
    rooms: [
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 2, 'Lit double king size', 35, 230, 30),
      R('suite', L('Suite Junior', 'Junior Suite', 'جناح جونيور'), 3, 'Lit double + canapé-lit', 65, 380, 8),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 48, 320, 12),
    ],
  },
  {
    slug: 'djerba-plaza-thalasso-spa',
    destinationSlug: 'djerba',
    name: L('Djerba Plaza Thalasso & Spa', 'Djerba Plaza Thalasso & Spa', 'جربة بلازا تالاسو آند سبا'),
    address: 'Zone Touristique Midoun, 4116 Djerba, Tunisie',
    district: 'Midoun',
    starRating: 4,
    pricePerNight: 150,
    guestRating: 8.4,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'beach_front', 'bar', 'breakfast', 'family_rooms'],
    tags: ['beach', 'family', 'honeymoon'],
    latitude: 33.879,
    longitude: 11.005,
    description: L(
      'Hôtel 4 étoiles face à la mer à Midoun, apprécié pour son spa, ses jardins et son ambiance familiale.',
      '4-star seafront hotel in Midoun, praised for its spa, gardens and family atmosphere.',
      'فندق أربع نجوم على البحر في ميدون يشتهر بسبا وحدائقه وأجوائه العائلية.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Standard', 'Standard Room', 'غرفة قياسية'), 2, 'Lit double', 26, 150, 45),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double', 32, 185, 20),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 45, 260, 10),
    ],
  },
  {
    slug: 'moevenpick-resort-marine-spa-sousse',
    destinationSlug: 'sousse',
    name: L('Mövenpick Resort & Marine Spa Sousse', 'Mövenpick Resort & Marine Spa Sousse', 'موفنبيك ريزورت آند مارين سبا سوسة'),
    address: 'Boulevard du 14 Janvier, 4051 Sousse, Tunisie',
    district: 'Boulevard du 14 Janvier',
    starRating: 5,
    pricePerNight: 220,
    guestRating: 8.8,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'beach_front', 'bar', 'gym', 'room_service', 'breakfast', 'business_center', 'laundry'],
    tags: ['beach', 'luxury', 'city_break', 'gastronomy'],
    latitude: 35.837,
    longitude: 10.625,
    description: L(
      'Resort 5 étoiles en bord de plage à Sousse, combinant spa marin, restaurants variés et salles de réunion.',
      'Five-star beachfront resort in Sousse combining a marine spa, varied restaurants and meeting rooms.',
      'منتجع خمس نجوم على شاطئ سوسة يجمع بين سبا بحري ومطاعم متنوعة وقاعات اجتماعات.'
    ),
    isFeatured: true,
    rooms: [
      R('standard', L('Chambre Classique', 'Classic Room', 'غرفة كلاسيكية'), 2, 'Lit double', 30, 220, 35),
      R('deluxe', L('Chambre Deluxe Vue Mer', 'Deluxe Sea View Room', 'غرفة ديلوكس بإطلالة بحرية'), 2, 'Lit double king size', 36, 270, 20),
      R('suite', L('Suite Exécutive', 'Executive Suite', 'جناح تنفيذي'), 3, 'Lit double + canapé-lit', 70, 420, 6),
    ],
  },
  {
    slug: 'dar-el-jeld-hotel-spa-tunis',
    destinationSlug: 'tunis',
    name: L('Dar El Jeld Hotel & Spa', 'Dar El Jeld Hotel & Spa', 'دار الجلد هوتيل آند سبا'),
    address: '5 Rue Dar El Jeld, La Médina, 1006 Tunis, Tunisie',
    district: 'Médina de Tunis',
    starRating: 5,
    pricePerNight: 240,
    guestRating: 9.0,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'spa', 'bar', 'room_service', 'breakfast', 'laundry'],
    tags: ['culture', 'city_break', 'gastronomy', 'luxury'],
    latitude: 36.7976,
    longitude: 10.1691,
    description: L(
      'Maison d’hôtes de luxe au cœur de la médina de Tunis, mêlant architecture arabo-andalouse, spa et gastronomie tunisienne.',
      'Luxury guesthouse in the heart of Tunis medina, blending Moorish architecture, spa and Tunisian fine dining.',
      'دار ضيافة فاخرة في قلب المدينة العتيقة بتونس تمزج العمارة الأندلسية والسبا والمطبخ التونسي.'
    ),
    isFeatured: true,
    rooms: [
      R('standard', L('Chambre Classique', 'Classic Room', 'غرفة كلاسيكية'), 2, 'Lit double', 25, 240, 8),
      R('superior', L('Chambre Junior', 'Junior Room', 'غرفة جونيور'), 2, 'Lit double king size', 35, 310, 6),
      R('suite', L('Suite Andalouse', 'Andalusian Suite', 'جناح أندلسي'), 3, 'Lit double + salon', 55, 460, 4),
    ],
  },
  {
    slug: 'four-seasons-istanbul-sultan-ahmet',
    destinationSlug: 'istanbul',
    name: L('Four Seasons Hotel Istanbul at Sultan Ahmet', 'Four Seasons Hotel Istanbul at Sultan Ahmet', 'فورسيزونز إسطنبول السلطان أحمد'),
    address: 'Tevkifhane Sk. No:1, Fatih, 34122 Istanbul, Turquie',
    district: 'Sultanahmet',
    starRating: 5,
    pricePerNight: 520,
    guestRating: 9.2,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry', 'business_center'],
    tags: ['culture', 'luxury', 'city_break', 'honeymoon', 'gastronomy'],
    latitude: 41.0051,
    longitude: 28.9768,
    description: L(
      'Hôtel 5 étoiles installé dans une prison ottomane restaurée, à deux pas de Sainte-Sophie et de la Mosquée Bleue.',
      'Five-star hotel in a restored Ottoman prison, steps from Hagia Sophia and the Blue Mosque.',
      'فندق خمس نجوم في مبنى عثماني مرمم على بعد خطوات من آيا صوفيا والمسجد الأزرق.'
    ),
    isFeatured: true,
    rooms: [
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 2, 'Lit double king size', 40, 520, 20),
      R('superior', L('Chambre Premier', 'Premier Room', 'غرفة بريميير'), 2, 'Lit double king size', 45, 620, 12),
      R('suite', L('Suite Bosphore', 'Bosphorus Suite', 'جناح البوسفور'), 3, 'Lit double + salon', 85, 980, 5),
    ],
  },
  {
    slug: 'hotel-sultanhan-istanbul',
    destinationSlug: 'istanbul',
    name: L('Hotel Sultanhan Istanbul', 'Hotel Sultanhan Istanbul', 'فندق سلطان هان إسطنبول'),
    address: 'Piyerloti Cd. No:3, Fatih, 34122 Istanbul, Turquie',
    district: 'Sultanahmet',
    starRating: 4,
    pricePerNight: 190,
    guestRating: 8.6,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'bar', 'breakfast', 'airport_shuttle'],
    tags: ['culture', 'city_break', 'family'],
    latitude: 41.0075,
    longitude: 28.9718,
    description: L(
      'Hôtel 4 étoiles chaleureux du quartier historique, avec terrasse panoramique sur les minarets.',
      'Warm 4-star hotel in the historic district with a panoramic rooftop over the minarets.',
      'فندق أربع نجوم دافئ في الحي التاريخي مع شرفة بانورامية تطل على المآذن.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Standard', 'Standard Room', 'غرفة قياسية'), 2, 'Lit double', 22, 190, 16),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double', 26, 230, 10),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 34, 300, 6),
    ],
  },
  {
    slug: 'akra-hotel-antalya',
    destinationSlug: 'antalya',
    name: L('Akra Hotel', 'Akra Hotel', 'أكرا هوتيل'),
    address: 'Sakıp Sabancı Blv. No:6, Muratpaşa, 07100 Antalya, Turquie',
    district: 'Muratpaşa',
    starRating: 5,
    pricePerNight: 230,
    guestRating: 8.9,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'beach_front', 'bar', 'room_service', 'breakfast', 'laundry'],
    tags: ['beach', 'luxury', 'city_break', 'gastronomy'],
    latitude: 36.8785,
    longitude: 30.6665,
    description: L(
      'Hôtel 5 étoiles contemporain sur les falaises d’Antalya, avec accès plage, spa et restaurants vue mer.',
      'Contemporary 5-star hotel on the Antalya cliffs with beach access, spa and sea-view restaurants.',
      'فندق خمس نجوم عصري على منحدرات أنطاليا مع شاطئ وسبا ومطاعم بإطلالة بحرية.'
    ),
    isFeatured: false,
    rooms: [
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 2, 'Lit double king size', 32, 230, 30),
      R('superior', L('Chambre Sea View', 'Sea View Room', 'غرفة بإطلالة بحرية'), 2, 'Lit double king size', 36, 280, 20),
      R('suite', L('Suite Junior', 'Junior Suite', 'جناح جونيور'), 3, 'Lit double + canapé-lit', 65, 450, 8),
    ],
  },
  {
    slug: 'sultan-cave-suites-cappadoce',
    destinationSlug: 'cappadoce',
    name: L('Sultan Cave Suites', 'Sultan Cave Suites', 'سلطان كيف سويتس'),
    address: 'Aydınlı Mah. Gedik Sok. No:40, Göreme, 50180 Cappadoce, Turquie',
    district: 'Göreme',
    starRating: 4,
    pricePerNight: 210,
    guestRating: 9.0,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'bar', 'breakfast', 'room_service'],
    tags: ['culture', 'luxury', 'honeymoon', 'adventure'],
    latitude: 38.6433,
    longitude: 34.8286,
    description: L(
      'Hôtel troglodyte de charme à Göreme avec terrasses panoramiques idéales pour observer les montgolfières.',
      'Charming cave hotel in Göreme with panoramic terraces ideal for watching the hot-air balloons.',
      'فندق كهفي ساحر في غوريم مع شرفات بانورامية لمشاهدة المناطيد.'
    ),
    isFeatured: true,
    rooms: [
      R('standard', L('Cave Double', 'Cave Double Room', 'غرفة كهفية مزدوجة'), 2, 'Lit double', 28, 210, 10),
      R('superior', L('Terrace King', 'Terrace King Room', 'غرفة تراس كينغ'), 2, 'Lit double king size', 32, 270, 6),
      R('suite', L('Cave Suite', 'Cave Suite', 'جناح كهفي'), 3, 'Lit double + canapé-lit', 45, 340, 4),
    ],
  },
  {
    slug: 'le-meurice-paris',
    destinationSlug: 'paris',
    name: L('Le Meurice', 'Le Meurice', 'لو موريس'),
    address: '228 Rue de Rivoli, 75001 Paris, France',
    district: '1er arrondissement',
    starRating: 5,
    pricePerNight: 780,
    guestRating: 9.2,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'bar', 'room_service', 'breakfast', 'laundry', 'business_center'],
    tags: ['luxury', 'culture', 'city_break', 'honeymoon', 'gastronomy'],
    latitude: 48.8653,
    longitude: 2.3283,
    description: L(
      'Palace parisien historique face aux Tuileries, célèbre pour son service, son spa et son restaurant gastronomique.',
      'Historic Parisian palace facing the Tuileries, famed for its service, spa and fine-dining restaurant.',
      'قصر باريسي تاريخي مقابل حدائق التويلري يشتهر بخدمته وسبا ومطعمه الفاخر.'
    ),
    isFeatured: true,
    rooms: [
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double king size', 35, 780, 15),
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 2, 'Lit double king size', 42, 920, 10),
      R('suite', L('Suite Prestige', 'Prestige Suite', 'جناح بريستيج'), 3, 'Lit double + salon', 90, 1800, 4),
    ],
  },
  {
    slug: 'hotel-fabric-paris',
    destinationSlug: 'paris',
    name: L('Hotel Fabric', 'Hotel Fabric', 'هوتيل فابريك'),
    address: '31 Rue de la Folie Méricourt, 75011 Paris, France',
    district: '11e arrondissement',
    starRating: 4,
    pricePerNight: 260,
    guestRating: 8.7,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'bar', 'breakfast', 'room_service'],
    tags: ['city_break', 'culture', 'gastronomy'],
    latitude: 48.8665,
    longitude: 2.371,
    description: L(
      'Hôtel de charme au design industriel dans le quartier Oberkampf, proche des cafés et des transports.',
      'Stylish industrial-design hotel in Oberkampf, close to cafés and public transport.',
      'فندق أنيق بتصميم عصري في حي أوبيركامب قرب المقاهي ووسائل النقل.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Classic', 'Classic Room', 'غرفة كلاسيكية'), 2, 'Lit double', 18, 260, 20),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double queen size', 22, 310, 12),
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 3, 'Lit double + canapé-lit', 28, 380, 6),
    ],
  },
  {
    slug: 'burj-al-arab-jumeirah-dubai',
    destinationSlug: 'dubai',
    name: L('Burj Al Arab Jumeirah', 'Burj Al Arab Jumeirah', 'برج العرب جميرا'),
    address: 'Jumeira St, Umm Suqeim 3, Dubai, Émirats Arabes Unis',
    district: 'Umm Suqeim',
    starRating: 5,
    pricePerNight: 950,
    guestRating: 9.3,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'beach_front', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry', 'business_center'],
    tags: ['luxury', 'beach', 'honeymoon', 'gastronomy'],
    latitude: 25.1412,
    longitude: 55.1853,
    description: L(
      'Icône en forme de voile sur son île privée, offrant suites spacieuses, plage privée et restaurants étoilés.',
      'Sail-shaped icon on its own island, offering spacious suites, private beach and celebrated restaurants.',
      'أيقونة على شكل شراع في جزيرة خاصة تقدم أجنحة واسعة وشاطئاً خاصاً ومطاعم فاخرة.'
    ),
    isFeatured: true,
    rooms: [
      R('deluxe', L('Suite Deluxe Palm View', 'Deluxe Palm View Suite', 'جناح ديلوكس بإطلالة النخلة'), 2, 'Lit double king size', 65, 950, 12),
      R('suite', L('Club Suite', 'Club Suite', 'جناح كلوب'), 3, 'Lit double + salon', 95, 1450, 8),
      R('suite', L('Royal Two Bedroom Suite', 'Royal Two Bedroom Suite', 'جناح ملكي بغرفتين'), 5, '2 lits doubles king size', 220, 3200, 2),
    ],
  },
  {
    slug: 'rove-downtown-dubai',
    destinationSlug: 'dubai',
    name: L('Rove Downtown Dubai', 'Rove Downtown Dubai', 'روف داون تاون دبي'),
    address: '312 Al Mustaqbal St, Downtown, Dubai, Émirats Arabes Unis',
    district: 'Downtown',
    starRating: 3,
    pricePerNight: 220,
    guestRating: 8.5,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'gym', 'bar', 'airport_shuttle', 'breakfast', 'laundry'],
    tags: ['city_break', 'family'],
    latitude: 25.1942,
    longitude: 55.2725,
    description: L(
      'Hôtel moderne et abordable à deux pas du Burj Khalifa et du Dubai Mall, avec piscine sur le toit.',
      'Modern, affordable hotel steps from Burj Khalifa and Dubai Mall, with a rooftop pool.',
      'فندق عصري بأسعار مناسبة على بعد خطوات من برج خليفة ودبي مول مع مسبح على السطح.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Rove', 'Rove Room', 'غرفة روف'), 2, 'Lit double', 22, 220, 40),
      R('superior', L('Chambre Panoramique', 'Panoramic Room', 'غرفة بانورامية'), 2, 'Lit double', 26, 260, 20),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 30, 340, 10),
    ],
  },
  {
    slug: 'four-seasons-resort-bali-sayan',
    destinationSlug: 'bali',
    name: L('Four Seasons Resort Bali at Sayan', 'Four Seasons Resort Bali at Sayan', 'فورسيزونز بالي في سايان'),
    address: 'Jl. Raya Sayan, Ubud, Gianyar, Bali 80571, Indonésie',
    district: 'Sayan, Ubud',
    starRating: 5,
    pricePerNight: 520,
    guestRating: 9.3,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry'],
    tags: ['nature', 'luxury', 'honeymoon', 'gastronomy'],
    latitude: -8.4774,
    longitude: 115.255,
    description: L(
      'Retraite luxueuse au cœur de la jungle d’Ubud, entre rizières, rivière Ayung et villas avec piscine privée.',
      'Luxurious retreat deep in Ubud’s jungle, among rice fields, the Ayung river and private-pool villas.',
      'منتجع فاخر في أدغال أوبود بين حقول الأرز ونهر آيونغ وفيلات بمسابح خاصة.'
    ),
    isFeatured: true,
    rooms: [
      R('villa', L('Villa Une Chambre', 'One-Bedroom Villa', 'فيلا بغرفة نوم واحدة'), 2, 'Lit double king size', 110, 520, 10),
      R('suite', L('Suite Riverside', 'Riverside Suite', 'جناح بإطلالة النهر'), 2, 'Lit double king size', 90, 680, 6),
      R('villa', L('Royal Villa', 'Royal Villa', 'فيلا ملكية'), 4, '2 lits doubles king size', 300, 1500, 2),
    ],
  },
  {
    slug: 'ubud-village-hotel-bali',
    destinationSlug: 'bali',
    name: L('Ubud Village Hotel', 'Ubud Village Hotel', 'أوبود فيليج هوتيل'),
    address: 'Jl. Monkey Forest, Ubud, Gianyar, Bali 80571, Indonésie',
    district: 'Ubud Centre',
    starRating: 4,
    pricePerNight: 160,
    guestRating: 8.6,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'bar', 'breakfast', 'airport_shuttle'],
    tags: ['nature', 'culture', 'family'],
    latitude: -8.5068,
    longitude: 115.2625,
    description: L(
      'Hôtel 4 étoiles au centre d’Ubud, entouré de jardins tropicaux et proche du sanctuaire des singes.',
      '4-star hotel in central Ubud surrounded by tropical gardens, near the Monkey Forest sanctuary.',
      'فندق أربع نجوم في وسط أوبود تحيط به الحدائق الاستوائية وقريب من غابة القرود.'
    ),
    isFeatured: false,
    rooms: [
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 2, 'Lit double king size', 28, 160, 24),
      R('superior', L('Chambre Pool View', 'Pool View Room', 'غرفة بإطلالة المسبح'), 2, 'Lit double king size', 32, 190, 12),
      R('suite', L('Suite Jardin', 'Garden Suite', 'جناح الحديقة'), 3, 'Lit double + canapé-lit', 45, 260, 6),
    ],
  },
  {
    slug: 'avenida-palace-lisbon',
    destinationSlug: 'lisbon',
    name: L('Avenida Palace', 'Avenida Palace', 'أفينيدا بالاس'),
    address: 'Rua 1º de Dezembro 123, 1200-359 Lisbonne, Portugal',
    district: 'Baixa',
    starRating: 5,
    pricePerNight: 320,
    guestRating: 8.9,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'gym', 'bar', 'room_service', 'breakfast', 'laundry', 'business_center'],
    tags: ['city_break', 'culture', 'luxury', 'gastronomy'],
    latitude: 38.7142,
    longitude: -9.1412,
    description: L(
      'Palace historique du XIXe siècle sur l’Avenida da Liberdade, alliant charme classique et service raffiné.',
      'Historic 19th-century palace on Avenida da Liberdade, blending classic charm with refined service.',
      'قصر تاريخي من القرن التاسع عشر في وسط لشبونة يجمع بين الفخامة الكلاسيكية والخدمة الراقية.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Classique', 'Classic Room', 'غرفة كلاسيكية'), 2, 'Lit double queen size', 26, 320, 25),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double king size', 32, 370, 15),
      R('suite', L('Suite Junior', 'Junior Suite', 'جناح جونيور'), 3, 'Lit double + salon', 55, 540, 6),
    ],
  },
  {
    slug: 'hotel-mundial-lisbon',
    destinationSlug: 'lisbon',
    name: L('Hotel Mundial', 'Hotel Mundial', 'هوتيل مونديال'),
    address: 'Praça Martim Moniz 2, 1100-341 Lisbonne, Portugal',
    district: 'Baixa / Martim Moniz',
    starRating: 4,
    pricePerNight: 180,
    guestRating: 8.4,
    amenities: ['wifi', 'restaurant', 'parking', 'air_conditioning', 'bar', 'room_service', 'breakfast', 'laundry'],
    tags: ['city_break', 'culture', 'gastronomy'],
    latitude: 38.7122,
    longitude: -9.135,
    description: L(
      'Hôtel 4 étoiles bien situé près de la place du Rossio, avec rooftop panoramique sur Lisbonne.',
      'Well-located 4-star hotel near Rossio Square, featuring a panoramic rooftop over Lisbon.',
      'فندق أربع نجوم بموقع ممتاز قرب ساحة روسيو مع سطح بانورامي يطل على لشبونة.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Standard', 'Standard Room', 'غرفة قياسية'), 2, 'Lit double', 20, 180, 35),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double', 25, 220, 18),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 32, 300, 8),
    ],
  },
  {
    slug: 'marriott-mena-house-cairo',
    destinationSlug: 'cairo',
    name: L('Marriott Mena House Cairo', 'Marriott Mena House Cairo', 'ماريوت مينا هاوس القاهرة'),
    address: '6 Pyramids Road, Giza, Le Caire, Égypte',
    district: 'Giza',
    starRating: 5,
    pricePerNight: 250,
    guestRating: 8.8,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry'],
    tags: ['culture', 'luxury', 'family'],
    latitude: 30.015,
    longitude: 31.129,
    description: L(
      'Hôtel historique avec jardins et piscine offrant une vue directe sur les pyramides de Gizeh.',
      'Historic hotel with gardens and pool offering direct views over the Giza Pyramids.',
      'فندق تاريخي بحدائق ومسبح يوفر إطلالة مباشرة على أهرامات الجيزة.'
    ),
    isFeatured: true,
    rooms: [
      R('deluxe', L('Chambre Deluxe Vue Pyramides', 'Deluxe Pyramid View Room', 'غرفة ديلوكس بإطلالة الأهرامات'), 2, 'Lit double king size', 35, 250, 30),
      R('suite', L('Suite Junior', 'Junior Suite', 'جناح جونيور'), 2, 'Lit double king size', 50, 360, 10),
      R('suite', L('Suite Royale', 'Royal Suite', 'جناح ملكي'), 3, 'Lit double + salon', 85, 620, 4),
    ],
  },
  {
    slug: 'soneva-jani-maldives',
    destinationSlug: 'maldives',
    name: L('Soneva Jani', 'Soneva Jani', 'سونيفا جاني'),
    address: 'Medhufaru, Noonu Atoll, Maldives',
    district: 'Noonu Atoll',
    starRating: 5,
    pricePerNight: 1200,
    guestRating: 9.4,
    amenities: ['wifi', 'pool', 'restaurant', 'air_conditioning', 'spa', 'gym', 'beach_front', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry'],
    tags: ['luxury', 'honeymoon', 'beach', 'nature'],
    latitude: 5.39,
    longitude: 73.29,
    description: L(
      'Resort d’exception aux villas sur pilotis avec toboggans privés, observatoire et plages désertes.',
      'Exceptional overwater villa resort with private slides, an observatory and deserted beaches.',
      'منتجع استثنائي بفيلات فوق الماء مع زلاجات خاصة ومرصد وشواطئ هادئة.'
    ),
    isFeatured: true,
    rooms: [
      R('villa', L('Villa Îlot', 'Island Villa', 'فيلا الجزيرة'), 3, 'Lit double king size', 150, 1200, 6),
      R('villa', L('Water Retreat 1 Chambre', '1-Bedroom Water Retreat', 'ريتريت مائي بغرفة نوم'), 2, 'Lit double king size', 180, 1450, 10),
      R('villa', L('Water Retreat 2 Chambres', '2-Bedroom Water Retreat', 'ريتريت مائي بغرفتين'), 4, '2 lits doubles king size', 280, 2400, 4),
    ],
  },
  {
    slug: 'la-mamounia-marrakech',
    destinationSlug: 'marrakech',
    name: L('La Mamounia', 'La Mamounia', 'لا مامونيا'),
    address: 'Avenue Bab Jdid, Marrakech 40040, Maroc',
    district: 'Bab Jdid',
    starRating: 5,
    pricePerNight: 520,
    guestRating: 9.3,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'gym', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry'],
    tags: ['luxury', 'culture', 'gastronomy', 'honeymoon'],
    latitude: 31.6206,
    longitude: -7.9964,
    description: L(
      'Palace légendaire entouré de jardins centenaires, célèbre pour son spa marocain et ses restaurants signature.',
      'Legendary palace surrounded by century-old gardens, famous for its Moroccan spa and signature restaurants.',
      'قصر أسطوري تحيط به حدائق عريقة يشتهر بسبا مغربي ومطاعم مميزة.'
    ),
    isFeatured: true,
    rooms: [
      R('deluxe', L('Chambre Deluxe', 'Deluxe Room', 'غرفة ديلوكس'), 2, 'Lit double king size', 40, 520, 25),
      R('superior', L('Chambre Supérieure Jardin', 'Superior Garden Room', 'غرفة سوبيريور بإطلالة الحديقة'), 2, 'Lit double king size', 45, 650, 12),
      R('suite', L('Suite Mamounia', 'Mamounia Suite', 'جناح مامونيا'), 3, 'Lit double + salon', 90, 1200, 5),
    ],
  },
  {
    slug: 'riad-yasmine-marrakech',
    destinationSlug: 'marrakech',
    name: L('Riad Yasmine', 'Riad Yasmine', 'رياض ياسمين'),
    address: '209 Diour Saboun, Marrakech 40000, Maroc',
    district: 'Médina',
    starRating: 4,
    pricePerNight: 150,
    guestRating: 8.9,
    amenities: ['wifi', 'pool', 'restaurant', 'air_conditioning', 'breakfast', 'airport_shuttle'],
    tags: ['culture', 'honeymoon', 'gastronomy'],
    latitude: 31.6288,
    longitude: -7.9932,
    description: L(
      'Riad de charme au patio verdoyant et petite piscine, à quelques minutes de la place Jemaa el-Fna.',
      'Charming riad with a lush patio and small pool, minutes from Jemaa el-Fna square.',
      'رياض ساحر بفناء أخضر ومسبح صغير على بعد دقائق من ساحة جامع الفنا.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Standard', 'Standard Room', 'غرفة قياسية'), 2, 'Lit double', 18, 150, 6),
      R('superior', L('Chambre Patio', 'Patio Room', 'غرفة الباتيو'), 2, 'Lit double', 22, 180, 4),
      R('suite', L('Suite Ambre', 'Amber Suite', 'جناح العنبر'), 3, 'Lit double + canapé-lit', 35, 260, 2),
    ],
  },
  {
    slug: 'hotel-artemide-rome',
    destinationSlug: 'rome',
    name: L('Hotel Artemide', 'Hotel Artemide', 'هوتيل أرتميد'),
    address: 'Via Nazionale 22, 00184 Rome, Italie',
    district: 'Monti / Via Nazionale',
    starRating: 4,
    pricePerNight: 290,
    guestRating: 8.9,
    amenities: ['wifi', 'restaurant', 'air_conditioning', 'spa', 'gym', 'bar', 'room_service', 'breakfast', 'laundry', 'business_center'],
    tags: ['city_break', 'culture', 'gastronomy'],
    latitude: 41.9024,
    longitude: 12.4905,
    description: L(
      'Hôtel 4 étoiles élégant sur la Via Nazionale, avec rooftop, spa et petit-déjeuner très apprécié.',
      'Elegant 4-star hotel on Via Nazionale with a rooftop, spa and highly praised breakfast.',
      'فندق أربع نجوم أنيق في شارع ناسيونالي مع سطح وسبا وفطور مميز.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Smart', 'Smart Room', 'غرفة سمارت'), 2, 'Lit double', 18, 290, 22),
      R('superior', L('Chambre Supérieure', 'Superior Room', 'غرفة سوبيريور'), 2, 'Lit double queen size', 24, 340, 14),
      R('suite', L('Suite Artemide', 'Artemide Suite', 'جناح أرتميد'), 3, 'Lit double + salon', 40, 520, 5),
    ],
  },
  {
    slug: 'canaves-oia-suites-santorini',
    destinationSlug: 'santorini',
    name: L('Canaves Oia Suites', 'Canaves Oia Suites', 'كانافيس أويا سويتس'),
    address: 'Oia, 84702 Santorin, Grèce',
    district: 'Oia',
    starRating: 5,
    pricePerNight: 680,
    guestRating: 9.3,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'spa', 'bar', 'room_service', 'airport_shuttle', 'breakfast', 'laundry'],
    tags: ['honeymoon', 'luxury', 'beach', 'gastronomy'],
    latitude: 36.4616,
    longitude: 25.376,
    description: L(
      'Suites de luxe creusées dans la falaise d’Oia, avec piscines à débordement et vue sur la caldeira.',
      'Luxury cliffside suites in Oia with infinity pools and caldera views.',
      'أجنحة فاخرة منحوتة في منحدرات أويا مع مسابح لا نهائية وإطلالة على الكالديرا.'
    ),
    isFeatured: true,
    rooms: [
      R('suite', L('Suite Junior Caldera', 'Junior Suite Caldera View', 'جناح جونيور بإطلالة الكالديرا'), 2, 'Lit double king size', 40, 680, 10),
      R('suite', L('Suite Plunge Pool', 'Plunge Pool Suite', 'جناح مع مسبح خاص'), 2, 'Lit double king size', 55, 950, 6),
      R('villa', L('Villa Lune de Miel', 'Honeymoon Villa', 'فيلا شهر العسل'), 2, 'Lit double king size', 120, 1500, 2),
    ],
  },
  {
    slug: 'kamari-beach-hotel-santorini',
    destinationSlug: 'santorini',
    name: L('Kamari Beach Hotel', 'Kamari Beach Hotel', 'كاماري بيتش هوتيل'),
    address: 'Kamari Beach, 84700 Santorin, Grèce',
    district: 'Kamari',
    starRating: 4,
    pricePerNight: 180,
    guestRating: 8.3,
    amenities: ['wifi', 'pool', 'restaurant', 'parking', 'air_conditioning', 'beach_front', 'bar', 'breakfast', 'family_rooms'],
    tags: ['beach', 'family'],
    latitude: 36.3712,
    longitude: 25.479,
    description: L(
      'Hôtel familial les pieds dans l’eau sur la plage de sable noir de Kamari, avec piscine et taverne.',
      'Family hotel right on Kamari’s black-sand beach, with a pool and taverna.',
      'فندق عائلي على شاطئ كاماري الرملي الأسود مع مسبح ومطعم تقليدي.'
    ),
    isFeatured: false,
    rooms: [
      R('standard', L('Chambre Double', 'Double Room', 'غرفة مزدوجة'), 2, 'Lit double', 22, 180, 28),
      R('superior', L('Chambre Vue Mer', 'Sea View Room', 'غرفة بإطلالة بحرية'), 2, 'Lit double', 26, 220, 14),
      R('family', L('Chambre Familiale', 'Family Room', 'غرفة عائلية'), 4, '1 lit double + 2 lits simples', 38, 320, 8),
    ],
  },
];

export const hotelImagesForIndex = (index) => {
  const cover = COVER_IMAGES[index % COVER_IMAGES.length];
  const roomId = ROOM_IMAGES[index % ROOM_IMAGES.length];
  const third = THIRD_IMAGES[index % THIRD_IMAGES.length];
  return [
    { url: img(cover.id), category: cover.category, caption: cover.caption, order: 0 },
    { url: img(roomId), category: 'room', caption: 'Chambre et suite', order: 1 },
    { url: img(third.id), category: third.category, caption: third.caption, order: 2 },
  ];
};

export const sampleAirlines = [
  {
    name: 'Tunisair',
    iataCode: 'TU',
    country: L('Tunisie', 'Tunisia', 'تونس'),
    description: L('Compagnie aérienne nationale tunisienne.', 'Tunisian national airline.', 'الناقلة الوطنية التونسية.'),
    rating: 7.8,
  },
  {
    name: 'Nouvelair',
    iataCode: 'BJ',
    country: L('Tunisie', 'Tunisia', 'تونس'),
    description: L('Compagnie privée tunisienne desservant l’Europe et la Tunisie.', 'Tunisian private airline serving Europe and Tunisia.', 'شركة طيران تونسية خاصة.'),
    rating: 7.6,
  },
  {
    name: 'Air France',
    iataCode: 'AF',
    country: L('France', 'France', 'فرنسا'),
    description: L('Compagnie aérienne nationale française.', 'French national airline.', 'الناقلة الوطنية الفرنسية.'),
    rating: 8.2,
  },
  {
    name: 'Transavia France',
    iataCode: 'TO',
    country: L('France', 'France', 'فرنسا'),
    description: L('Compagnie low-cost du groupe Air France-KLM.', 'Air France-KLM low-cost carrier.', 'شركة طيران اقتصادية فرنسية.'),
    rating: 7.7,
  },
  {
    name: 'Turkish Airlines',
    iataCode: 'TK',
    country: L('Turquie', 'Turkey', 'تركيا'),
    description: L('Compagnie turque reliant plus de 300 destinations.', 'Turkish carrier connecting 300+ destinations.', 'الناقلة التركية التي تربط أكثر من 300 وجهة.'),
    rating: 8.5,
  },
  {
    name: 'Emirates',
    iataCode: 'EK',
    country: L('Émirats Arabes Unis', 'United Arab Emirates', 'الإمارات العربية المتحدة'),
    description: L('Compagnie internationale basée à Dubaï.', 'Dubai-based international airline.', 'شركة طيران دولية مقرها دبي.'),
    rating: 8.8,
  },
  {
    name: 'Qatar Airways',
    iataCode: 'QR',
    country: L('Qatar', 'Qatar', 'قطر'),
    description: L('Compagnie internationale basée à Doha.', 'Doha-based international airline.', 'شركة طيران دولية مقرها الدوحة.'),
    rating: 8.8,
  },
  {
    name: 'Royal Air Maroc',
    iataCode: 'AT',
    country: L('Maroc', 'Morocco', 'المغرب'),
    description: L('Compagnie aérienne nationale marocaine.', 'Moroccan national airline.', 'الناقلة الوطنية المغربية.'),
    rating: 7.9,
  },
  {
    name: 'EgyptAir',
    iataCode: 'MS',
    country: L('Égypte', 'Egypt', 'مصر'),
    description: L('Compagnie aérienne nationale égyptienne.', 'Egyptian national airline.', 'الناقلة الوطنية المصرية.'),
    rating: 7.8,
  },
  {
    name: 'ITA Airways',
    iataCode: 'AZ',
    country: L('Italie', 'Italy', 'إيطاليا'),
    description: L('Compagnie aérienne italienne.', 'Italian airline.', 'الناقلة الإيطالية.'),
    rating: 8.0,
  },
  {
    name: 'Aegean Airlines',
    iataCode: 'A3',
    country: L('Grèce', 'Greece', 'اليونان'),
    description: L('Compagnie grecque leader en Méditerranée orientale.', 'Greek carrier leading in the Eastern Mediterranean.', 'الناقلة اليونانية الرائدة.'),
    rating: 8.1,
  },
  {
    name: 'TAP Air Portugal',
    iataCode: 'TP',
    country: L('Portugal', 'Portugal', 'البرتغال'),
    description: L('Compagnie aérienne nationale portugaise.', 'Portuguese national airline.', 'الناقلة الوطنية البرتغالية.'),
    rating: 8.0,
  },
];

const flightLocations = {
  TUN: {
    city: L('Tunis', 'Tunis', 'تونس'),
    airport: 'Aéroport international de Tunis-Carthage',
    country: L('Tunisie', 'Tunisia', 'تونس'),
  },
  IST: {
    city: L('Istanbul', 'Istanbul', 'إسطنبول'),
    airport: 'Aéroport d’Istanbul',
    country: L('Turquie', 'Turkey', 'تركيا'),
  },
  CDG: {
    city: L('Paris', 'Paris', 'باريس'),
    airport: 'Aéroport de Paris-Charles de Gaulle',
    country: L('France', 'France', 'فرنسا'),
  },
  ORY: {
    city: L('Paris', 'Paris', 'باريس'),
    airport: 'Aéroport de Paris-Orly',
    country: L('France', 'France', 'فرنسا'),
  },
  DXB: {
    city: L('Dubaï', 'Dubai', 'دبي'),
    airport: 'Aéroport international de Dubaï',
    country: L('Émirats Arabes Unis', 'United Arab Emirates', 'الإمارات العربية المتحدة'),
  },
  RAK: {
    city: L('Marrakech', 'Marrakech', 'مراكش'),
    airport: 'Aéroport de Marrakech-Ménara',
    country: L('Maroc', 'Morocco', 'المغرب'),
  },
  CAI: {
    city: L('Le Caire', 'Cairo', 'القاهرة'),
    airport: 'Aéroport international du Caire',
    country: L('Égypte', 'Egypt', 'مصر'),
  },
  FCO: {
    city: L('Rome', 'Rome', 'روما'),
    airport: 'Aéroport de Rome-Fiumicino',
    country: L('Italie', 'Italy', 'إيطاليا'),
  },
  JTR: {
    city: L('Santorin', 'Santorini', 'سانتوريني'),
    airport: 'Aéroport international de Santorin',
    country: L('Grèce', 'Greece', 'اليونان'),
  },
  AYT: {
    city: L('Antalya', 'Antalya', 'أنطاليا'),
    airport: 'Aéroport d’Antalya',
    country: L('Turquie', 'Turkey', 'تركيا'),
  },
  ASR: {
    city: L('Cappadoce (Kayseri)', 'Cappadocia (Kayseri)', 'كابادوكيا (قيصري)'),
    airport: 'Aéroport de Kayseri Erkilet',
    country: L('Turquie', 'Turkey', 'تركيا'),
  },
  LIS: {
    city: L('Lisbonne', 'Lisbon', 'لشبونة'),
    airport: 'Aéroport de Lisbonne-Humberto Delgado',
    country: L('Portugal', 'Portugal', 'البرتغال'),
  },
  MLE: {
    city: L('Malé (Maldives)', 'Malé (Maldives)', 'ماليه (المالديف)'),
    airport: 'Aéroport international Velana',
    country: L('Maldives', 'Maldives', 'المالديف'),
  },
  DPS: {
    city: L('Bali (Denpasar)', 'Bali (Denpasar)', 'بالي (دنباسار)'),
    airport: 'Aéroport international Ngurah Rai',
    country: L('Indonésie', 'Indonesia', 'إندونيسيا'),
  },
  DJE: {
    city: L('Djerba', 'Djerba', 'جربة'),
    airport: 'Aéroport international de Djerba-Zarzis',
    country: L('Tunisie', 'Tunisia', 'تونس'),
  },
  NBE: {
    city: L('Hammamet', 'Hammamet', 'الحمامات'),
    airport: 'Aéroport international d’Enfidha-Hammamet',
    country: L('Tunisie', 'Tunisia', 'تونس'),
  },
  MIR: {
    city: L('Sousse (Monastir)', 'Sousse (Monastir)', 'سوسة (المنستير)'),
    airport: 'Aéroport international de Monastir Habib-Bourguiba',
    country: L('Tunisie', 'Tunisia', 'تونس'),
  },
};

const flightRoutes = [
  { from: 'TUN', to: 'IST', options: [{ airline: 'TU', number: 'TU216', hour: 8, minute: 0, duration: 175, price: 650 }, { airline: 'TK', number: 'TK662', hour: 14, minute: 30, duration: 180, price: 780 }] },
  { from: 'TUN', to: 'CDG', options: [{ airline: 'TU', number: 'TU722', hour: 9, minute: 15, duration: 165, price: 720 }, { airline: 'AF', number: 'AF1085', hour: 16, minute: 0, duration: 170, price: 890 }] },
  { from: 'TUN', to: 'DXB', options: [{ airline: 'EK', number: 'EK748', hour: 11, minute: 20, duration: 340, price: 2350, hasFirst: true }] },
  { from: 'TUN', to: 'RAK', options: [{ airline: 'AT', number: 'AT573', hour: 10, minute: 10, duration: 195, price: 980 }] },
  { from: 'TUN', to: 'CAI', options: [{ airline: 'MS', number: 'MS844', hour: 12, minute: 40, duration: 200, price: 1150 }] },
  { from: 'TUN', to: 'FCO', options: [{ airline: 'TU', number: 'TU752', hour: 7, minute: 30, duration: 95, price: 420 }, { airline: 'AZ', number: 'AZ865', hour: 15, minute: 20, duration: 100, price: 480 }] },
  { from: 'TUN', to: 'JTR', options: [{ airline: 'A3', number: 'A3601', hour: 6, minute: 50, duration: 330, price: 1450, stops: 1, stopover: 'Athènes' }] },
  { from: 'TUN', to: 'AYT', options: [{ airline: 'TK', number: 'TK669', hour: 7, minute: 10, duration: 340, price: 1250, stops: 1, stopover: 'Istanbul' }] },
  { from: 'TUN', to: 'ASR', options: [{ airline: 'TK', number: 'TK677', hour: 8, minute: 5, duration: 400, price: 1350, stops: 1, stopover: 'Istanbul' }] },
  { from: 'TUN', to: 'LIS', options: [{ airline: 'TP', number: 'TP1423', hour: 10, minute: 5, duration: 180, price: 980 }] },
  { from: 'TUN', to: 'MLE', options: [{ airline: 'QR', number: 'QR1476', hour: 9, minute: 0, duration: 620, price: 4200, stops: 1, stopover: 'Doha', hasFirst: true }] },
  { from: 'TUN', to: 'DPS', options: [{ airline: 'QR', number: 'QR1460', hour: 8, minute: 30, duration: 900, price: 5400, stops: 1, stopover: 'Doha', hasFirst: true }] },
  { from: 'TUN', to: 'DJE', options: [{ airline: 'TU', number: 'TU401', hour: 7, minute: 45, duration: 60, price: 180 }, { airline: 'BJ', number: 'BJ512', hour: 17, minute: 0, duration: 65, price: 160 }] },
  { from: 'CDG', to: 'NBE', options: [{ airline: 'TO', number: 'TO7124', hour: 6, minute: 30, duration: 160, price: 890 }] },
  { from: 'ORY', to: 'MIR', options: [{ airline: 'TO', number: 'TO7302', hour: 7, minute: 0, duration: 155, price: 850 }] },
];

const nextFlightNumber = (flightNumber) => {
  const m = String(flightNumber).match(/^([A-Z0-9]{2})(\d+)$/);
  if (!m) return flightNumber;
  const next = String(Number(m[2]) + 1).padStart(m[2].length, '0');
  return `${m[1]}${next}`;
};

const atUtc = (daysAhead, hour, minute) => {
  const d = new Date();
  d.setUTCHours(hour, minute, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d;
};

const round5 = (value) => Math.round(value / 5) * 5;

export const buildSampleFlights = ({ airlineByCode, adminId, daysFromNow }) => {
  const flights = [];
  const outboundDays = [7, 10, 13, 16, 19, 22, 25, 28, 31];
  const returnDays = [14, 17, 20, 23, 26, 29, 32, 35, 38];
  const todayOffset = (date) => {
    const base = new Date();
    base.setUTCHours(0, 0, 0, 0);
    return Math.round((date.getTime() - base.getTime()) / 86400000);
  };
  void daysFromNow;
  void todayOffset;

  for (const route of flightRoutes) {
    const fromLoc = flightLocations[route.from];
    const toLoc = flightLocations[route.to];
    if (!fromLoc || !toLoc) continue;

    const makeLeg = ({ origin, destination, originCode, destinationCode, option, dateDays, reverse }) => {
      const airline = airlineByCode.get(option.airline);
      if (!airline) return;
      const cabinFactors = [
        { cabinClass: 'economy', factor: 1, totalSeats: 160, available: 48 },
        { cabinClass: 'business', factor: 2.6, totalSeats: 24, available: 10 },
      ];
      if (option.hasFirst) {
        cabinFactors.push({ cabinClass: 'first', factor: 4.5, totalSeats: 8, available: 4 });
      }
      const flightNumber = reverse ? nextFlightNumber(option.number) : option.number;
      const hour = reverse ? Math.min(23, option.hour + 3) : option.hour;
      const departureTime = atUtc(dateDays, hour, option.minute);
      const arrivalTime = new Date(departureTime.getTime() + option.duration * 60000);

      for (const cabin of cabinFactors) {
        flights.push({
          flightNumber,
          airlineId: airline._id,
          originCode,
          destinationCode,
          originCity: origin.city,
          destinationCity: destination.city,
          originAirport: origin.airport,
          destinationAirport: destination.airport,
          originCountry: origin.country,
          destinationCountry: destination.country,
          departureTime,
          arrivalTime,
          durationMinutes: option.duration,
          stops: option.stops || 0,
          stopoverCity: option.stopover || '',
          cabinClass: cabin.cabinClass,
          price: round5(option.price * cabin.factor),
          currency: 'TND',
          totalSeats: cabin.totalSeats,
          availableSeats: cabin.available,
          baggageIncluded: cabin.cabinClass === 'economy' ? '1 bagage cabine 7 kg + 23 kg' : '2 bagages 32 kg + salon',
          refundable: cabin.cabinClass !== 'economy',
          isDemo: true,
          isActive: true,
          createdBy: adminId || null,
        });
      }
    };

    for (const option of route.options) {
      for (const d of outboundDays) {
        makeLeg({
          origin: fromLoc,
          destination: toLoc,
          originCode: route.from,
          destinationCode: route.to,
          option,
          dateDays: d,
          reverse: false,
        });
      }
      for (const d of returnDays) {
        makeLeg({
          origin: toLoc,
          destination: fromLoc,
          originCode: route.to,
          destinationCode: route.from,
          option,
          dateDays: d,
          reverse: true,
        });
      }
    }
  }
  return flights;
};
