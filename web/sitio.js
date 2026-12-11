// Visor sencillo de planos: modelo 3D, PDFs, fotos y video, todo definido en web/proyecto.json.
// Si el proyecto tiene "versiones" (una por carpeta), arriba aparece un selector y cada
// versión muestra solo lo de su propia carpeta.
const $ = (s) => document.querySelector(s);
const visor = $('#visor');
let fotos = [], fotoActual = 0;

function pestana(id) {
  document.querySelectorAll('[role=tab]').forEach((t) => {
    const activa = t.id === 'tab-' + id;
    t.setAttribute('aria-selected', String(activa));
    $('#' + t.getAttribute('aria-controls')).hidden = !activa;
  });
  if (id !== 'video') $('#video').pause();
}

function elegirModelo(m) {
  document.querySelectorAll('.etapa').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === m.id)));
  $('#cargando').hidden = false;
  $('#porcentaje').textContent = '0%';
  visor.src = m.archivo;
  visor.poster = m.portada;
  visor.cameraOrbit = '-35deg 60deg auto';
  $('#descargar').href = m.archivo;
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
  const datos = await (await fetch('web/proyecto.json', { cache: 'no-store' })).json();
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
document.querySelectorAll('[data-vista]').forEach((b) => (b.onclick = () => { visor.cameraOrbit = b.dataset.vista; visor.jumpCameraToGoal?.(); }));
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
visor.addEventListener('load', () => ($('#cargando').hidden = true));
visor.addEventListener('error', () => ($('#cargando').textContent = 'No se pudo cargar el modelo. Recarga la página.'));
$('#f-cerrar').onclick = () => $('#foto-grande').close();
$('#f-ant').onclick = () => abrirFoto(fotoActual - 1);
$('#f-sig').onclick = () => abrirFoto(fotoActual + 1);
$('#foto-grande').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') abrirFoto(fotoActual - 1);
  if (e.key === 'ArrowRight') abrirFoto(fotoActual + 1);
});
iniciar().catch(() => ($('#titulo').textContent = 'No se pudo cargar el proyecto'));
