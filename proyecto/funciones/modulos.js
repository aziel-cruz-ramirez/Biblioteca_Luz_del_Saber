/* =========================================================
   BLOQUE 5: COMPONENTES VISUALES Y MÓDULOS (funciones/modulos.js)
   ========================================================= */
const UIKit = {
  icons: {
    book:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5v-2z"/><path d="M8 7h7"/></svg>',
    home:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    search:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    user:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    desk:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    bell:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
    cap:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/></svg>',
    teach:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="12" rx="1"/><path d="M7 20l3-4M17 20l-3-4M8 9h8"/></svg>',
    lib:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4v16M9 4v16M14 5l5 15M3 20h18"/></svg>',
    gear:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    clock:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  },
  toastTimer: null,
  toast(msg) {
    clearTimeout(this.toastTimer);
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.append(el);
    }
    el.textContent = msg;
    this.toastTimer = setTimeout(() => el.remove(), 3000);
  },
  cover(b, mini = false) {
    if (b.foto) {
      return `<div class="cover media-box has-photo"><img src="${b.foto}" alt="Portada de ${DateUtils.esc(b.t)}"></div>`;
    }
    return `
      <div class="cover media-box" style="background:linear-gradient(160deg,${b.c[0]},${b.c[1]})" ${mini ? 'aria-hidden="true"' : ''}>
        ${mini ? '' : `<b>${DateUtils.esc(b.t)}</b><span>${DateUtils.esc(b.a)}</span><span class="missing-photo-badge">Sin portada</span>`}
      </div>`;
  },
  userAvatar(u) {
    if (u.foto) {
      return `<div class="row" style="gap:8px"><div class="av media-box has-photo"><img src="${u.foto}" alt="${DateUtils.esc(u.name)}"></div><span class="chip ok">Con foto</span></div>`;
    }
    return `<div class="row" style="gap:8px"><div class="av">${DateUtils.esc((u.name || 'U')[0])}</div><span class="chip warn">Sin foto</span></div>`;
  },
  dispChip(b) {
    const n = DataService.getAvailableCount(b);
    return n ? `<span class="chip ok"><span class="dot"></span>${n} disponible${n > 1 ? 's' : ''}</span>` : `<span class="chip warn"><span class="dot"></span>Todos prestados</span>`;
  },
  bookCard(b) {
    return `<button class="book" data-book="${b.id}">${this.cover(b)}<h3>${DateUtils.esc(b.t)}</h3><p>${DateUtils.esc(b.a)} · ${b.y}</p>${this.dispChip(b)}</button>`;
  },
  bindBooks() {
    document.querySelectorAll('[data-book]').forEach(x => x.onclick = () => App.navigate('ficha', { bookId: +x.dataset.book }));
  }
};

// Módulo 1: Autenticación sincronizada con CSV
const AuthModule = {
  render() {
    const I = UIKit.icons;
    const roles = [
      ['estudiante', 'Estudiante', S.user.estudiante?.mat ? `${S.user.estudiante.mat} · ${S.user.estudiante.name}` : 'Cargando CSV...', I.cap],
      ['docente', 'Docente', S.user.docente?.mat ? `${S.user.docente.mat} · ${S.user.docente.name}` : 'Cargando CSV...', I.teach],
      ['bibliotecario', 'Bibliotecario/a', S.user.bibliotecario?.mat ? `${S.user.bibliotecario.mat} · ${S.user.bibliotecario.name}` : 'Cargando CSV...', I.lib],
      ['administrador', 'Administrador/a', S.user.administrador?.mat ? `${S.user.administrador.mat} · ${S.user.administrador.name}` : 'Cargando CSV...', I.gear]
    ];

    return `<div class="login">
      <div class="lside">
        <div class="brand"><div class="logo">${I.book}</div><div>Biblioteca Luz del Saber<small>Universidad Adventista Dominicana · UNAD</small></div></div>
        <h1>Sistema de Gestión Bibliográfica</h1>
        <p>Inicia sesión con cualquier matrícula cargada en tu base de datos CSV o usa un perfil de demostración rápida.</p>
        <div class="card" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.15);color:#E2ECF5;margin-top:8px">
          <b style="color:var(--gold);display:block;margin-bottom:4px">💡 Usuarios cargados desde CSV (${S.users.length}):</b>
          <small style="color:#BFD3E6">${S.users.slice(0, 4).map(u => `${u.mat} (${u.name})`).join(' · ')}${S.users.length > 4 ? '...' : ''}</small>
        </div>
      </div>

      <form class="lform" id="lform" autocomplete="off">
        <div>
          <p class="eyebrow">Control de Acceso</p>
          <h2 style="font-size:28px;margin-top:4px">Iniciar sesión</h2>
        </div>

        <div>
          <span style="font-size:12px;font-weight:700;color:var(--body);display:block;margin-bottom:8px">1. SELECCIÓN RÁPIDA DE PERFIL (CSV):</span>
          <div class="roles">
            ${roles.map(r => `
              <button type="button" class="role ${S.selRole === r[0] ? 'on' : ''}" data-role="${r[0]}">
                <span style="color:var(--skyd)">${r[3]}</span>
                <span><b>${r[1]}</b><small>${r[2]}</small></span>
              </button>`).join('')}
          </div>
        </div>

        <div class="grid g2" style="margin-top:4px">
          <label>Matrícula / ID Usuario
            <input type="text" id="loginMat" value="${DateUtils.esc(S.user[S.selRole]?.mat || '')}" placeholder="Ej. 2024-0101" required>
          </label>
          <label>Contraseña
            <input type="password" id="loginPass" value="1234" placeholder="••••" required>
          </label>
        </div>

        <button class="btn" type="submit" style="padding:14px;justify-content:center;font-size:16px">
          Ingresar al Sistema
        </button>
      </form>
    </div>`;
  },

  bind() {
    document.querySelectorAll('[data-role]').forEach(b => {
      b.onclick = () => {
        S.selRole = b.dataset.role;
        App.render();
      };
    });

    document.getElementById('lform').onsubmit = e => {
      e.preventDefault();
      const mat = document.getElementById('loginMat').value;
      const pass = document.getElementById('loginPass').value;

      const auth = DataService.authenticate(mat, pass);
      if (!auth.ok) {
        UIKit.toast(auth.msg);
        return;
      }

      const homeView = {
        estudiante: 'inicio',
        docente: 'inicio',
        bibliotecario: 'panel',
        administrador: 'admin'
      }[auth.role];

      App.navigate(homeView);
      UIKit.toast(`Bienvenido/a, ${auth.user.name} (${auth.user.tipo})`);
    };
  }
};

// Módulo 2: Inicio (Estudiante / Docente)
const InicioModule = {
  render() {
    const u = DataService.getCurrentUser();
    const record = DataService.getUserRecord(u.mat) || u;
    const multaActual = Number(record.multa || 0);
    const L = DataService.getMyLoans();

    return `
      <section class="hero">
        <div>
          <p class="eyebrow" style="color:var(--gold)">Inicio · ${DateUtils.esc(record.estado || 'Activo')}</p>
          <h1 style="font-size:30px;margin-top:6px">Hola, ${DateUtils.esc(u.name)}</h1>
          <p>Consulta tus libros asignados y el catálogo disponible.</p>
        </div>
        <form class="search" id="hs">
          <input type="search" id="hq" placeholder="Buscar por título o autor...">
          <button class="btn gold" type="submit">Buscar</button>
        </form>
      </section>
      <div class="grid g3 mt">
        <div class="card kpi"><span class="n">${L.length}</span><span class="l">Préstamos activos</span></div>
        <div class="card kpi"><span class="n">${S.books.length}</span><span class="l">Títulos en catálogo</span></div>
        <div class="card kpi" style="${multaActual > 0 ? 'border-color:#B3261E' : ''}">
          <span class="n" style="${multaActual > 0 ? 'color:#B3261E' : ''}">RD$${multaActual}</span>
          <span class="l">Multas pendientes</span>
        </div>
      </div>
      <div class="h mt2"><div><p class="eyebrow">Mis préstamos</p><h2 style="font-size:22px">Libros asignados a tu matrícula (${DateUtils.esc(u.mat)})</h2></div></div>
      <div class="grid g2">${L.map(l => {
        const b = DataService.getBookById(l.bookId);
        if (!b) return '';
        return `<div class="card row" style="flex-wrap:nowrap;gap:16px">
          <div style="width:72px;flex:none">${UIKit.cover(b, true)}</div>
          <div><h3>${DateUtils.esc(b.t)}</h3><p class="muted">Ejemplar: <b>${l.cod}</b> · Vence: ${DateUtils.fmt(l.vence)}</p>${!b.foto ? '<span class="chip warn mt">Libro sin portada asignada</span>' : '<span class="chip ok mt">Portada verificada</span>'}</div>
        </div>`;
      }).join('') || '<p class="muted">No tienes préstamos activos en este momento.</p>'}</div>`;
  },

  bind() {
    UIKit.bindBooks();
    const form = document.getElementById('hs');
    if (form) {
      form.onsubmit = e => {
        e.preventDefault();
        S.q = document.getElementById('hq').value.trim();
        App.navigate('catalogo');
      };
    }
  }
};

// Módulo 3: Catálogo y Ficha
const CatalogoModule = {
  renderCatalogo() {
    const filtered = S.books.filter(b => !S.q || b.t.toLowerCase().includes(S.q.toLowerCase()) || b.a.toLowerCase().includes(S.q.toLowerCase()));
    return `
      <div class="h">
        <div><p class="eyebrow">Exploración</p><h2>Catálogo bibliográfico (${filtered.length})</h2></div>
        <div class="row">
          <input type="search" id="catSearch" value="${DateUtils.esc(S.q)}" placeholder="Escribe y pulsa Enter..." style="width:240px">
          ${S.role === 'administrador' ? `<button class="btn sec" id="btnExportBooks">Exportar Libros CSV</button>` : ''}
        </div>
      </div>
      <div class="books">${filtered.map(b => UIKit.bookCard(b)).join('')}</div>`;
  },

  bindCatalogo() {
    UIKit.bindBooks();
    const searchInput = document.getElementById('catSearch');

    const aplicarFiltro = () => {
      const nuevoTexto = searchInput.value.trim();
      if (S.q !== nuevoTexto) {
        S.q = nuevoTexto;
        App.render();
      }
    };

    searchInput.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarFiltro(); } };
    searchInput.onblur = () => aplicarFiltro();
    searchInput.onsearch = () => aplicarFiltro();

    const btnExport = document.getElementById('btnExportBooks');
    if (btnExport) {
      btnExport.onclick = () => CsvMediaService.exportCSV('books');
    }
  },

  renderFicha() {
    const b = DataService.getBookById(S.bookId) || S.books[0];
    return `
      <div class="card grid g2">
        <div style="max-width:240px">${UIKit.cover(b)}</div>
        <div>
          <span class="chip info">${DateUtils.esc(b.cat)}</span>
          <h2 class="mt">${DateUtils.esc(b.t)}</h2>
          <p class="muted">${DateUtils.esc(b.a)} · Año ${b.y} · ISBN: ${b.isbn}</p>
          <p class="mt">${DateUtils.esc(b.desc)}</p>
          <div class="mt">
            <label class="btn gold sm" style="cursor:pointer;display:inline-flex">
              📷 ${b.foto ? 'Cambiar foto de portada' : 'Vincular foto de portada'}
              <input type="file" id="uploadBookPhoto" accept="image/*" hidden>
            </label>
          </div>
          <h3 class="mt2">Ejemplares físicos</h3>
          <table><thead><tr><th>Código</th><th>Ubicación</th><th>Estado</th></tr></thead>
          <tbody>${b.ej.map(e => `<tr><td><b>${e.cod}</b></td><td>${e.ubic}</td><td><span class="chip ${e.estado==='Disponible'?'ok':'warn'}">${e.estado}</span></td></tr>`).join('')}</tbody></table>
          <button class="btn sec mt" data-go="catalogo">← Volver al catálogo</button>
        </div>
      </div>`;
  },

  bindFicha() {
    const b = DataService.getBookById(S.bookId) || S.books[0];
    const up = document.getElementById('uploadBookPhoto');
    if (up) {
      up.onchange = e => {
        if (e.target.files[0]) CsvMediaService.attachPhoto(e.target.files[0], 'books', b.id);
      };
    }
  }
};

// Módulo 4: Gestión CSV, Asignación de Préstamos y Fotos (Panel / Admin)
const GestionModule = {
  render() {
    const isAdmin = S.role === 'administrador';
    return `
      <div class="h">
        <div><p class="eyebrow">Control Operativo</p><h2>Gestión de Bases de Datos CSV, Préstamos y Fotos</h2></div>
      </div>

      <!-- SECCIÓN 1: IMPORTAR Y EXPORTAR CSV (Exportación exclusiva de Administrador) -->
      <div class="grid g2">
        <div class="card">
          <h3>1. Base de Datos de Usuarios (CSV)</h3>
          <p class="muted">Sube <code>main/usuarios.csv</code>${isAdmin ? ' o exporta el estado actual.' : '.'}</p>
          <div class="row mt">
            <label class="btn sm" style="cursor:pointer">📂 Subir usuarios.csv<input type="file" id="csvUsersIn" accept=".csv" hidden></label>
            ${isAdmin ? `<button class="btn sec sm" id="csvUsersOut">⬇ Exportar usuarios.csv</button>` : ''}
          </div>
        </div>
        <div class="card">
          <h3>2. Base de Datos de Libros (CSV)</h3>
          <p class="muted">Sube <code>main/libros.csv</code>${isAdmin ? ' o exporta el inventario.' : '.'}</p>
          <div class="row mt">
            <label class="btn sm" style="cursor:pointer">📂 Subir libros.csv<input type="file" id="csvBooksIn" accept=".csv" hidden></label>
            ${isAdmin ? `<button class="btn sec sm" id="csvBooksOut">⬇ Exportar libros.csv</button>` : ''}
          </div>
        </div>
      </div>

      <!-- SECCIÓN 2: ASIGNACIÓN INTERCONECTADA DE PRÉSTAMOS -->
      <div class="card mt2">
        <h3>3. Asignar Préstamo (Interconexión Usuario ↔ Libro)</h3>
        <form id="loanForm" class="grid g3 mt" style="align-items:end">
          <label>Seleccionar Usuario
            <select id="loanUser">${S.users.map(u => `<option value="${u.mat}">${u.mat} - ${DateUtils.esc(u.name)} ${Number(u.multa) > 0 ? `(Multa: RD$${u.multa})` : ''}</option>`).join('')}</select>
          </label>
          <label>Seleccionar Libro Disponible
            <select id="loanBook">${S.books.map(b => `<option value="${b.id}">${DateUtils.esc(b.t)} (${DataService.getAvailableCount(b)} disp.)</option>`).join('')}</select>
          </label>
          <button type="submit" class="btn gold">Asignar Préstamo</button>
        </form>

        <h4 class="mt2">Préstamos Activos en Circulación (${S.loans.length})</h4>
        <div class="tw mt">
          <table><thead><tr><th>Usuario</th><th>Libro</th><th>Ejemplar</th><th>Vence</th><th>Acción</th></tr></thead>
          <tbody>${S.loans.map(l => {
            const u = DataService.getUserRecord(l.user) || { name: l.user };
            const b = DataService.getBookById(l.bookId) || { t: 'Libro' };
            return `<tr><td><b>${DateUtils.esc(u.name)}</b> (${l.user})</td><td>${DateUtils.esc(b.t)}</td><td>${l.cod}</td><td>${DateUtils.fmt(l.vence)}</td><td><button class="btn sec sm" data-return="${l.id}">Devolver</button></td></tr>`;
          }).join('') || '<tr><td colspan="5" class="muted">No hay préstamos registrados.</td></tr>'}</tbody></table>
        </div>
      </div>

      <!-- SECCIÓN 3: VINCULACIÓN DE FOTOS Y MULTAS DE USUARIOS -->
      <div class="card mt2">
        <h3>4. Padrón de Usuarios, Multas y Control Visual</h3>
        <div class="tw mt">
          <table><thead><tr><th>Estado Foto</th><th>Matrícula</th><th>Nombre</th><th>Rol</th><th>Estado / Multa</th><th>Vincular Imagen</th></tr></thead>
          <tbody>${S.users.map(u => `
            <tr>
              <td>${UIKit.userAvatar(u)}</td>
              <td><b>${DateUtils.esc(u.mat)}</b></td>
              <td>${DateUtils.esc(u.name)}</td>
              <td>${DateUtils.esc(u.tipo)}</td>
              <td><span class="chip ${Number(u.multa) > 0 ? 'warn' : 'ok'}">${DateUtils.esc(u.estado)} ${Number(u.multa) > 0 ? `(RD$${u.multa})` : ''}</span></td>
              <td>
                <label class="btn sec sm" style="cursor:pointer;display:inline-flex">
                  📷 ${u.foto ? 'Cambiar foto' : 'Subir foto'}
                  <input type="file" accept="image/*" data-user-photo="${u.mat}" hidden>
                </label>
              </td>
            </tr>`).join('')}
          </tbody></table>
        </div>
      </div>`;
  },

  bind() {
    document.getElementById('csvUsersIn').onchange = e => e.target.files[0] && CsvMediaService.importCSV(e.target.files[0], 'users');
    document.getElementById('csvBooksIn').onchange = e => e.target.files[0] && CsvMediaService.importCSV(e.target.files[0], 'books');

    const btnUsersOut = document.getElementById('csvUsersOut');
    if (btnUsersOut) btnUsersOut.onclick = () => CsvMediaService.exportCSV('users');

    const btnBooksOut = document.getElementById('csvBooksOut');
    if (btnBooksOut) btnBooksOut.onclick = () => CsvMediaService.exportCSV('books');

    document.getElementById('loanForm').onsubmit = e => {
      e.preventDefault();
      const mat = document.getElementById('loanUser').value;
      const bookId = document.getElementById('loanBook').value;
      const res = DataService.createLoan(mat, bookId);
      UIKit.toast(res.msg);
      if (res.ok) App.render();
    };

    document.querySelectorAll('[data-return]').forEach(btn => {
      btn.onclick = () => {
        DataService.returnLoan(btn.dataset.return);
        App.render();
        UIKit.toast('Libro devuelto al inventario.');
      };
    });

    document.querySelectorAll('[data-user-photo]').forEach(inp => {
      inp.onchange = e => {
        if (e.target.files[0]) CsvMediaService.attachPhoto(e.target.files[0], 'users', inp.dataset.userPhoto);
      };
    });
  }
};

// Módulo 5: Reportes y Analítica (Alimentado desde main/metricas.csv)
const ReportesModule = {
  render() {
    const totalUsuarios = S.users.length;
    const usuariosActivos = S.users.filter(u => u.estado === 'Activo').length;
    const totalMultas = S.users.reduce((acc, u) => acc + Number(u.multa || 0), 0);
    const prestamosActivos = S.loans.length;

    const meses = S.metrics?.meses || [];
    const atraso = S.metrics?.kpis?.devueltos_atraso ?? '—';
    const reservas = S.metrics?.kpis?.reservas_atendidas ?? '0';
    const topLibros = S.metrics?.topLibros || [];

    const hasCsvData = meses.length > 0 || topLibros.length > 0;
    const mx = meses.length ? Math.max(...meses.map(m => m[1]), 1) : 1;
    const maxTop = topLibros.length ? Math.max(...topLibros.map(t => t.solicitudes), 1) : 1;

    const W = 560, H = 240;
    const bw = meses.length ? Math.min(56, Math.floor((W - 40) / meses.length) - 12) : 56;
    const gap = meses.length ? (W - meses.length * bw) / (meses.length + 1) : 20;

    const bars = meses.map((m, i) => {
      const h = Math.round((m[1] / mx) * 180);
      const x = gap + i * (bw + gap);
      const isPeak = m[1] === mx;
      return `<rect x="${x}" y="${210 - h}" width="${bw}" height="${h}" rx="8" fill="${isPeak ? '#F2B134' : '#1F6FA3'}"/>`;
    }).join('');

    return `
      <div class="h">
        <div>
          <p class="eyebrow">Reportes · main/metricas.csv</p>
          <h1 style="font-size:30px">Uso de la biblioteca</h1>
          <p>Datos extraídos directamente de los archivos CSV del sistema.</p>
        </div>
        ${S.role === 'administrador'
          ? `<div class="row">
              <label class="btn sec" style="cursor:pointer">Cargar metricas.csv<input type="file" id="impMetrics" accept=".csv" hidden></label>
              <button class="btn" id="btnExportReport">Exportar metricas.csv</button>
            </div>`
          : ''}
      </div>

      ${!hasCsvData ? `
        <div class="card" style="border-left:4px solid var(--gold);margin-bottom:16px">
          <b>No se han cargado registros desde <code>main/metricas.csv</code>.</b>
          <p class="muted" style="margin-top:4px;font-size:14px">Verifica que el archivo exista en la carpeta <code>main/</code> o cárgalo manualmente como Administrador.</p>
        </div>` : ''}

      <div class="grid g4">
        <div class="card kpi"><span class="n">${prestamosActivos}</span><span class="l">Préstamos activos hoy</span></div>
        <div class="card kpi"><span class="n">${DateUtils.esc(String(atraso))}</span><span class="l">Devueltos con atraso</span></div>
        <div class="card kpi"><span class="n">${usuariosActivos} / ${totalUsuarios}</span><span class="l">Usuarios activos</span></div>
        <div class="card kpi"><span class="n">RD$${totalMultas}</span><span class="l">Multas (${DateUtils.esc(String(reservas))} resv.)</span></div>
      </div>

      <div class="grid g2 mt" style="align-items:start">
        <div class="card">
          <h2 style="font-size:20px">Préstamos por mes</h2>
          ${meses.length ? `
            <p class="muted" style="margin:4px 0 0;font-size:14px">Fuente: <code>main/metricas.csv</code> (barra dorada = mes pico).</p>
            <div style="position:relative;margin-top:14px">
              <svg viewBox="0 0 ${W} ${H}" width="100%" role="img">
                <line x1="0" y1="210" x2="${W}" y2="210" stroke="#DDE5EE"/>
                ${bars}
              </svg>
              <div style="display:grid;grid-template-columns:repeat(${meses.length},1fr);text-align:center;font-size:13px;color:var(--body)">
                ${meses.map(m => `<span><b style="color:var(--ink)">${m[1]}</b><br>${DateUtils.esc(m[0])}</span>`).join('')}
              </div>
            </div>` : `<p class="muted" style="margin-top:12px">Sin filas de tipo <code>mes</code> en <code>metricas.csv</code>.</p>`}
        </div>

        <div class="card">
          <h2 style="font-size:20px">Libros más solicitados</h2>
          ${topLibros.length ? `
            <div style="display:flex;flex-direction:column;gap:14px;margin-top:16px">
              ${topLibros.map(t => `
                <div>
                  <div class="row" style="justify-content:space-between;font-size:14px">
                    <span>${DateUtils.esc(t.titulo)}</span>
                    <b>${t.solicitudes}</b>
                  </div>
                  <div class="bar mt" style="margin-top:6px">
                    <i style="width:${Math.round((t.solicitudes / maxTop) * 100)}%"></i>
                  </div>
                </div>`).join('')}
            </div>` : `<p class="muted" style="margin-top:12px">Sin filas de tipo <code>top_libro</code> en <code>metricas.csv</code>.</p>`}
        </div>
      </div>`;
  },

  bind() {
    const impInput = document.getElementById('impMetrics');
    if (impInput) {
      impInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          S.metrics = CsvMediaService.parseMetricsCSV(ev.target.result);
          CsvMediaService.saveState();
          App.render();
          UIKit.toast('Datos cargados desde metricas.csv.');
        };
        reader.readAsText(file, 'UTF-8');
      };
    }

    const btnExp = document.getElementById('btnExportReport');
    if (btnExp) {
      btnExp.onclick = () => {
        if (S.role !== 'administrador') return UIKit.toast('Solo el Administrador puede exportar CSV.');
        let csv = 'tipo,clave,valor,extra\n';
        csv += (S.metrics.meses || []).map(m => `mes,${m[0]},${m[1]},${m[2] || ''}`).join('\n');
        if (S.metrics.meses?.length) csv += '\n';
        Object.entries(S.metrics.kpis || {}).forEach(([k, v]) => { csv += `kpi,${k},${v},\n`; });
        csv += (S.metrics.topLibros || []).map(t => `top_libro,"${t.titulo}",${t.solicitudes},${t.bookId || ''}`).join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'metricas.csv';
        link.click();
        UIKit.toast('Archivo metricas.csv descargado.');
      };
    }
  }
};