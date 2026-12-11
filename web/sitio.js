// Visor sencillo de planos: modelo 3D, PDFs, fotos y video, todo definido en web/proyecto.json.
const $ = (s) => document.querySelector(s);
const visor = $('#visor');
let datos, fotoActual = 0;

function pestana(id) {
  document.querySelectorAll('[role=tab]').forEach((t) => {
    const activa = t.id === 'tab-' + id;
    t.setAttribute('aria-selected', String(activa));
    $('#' + t.getAttribute('aria-controls')).hidden = !activa;
  });
  if (id !== 'video') $('#video').pause();
  history.replaceState(null, '', '#' + id);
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
  const n = datos.fotos.length;
  fotoActual = (i + n) % n;
  const f = datos.fotos[fotoActual];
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
  a.querySelector('p').textContent = p.detalle;
  a.querySelectorAll('a').forEach((l) => (l.href = p.archivo));
  if (p.pendiente) {
    a.classList.add('pendiente');
    a.querySelector('.icono').textContent = '⏳';
    a.querySelector('.principal').textContent = 'Ver nota';
    a.querySelector('[download]').remove();
  }
  return a;
}

async function iniciar() {
  datos = await (await fetch('web/proyecto.json', { cache: 'no-store' })).json();
  document.title = datos.titulo + ' · Visor';
  $('#titulo').textContent = datos.titulo;
  $('#subtitulo').textContent = datos.subtitulo;
  $('#revision').textContent = datos.revision;
  $('#nota').textContent = datos.nota;
  $('#repo').href = datos.repositorio;

  for (const m of datos.modelos) {
    const b = document.createElement('button');
    b.className = 'etapa';
    b.dataset.id = m.id;
    b.innerHTML = '<img alt="" loading="lazy"><span></span>';
    b.querySelector('img').src = m.portada;
    b.querySelector('span').textContent = m.titulo;
    b.onclick = () => elegirModelo(m);
    $('#etapas').append(b);
  }
  datos.planos.forEach((p) => $('#lista-planos').append(tarjeta(p)));
  if (datos.aviso_modelo) {
    const n = document.createElement('p');
    n.className = 'aviso';
    n.textContent = datos.aviso_modelo;
    $('#etapas').after(n);
  }

  if (datos.fotos.length) {
    datos.fotos.forEach((f, i) => {
      const b = document.createElement('button');
      b.innerHTML = '<img loading="lazy"><span></span>';
      b.querySelector('img').src = f.archivo;
      b.querySelector('img').alt = f.titulo;
      b.querySelector('span').textContent = f.titulo;
      b.onclick = () => abrirFoto(i);
      $('#galeria').append(b);
    });
  } else {
    $('#galeria').innerHTML = '<p class="vacio">Las fotos de este proyecto son las portadas de cada modelo 3D.</p>';
    datos.modelos.forEach((m) => datos.fotos.push({ titulo: m.titulo, archivo: m.portada }));
    datos.fotos.forEach((f, i) => {
      const b = document.createElement('button');
      b.innerHTML = '<img loading="lazy"><span></span>';
      b.querySelector('img').src = f.archivo;
      b.querySelector('span').textContent = f.titulo;
      b.onclick = () => abrirFoto(i);
      $('#galeria').append(b);
    });
  }
  if (datos.video) {
    $('#tab-video').hidden = false;
    $('#video').src = datos.video;
  }

  elegirModelo(datos.modelos[0]);
  const inicial = location.hash.slice(1);
  if (['planos', 'fotos', 'video'].includes(inicial) && !$('#tab-' + inicial).hidden) pestana(inicial);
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
