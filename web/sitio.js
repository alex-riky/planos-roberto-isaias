// Visor sencillo de planos: modelo 3D, PDFs, fotos y video, todo definido en web/proyecto.json.
// Si el proyecto tiene "versiones" (una por carpeta), arriba aparece un selector y cada
// versión muestra solo lo de su propia carpeta.
const $ = (s) => document.querySelector(s);
const visor = $('#visor');
let fotos = [], fotoActual = 0;
const plantaBaja = [
  ['Entrada principal', 5.20, 8.50, 1.58, 0, 90],
  ['Sala y comedor', 6.65, 6.85, 1.58, 32, 86],
  ['Cocina', 7.20, 3.15, 1.58, -25, 88],
  ['Pie de las gradas', 5.75, 3.48, 1.63, 0, 79],
];
const segundaPlanta = [
  ['Llegada al segundo nivel', 4.25, 3.45, 4.38, 165, 87],
  ['Pasillo y doble altura', 5.43, 5.45, 4.38, -87, 103],
  ['Pasillo hacia el balcón', 5.30, 7.25, 4.38, 177, 90],
  ['Inicio de las gradas a servicio', 5.75, 2.76, 4.38, 0, 79],
];
const servicio = [
  ['Subida al tercer nivel', 5.75, 1.55, 4.86, 0, 79],
  ['Llegada de las gradas', 4.26, 3.22, 7.03, -55, 94],
  ['Reserva de agua y acceso a mantenimiento', 4.90, 3.55, 7.02, -41, 112],
];
const rutas = {
  'planta-baja': plantaBaja,
  'segundo-nivel': segundaPlanta,
  'dos-plantas': [...plantaBaja, ...segundaPlanta],
  'nivel-servicio': servicio,
  'tercer-nivel': [...plantaBaja, ...segundaPlanta, ...servicio],
  completo: [...plantaBaja, ...segundaPlanta, ...servicio],
};
const punto = $('#punto-interior');
let ruta = [];
let interior = false;

function irAParada(indice) {
  if (!interior || !ruta[indice]) return;
  const [, x, y, z, theta, phi] = ruta[indice];
  const radio = .32;
  const t = theta * Math.PI / 180;
  const p = phi * Math.PI / 180;
  const objetivo = [
    x - radio * Math.sin(p) * Math.sin(t),
    z - radio * Math.cos(p),
    y - 10 - radio * Math.sin(p) * Math.cos(t),
  ];
  punto.selectedIndex = indice;
  $('#paso-anterior').disabled = indice === 0;
  $('#paso-siguiente').disabled = indice === ruta.length - 1;
  visor.cameraTarget = objetivo.map(coordenada => `${coordenada.toFixed(4)}m`).join(' ');
  visor.cameraOrbit = `${theta}deg ${phi}deg ${radio}m`;
  visor.jumpCameraToGoal?.();
}

function cambiarModo(activo) {
  interior = activo;
  $('#modo-interior').setAttribute('aria-pressed', String(activo));
  $('#modo-interior').textContent = activo ? 'Volver a vista general' : 'Recorrer por dentro';
  $('#pasos-interior').hidden = !activo;
  $('#guia-interior').hidden = !activo;
  visor.autoRotate = false;
  $('#b-girar').setAttribute('aria-pressed', 'false');
  $('#b-girar').hidden = activo;
  visor.toggleAttribute('disable-pan', activo);
  visor.toggleAttribute('disable-zoom', activo);
  if (activo) {
    visor.setAttribute('min-camera-orbit', 'auto 10deg 0.32m');
    visor.setAttribute('max-camera-orbit', 'auto 170deg 0.32m');
    visor.setAttribute('max-field-of-view', '75deg');
    visor.fieldOfView = '70deg';
    irAParada(0);
  } else {
    visor.removeAttribute('min-camera-orbit');
    visor.removeAttribute('max-camera-orbit');
    visor.removeAttribute('max-field-of-view');
    visor.cameraTarget = 'auto auto auto';
    visor.cameraOrbit = '-35deg 60deg auto';
    visor.fieldOfView = 'auto';
  }
}

$('#modo-interior').onclick = () => cambiarModo(!interior);
$('#paso-anterior').onclick = () => irAParada(punto.selectedIndex - 1);
$('#paso-siguiente').onclick = () => irAParada(punto.selectedIndex + 1);
punto.onchange = () => irAParada(punto.selectedIndex);

function pestana(id) {
  document.querySelectorAll('[role=tab]').forEach((t) => {
    const activa = t.id === 'tab-' + id;
    t.setAttribute('aria-selected', String(activa));
    $('#' + t.getAttribute('aria-controls')).hidden = !activa;
  });
  if (id !== 'video') $('#video').pause();
}

function elegirModelo(m) {
  cambiarModo(false);
  ruta = rutas[m.id] || [];
  punto.replaceChildren(...ruta.map(([titulo], indice) => new Option(titulo, indice)));
  $('#recorrido').hidden = !ruta.length;
  document.querySelectorAll('.etapa').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === m.id)));
  $('#cargando').hidden = false;
  $('#porcentaje').textContent = '0%';
  visor.src = m.archivo;
  visor.poster = m.portada;
  visor.cameraOrbit = '-35deg 60deg auto';
  $('#descargar').href = m.archivo;
  $('#nota-modelo').textContent = m.nota || '';
  $('#nota-modelo').hidden = !m.nota;
}

function abrirFoto(i) {
  const n = fotos.length;
  fotoActual = (i + n) % n;
  const f = fotos[fotoActual];
  $('#f-img').src = f.archivo;
  $('#f-img').alt = f.titulo;
  $('#f-txt').textContent = `${f.titulo} · ${fotoActual + 1} de ${n}`;
  if (!$('#foto-grande').open) $('#foto-grande').showModal();
}

function tarjeta(p) {
  if (p.grupo) {
    const h = document.createElement('h2');
    h.className = 'grupo';
    h.textContent = p.grupo;
    return h;
  }
  const a = document.createElement('article');
  a.className = 'tarjeta';
  a.innerHTML = '<span class="icono" aria-hidden="true">📄</span><div><h3></h3><p></p></div><div class="acciones"><a class="principal" target="_blank" rel="noopener">Abrir</a><a download>Descargar</a></div>';
  a.querySelector('h3').textContent = p.titulo;
  a.querySelector('p').textContent = p.detalle || '';
  a.querySelectorAll('a').forEach((l) => (l.href = p.archivo));
  if (p.pendiente) {
    a.classList.add('pendiente');
    a.querySelector('.icono').textContent = '⏳';
    a.querySelector('.principal').textContent = 'Ver nota';
    a.querySelector('[download]').remove();
  }
  return a;
}

function vacio(texto, nota) {
  const d = document.createElement('div');
  d.className = 'vacio-caja';
  d.innerHTML = '<span aria-hidden="true">⏳</span><p></p>';
  d.querySelector('p').textContent = texto;
  if (nota) {
    const a = document.createElement('a');
    a.href = nota;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Ver la nota de esta carpeta';
    d.append(a);
  }
  return d;
}

function mostrarVersion(v) {
  document.querySelectorAll('.version').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === v.id)));
  $('#subtitulo').textContent = v.subtitulo;
  $('#revision').textContent = v.revision || '';
  $('#revision').hidden = !v.revision;

  // Modelo 3D
  $('#etapas').replaceChildren();
  $('#sin-modelo').replaceChildren();
  const hayModelos = v.modelos.length > 0;
  document.querySelector('.visor').hidden = !hayModelos;
  $('.ayuda').hidden = !hayModelos;
  if (!hayModelos) $('#nota-modelo').hidden = true;
  for (const m of v.modelos) {
    const b = document.createElement('button');
    b.className = 'etapa';
    b.dataset.id = m.id;
    b.innerHTML = '<img alt="" loading="lazy"><span></span>';
    b.querySelector('img').src = m.portada;
    b.querySelector('span').textContent = m.titulo;
    b.onclick = () => elegirModelo(m);
    $('#etapas').append(b);
  }
  if (hayModelos) elegirModelo(v.modelos[0]);
  else $('#sin-modelo').append(vacio(v.pendiente || 'Esta versión todavía no tiene modelo 3D.', v.nota_pendiente));

  // Planos
  $('#lista-planos').replaceChildren(...v.planos.map(tarjeta));

  // Fotos (si no hay, se usan las portadas de los modelos)
  fotos = v.fotos.length ? v.fotos : v.modelos.map((m) => ({ titulo: m.titulo, archivo: m.portada }));
  $('#galeria').replaceChildren();
  if (!fotos.length) $('#galeria').append(vacio(v.pendiente || 'Esta versión todavía no tiene fotos.', v.nota_pendiente));
  fotos.forEach((f, i) => {
    const b = document.createElement('button');
    b.innerHTML = '<img loading="lazy"><span></span>';
    b.querySelector('img').src = f.archivo;
    b.querySelector('img').alt = f.titulo;
    b.querySelector('span').textContent = f.titulo;
    b.onclick = () => abrirFoto(i);
    $('#galeria').append(b);
  });

  // Video
  $('#tab-video').hidden = !v.video;
  if (v.video) $('#video').src = v.video;
  else {
    $('#video').removeAttribute('src');
    if ($('#tab-video').getAttribute('aria-selected') === 'true') pestana('modelo');
  }
  if (v.id !== 'principal') history.replaceState(null, '', '#' + v.id);
}

async function iniciar() {
  const datos = await (await fetch('web/proyecto.json?v=3', { cache: 'no-store' })).json();
  document.title = datos.titulo + ' · Visor';
  $('#titulo').textContent = datos.titulo;
  $('#nota').textContent = datos.nota;
  $('#repo').href = datos.repositorio;
  const versiones = datos.versiones || [datos];
  if (versiones.length > 1) {
    $('#versiones').hidden = false;
    for (const v of versiones) {
      const b = document.createElement('button');
      b.className = 'version';
      b.dataset.id = v.id;
      b.innerHTML = '<b></b><small></small>';
      b.querySelector('b').textContent = v.titulo;
      b.querySelector('small').textContent = v.etiqueta || '';
      b.onclick = () => mostrarVersion(v);
      $('#versiones').append(b);
    }
  }
  mostrarVersion(versiones.find((v) => '#' + v.id === location.hash) || versiones[0]);
}

document.querySelectorAll('[role=tab]').forEach((t) => (t.onclick = () => pestana(t.id.slice(4))));
document.querySelectorAll('[data-vista]').forEach((b) => (b.onclick = () => { if (interior) cambiarModo(false); visor.cameraOrbit = b.dataset.vista; visor.jumpCameraToGoal?.(); }));
$('#b-girar').onclick = (e) => {
  visor.autoRotate = !visor.autoRotate;
  e.currentTarget.setAttribute('aria-pressed', String(visor.autoRotate));
};
$('#b-completa').onclick = () => {
  const caja = document.querySelector('.visor');
  document.fullscreenElement ? document.exitFullscreen() : caja.requestFullscreen?.();
};
visor.addEventListener('progress', (e) => {
  const p = Math.round((e.detail.totalProgress || 0) * 100);
  $('#porcentaje').textContent = p + '%';
  if (p >= 100) $('#cargando').hidden = true;
});
visor.addEventListener('load', () => {
  $('#cargando').hidden = true;
  if (interior) irAParada(punto.selectedIndex);
});
visor.addEventListener('error', () => ($('#cargando').textContent = 'No se pudo cargar el modelo. Recarga la página.'));
$('#f-cerrar').onclick = () => $('#foto-grande').close();
$('#f-ant').onclick = () => abrirFoto(fotoActual - 1);
$('#f-sig').onclick = () => abrirFoto(fotoActual + 1);
$('#foto-grande').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') abrirFoto(fotoActual - 1);
  if (e.key === 'ArrowRight') abrirFoto(fotoActual + 1);
});
iniciar().catch(() => ($('#titulo').textContent = 'No se pudo cargar el proyecto'));
