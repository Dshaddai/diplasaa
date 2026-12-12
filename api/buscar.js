// Busca negocios de un código postal en Google Maps (Places API New).
// Variables de entorno en Vercel:
//   GOOGLE_MAPS_API_KEY  (obligatoria) llave con Places API (New) y Geocoding API habilitadas
//   CLAVE_BUSQUEDA       (recomendada) palabra secreta que se escribe en Prospección → Ajustes
// Costo aproximado: ~30–45 llamadas de Text Search por código postal (Google da 1,000 gratis al mes).

const GIROS = [
  'restaurantes', 'cafeterías', 'taquerías', 'fondas y cocinas económicas', 'panaderías y pastelerías',
  'pollerías y rosticerías', 'neverías y paleterías', 'juguerías y licuados', 'bares y cantinas',
  'pizzerías y hamburguesas', 'mariscos', 'tiendas de abarrotes', 'carnicerías', 'fruterías y verdulerías',
  'tortillerías', 'mercados'
];
const CADENAS = /starbucks|mcdonald|burger king|kfc|domino|little caesars|subway|italianni|vips|sanborns|oxxo|7-eleven|gong cha|cielito|el globo|bisquets|walmart|bodega aurrer|soriana|chedraui|pizza hut|carl's|wings army|toks|la torta|cafebrer/i;
const CAMPOS = ['places.id', 'places.displayName', 'places.formattedAddress', 'places.addressComponents', 'places.location',
  'places.googleMapsUri', 'places.primaryTypeDisplayName', 'places.businessStatus', 'places.nationalPhoneNumber',
  'places.websiteUri', 'places.regularOpeningHours.weekdayDescriptions', 'places.userRatingCount', 'nextPageToken'].join(',');

async function geocodificar(cp, key) {
  const u = `https://maps.googleapis.com/maps/api/geocode/json?components=postal_code:${cp}|country:MX&language=es&key=${key}`;
  const r = await (await fetch(u)).json();
  if (r.status !== 'OK' || !r.results.length) throw new Error('No encontré el código postal ' + cp + ' (' + r.status + ')');
  const g = r.results[0];
  return {viewport: g.geometry.viewport, lugar: g.formatted_address};
}

async function buscarGiro(giro, cp, vp, key) {
  const out = [];
  let token = null;
  for (let pag = 0; pag < 3; pag++) {
    const body = {textQuery: `${giro} en ${cp}`, languageCode: 'es', regionCode: 'MX', pageSize: 20,
      locationRestriction: {rectangle: {low: {latitude: vp.southwest.lat, longitude: vp.southwest.lng}, high: {latitude: vp.northeast.lat, longitude: vp.northeast.lng}}}};
    if (token) body.pageToken = token;
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST', headers: {'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': CAMPOS}, body: JSON.stringify(body)
    });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Error de Google Places');
    out.push(...(j.places || []));
    token = j.nextPageToken;
    if (!token) break;
  }
  return out;
}

const comp = (p, tipo) => ((p.addressComponents || []).find(c => (c.types || []).includes(tipo)) || {}).longText || '';
const abreviaHorario = h => (h || []).map(x => x.replace(/^(\w{2,3})\w*/, '$1')).join('; ');

function aProspecto(p, cp) {
  const nombre = (p.displayName && p.displayName.text) || '';
  const tipoG = (p.primaryTypeDisplayName && p.primaryTypeDisplayName.text) || 'Negocio';
  const cadena = CADENAS.test(nombre);
  const n = p.userRatingCount || 0;
  const tamano = cadena || n >= 1000 ? 'Grande' : n >= 200 ? 'Mediano' : 'Chico';
  const calle = comp(p, 'route');
  const num = comp(p, 'street_number');
  const horario = abreviaHorario(p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions);
  return {
    gid: p.id, nombre, tipo: tipoG + (cadena ? ' (cadena)' : ''), tamano,
    telefono: p.nationalPhoneNumber || '', calle, direccion: [calle, num].filter(Boolean).join(' ') || (p.formattedAddress || '').split(',')[0],
    colonia: comp(p, 'sublocality_level_1') || comp(p, 'sublocality') || comp(p, 'neighborhood'), cp,
    lat: p.location && p.location.latitude, lng: p.location && p.location.longitude, maps: p.googleMapsUri || '',
    redes: p.websiteUri || '',
    descripcion: `${tipoG}${cadena ? ' de cadena (compra centralizada, poco probable)' : ''}.${horario ? ' Horario: ' + horario + '.' : ''}`,
    cerrado: p.businessStatus === 'CLOSED_PERMANENTLY' ? 'sí' : ''
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return res.status(500).json({error: 'Falta configurar GOOGLE_MAPS_API_KEY en Vercel.'});
  if (process.env.CLAVE_BUSQUEDA && req.headers['x-clave'] !== process.env.CLAVE_BUSQUEDA) return res.status(401).json({error: 'Clave de búsqueda incorrecta. Revísala en Ajustes.'});
  const cp = String((req.query && req.query.cp) || '').trim();
  if (!/^\d{5}$/.test(cp)) return res.status(400).json({error: 'Escribe un código postal de 5 dígitos.'});
  try {
    const {viewport, lugar} = await geocodificar(cp, key);
    const listas = await Promise.all(GIROS.map(g => buscarGiro(g, cp, viewport, key).catch(() => [])));
    const vistos = new Map();
    for (const p of listas.flat()) if (!vistos.has(p.id)) vistos.set(p.id, p);
    // Solo los que de verdad están en ese código postal (o no traen CP)
    const todos = [...vistos.values()];
    const enCP = todos.filter(p => { const c = comp(p, 'postal_code'); return !c || c === cp; });
    const prospectos = enCP.map(p => aProspecto(p, cp)).filter(p => p.nombre);
    res.status(200).json({cp, lugar, encontrados: todos.length, prospectos});
  } catch (e) {
    res.status(500).json({error: e.message});
  }
};
