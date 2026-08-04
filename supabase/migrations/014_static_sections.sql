CREATE TABLE static_sections (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page        TEXT NOT NULL,
  section_id  TEXT NOT NULL,
  title_en    TEXT,
  title_es    TEXT,
  body_en     TEXT,
  body_es     TEXT,
  image_path  TEXT,
  updated_at  timestamptz DEFAULT now(),
  UNIQUE(page, section_id)
);

ALTER TABLE static_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "static_sections: public read" ON static_sections
  FOR SELECT USING (true);

CREATE POLICY "static_sections: admin full" ON static_sections
  FOR ALL USING (current_user_role() = 'admin');

-- Seed default About page content
INSERT INTO static_sections (page, section_id, title_en, title_es, body_en, body_es) VALUES
(
  'about', 'makers',
  'Meet the Makers',
  'Conoce a los Creadores',
  'We are a small team of travelers and technologists who believe that the best tourism is the kind that puts money directly in the hands of the communities who make it worth visiting. Meet the Tribe was built to remove every layer between you and your host — no booking fees, no agency markup, no middleman. Just a direct connection to the people and places that matter.',
  'Somos un pequeño equipo de viajeros y tecnólogos que creemos que el mejor turismo es el que pone el dinero directamente en manos de las comunidades que hacen que valga la pena visitarlas. Meet the Tribe fue creado para eliminar cada capa entre tú y tu anfitrión: sin tarifas de reserva, sin margen de agencia, sin intermediarios. Solo una conexión directa con las personas y los lugares que importan.'
),
(
  'about', 'mission',
  'Meet the Mission',
  'Conoce la Misión',
  'Most travel platforms take 20–30% of every booking. We take nothing. Every payment you make goes directly to the host family, the guide, or the community — in full, immediately. We exist because we believe travel should give back to the places it visits, not extract from them. Indigenous communities have been hosting visitors for generations. They deserve the full value of that relationship.',
  'La mayoría de las plataformas de viajes se quedan con entre el 20 y el 30% de cada reserva. Nosotros no tomamos nada. Cada pago que realizas va directamente a la familia anfitriona, el guía o la comunidad — íntegro, de inmediato. Existimos porque creemos que los viajes deben devolver a los lugares que visita, no extraer de ellos. Las comunidades indígenas han recibido visitantes durante generaciones. Merecen el valor completo de esa relación.'
),
(
  'about', 'process',
  'Meet the Process',
  'Conoce el Proceso',
  'There is no agency here. You find a tour or stay that speaks to you, fill in the enquiry form, and your message goes straight to the guide or host family via WhatsApp or email. They reply directly. There may be some back and forth — that is the point. You are not clicking through a checkout flow. You are starting a conversation with a real person, in a real place, about a trip that will actually belong to them as much as it does to you. That is what makes this different.',
  'No hay agencia aquí. Encuentras un tour o alojamiento que te llama la atención, rellenas el formulario de consulta y tu mensaje llega directamente al guía o a la familia anfitriona por WhatsApp o correo electrónico. Ellos responden directamente. Puede haber algo de ida y vuelta: ese es el punto. No estás haciendo clic en un proceso de pago. Estás iniciando una conversación con una persona real, en un lugar real, sobre un viaje que les pertenecerá a ellos tanto como a ti. Eso es lo que hace esto diferente.'
)
ON CONFLICT (page, section_id) DO NOTHING;
