# Fuentes de datos

Todas tienen plan gratuito. Revisa sus términos antes de cambiar límites o caché.

| Fuente | Para qué | Plan gratuito | Licencia de los datos |
| --- | --- | --- | --- |
| [OpenFreeMap](https://openfreemap.org) | Mapa base vectorial | Sin clave ni límite de vistas | OpenStreetMap (ODbL), atribución obligatoria |
| [Wikidata](https://www.wikidata.org) | Países, ciudades y pueblos, coordenadas, población, imagen | Sin clave, pide User-Agent propio | CC0 |
| [Wikipedia](https://www.wikipedia.org) / [Wikivoyage](https://www.wikivoyage.org) | Descripciones | Sin clave, pide User-Agent propio | CC BY-SA, atribución obligatoria |
| [Geoapify](https://www.geoapify.com) | Puntos de interés y autocompletado | 3.000 créditos al día, uso comercial permitido con atribución | OpenStreetMap (ODbL) |
| [OpenRouteService](https://openrouteservice.org) | Rutas entre paradas | Gratis con clave, hasta 50 paradas por ruta | OpenStreetMap (ODbL) |
| [Gemini API](https://ai.google.dev) | Sugerencias de itinerario | Capa gratuita con límite diario | No aplica |

## Lo que no se usa y por qué

- **Servidor público de Overpass:** su política no permite usarlo como backend de una aplicación.
- **Nominatim público:** prohíbe el autocompletado.
- **Cesium ion:** el plan gratuito es solo para uso no comercial.
- **Google Places:** no tiene capa gratuita suficiente para el proyecto.

## Frescura de los datos

| Tipo | Vence en |
| --- | --- |
| Datos de país, ciudad o pueblo (Wikidata) | 60 días |
| Descripción (Wikipedia) | 30 días |
| Puntos de interés (Geoapify) | 14 días |
| Rutas | 7 días |

## Texturas del planeta

Las texturas de `frontend/public/textures` vienen de las imágenes Blue Marble y Black Marble de la NASA (dominio público), en las versiones reducidas que acompañan los ejemplos de [three-globe](https://github.com/vasturiano/three-globe) (MIT).
