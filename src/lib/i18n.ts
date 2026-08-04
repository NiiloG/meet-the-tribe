"use client";

export type Locale = "en" | "es";

export const translations = {
  en: {
    nav: {
      about: "About",
      host: "Host with us",
      findStay: "Find a stay",
      onThisPage: "On this page",
    },
    hero: {
      h1: "Your trip should belong to the people who host it.",
      body: "Meet the Tribe is free. Book stays and tours straight from Indigenous communities — every payment goes to them, in full. No agency. No middle cut. Just travel that gives back, directly.",
      choose: "Choose a community",
      dragHint: "Drag to spin · tap a pin",
      whatYouCanDo: "What you can do",
    },
    amazonia: {
      name: "Amazonia",
      ecosystem: "Amazonia",
      country: "Colombia",
      tribe: "Yaguas",
      tribeLine: "Meet the Yaguas",
      region: "Colombia · Tribe: Yaguas",
      tagline:
        "Deep in the Colombian Amazon, where the forest floods and the river is the only road — home to the Yaguas.",
      tag: "Ready",
      activities: [
        "Jungle camping",
        "River boat rides",
        "Night hikes",
        "Piranha fishing",
        "Crafts",
      ],
    },
    kenya: {
      name: "Kenya",
      ecosystem: "African Savannah",
      country: "Kenya",
      tribe: "Maasai",
      tribeLine: "Meet the Maasai",
      region: "Kenya · African Savannah",
      tagline:
        "Across the open savannah of southern Kenya, with the Maasai who have herded and walked this land for centuries.",
      tag: "Coming soon",
      activities: [
        "Bush walks",
        "Big-cat tracking",
        "Beadwork",
        "Cattle herding",
        "Night camps",
      ],
    },
    sections: {
      land: "The Land",
      people: "The People",
      stays: "Where You Sleep",
      tours: "Tours & Experiences",
      hosts: "Your Hosts",
      booking: "How Booking Works",
    },
    cta: {
      title: "Ready to meet your hosts?",
      body: (tribe: string) =>
        `Pick your dates and message the family directly. Every peso you pay stays with the ${tribe}.`,
      btn: (name: string) => `Find a stay in ${name}`,
    },
    stub: {
      kicker: "Coming soon",
      title: (tribe: string) => `The ${tribe} guide is on its way`,
      body: (name: string) =>
        `We're onboarding Maasai host families across the ${name} savannah right now. The full page — the land, the people, stays and tours — will live here soon, in the same format as Amazonia.`,
      btn: "See a finished example → Amazonia",
    },
    booking: {
      name: "Full name",
      email: "Email",
      dates: "Travel dates",
      guests: "Number of guests",
      notes: "Special requests",
      submit: "Request Booking",
      success: "Request received — we'll be in touch within 48 hours.",
      error: "Something went wrong. Please try again.",
    },
    footer: {
      tagline: "Travel that gives back to the land and its people.",
      rights: "All rights reserved.",
    },
  },
  es: {
    nav: {
      about: "Acerca de",
      host: "Hospeda con nosotros",
      findStay: "Buscar alojamiento",
      onThisPage: "En esta página",
    },
    hero: {
      h1: "Tu viaje debería pertenecer a quienes te reciben.",
      body: "Meet the Tribe es gratis. Reserva alojamientos y tours directamente con comunidades indígenas: cada pago llega a ellos, íntegro. Sin agencias. Sin comisiones. Solo viajes que devuelven, directamente.",
      choose: "Elige una comunidad",
      dragHint: "Arrastra para girar · toca un pin",
      whatYouCanDo: "Qué puedes hacer",
    },
    amazonia: {
      name: "Amazonía",
      ecosystem: "Amazonía",
      country: "Colombia",
      tribe: "Yaguas",
      tribeLine: "Conoce a los Yaguas",
      region: "Colombia · Pueblo: Yaguas",
      tagline:
        "En lo profundo de la Amazonía colombiana, donde el bosque se inunda y el río es el único camino — hogar de los Yaguas.",
      tag: "Disponible",
      activities: [
        "Campamento en la selva",
        "Paseos en bote",
        "Caminatas nocturnas",
        "Pesca de pirañas",
        "Artesanías",
      ],
    },
    kenya: {
      name: "Kenia",
      ecosystem: "Sabana Africana",
      country: "Kenia",
      tribe: "Maasai",
      tribeLine: "Conoce a los Maasai",
      region: "Kenia · Sabana Africana",
      tagline:
        "Por la sabana abierta del sur de Kenia, con los Maasai que han pastoreado y caminado esta tierra durante siglos.",
      tag: "Próximamente",
      activities: [
        "Caminatas por la sabana",
        "Rastreo de felinos",
        "Abalorios",
        "Pastoreo de ganado",
        "Campamentos nocturnos",
      ],
    },
    sections: {
      land: "La Tierra",
      people: "La Gente",
      stays: "Dónde Duermes",
      tours: "Tours y Experiencias",
      hosts: "Tus Anfitriones",
      booking: "Cómo Reservar",
    },
    cta: {
      title: "¿Listo para conocer a tus anfitriones?",
      body: (tribe: string) =>
        `Elige tus fechas y escribe directamente a la familia. Cada peso que pagas se queda con los ${tribe}.`,
      btn: (name: string) => `Buscar alojamiento en ${name}`,
    },
    stub: {
      kicker: "Próximamente",
      title: (tribe: string) => `La guía de los ${tribe} está en camino`,
      body: (name: string) =>
        `Estamos incorporando familias anfitrionas Maasai por la sabana de ${name} ahora mismo. La página completa — la tierra, la gente, alojamientos y tours — vivirá aquí pronto, en el mismo formato que Amazonía.`,
      btn: "Ver un ejemplo terminado → Amazonía",
    },
    booking: {
      name: "Nombre completo",
      email: "Correo electrónico",
      dates: "Fechas de viaje",
      guests: "Número de personas",
      notes: "Solicitudes especiales",
      submit: "Solicitar Reserva",
      success: "Solicitud recibida — te contactaremos en 48 horas.",
      error: "Algo salió mal. Por favor intenta de nuevo.",
    },
    footer: {
      tagline: "Viajes que devuelven a la tierra y a su gente.",
      rights: "Todos los derechos reservados.",
    },
  },
};

export type Translations = typeof translations.en;
