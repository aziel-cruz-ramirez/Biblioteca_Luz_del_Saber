/* =========================================================
   BLOQUE 6: ROUTER Y ARRANQUE (funciones/app.js)
   ========================================================= */
const App = {
  getNavItems() {
    const I = UIKit.icons;
    if (S.role === 'bibliotecario' || S.role === 'administrador') {
      return [
        ['panel', 'Gestión CSV y Préstamos', I.desk],
        ['catalogo', 'Catálogo y Portadas', I.search],
        ['reportes', 'Reportes', I.chart || I.clock]
      ];
    }
    return [
      ['inicio', 'Inicio / Mis Préstamos', I.home],
      ['catalogo', 'Catálogo', I.search]
    ];
  },

  navigate(viewName, extraState = {}) {
    Object.assign(S, extraState);
    S.view = viewName;
    this.render();
    window.scrollTo(0, 0);
  },

  render() {
    const app = document.getElementById('app');
    if (S.view === 'login') {
      app.innerHTML = AuthModule.render();
      AuthModule.bind();
      return;
    }

    const items = this.getNavItems();
    const u = DataService.getCurrentUser();
    const nNew = DataService.getUnreadNotesCount();
    const inicial = (u?.name || 'U')[0];

    const viewMap = {
      inicio: () => InicioModule.render(),
      catalogo: () => CatalogoModule.renderCatalogo(),
      ficha: () => CatalogoModule.renderFicha(),
      panel: () => GestionModule.render(),
      admin: () => GestionModule.render(),
      reportes: () => ReportesModule.render()
    };

    const binderMap = {
      inicio: () => InicioModule.bind(),
      catalogo: () => CatalogoModule.bindCatalogo(),
      ficha: () => CatalogoModule.bindFicha(),
      panel: () => GestionModule.bind(),
      admin: () => GestionModule.bind(),
      reportes: () => ReportesModule.bind()
    };

    // En el menú superior, marcar 'panel' como activo tanto en 'panel' como en 'admin'
    const isNavActive = (itemView) =>
      S.view === itemView ||
      (S.view === 'ficha' && itemView === 'catalogo') ||
      (S.view === 'admin' && itemView === 'panel');

    app.innerHTML = `
      <header class="top">
        <div class="brand"><div class="logo">${UIKit.icons.book}</div><div>Biblioteca Luz del Saber<small>UNAD · Sistema Bibliográfico</small></div></div>
        <nav class="nav">${items.map(i => `<button data-go="${i[0]}" class="${isNavActive(i[0]) ? 'on' : ''}">${i[1]}</button>`).join('')}</nav>
        <div class="sp"></div>
        <button class="bell" id="bell">${UIKit.icons.bell}${nNew ? `<b>${nNew}</b>` : ''}</button>
        <div class="who">
          ${u.foto
            ? `<div class="av media-box has-photo"><img src="${u.foto}" alt="${DateUtils.esc(u.name)}"></div>`
            : `<div class="av">${DateUtils.esc(inicial)}</div>`}
          <span>${DateUtils.esc(u.name)}<br><small style="color:#9FB6CC">${DateUtils.esc(u.tipo)}</small></span>
        </div>
        <button class="out" id="logout">Salir</button>
      </header>
      <main id="main">${(viewMap[S.view] || viewMap.inicio)()}</main>
      <nav class="bnav">${items.map(i => `<button data-go="${i[0]}" class="${isNavActive(i[0]) ? 'on' : ''}">${i[2]}${i[1]}</button>`).join('')}</nav>`;

    if (binderMap[S.view]) binderMap[S.view]();

    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => this.navigate(b.dataset.go));
    document.getElementById('logout').onclick = () => this.navigate('login', { role: null });
    document.getElementById('bell').onclick = () => UIKit.toast('Tienes ' + nNew + ' recordatorio(s) activo(s).');
  },

  init() {
    CsvMediaService.loadState();
    const btnGuide = document.getElementById('openGuide');
    if (btnGuide) {
      btnGuide.onclick = () => {
        UIKit.toast('1. Entra como Admin/Bibliotecario -> 2. Gestiona CSV -> 3. Asigna préstamo -> 4. Sube fotos -> 5. Consulta Reportes.');
      };
    }
    this.render();
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());