<p align="center">
  <a href="https://www.meetthetribe.org">
    <img src="docs/readme/banner.jpg" alt="Meet the Tribe — Your trip should belong to the people who host it." width="100%">
  </a>
</p>

<p align="center">
  <a href="https://www.meetthetribe.org"><b>🌍 Visit meetthetribe.org</b></a>
  &nbsp;·&nbsp;
  <a href="https://www.meetthetribe.org/amazonia">Meet the Yaguas (Amazonia)</a>
  &nbsp;·&nbsp;
  <a href="https://www.meetthetribe.org/about">About us</a>
</p>

<p align="center">
  <img alt="0% platform fee" src="https://img.shields.io/badge/platform%20fee-0%25-2F6B4A">
  <img alt="Bilingual EN/ES" src="https://img.shields.io/badge/language-EN%20%7C%20ES-BE5A38">
  <img alt="Live" src="https://img.shields.io/badge/status-live-2F6B4A">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-2A2723?logo=nextdotjs">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white">
</p>

---

## Travel that gives back, directly

**Meet the Tribe** is a free, nonprofit platform where travelers book stays and tours **straight from Indigenous host communities**. There's no agency, no booking fee and no middle cut: every payment goes to the host family, the guide or the community, in full.

Most travel platforms take 20–30% of every booking. We take **nothing**. Indigenous communities have hosted visitors for generations, and they deserve the full value of that relationship.

| | |
|---|---|
| 🛖 **Community-led** | Every experience is led by a member of the community, and travelers book directly with them. |
| 💸 **0% platform fee** | Your enquiry goes straight to the guide by WhatsApp or email, and you pay the community directly. |
| 🧭 **Real experiences** | Jungle camping, river trips by canoe, night hikes, crafts and multi-day expeditions, planned by people who know the land. |
| 🌐 **Bilingual** | The whole site is in English and Spanish, for travelers and hosts alike. |
| 📱 **Hosts run their own pages** | Guides log in to update their tours, photos, prices and profiles themselves. |

<p align="center">
  <img src="docs/readme/homepage.jpg" alt="Homepage with an interactive globe for choosing a community" width="100%">
  <br><sub><i>Spin the globe and choose a community.</i></sub>
</p>

---

## Where you can go

| Community | Region | Status |
|---|---|---|
| **Yaguas** | Colombian Amazon, near Leticia, where Colombia, Peru and Brazil meet | ✅ Bookable now |
| **Maasai** | Southern Kenya, African savannah | 🕓 Coming soon |

<p align="center">
  <img src="docs/readme/community.jpg" alt="The Amazonia community page" width="100%">
  <br><sub><i>Each community gets its own page: the land, the hosts, the adventures and how to get there.</i></sub>
</p>

---

## A look inside

### Meet the hosts
Travelers get to know the people they'll travel with before they arrive.

<img src="docs/readme/hosts.jpg" alt="Host profiles for Leonsio, Samuel and Jilmer" width="100%">

### Choose an adventure
Half-day, full-day and multi-day tours, each showing its length, schedule, price, what's included and who it suits.

<img src="docs/readme/tours.jpg" alt="Tour cards with prices and Book now buttons" width="100%">

### Every detail before you book
Each tour opens a photo gallery and shows the full itinerary, what to bring and a map of the meeting point.

<img src="docs/readme/tour-details.jpg" alt="Tour details with a photo strip, description and map" width="100%">

### Getting there, step by step
The page walks travelers from Bogotá to the jungle: the flight, the river transfer, where they'll sleep and how they pay.

<img src="docs/readme/process.jpg" alt="Process section: fly, boat, house, 0% fee" width="100%">

### Works on any phone
<p align="center">
  <img src="docs/readme/mobile.jpg" alt="Meet the Tribe on a phone" width="300">
</p>

---

## How booking works

1. **Pick a community** on the globe at [meetthetribe.org](https://www.meetthetribe.org).
2. **Choose a tour** and read the full details: itinerary, what's included, what to bring.
3. **Send an enquiry.** It goes straight to your guide by WhatsApp or email, and they reply to you directly to agree on dates.
4. **Pay the community.** Every peso stays with the hosts, and Meet the Tribe takes nothing.

## For host communities

Are you an Indigenous community or a local guide who wants to welcome travelers on your own terms? Meet the Tribe is **free**, and you keep **100%** of what guests pay. Once onboarded, guides get their own login (in Spanish) to manage:

- tours: descriptions, schedules, prices, what's included;
- photos, with cover image, gallery and ordering (phone photos, including iPhone, are supported);
- their host profile;
- section texts and images on the community page.

Get in touch through [meetthetribe.org](https://www.meetthetribe.org/about).

---

## For developers

<details>
<summary><b>Tech stack, setup and project layout</b></summary>

### Stack

- **Next.js 15** (App Router, Turbopack) with **React 19** and **TypeScript**
- **Tailwind CSS v4** (CSS-first config in `src/app/globals.css`)
- **Supabase**: Postgres, Auth and Storage, with row-level security (RLS) by role (`admin` or `guide`)
- **Leaflet** for maps, plus a custom canvas globe drawn from TopoJSON land data
- **EN/ES i18n**: strings live in `src/lib/i18n.ts`
- Images are compressed to WebP in the browser before upload, and iPhone HEIC photos are converted automatically
- Deployed on **Vercel** from `main`

### Getting started

```bash
cp .env.local.example .env.local   # fill in your Supabase URL and keys
npm install
npm run dev                        # http://localhost:3000
```

Other commands:

```bash
npm run build      # production build (same as Vercel)
npx tsc --noEmit   # type check
```

### Database

The schema is in `supabase/migrations/` (numbered SQL files). Apply them in order by pasting each one into the Supabase SQL editor.

### Project layout

| Path | What it is |
|---|---|
| `src/app/page.tsx` | Homepage: globe and community cards |
| `src/app/[community]/page.tsx` | Community pages, e.g. `/amazonia` |
| `src/app/about` | About page |
| `src/app/es/personal/*` | Staff area (Spanish): login, guide activation, guide dashboard, admin panel |
| `src/components/admin/*` | Tour, gallery, guide and location management |
| `src/lib/supabase/*` | Supabase browser and server clients |

### Brand colors

| Name | Hex |
|---|---|
| Terracotta | `#BE5A38` |
| Green | `#2F6B4A` |
| Cream | `#F4EFE6` |
| Ink | `#2A2723` |

</details>

---

<p align="center">
  <img src="public/favicon.svg" width="40" alt=""><br>
  <b>Meet the Tribe</b> · Travel that gives back to the land and its people.<br>
  <a href="https://www.meetthetribe.org">www.meetthetribe.org</a>
</p>
