-- Seed all 11 Amazonia tours from the tour document.
-- Prices and contact details are left NULL — fill them in via the admin panel.
-- Run AFTER migrations 003, 004, 005.

DO $$
DECLARE
  comm_id UUID;
BEGIN
  SELECT id INTO comm_id FROM communities WHERE slug = 'amazonia';
  IF comm_id IS NULL THEN
    RAISE EXCEPTION 'Community "amazonia" not found. Create it first.';
  END IF;

  -- ── MULTI-DAY EXPEDITIONS ────────────────────────────────────────────────

  INSERT INTO tours (community_id, slug, tour_type, title, title_en, title_es,
    description_en, description_es, perfect_for_en, perfect_for_es, schedule,
    duration_hours, included_en, included_es, packables_en, packables_es, active)
  VALUES

  -- 1. Essential Jungle & Culture Package
  (comm_id, 'amazonia-essential-jungle', 'expedition',
   'Essential Jungle & Culture Package',
   'Essential Jungle & Culture Package',
   'Paquete Esencial Selva y Cultura',
   'A compact but powerful Amazon experience. Connect with the jungle, learn about the Yagua culture, and enjoy an authentic introduction to life in the Amazon rainforest.',
   'Una experiencia breve pero poderosa para conectar con la selva, conocer la cultura Yagua y disfrutar una introducción auténtica a la vida en el Amazonas.',
   'Travelers who want to experience the heart of the Amazon in a short, authentic, and meaningful journey.',
   'Viajeros que quieren vivir el corazón del Amazonas en una experiencia corta, auténtica y significativa.',
   '3 days / 2 nights',
   72,
   E'Guided walks through the maloca territory and jungle trails\nVisits to cultural and spiritual sites\nIntroduction to medicinal plants, traditional foods, and local customs\nAccommodation in a traditional maloca\nTypical meals during the experience\nHydration during all activities\nLocal expert guide sharing stories, traditions, and ancestral knowledge',
   E'Caminatas guiadas por el territorio de la maloca y senderos de selva\nVisita a sitios culturales y espirituales\nIntroducción a plantas medicinales, alimentos tradicionales y costumbres locales\nAlojamiento en una maloca tradicional\nComidas típicas durante la experiencia\nHidratación durante las actividades\nGuía local experto que comparte historias, tradiciones y saberes ancestrales',
   E'Light and comfortable clothing\nComfortable hiking shoes or closed shoes with good grip\nSwimsuit\nExtra clothes for river or jungle activities\nRain jacket or poncho\nSunscreen\nInsect repellent\nHat or cap\nPersonal hygiene items\nFlashlight\nReusable water bottle\nCamera or phone',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminata o calzado cerrado con buen agarre\nTraje de baño\nRopa extra para actividades de río o selva\nChaqueta impermeable o poncho\nProtector solar\nRepelente de insectos\nSombrero o gorra\nArtículos de aseo personal\nLinterna\nBotella reutilizable de agua\nCámara o celular para fotos',
   true),

  -- 2. Complete Amazon Adventure Package
  (comm_id, 'amazonia-complete-adventure', 'expedition',
   'Complete Amazon Adventure Package',
   'Complete Amazon Adventure Package',
   'Paquete Aventura Amazónica Completa',
   'A more complete and adventurous journey for those who want to understand Amazonian life, traditions, spirituality, and the community''s connection with the land. Combines jungle walks, river exploration, wildlife encounters, cultural learning, and unforgettable moments across the Amazonian border region.',
   'Una aventura más completa para quienes quieren entender la vida amazónica, sus tradiciones, su espiritualidad y la conexión de la comunidad con el territorio. Combina caminatas en la selva, exploración por el río, encuentros con fauna, aprendizaje cultural y momentos inolvidables en la región fronteriza amazónica.',
   'Travelers who want a deeper adventure with more time in the jungle, river activities, wildlife observation, and cultural immersion.',
   'Viajeros que quieren una aventura más profunda, con más tiempo en la selva, actividades de río, observación de fauna y conexión cultural.',
   '4 days / 3 nights',
   96,
   E'Everything from the 3-day package\nAdditional jungle activities\nLonger hikes and detailed learning about healing plants\nDay and night wildlife observation\nNavigation through streams near sacred territories\nTraditional meals and local drinks\nHydration during all activities\nPiranha fishing experience\nNight caiman spotting by boat along the river in Peru\nOvernight stay in Peru\nVisit to a monkey reserve with pirarucu fish observation\nSearch for pink river dolphins\nSunrise experience from the boat\nExpert guide and cultural explanations throughout',
   E'Todo lo incluido en el paquete de 3 días\nActividades adicionales en la selva\nCaminatas más largas y aprendizaje detallado sobre plantas curativas\nObservación de fauna de día y de noche\nNavegación por caños y zonas cercanas a territorios sagrados\nComidas típicas y bebidas tradicionales\nHidratación durante las actividades\nPesca de pirañas\nCaimaneo nocturno en bote por el río en Perú\nNoche en Perú\nVisita a reserva de monos con observación del pez pirarucú\nBúsqueda de delfines rosados\nAmanecer en bote sobre el río\nGuía experto y explicaciones culturales durante toda la experiencia',
   E'Light and comfortable clothing\nComfortable hiking shoes or closed shoes with good grip\nSwimsuit\nExtra clothes for river or jungle activities\nRain jacket or poncho\nSunscreen\nInsect repellent\nHat or cap\nPersonal hygiene items\nFlashlight or headlamp\nReusable water bottle\nSmall backpack for daily activities\nCamera or phone\nPassport or ID (experience includes activities in Peru)',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminata o calzado cerrado con buen agarre\nTraje de baño\nRopa extra para actividades de río o selva\nChaqueta impermeable o poncho\nProtector solar\nRepelente de insectos\nSombrero o gorra\nArtículos de aseo personal\nLinterna o lámpara frontal\nBotella reutilizable de agua\nMochila pequeña para actividades diarias\nCámara o celular para fotos\nPasaporte o documento de identidad (la experiencia incluye actividades en Perú)',
   true),

  -- 3. Extreme Maloca Yaguas Expedition
  (comm_id, 'amazonia-extreme-expedition', 'expedition',
   'Extreme Maloca Yaguas Expedition',
   'Extreme Maloca Yaguas Expedition',
   'Expedición Extrema Maloca Yaguas',
   'The most intense and immersive option. Designed for travelers who want to feel the real power of the jungle, explore remote areas, and experience the Amazon with a stronger sense of adventure, nature, and culture.',
   'Esta es la opción más intensa e inmersiva. Diseñada para viajeros que quieren sentir la fuerza real de la selva, explorar zonas remotas y vivir el Amazonas con un mayor sentido de aventura, naturaleza y cultura.',
   'Adventure lovers, explorers, and travelers who want to go beyond the usual routes and experience the Amazon in a deeper, wilder way.',
   'Amantes de la aventura, exploradores y viajeros que quieren ir más allá de las rutas tradicionales para vivir el Amazonas de una manera más profunda y salvaje.',
   '5 days / 4 nights',
   120,
   E'Routes through virgin jungle and less-explored trails\nNavigation through streams, remote areas, and natural territories\nJungle survival learning\nRecognition of medicinal plants, wild fruits, and natural resources\nDirect wildlife observation in the rainforest\nExtended stay or camp-style experience in the jungle\nTraditional meals during the experience\nHydration during all activities\nCultural talks about Yagua stories, traditions, and ancestral beliefs\nExpert local guide throughout the expedition',
   E'Recorridos por selva virgen y senderos poco explorados\nNavegación por caños, zonas remotas y territorios naturales\nAprendizaje de supervivencia en la selva\nReconocimiento de plantas medicinales, frutos silvestres y recursos naturales\nObservación directa de fauna en la selva\nPermanencia prolongada o experiencia tipo campamento en territorio selvático\nComidas típicas durante la experiencia\nHidratación durante las actividades\nConversaciones culturales sobre historias, tradiciones y creencias ancestrales Yagua\nGuía local experto durante toda la expedición',
   E'Light and comfortable long-sleeve clothing for jungle walks\nComfortable hiking shoes or closed shoes with strong grip\nSwimsuit\nExtra clothes and socks\nRain jacket or poncho\nSunscreen\nInsect repellent\nHat or cap\nPersonal hygiene items\nFlashlight or headlamp\nReusable water bottle\nSmall backpack for daily activities\nCamera or phone\nPersonal medication if needed',
   E'Ropa ligera y cómoda de manga larga para caminatas en selva\nZapatos cómodos para caminata o calzado cerrado con buen agarre\nTraje de baño\nRopa y medias extra\nChaqueta impermeable o poncho\nProtector solar\nRepelente de insectos\nSombrero o gorra\nArtículos de aseo personal\nLinterna o lámpara frontal\nBotella reutilizable de agua\nMochila pequeña para actividades diarias\nCámara o celular para fotos\nMedicamentos personales si los necesitas',
   true),

  -- 11. Overnight Stay at Maloca Yaguas (multi-day: evening to next morning)
  (comm_id, 'amazonia-overnight-maloca', 'expedition',
   'Overnight Stay at Maloca Yaguas',
   'Overnight Stay at Maloca Yaguas',
   'Pasanoche en Maloca Yaguas',
   'A magical night of culture, stories, fire, nature, and connection. This experience allows travelers to feel the rhythm of the community and sleep surrounded by the sounds of the Amazon.',
   'Una noche mágica de cultura, historias, fuego, naturaleza y conexión. Esta experiencia permite a los viajeros sentir el ritmo de la comunidad y dormir rodeados de los sonidos del Amazonas.',
   'Travelers who want to spend the night inside the maloca and experience the community in a deeper way.',
   'Viajeros que quieren pasar la noche dentro de la maloca y vivir la comunidad de una manera más profunda.',
   '4:00 PM – 8:00 AM',
   16,
   E'Full stay in the maloca, the cultural and social center of the community\nGuided evening walk to identify plants and nocturnal animals\nStories and legends shared by the elders of the community\nTraditional gathering around the fire\nSunrise breakfast with Amazonian coffee, fresh eggs, and homemade yuca bread\nLearning about the river as a source of life and tradition for the Yagua people\nHydration during the experience',
   E'Estancia completa en la maloca, el centro cultural y social de la comunidad\nCaminata nocturna guiada para identificar plantas y animales nocturnos\nHistorias y leyendas compartidas por los mayores de la comunidad\nEncuentro tradicional alrededor del fuego\nDesayuno al amanecer con café amazónico, huevos frescos y pan de yuca casero\nAprendizaje sobre el río como fuente de vida y tradición para el pueblo Yagua\nHidratación durante la experiencia',
   E'Light and comfortable clothing\nComfortable hiking shoes or closed shoes\nExtra clothes for the next day\nPersonal hygiene items\nRain jacket or poncho\nInsect repellent\nFlashlight or headlamp\nReusable water bottle\nSmall backpack\nCamera or phone\nPersonal medication if needed',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminata o calzado cerrado\nRopa extra para el día siguiente\nArtículos de aseo personal\nChaqueta impermeable o poncho\nRepelente de insectos\nLinterna o lámpara frontal\nBotella reutilizable de agua\nMochila pequeña\nCámara o celular para fotos\nMedicamentos personales si los necesitas',
   true),

  -- ── DAY ADVENTURES ──────────────────────────────────────────────────────────

  -- 4. Three Borders Tour
  (comm_id, 'amazonia-three-borders', 'day',
   'Three Borders Tour',
   'Three Borders Tour',
   'Tour Tres Fronteras',
   'One of the most complete tours in the Amazon region. This full-day adventure takes you through rivers, borders, wildlife, Indigenous culture, and unforgettable landscapes across Colombia, Peru, and Brazil.',
   'Uno de los tours más completos de la región amazónica. Esta aventura de día completo te lleva por ríos, fronteras, fauna, cultura indígena y paisajes inolvidables entre Colombia, Perú y Brasil.',
   'Families, couples, and travelers who want to explore Colombia, Peru, and Brazil in one unforgettable day.',
   'Familias, parejas y viajeros que quieren explorar Colombia, Perú y Brasil en un solo día inolvidable.',
   '7:30 AM – 5:30 PM',
   10,
   E'Navigation along the Amazon River\nRoute through the natural borders of Colombia, Peru, and Brazil\nVisit to Monkey Island\nObservation of pink and grey river dolphins\nVisit to see the Victoria Regia and river flora\nVisit to the Indigenous community of Macedonia\nBuffet-style lunch with typical regional dishes\nHydration during the tour',
   E'Navegación por el río Amazonas\nRecorrido por las fronteras naturales de Colombia, Perú y Brasil\nVisita a la Isla de los Micos\nObservación de delfines rosados y grises\nAvistamiento de la Victoria Regia y flora propia del río\nVisita a la Comunidad Indígena Macedonia\nAlmuerzo tipo bufé con platos típicos de la región\nHidratación durante el tour',
   E'Light and comfortable clothing\nComfortable hiking shoes or closed shoes\nSwimsuit\nExtra clothes for changing after river activities\nTowel\nSunscreen\nInsect repellent\nHat or cap\nReusable water bottle\nCamera or phone\nPassport or ID (tour visits border areas)',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminata o calzado cerrado\nTraje de baño\nRopa extra para cambiarte después de actividades de río\nToalla\nProtector solar\nRepelente de insectos\nSombrero o gorra\nBotella reutilizable de agua\nCámara o celular para fotos\nPasaporte o documento de identidad (el tour visita zonas fronterizas)',
   true),

  -- 5. Maloca Yaguas Day Pass
  (comm_id, 'amazonia-maloca-day-pass', 'day',
   'Maloca Yaguas Day Pass',
   'Maloca Yaguas Day Pass',
   'Pasadía Maloca Yaguas',
   'A beautiful day to discover Yagua culture from the inside. Walk through the territory, learn from local knowledge, enjoy traditional food, take part in cultural activities, and connect with the ancestral spirit of the Amazon.',
   'Un día hermoso para descubrir la cultura Yagua desde adentro. Camina por el territorio, aprende de los saberes locales, disfruta comida tradicional, participa en actividades culturales y conecta con el espíritu ancestral del Amazonas.',
   'Travelers who want a one-day cultural experience with nature, traditional knowledge, and local food.',
   'Viajeros que quieren una experiencia cultural de un día con naturaleza, conocimiento tradicional y comida local.',
   '9:00 AM – 4:00 PM',
   7,
   E'Tour through traditional territory and sacred spaces\nIntroduction to Yagua customs, language, and ancestral way of life\nRecognition of local flora and fauna with cultural explanations\nTypical lunch with regional Amazonian flavors\nLearning how to make bracelets with tree fibers\nWearing traditional clothing and experiencing Yagua dances\nLearning about medicinal plants used by the community\nArchery activity with traditional-style arrows\nCultural exchange with local guides\nHydration during the experience',
   E'Recorrido por el territorio tradicional y espacios sagrados\nIntroducción a las costumbres, lengua y forma de vida ancestral Yagua\nReconocimiento de flora y fauna con explicaciones culturales\nAlmuerzo típico con sabores amazónicos de la región\nAprendizaje sobre cómo hacer pulseras con fibras de árboles\nUso de vestimenta tradicional y experiencia de danzas Yaguas\nAprendizaje sobre plantas medicinales usadas por la comunidad\nActividad de flechas con estilo tradicional\nIntercambio cultural con guías locales\nHidratación durante la experiencia',
   E'Light and comfortable clothing\nComfortable hiking shoes or closed shoes\nSunscreen\nInsect repellent\nHat or cap\nReusable water bottle\nCamera or phone\nSmall backpack for personal items',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminata o calzado cerrado\nProtector solar\nRepelente de insectos\nSombrero o gorra\nBotella reutilizable de agua\nCámara o celular para fotos\nMochila pequeña para objetos personales',
   true),

  -- 6. Full Day Maloca Yaguas
  (comm_id, 'amazonia-full-day-maloca', 'day',
   'Full Day Maloca Yaguas',
   'Full Day Maloca Yaguas',
   'Full Day Maloca Yaguas',
   'A full-day immersion into the life, knowledge, and natural world of the Yagua community. This tour gives you more time to walk, observe, learn, eat, and connect deeply with the Amazon.',
   'Una inmersión de día completo en la vida, el conocimiento y el mundo natural de la comunidad Yagua. Este tour te da más tiempo para caminar, observar, aprender, comer y conectar profundamente con el Amazonas.',
   'Travelers who want a longer and richer maloca experience combining jungle, culture, wildlife, food, and ancestral traditions.',
   'Viajeros que quieren una experiencia más larga y completa en la maloca, combinando selva, cultura, fauna, comida y tradiciones ancestrales.',
   '9:30 AM – 8:00 PM',
   11,
   E'Deep route through virgin jungle and protected natural areas\nVisit to places with spiritual meaning and Indigenous beliefs\nObservation of birds, monkeys, and animals in their natural habitat\nTypical lunch and dinner\nLearning about ancient techniques for making crafts and everyday objects\nExplanation of beliefs, nature, and the spiritual relationship with the territory\nHydration during the experience',
   E'Recorrido profundo por selva virgen y zonas naturales protegidas\nVisita a lugares con significado espiritual y creencias indígenas\nObservación de aves, monos y animales en su hábitat natural\nAlmuerzo y cena típicos\nAprendizaje sobre técnicas antiguas para elaborar artesanías y objetos cotidianos\nExplicación sobre las creencias, la naturaleza y la relación espiritual con el territorio\nHidratación durante la experiencia',
   E'Light and comfortable clothing\nComfortable hiking shoes or closed shoes with good grip\nSwimsuit\nExtra clothes if needed\nRain jacket or poncho\nSunscreen\nInsect repellent\nHat or cap\nReusable water bottle\nFlashlight or headlamp\nCamera or phone\nSmall backpack for personal items',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminata o calzado cerrado con buen agarre\nTraje de baño\nRopa extra para cambiarte si es necesario\nChaqueta impermeable o poncho\nProtector solar\nRepelente de insectos\nSombrero o gorra\nBotella reutilizable de agua\nLinterna o lámpara frontal\nCámara o celular para fotos\nMochila pequeña para objetos personales',
   true),

  -- 7. Kayak River Adventure
  (comm_id, 'amazonia-kayak-river', 'day',
   'Kayak River Adventure',
   'Kayak River Adventure',
   'Kayak: Aventura en el Río',
   'A perfect experience for those who want to explore the Amazon from the water. Paddle through peaceful landscapes, listen to the sounds of the jungle, and discover the river from a closer and more intimate perspective.',
   'Una experiencia perfecta para quienes quieren explorar el Amazonas desde el agua. Rema entre paisajes tranquilos, escucha los sonidos de la selva y descubre el río desde una perspectiva más cercana e íntima.',
   'Travelers looking for a peaceful but adventurous experience on the water.',
   'Viajeros que buscan una experiencia tranquila, natural y aventurera sobre el agua.',
   '1:00 PM – 5:30 PM',
   5,
   E'Kayak navigation through hidden streams and jungle lagoons\nGuided route through calm and beautiful natural areas\nExplanation of the river as a source of life and transportation for the community\nObservation of river dolphins in their natural environment\nLearning about fish, aquatic plants, and the Amazonian ecosystem\nHydration during the activity\nGuided support throughout the experience',
   E'Navegación en kayak por caños escondidos y lagunas de la selva\nRecorrido guiado por zonas naturales tranquilas y de gran belleza\nExplicación sobre el río como fuente de vida y transporte para la comunidad\nObservación de delfines de río en su entorno natural\nAprendizaje sobre peces, plantas acuáticas y el ecosistema amazónico\nHidratación durante la actividad\nAcompañamiento guiado durante toda la experiencia',
   E'Light and comfortable clothing that can get wet\nSwimsuit\nWater shoes, sandals with straps, or comfortable shoes that can get wet\nExtra clothes for changing after the activity\nTowel\nSunscreen\nInsect repellent\nHat or cap\nReusable water bottle\nWaterproof bag or protection for phone and personal items\nCamera or phone',
   E'Ropa ligera y cómoda que pueda mojarse\nTraje de baño\nZapatos de agua, sandalias con ajuste o calzado cómodo que pueda mojarse\nRopa extra para cambiarte después de la actividad\nToalla\nProtector solar\nRepelente de insectos\nSombrero o gorra\nBotella reutilizable de agua\nBolsa impermeable o protección para celular y objetos personales\nCámara o celular para fotos',
   true),

  -- 8. Canopy Extreme Adventure
  (comm_id, 'amazonia-canopy-extreme', 'day',
   'Canopy Extreme Adventure',
   'Canopy Extreme Adventure',
   'Canopy: Aventura Extrema',
   'Feel the freedom of flying over the jungle through an exciting zip line circuit, then test your aim with a traditional arrow activity. This adventure is perfect for travelers who want adrenaline, nature, and a completely different perspective of the Amazon.',
   'Siente la libertad de volar sobre la selva a través de un emocionante circuito de tirolina, luego pon a prueba tu puntería con una actividad de flechas tradicional. Esta aventura es perfecta para viajeros que quieren adrenalina, naturaleza y una perspectiva completamente diferente del Amazonas.',
   'Travelers who love adrenaline, heights, and unforgettable jungle experiences.',
   'Viajeros que aman la adrenalina, las alturas y las experiencias selváticas inolvidables.',
   '9:00 AM – 12:00 PM',
   3,
   E'Zip line circuit suspended between tall Amazonian trees\nArchery activity with traditional-style arrows\nA unique view of the rainforest from above\nAdventure experience in a natural jungle environment\nIntroduction to ancient trees and their traditional importance\nConnection with the energy and greatness of the Amazon forest\nHydration during the activity\nGuided support and safety orientation',
   E'Circuito de tirolina suspendido entre altos árboles amazónicos\nActividad de flechas con estilo tradicional\nUna vista única de la selva tropical desde arriba\nExperiencia de aventura en un entorno natural selvático\nIntroducción a los árboles ancestrales y su importancia tradicional\nConexión con la energía y grandeza de la selva amazónica\nHidratación durante la actividad\nAcompañamiento guiado y orientación de seguridad',
   E'Light and comfortable clothing\nComfortable closed shoes or hiking shoes\nSunscreen\nInsect repellent\nHat or cap\nReusable water bottle\nCamera or phone\nAvoid loose accessories during the activity',
   E'Ropa ligera y cómoda\nZapatos cerrados cómodos o botas de senderismo\nProtector solar\nRepelente de insectos\nSombrero o gorra\nBotella reutilizable de agua\nCámara o celular para fotos\nEvitar accesorios sueltos durante la actividad',
   true),

  -- 9. Leticia & Brazil City Tour
  (comm_id, 'amazonia-leticia-city-tour', 'day',
   'Leticia & Brazil City Tour',
   'Leticia & Brazil City Tour',
   'City Tour Leticia y Brasil',
   'A light but fascinating tour to understand how life moves between two countries in the heart of the Amazon. Perfect for travelers who want culture, history, landscapes, and local flavor in a short experience.',
   'Un tour ligero pero fascinante para entender cómo la vida se mueve entre dos países en el corazón del Amazonas. Perfecto para viajeros que quieren cultura, historia, paisajes y sabor local en una experiencia corta.',
   'Travelers who want a short, cultural, and scenic introduction to border life between Colombia and Brazil.',
   'Viajeros que quieren una introducción corta, cultural y panorámica a la vida fronteriza entre Colombia y Brasil.',
   '3:00 PM – 5:30 PM',
   3,
   E'Tour through the most representative places in Leticia\nVisit to the international border between Colombia and Brazil\nPanoramic view of the meeting of Amazonian waters\nIntroduction to the history of the border region\nCultural exchange between Colombian and Brazilian communities\nOpportunity to discover exotic fruits from the region\nHydration during the tour',
   E'Recorrido por los lugares más representativos de Leticia\nVisita a la frontera internacional entre Colombia y Brasil\nVista panorámica del encuentro de las aguas amazónicas\nIntroducción a la historia de la región fronteriza\nIntercambio cultural entre comunidades colombianas y brasileñas\nOportunidad de descubrir frutas exóticas de la región\nHidratación durante el tour',
   E'Light and comfortable clothing\nComfortable walking shoes\nSunscreen\nInsect repellent\nHat or cap\nReusable water bottle\nCamera or phone\nPassport or ID (tour visits the Brazil border area)',
   E'Ropa ligera y cómoda\nZapatos cómodos para caminar\nProtector solar\nRepelente de insectos\nSombrero o gorra\nBotella reutilizable de agua\nCámara o celular para fotos\nPasaporte o documento de identidad (el tour visita la zona fronteriza con Brasil)',
   true),

  -- 10. Night Jungle Walk
  (comm_id, 'amazonia-night-jungle-walk', 'day',
   'Night Jungle Walk',
   'Night Jungle Walk',
   'Caminata Nocturna en la Selva',
   'When the sun goes down, the jungle changes completely. This walk invites you to listen, observe, and feel the Amazon at night, when its sounds, animals, and mystery come alive.',
   'Cuando el sol se pone, la selva cambia completamente. Esta caminata te invita a escuchar, observar y sentir el Amazonas de noche, cuando sus sonidos, animales y misterio cobran vida.',
   'Curious travelers who want to discover the hidden life of the jungle after sunset.',
   'Viajeros curiosos que quieren descubrir la vida oculta de la selva después del atardecer.',
   '5:00 PM – 8:00 PM',
   3,
   E'Guided walk through the jungle at nightfall\nIdentification of medicinal plants and their traditional uses\nObservation of nocturnal animals such as frogs, insects, luminous fungi, tarantulas, and birds\nStories about ancient beliefs and respect for nature\nExplanation of how the Yagua people have lived in harmony with the rainforest for generations\nHydration during the activity\nLocal guide throughout the walk',
   E'Caminata guiada por la selva al anochecer\nIdentificación de plantas medicinales y sus usos tradicionales\nObservación de animales nocturnos como ranas, insectos, hongos luminosos, tarántulas y aves\nHistorias sobre creencias ancestrales y respeto por la naturaleza\nExplicación de cómo el pueblo Yagua ha vivido en armonía con la selva por generaciones\nHidratación durante la actividad\nGuía local durante toda la caminata',
   E'Light and comfortable long-sleeve clothing\nComfortable hiking shoes or closed shoes with good grip\nRain jacket or poncho\nInsect repellent\nReusable water bottle\nFlashlight or headlamp\nCamera or phone\nAvoid strong perfumes or scented products',
   E'Ropa ligera y cómoda de manga larga\nZapatos cómodos para caminata o calzado cerrado con buen agarre\nChaqueta impermeable o poncho\nRepelente de insectos\nBotella reutilizable de agua\nLinterna o lámpara frontal\nCámara o celular para fotos\nEvitar perfumes fuertes o productos con olor',
   true);

END $$;
