# Despliegue gratuito

Atlas se publica con tres servicios que tienen plan gratuito:

| Parte | Servicio | Qué ofrece gratis |
| --- | --- | --- |
| Página (`frontend/`) | Vercel | Hosting estático con HTTPS y despliegue en cada push |
| API (`backend/`) | Render | Un servicio web con Docker, 512 MB de RAM; se duerme tras 15 minutos sin uso |
| Base de datos | Supabase | PostgreSQL con PostGIS, 500 MB |

Haz los pasos en este orden, porque cada uno necesita la URL del anterior.

## 1. Base de datos en Supabase

1. Crea un proyecto en https://supabase.com y guarda la contraseña de la base de datos.
2. En **Connect**, copia la cadena del **Session pooler** (Render solo sale por IPv4 y la conexión directa de Supabase es IPv6).
3. Conviértela a JDBC. Queda así:
   - `DATABASE_URL=jdbc:postgresql://aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require`
   - `DATABASE_USERNAME=postgres.TU_PROYECTO`
   - `DATABASE_PASSWORD=la contraseña`

No hace falta crear tablas: Flyway las crea al arrancar la API, incluida la extensión PostGIS.

## 2. API en Render

1. En https://render.com elige **New > Blueprint** y conecta el repositorio. Render lee `render.yaml`.
2. Completa las variables que pide (las de Supabase, las claves de Geoapify, OpenRouteService y Gemini, y las de Google). `ATLAS_JWT_SECRET` se genera solo.
3. Deja `FRONTEND_URL` vacía por ahora o pon un valor temporal; la cambias en el paso 3.
4. Cuando termine, abre `https://TU-API.onrender.com/actuator/health`; debe decir `UP`.

En el plan gratuito la API se duerme sin tráfico y la primera petición tarda cerca de un minuto. Mientras duerme no corre el refresco programado de lugares; los datos vencidos se refrescan igual cuando alguien los abre.

## 3. Página en Vercel

1. En https://vercel.com importa el repositorio y elige `frontend` como **Root Directory**.
2. Agrega la variable `VITE_API_URL=https://TU-API.onrender.com` (sin barra final).
3. Despliega y copia la URL, por ejemplo `https://atlas-tunombre.vercel.app`.
4. Vuelve a Render y pon esa URL en `FRONTEND_URL`. La API la usa para CORS y para volver a la página después del login.

## 4. Login con Google en producción

En https://console.cloud.google.com/apis/credentials abre tu cliente OAuth y agrega:

- **Orígenes de JavaScript autorizados:** la URL de Vercel.
- **URI de redirección autorizados:** `https://TU-API.onrender.com/login/oauth2/code/google`.

Mientras la app de OAuth esté en modo de prueba, solo pueden entrar las cuentas que agregues como usuarios de prueba en la pantalla de consentimiento.

## Comprobar que todo funciona

1. Abre la página, entra al mapa y busca un lugar.
2. Inicia sesión, guarda un viaje y ábrelo desde otro navegador con el enlace público.
3. En el celular, abre la página y elige **Agregar a la pantalla de inicio** para instalarla.
