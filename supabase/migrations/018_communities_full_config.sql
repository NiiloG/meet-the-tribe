-- 018: extend communities with full per-location config + seed existing + add placeholders

-- ── New columns ───────────────────────────────────────────────────────────────
ALTER TABLE communities
  ADD COLUMN IF NOT EXISTS visible        BOOLEAN   NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS display_order  INT       NOT NULL DEFAULT 99,
  ADD COLUMN IF NOT EXISTS full_featured  BOOLEAN   NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS name_en        TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS name_es        TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tribe_name_en  TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tribe_name_es  TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS country_en     TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS country_es     TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tagline_en     TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tagline_es     TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ecosystem_en   TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ecosystem_es   TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tag_en         TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tag_es         TEXT      NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS activities_en  JSONB     NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS activities_es  JSONB     NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS lon            FLOAT     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS flag_code      TEXT      NOT NULL DEFAULT 'un',
  ADD COLUMN IF NOT EXISTS accent_color   TEXT      NOT NULL DEFAULT '#BE5A38',
  ADD COLUMN IF NOT EXISTS tribe_color    TEXT      NOT NULL DEFAULT '#E8C99A',
  ADD COLUMN IF NOT EXISTS hero_gradient  TEXT      NOT NULL DEFAULT 'linear-gradient(160deg,#2a2723,#4a4440)',
  ADD COLUMN IF NOT EXISTS hero_overlay   TEXT      NOT NULL DEFAULT 'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.62))',
  ADD COLUMN IF NOT EXISTS card_bg        TEXT      NOT NULL DEFAULT 'linear-gradient(145deg,rgba(30,20,8,.9),rgba(20,10,4,.84))',
  ADD COLUMN IF NOT EXISTS scene_gradient TEXT      NOT NULL DEFAULT 'linear-gradient(160deg,#2a2723,#4a4440)',
  ADD COLUMN IF NOT EXISTS scene_mask     TEXT      NOT NULL DEFAULT 'radial-gradient(ellipse at 50% 34%,transparent 26%,rgba(8,12,10,.7))',
  ADD COLUMN IF NOT EXISTS video_path     TEXT,
  ADD COLUMN IF NOT EXISTS poster_path    TEXT;

-- ── Seed Amazonia ─────────────────────────────────────────────────────────────
UPDATE communities SET
  visible        = TRUE,
  display_order  = 1,
  full_featured  = TRUE,
  name_en        = 'Amazonia',
  name_es        = 'Amazonia',
  tribe_name_en  = 'Yaguas',
  tribe_name_es  = 'Yaguas',
  country_en     = 'Colombia',
  country_es     = 'Colombia',
  tagline_en     = 'Deep in the Colombian Amazon, where the forest floods and the river is the only road — home to the Yaguas.',
  tagline_es     = 'En lo profundo de la Amazonía colombiana, donde el bosque se inunda y el río es el único camino — hogar de los Yaguas.',
  ecosystem_en   = 'Amazonia',
  ecosystem_es   = 'Amazonia',
  tag_en         = 'Ready',
  tag_es         = 'Disponible',
  activities_en  = '["Jungle camping","River boat rides","Night hikes","Piranha fishing","Crafts"]',
  activities_es  = '["Campamento en la selva","Recorridos en bote","Caminatas nocturnas","Pesca de pirañas","Artesanías"]',
  lat            = -3.2,
  lon            = -70,
  flag_code      = 'co',
  accent_color   = '#56BE8C',
  tribe_color    = '#86D4A8',
  hero_gradient  = 'linear-gradient(160deg,#0c2926,#143f36 38%,#2f6b4a 78%,#8a9b3a 122%)',
  hero_overlay   = 'linear-gradient(180deg,rgba(8,12,10,.25),rgba(8,12,10,.62))',
  card_bg        = 'linear-gradient(145deg,rgba(20,64,44,.90) 0%,rgba(10,34,24,.84) 100%)',
  scene_gradient = 'linear-gradient(160deg,#0c2926 0%,#143f36 38%,#2f6b4a 78%,#8a9b3a 122%)',
  scene_mask     = 'radial-gradient(ellipse at 50% 34%,transparent 26%,rgba(8,12,10,.7))',
  video_path     = '/Yaguas/yaguas-1080.webm',
  poster_path    = '/Yaguas/yaguas-poster.jpg'
WHERE slug = 'amazonia';

-- ── Seed Kenya ────────────────────────────────────────────────────────────────
UPDATE communities SET
  visible        = TRUE,
  display_order  = 2,
  full_featured  = FALSE,
  name_en        = 'African Savannah',
  name_es        = 'Sabana Africana',
  tribe_name_en  = 'Maasai',
  tribe_name_es  = 'Maasai',
  country_en     = 'Kenya',
  country_es     = 'Kenia',
  tagline_en     = 'Across the open savannah of southern Kenya, with the Maasai who have herded and walked this land for centuries.',
  tagline_es     = 'A través de la sabana abierta del sur de Kenia, con los Maasai que han pastoreado y caminado esta tierra durante siglos.',
  ecosystem_en   = 'African Savannah',
  ecosystem_es   = 'Sabana Africana',
  tag_en         = 'Coming soon',
  tag_es         = 'Próximamente',
  activities_en  = '["Bush walks","Big-cat tracking","Beadwork","Cattle herding","Night camps"]',
  activities_es  = '["Caminatas en el monte","Rastreo de felinos","Tejido de cuentas","Pastoreo de ganado","Campamentos nocturnos"]',
  lat            = -1.3,
  lon            = 36.8,
  flag_code      = 'ke',
  accent_color   = '#C4943E',
  tribe_color    = '#E8B86A',
  hero_gradient  = 'linear-gradient(165deg,#243a44,#5e6b3a 34%,#b5863a 72%,#e3b95c 116%)',
  hero_overlay   = 'linear-gradient(180deg,rgba(20,14,6,.22),rgba(20,14,6,.58))',
  card_bg        = 'linear-gradient(145deg,rgba(80,50,14,.90) 0%,rgba(46,28,8,.84) 100%)',
  scene_gradient = 'linear-gradient(165deg,#3b4a2e 0%,#7c7a36 30%,#c2862f 66%,#e8bd5e 116%)',
  scene_mask     = 'radial-gradient(ellipse at 50% 40%,transparent 32%,rgba(30,16,4,.52))',
  video_path     = NULL,
  poster_path    = NULL
WHERE slug = 'kenya';

-- ── Insert 4 placeholder communities ─────────────────────────────────────────
INSERT INTO communities (slug, name, country,
  visible, display_order, full_featured,
  name_en, name_es, tribe_name_en, tribe_name_es,
  country_en, country_es, tagline_en, tagline_es,
  ecosystem_en, ecosystem_es, tag_en, tag_es,
  activities_en, activities_es, lat, lon, flag_code,
  accent_color, tribe_color, hero_gradient, hero_overlay,
  card_bg, scene_gradient, scene_mask)
VALUES
  ('location-3','Location 3','Unknown',FALSE,3,FALSE,
   'Location 3','Ubicación 3','Community','Comunidad','Unknown','Desconocido',
   'Coming soon — a new Indigenous community will be featured here.',
   'Próximamente — una nueva comunidad indígena será presentada aquí.',
   'New Location','Nueva Ubicación','Coming soon','Próximamente','[]','[]',0,0,'un',
   '#D2692C','#E8A87C',
   'linear-gradient(160deg,#3a1a0a,#7a3a1a 50%,#c26030 100%)',
   'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.65))',
   'linear-gradient(145deg,rgba(60,25,10,.9),rgba(30,12,4,.84))',
   'linear-gradient(160deg,#3a1a0a,#7a3a1a 50%,#c26030 100%)',
   'radial-gradient(ellipse at 50% 34%,transparent 26%,rgba(10,5,2,.7))'),
  ('location-4','Location 4','Unknown',FALSE,4,FALSE,
   'Location 4','Ubicación 4','Community','Comunidad','Unknown','Desconocido',
   'Coming soon — a new Indigenous community will be featured here.',
   'Próximamente — una nueva comunidad indígena será presentada aquí.',
   'New Location','Nueva Ubicación','Coming soon','Próximamente','[]','[]',0,0,'un',
   '#2C7DB5','#7EC4E8',
   'linear-gradient(160deg,#0a1e30,#1a4a6a 50%,#2c7db5 100%)',
   'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.65))',
   'linear-gradient(145deg,rgba(10,25,45,.9),rgba(5,12,25,.84))',
   'linear-gradient(160deg,#0a1e30,#1a4a6a 50%,#2c7db5 100%)',
   'radial-gradient(ellipse at 50% 34%,transparent 26%,rgba(2,6,14,.7))'),
  ('location-5','Location 5','Unknown',FALSE,5,FALSE,
   'Location 5','Ubicación 5','Community','Comunidad','Unknown','Desconocido',
   'Coming soon — a new Indigenous community will be featured here.',
   'Próximamente — una nueva comunidad indígena será presentada aquí.',
   'New Location','Nueva Ubicación','Coming soon','Próximamente','[]','[]',0,0,'un',
   '#6B5BA8','#ABA0D4',
   'linear-gradient(160deg,#1a1030,#3a2a5a 50%,#6b5ba8 100%)',
   'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.65))',
   'linear-gradient(145deg,rgba(25,18,45,.9),rgba(12,8,25,.84))',
   'linear-gradient(160deg,#1a1030,#3a2a5a 50%,#6b5ba8 100%)',
   'radial-gradient(ellipse at 50% 34%,transparent 26%,rgba(6,4,12,.7))'),
  ('location-6','Location 6','Unknown',FALSE,6,FALSE,
   'Location 6','Ubicación 6','Community','Comunidad','Unknown','Desconocido',
   'Coming soon — a new Indigenous community will be featured here.',
   'Próximamente — una nueva comunidad indígena será presentada aquí.',
   'New Location','Nueva Ubicación','Coming soon','Próximamente','[]','[]',0,0,'un',
   '#3BA87C','#7AD4B4',
   'linear-gradient(160deg,#0a2a1e,#1a6a4a 50%,#3ba87c 100%)',
   'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.65))',
   'linear-gradient(145deg,rgba(10,35,25,.9),rgba(5,18,12,.84))',
   'linear-gradient(160deg,#0a2a1e,#1a6a4a 50%,#3ba87c 100%)',
   'radial-gradient(ellipse at 50% 34%,transparent 26%,rgba(2,8,5,.7))')
ON CONFLICT (slug) DO NOTHING;

-- ── Seed Amazonia section content (skip if staff already edited) ──────────────
INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'land',
  'Where the river writes the map',
  'Donde el río dibuja el mapa',
  'This is the deep Colombian Amazon, near where the borders of Colombia, Peru and Brazil dissolve into one forest. Reachable only by river or by air, the várzea takes over beyond the town — forest that floods and drains with the seasons, where the water is the road and the canopy keeps its own time. Mornings come up pink over the Amazon; by midday the heat is thick and the channels go still.',
  'Esta es la Amazonía colombiana profunda, cerca de donde las fronteras de Colombia, Perú y Brasil se disuelven en un solo bosque. Accesible solo por río o por aire, la várzea domina más allá del pueblo — bosque que se inunda y se drena con las estaciones, donde el agua es el camino y el dosel marca su propio tiempo. Las mañanas amanecen rosadas sobre el Amazonas; al mediodía el calor es espeso y los caños quedan quietos.'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'hosts',
  'The Yaguas, who call the forest home',
  'Los Yaguas, que llaman hogar al bosque',
  'The Yaguas have lived along these rivers for generations, known across the region for their knowledge of the forest, their hunting traditions and their woven palm dress. The families who host with us decide what they share, how many guests they welcome, and what your stay supports. You book with people, not a brand — these are the guides, elders and host families welcoming travellers along the river.',
  'Los Yaguas han vivido a lo largo de estos ríos por generaciones, reconocidos en la región por su conocimiento del bosque, sus tradiciones de caza y su vestido tejido en palma. Las familias que reciben con nosotros deciden qué comparten, cuántos huéspedes acogen y qué apoya tu estancia. Reservas con personas, no con una marca — estos son los guías, ancianos y familias que reciben viajeros por el río.'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'tours',
  'Days shaped by the people who live them',
  'Días moldeados por quienes los viven',
  'Every experience is led by a member of the community and booked directly with them. Choose a tour below, tap for full details, and contact the guide directly by WhatsApp or email to reserve your spot.',
  'Cada experiencia la guía un miembro de la comunidad y se reserva directamente con él. Elige un tour abajo, toca para ver todos los detalles y contacta al guía por WhatsApp o correo para reservar tu lugar.'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'process',
  'From Bogotá to the jungle — in one day',
  'De Bogotá a la selva — en un solo día',
  'Getting here is easier than it sounds. A 90-minute flight from Bogotá lands you in Leticia (~$60 USD) — the southernmost city in Colombia, right at the triple border. Your guide meets you at the airport or hotel and takes care of everything from there. You''ll sleep in a riverside maloca, a family cabaña, or a quiet forest platform upriver. To book: pick a tour above, message the guide directly, and pay them in full. Meet the Tribe takes nothing.',
  'Llegar es más fácil de lo que parece. Un vuelo de 90 minutos desde Bogotá te deja en Leticia (~$60 USD) — la ciudad más austral de Colombia, en la triple frontera. Tu guía te recibe en el aeropuerto o en tu hotel y se encarga de todo desde allí. Dormirás en una maloca ribereña, una cabaña familiar o una plataforma tranquila río arriba. Para reservar: elige un tour arriba, escríbele al guía directamente y págale en su totalidad. Meet the Tribe no toma nada.'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-0',
  'Fly to Leticia','Vuelo a Leticia',
  'Direct from Bogotá El Dorado (BOG → LET) with LATAM, Avianca or Satena. Book ahead — seats fill fast in season.',
  'Vuelo directo desde Bogotá El Dorado (BOG → LET) con LATAM, Avianca o Satena. Reserva con anticipación — los asientos se llenan en temporada.',
  '[ ✈ ]','~90 min · ~$60 USD'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-1',
  'Pickup & river transfer','Recogida y traslado en canoa',
  'Your guide meets you in Leticia and takes you upriver by canoe. The crossing is already the experience starting.',
  'Tu guía te recibe en Leticia y te lleva río arriba en canoa. La travesía ya es el comienzo de la experiencia.',
  '[ 🛶 ]','Included in all tours'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-2',
  'Where you sleep','Dónde duermes',
  'From shared hammock space under a high thatched roof to a private room in a raised timber home — all in or beside the community.',
  'Desde hamacas compartidas bajo un alto techo de palma hasta una habitación privada en una casa de madera elevada — todo dentro o junto a la comunidad.',
  '[ 🏡 ]','Maloca · Cabaña · Forest platform'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-3',
  'Pay the community directly','Paga directamente a la comunidad',
  'Pick a tour above, message the guide, and pay in full. Every peso goes to the Yagua families. Meet the Tribe takes nothing.',
  'Elige un tour arriba, escríbele al guía y paga en su totalidad. Cada peso llega a las familias Yaguas. Meet the Tribe no toma nada.',
  '[ 💚 ]','0% platform fee'
FROM communities WHERE slug='amazonia'
ON CONFLICT (community_id, section_id) DO NOTHING;

-- ── Seed Kenya section content ────────────────────────────────────────────────
INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'land',
  'Grass, dust and a sky that never ends',
  'Hierba, polvo y un cielo que no termina',
  'Southern Kenya''s savannah stretches from the Great Rift Valley to the Tanzanian border — acacia flats, volcanic ridges and seasonal rivers where the big migrations still move. The air is thin and dry at altitude, crackling with wildlife. At dusk the plains turn amber and the Maasai light their fires.',
  'La sabana del sur de Kenia se extiende desde el Gran Valle del Rift hasta la frontera con Tanzania — llanuras de acacias, cordilleras volcánicas y ríos estacionales donde las grandes migraciones aún se mueven. El aire es seco y fino a esta altitud, crepitante de vida silvestre. Al atardecer las llanuras se vuelven ámbar y los Maasai encienden sus fogatas.'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'hosts',
  'The Maasai, keepers of the savannah',
  'Los Maasai, guardianes de la sabana',
  'The Maasai have herded cattle and walked the open plains of East Africa for centuries. Semi-nomadic by tradition, today many communities balance their pastoral way of life with welcoming travellers who want to understand it — not observe it from a distance. The families who host with us control every aspect of your visit. You book with real people — these are the elders, warriors and host families welcoming travellers across the savannah.',
  'Los Maasai han pastoreado ganado y caminado las llanuras abiertas del África Oriental durante siglos. Seminómadas por tradición, hoy muchas comunidades equilibran su forma de vida pastoril con la bienvenida a viajeros que quieren comprenderla. Las familias que reciben con nosotros controlan cada aspecto de tu visita. Reservas con personas reales — estos son los ancianos, guerreros y familias Maasai que reciben viajeros por la sabana.'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'tours',
  'Days on the plain, at the community''s pace',
  'Días en la llanura, al ritmo de la comunidad',
  'Every experience is led by a Maasai guide who has walked this land his whole life. Small groups, genuine encounters — not a safari package. Choose a tour below, tap for full details, and contact the guide directly to reserve.',
  'Cada experiencia la guía un Maasai que ha caminado esta tierra toda su vida. Grupos pequeños, encuentros genuinos — no un paquete de safari. Elige un tour abajo, toca para ver todos los detalles y contacta al guía directamente para reservar.'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es)
SELECT id,'process',
  'Land in Nairobi, arrive in a different world',
  'Aterrizas en Nairobi, llegas a otro mundo',
  'International flights land at Jomo Kenyatta International (NBO) in Nairobi. From there, the community is roughly 4–5 hours by road through the Rift Valley, or 45 minutes by charter flight to a nearby airstrip. Your host arranges all transport from Nairobi. You''ll stay inside or beside a traditional Maasai boma — a mud-and-thatch enkiama hut or a simple bush camp under the stars. To book: pick a tour above, message the guide directly, and pay them in full. Meet the Tribe takes nothing.',
  'Los vuelos internacionales llegan al Aeropuerto Jomo Kenyatta (NBO) en Nairobi. Desde allí, la comunidad está a 4–5 horas por carretera por el Valle del Rift, o a 45 minutos en vuelo chárter. Tu anfitrión organiza todo el transporte desde Nairobi. Dormirás dentro o junto a un boma Maasai tradicional — una choza enkiama de barro y paja o un campamento sencillo bajo las estrellas. Para reservar: elige un tour arriba, escríbele al guía directamente y págale en su totalidad. Meet the Tribe no toma nada.'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-0',
  'Fly to Nairobi','Vuelo a Nairobi',
  'Direct or one-stop flights to NBO. Kenya Airways, KLM, Ethiopian and others serve the route from most cities.',
  'Vuelos directos o con escala a NBO. Kenya Airways, KLM, Ethiopian y otros sirven la ruta desde la mayoría de las ciudades.',
  '[ ✈ ]','Major international hub'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-1',
  'Road transfer or charter flight','Traslado por carretera o vuelo chárter',
  'Your guide arranges a 4WD from Nairobi or a light-aircraft charter. Your host meets you at the airstrip or drop-off.',
  'Tu guía organiza un 4×4 desde Nairobi o un chárter ligero. Tu anfitrión te espera en la pista o el punto de llegada.',
  '[ 🚐 ]','4–5 hrs · or 45 min by air'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-2',
  'Where you sleep','Dónde duermes',
  'Inside the family homestead in a traditional mud hut, or in a tented platform just beyond the boma with a clear view of the plains.',
  'Dentro del hogar familiar en una choza de barro tradicional, o en una plataforma con tienda justo fuera del boma con vista a las llanuras.',
  '[ 🏕 ]','Enkiama · Bush camp · Manyatta'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;

INSERT INTO page_sections (community_id, section_id, title_en, title_es, body_en, body_es, slot, meta)
SELECT id,'process-item-3',
  'Pay the community directly','Paga directamente a la comunidad',
  'Pick a tour above, message the guide, and pay in full. Every shilling goes to the Maasai families. Meet the Tribe takes nothing.',
  'Elige un tour arriba, escríbele al guía y paga en su totalidad. Cada chelín llega a las familias Maasai. Meet the Tribe no toma nada.',
  '[ 💚 ]','0% platform fee'
FROM communities WHERE slug='kenya'
ON CONFLICT (community_id, section_id) DO NOTHING;
