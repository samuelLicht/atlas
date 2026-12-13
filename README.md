# Atlas

Planificador de viajes por todo el mundo. Empiezas en el espacio, giras el planeta, te acercas a cualquier país, ciudad o pueblo y armas tu viaje día por día.

*[English below](#english)*

## Qué hace

- Portada con un planeta 3D que te lleva a un mapa real con zoom desde el espacio hasta la calle.
- Ficha de cada lugar con descripción, foto, datos básicos y la fecha en que se actualizó.
- Búsqueda de lugares por nombre con autocompletado.
- Itinerario por días con rutas entre paradas y arcos entre ciudades.
- Sugerencias de itinerario con IA que solo usa lugares reales de la base de datos.
- Inicio de sesión con Google, viajes guardados, enlace público para compartir e invitados que pueden editar.
- Español e inglés, e instalable en el celular como PWA.

## Stack

| Parte | Tecnología |
| --- | --- |
| Página | React, TypeScript, Vite, MapLibre GL JS, three.js, react-i18next |
| API | Java 21, Spring Boot 3, Spring Security, JPA con Hibernate Spatial, Flyway |
| Base de datos | PostgreSQL con PostGIS |
| Datos | Wikidata, Wikipedia, Wikivoyage, Geoapify, OpenRouteService, OpenFreeMap |
| IA | Gemini (capa gratuita) |

Todas las APIs que usa el proyecto tienen un plan gratuito. Los detalles están en [docs/data-sources.md](docs/data-sources.md).

## Estructura

```
atlas/
├── frontend/      Página en React
├── backend/       API en Spring Boot
├── docs/          Arquitectura y decisiones
├── docker-compose.yml
└── .github/workflows/
```

## Cómo correrlo en local

Necesitas Node 22, Java 21 y Docker.

1. Levanta la base de datos:
   ```bash
   docker compose up -d db
   ```
2. Copia las variables de entorno y completa las claves. Las claves de Geoapify, OpenRouteService y Gemini son gratuitas; sin la de Geoapify la búsqueda usa Wikidata y el clic en el mapa no funciona.
   ```bash
   cp .env.example .env
   ```
3. Arranca la API (queda en http://localhost:8080):
   ```bash
   cd backend
   set -a && . ../.env && set +a
   ./mvnw spring-boot:run
   ```
4. Arranca la página (queda en http://localhost:5173):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Inicio de sesión con Google

1. En [Google Cloud Console](https://console.cloud.google.com/apis/credentials) crea un cliente OAuth de tipo "Aplicación web".
2. Agrega `http://localhost:5173/login/oauth2/code/google` como URI de redirección autorizada.
3. Pon el ID y el secreto en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`, y un `ATLAS_JWT_SECRET` de al menos 32 caracteres.

Sin estas variables la app funciona igual, pero sin guardar ni compartir viajes.

### Página en otra dirección

En desarrollo la página reenvía `/api` a la API local, así que no necesitas configurar nada. Si la API está en otro lado, copia `frontend/.env.example` como `frontend/.env.local` y pon `VITE_API_URL`.

## Publicarla gratis

La página va en Vercel, la API en Render y la base de datos en Supabase, todo en plan gratuito. Los pasos están en [docs/deploy.md](docs/deploy.md).

## Pruebas

```bash
cd frontend && npm test
cd backend && ./mvnw verify
```

La API necesita la base de datos encendida para sus pruebas.

## Licencia

MIT. Datos de mapas © OpenStreetMap contributors. Textos de Wikipedia y Wikivoyage bajo CC BY-SA.

---

## English

Atlas is a trip planner for the whole world. You start in space, spin the planet, zoom into any country, city or town and build your trip day by day.

**Features:** cinematic 3D planet landing that hands off to a real zoomable map, place cards with description, photo and last-updated date, search with autocomplete, day-by-day itinerary with routes, AI itinerary suggestions grounded only in real places from the database, Google sign-in, saved trips, public share links and invited editors, Spanish and English, installable PWA.

**Stack:** React + TypeScript + Vite + MapLibre GL JS + three.js on the frontend; Java 21 + Spring Boot 3 + PostgreSQL/PostGIS on the backend. Every external API has a free plan.

**Run locally:** `docker compose up -d db`, copy `.env.example` to `.env`, then `./mvnw spring-boot:run` in `backend/` and `npm install && npm run dev` in `frontend/`.

**Deploy for free:** frontend on Vercel, API on Render (Docker, `render.yaml`), database on Supabase. Step-by-step guide (in Spanish) in [docs/deploy.md](docs/deploy.md).
