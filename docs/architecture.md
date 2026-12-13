# Arquitectura

```
Navegador (React + MapLibre + three.js)
        │  HTTPS / JSON
        ▼
API Spring Boot ──► Proveedores externos (Wikidata, Wikipedia, Geoapify, OpenRouteService, Gemini)
        │
        ▼
PostgreSQL + PostGIS (caché de lugares, viajes, usuarios)
```

## Principios

- **La API es la única que habla con proveedores externos.** Las claves nunca llegan al navegador y cada respuesta se guarda en caché.
- **Los datos de lugares vencen.** Cada lugar guarda su fuente, cuándo se consultó y cuándo vence. Si alguien pide un lugar vencido, se devuelve lo que hay y se refresca en segundo plano. Una tarea programada refresca los lugares más usados.
- **La IA no inventa lugares.** El modelo recibe una lista de lugares reales con su ID y debe responder solo con esos IDs. La API descarta cualquier ID que no exista.
- **Solo APIs gratuitas.** Si un proveedor deja de tener plan gratuito, se reemplaza.

## Módulos de la API

| Paquete | Responsabilidad |
| --- | --- |
| `config` | CORS, seguridad, propiedades |
| `common` | Errores y utilidades |
| `places` | Búsqueda, ficha y caché de lugares |
| `routing` | Rutas entre paradas |
| `trips` | Viajes, días, paradas, permisos y enlaces compartidos |
| `auth` | Inicio de sesión con Google y tokens |
| `ai` | Sugerencias de itinerario |
