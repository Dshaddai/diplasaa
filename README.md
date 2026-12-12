# DIPLASA · Pedidos y prospección (prototipo)

Página estática (HTML, CSS y JavaScript, sin compilación) con tres secciones:

- **Tienda** (`#tienda`): el cliente crea su cuenta, busca en el catálogo (689 productos tomados de las facturas de 2026), repite su último pedido y lo edita, elige recoger en tienda o envío sin costo, forma de pago y factura.
- **Pedidos** (`#panel`): tablero Recibido → Preparando → Listo → Entregado, con botón para avisar al cliente por WhatsApp.
- **Prospección** (`#prospeccion`): lista diaria de negocios por prioridad, mensaje de WhatsApp listo con link de seguimiento (`?ref=`), etapas, notas, embudo de efectividad por giro, tamaño y código postal, e importación de nuevos códigos postales por CSV.

## Publicar en Vercel

1. Sube todo el contenido de esta carpeta a la raíz del repositorio de GitHub.
2. En Vercel: *Add New → Project*, elige el repositorio, **Framework Preset: Other**, sin comando de build y con *Output Directory* vacío (la raíz).
3. Deploy. Cada `git push` vuelve a publicar.

Para probarlo en tu computadora: `npx serve .` (o cualquier servidor estático) y abre `http://localhost:3000`. Si abres `index.html` con doble clic, el catálogo no carga, porque el navegador bloquea `fetch` de archivos locales.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | Estructura de la página |
| `styles.css` | Estilos (colores del logo, modo claro y oscuro) |
| `app.js` | Toda la lógica. Al inicio están `BIZ` (horario, tiempo de preparación, formas de pago), las etapas y los segmentos de prospección |
| `data/catalogo.json` | Productos: `id` (clave interna), `c` categoría, `n` nombre, `d` presentación, `p` precio con IVA (último facturado), `v` veces vendido |
| `data/prospectos.json` / `.csv` | 168 negocios de comida del C.P. 68050 |
| `assets/logo.png` | Logo |
| `manifest.webmanifest` | Permite “Agregar a pantalla de inicio” en el celular |

## Importar otro código postal

En *Prospección → Ajustes e importar*, sube un CSV con estas columnas:

```csv
nombre,tipo,tamano,telefono,calle,direccion,colonia,cp
Taquería Ejemplo,Taquería,Chico,951 000 0000,Av. Ejemplo,Av. Ejemplo 123,Centro,68000
```

## Limitaciones del prototipo

- **Los datos se guardan solo en el navegador** (`localStorage`). Un pedido hecho en el celular del cliente no llega al panel de otro dispositivo. Para eso falta una base de datos (por ejemplo Supabase o Firebase) y cuentas de usuario.
- Los avisos de WhatsApp abren el chat con el mensaje escrito; no se envían solos.
- Los precios son el último precio facturado (Valor unitario × 1.16) y deben confirmarse.
- La facturación en línea (CFDI) requiere contratar un PAC.

## Siguiente paso sugerido

1. Base de datos y login (Supabase): clientes, pedidos y prospectos compartidos entre dispositivos.
2. Notificación de pedido nuevo al celular del negocio.
3. Fotos de productos y precios por mayoreo.
4. Búsqueda automática de prospectos por código postal con la API de Google Places.

## Búsqueda de negocios por código postal

En Prospección → Ajustes e importar → "Buscar negocios por código postal". La búsqueda la hace `api/buscar.js` (función de Vercel) con Google Maps.

Configuración (una sola vez):
1. En https://console.cloud.google.com crea un proyecto, activa la facturación y habilita **Places API (New)** y **Geocoding API**.
2. En "Credenciales" crea una **API key** y restríngela a esas dos APIs.
3. En "Facturación → Presupuestos" pon un presupuesto con alerta (por ejemplo 10 USD) y en "Cuotas" limita Places API a ~1,000 solicitudes al mes, para no pagar nada.
4. En Vercel → Settings → Environment Variables agrega:
   - `GOOGLE_MAPS_API_KEY` = la llave
   - `CLAVE_BUSQUEDA` = una palabra secreta (evita que otros usen tu cuota)
5. Redeploy. En la app escribe la misma palabra en "Clave de búsqueda".

Costo: cada código postal usa ~30–45 solicitudes de Text Search (Enterprise). Google da 1,000 gratis al mes por ese tipo de solicitud, alrededor de 20–30 códigos postales al mes sin costo.
