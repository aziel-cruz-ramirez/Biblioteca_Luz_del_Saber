/* =========================================================
   BLOQUE 4: CAPA DE DATOS, CSV Y MULTIMEDIA (funciones/datos.js)
   ========================================================= */
const HOY = new Date();
HOY.setHours(12, 0, 0, 0);

const DateUtils = {
  addD: (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
  fmt: (d) => new Date(d).toLocaleDateString('es-DO', { day: 'numeric', month: 'short', year: 'numeric' }),
  dias: (d) => Math.round((new Date(d) - HOY) / 86400000),
  esc: (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
};

const COLORS = [
  ['#1F6FA3','#3FA7D6'], ['#0F1B2D','#2A4363'], ['#9A5B00','#F2B134'], ['#1E7F4F','#4CB782'],
  ['#5B3A8C','#8E6BC6'], ['#B3261E','#E06A5F'], ['#16263D','#1F6FA3'], ['#2E5E4E','#5FA08A']
];

const S = {
  role: null, view: 'login', bookId: null, cat: 'Todas', disp: false, q: '', selRole: 'estudiante',
  user: {
    estudiante: { name: 'Ana Pérez', mat: '2024-0101', tipo: 'Estudiante' },
    docente: { name: 'Prof. Luis Gómez', mat: 'D-0042', tipo: 'Docente' },
    bibliotecario: { name: 'Rosa Méndez', mat: 'B-0007', tipo: 'Bibliotecaria' },
    administrador: { name: 'Admin. Sistema', mat: 'A-0001', tipo: 'Administrador' }
  },
  params: { estudiante: { dias: 7, max: 3, renov: 1 }, docente: { dias: 15, max: 5, renov: 2 }, multa: 25, avisoDias: 2, retiroDias: 2 },
  books: [
    {id:1,t:'Análisis y diseño de sistemas',a:'Kendall y Kendall',y:2011,cat:'Informática',isbn:'978-607-32-0577-1',desc:'Métodos para levantar requisitos, modelar procesos y diseñar sistemas.',foto:null,ej:[{cod:'INF-001',ubic:'Sala A · Estante 3',estado:'Prestado'},{cod:'INF-002',ubic:'Sala A · Estante 3',estado:'Disponible'}]},
    {id:2,t:'Ingeniería del software: un enfoque práctico',a:'Roger S. Pressman',y:2010,cat:'Informática',isbn:'978-607-15-0314-5',desc:'Procesos, modelado, calidad y gestión de proyectos de software.',foto:null,ej:[{cod:'INF-010',ubic:'Sala A · Estante 4',estado:'Prestado'},{cod:'INF-011',ubic:'Sala A · Estante 4',estado:'Disponible'}]},
    {id:3,t:'Fundamentos de bases de datos',a:'Silberschatz, Korth y Sudarshan',y:2014,cat:'Informática',isbn:'978-844-81-5643-5',desc:'Modelo entidad-relación, SQL, normalización y transacciones.',foto:null,ej:[{cod:'INF-020',ubic:'Sala A · Estante 5',estado:'Disponible'}]},
    {id:4,t:'Cálculo de una variable',a:'James Stewart',y:2012,cat:'Matemáticas',isbn:'978-607-48-1786-0',desc:'Límites, derivadas, integrales y sus aplicaciones.',foto:null,ej:[{cod:'MAT-001',ubic:'Sala B · Estante 1',estado:'Disponible'},{cod:'MAT-002',ubic:'Sala B · Estante 1',estado:'Prestado'}]}
  ].map((b, i) => ({ ...b, c: COLORS[i % COLORS.length] })),
  loans: [
    {id:1,bookId:2,cod:'INF-010',user:'2024-0101',desde:DateUtils.addD(HOY,-5),vence:DateUtils.addD(HOY,2),renov:0},
    {id:2,bookId:4,cod:'MAT-002',user:'2024-0101',desde:DateUtils.addD(HOY,-3),vence:DateUtils.addD(HOY,4),renov:0}
  ],
  resv: [],
  users: [
    {mat:'2024-0101',name:'Ana Pérez',tipo:'Estudiante',estado:'Activo',multa:0,foto:null},
    {mat:'2024-0213',name:'José Martínez',tipo:'Estudiante',estado:'Con multa',multa:75,foto:null},
    {mat:'2023-0877',name:'María Rodríguez',tipo:'Estudiante',estado:'Activo',multa:0,foto:null},
    {mat:'D-0042',name:'Prof. Luis Gómez',tipo:'Docente',estado:'Activo',multa:0,foto:null}
  ],
  notes: [
    {id:1,t:'Tu préstamo vence pronto',d:'“Ingeniería del software” vence en 2 días.',nuevo:true}
  ]
};

const DataService = {
  getBookById: (id) => S.books.find(b => b.id === Number(id)),
  getAvailableCount: (book) => book.ej.filter(e => e.estado === 'Disponible').length,
  getCurrentUser: () => S.user[S.role],
  getUserRecord: (mat) => S.users.find(u => u.mat === mat),
  getMyLoans: () => S.loans.filter(l => l.user === DataService.getCurrentUser().mat),
  getUnreadNotesCount: () => S.notes.filter(n => n.nuevo).length,

  // Asignar préstamo interconectado (Usuario <-> Libro)
  createLoan(mat, bookId) {
    const user = this.getUserRecord(mat);
    const book = this.getBookById(bookId);
    if (!user || !book) return { ok: false, msg: 'Usuario o libro no encontrado.' };
    if (user.multa > 0) return { ok: false, msg: `El usuario ${user.name} tiene multa pendiente de RD$${user.multa}.` };
    
    const freeCopy = book.ej.find(e => e.estado === 'Disponible');
    if (!freeCopy) return { ok: false, msg: 'No hay ejemplares disponibles de este libro.' };

    freeCopy.estado = 'Prestado';
    const diasPlazo = user.tipo === 'Docente' ? S.params.docente.dias : S.params.estudiante.dias;
    
    S.loans.push({
      id: Date.now(),
      bookId: book.id,
      cod: freeCopy.cod,
      user: user.mat,
      desde: HOY,
      vence: DateUtils.addD(HOY, diasPlazo),
      renov: 0
    });

    CsvMediaService.saveState();
    return { ok: true, msg: `Préstamo registrado: ${book.t} (${freeCopy.cod}) asignado a ${user.name}.` };
  },

  // Devolver ejemplar
  returnLoan(loanId) {
    const idx = S.loans.findIndex(l => l.id === Number(loanId));
    if (idx === -1) return;
    const loan = S.loans[idx];
    const book = this.getBookById(loan.bookId);
    if (book) {
      const copy = book.ej.find(e => e.cod === loan.cod);
      if (copy) copy.estado = 'Disponible';
    }
    S.loans.splice(idx, 1);
    CsvMediaService.saveState();
  }
};

const CsvMediaService = {
  // 1. Importar CSV de usuarios o libros (sin foto por defecto)
  importCSV(file, targetType) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const lines = e.target.result.trim().split(/\r?\n/);
      if (lines.length < 2) return UIKit.toast('El archivo CSV está vacío.');
      const headers = lines[0].split(',').map(h => h.trim());

      const records = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const obj = {};
        headers.forEach((h, i) => obj[h] = values[i]);

        if (targetType === 'users') {
          return {
            mat: obj.mat || `USR-${index + 1}`,
            name: obj.name || 'Sin nombre',
            tipo: obj.tipo || 'Estudiante',
            estado: obj.estado || 'Activo',
            multa: Number(obj.multa || 0),
            foto: null // Inicia sin foto
          };
        } else {
          const count = Math.max(1, Number(obj.ejemplares || 1));
          const ejemplares = Array.from({ length: count }, (_, k) => ({
            cod: `${(obj.cat || 'LIB').slice(0, 3).toUpperCase()}-00${k + 1}`,
            ubic: 'Sala General · Estante 1',
            estado: 'Disponible'
          }));
          return {
            id: Number(obj.id || Date.now() + index),
            t: obj.t || 'Título sin especificar',
            a: obj.a || 'Autor desconocido',
            y: Number(obj.y || 2024),
            cat: obj.cat || 'General',
            isbn: obj.isbn || '000-000-000',
            desc: 'Registro importado desde archivo CSV.',
            c: COLORS[index % COLORS.length],
            ej: ejemplares,
            foto: null // Inicia sin portada
          };
        }
      });

      if (targetType === 'users') S.users = records;
      if (targetType === 'books') S.books = records;

      this.saveState();
      App.render();
      UIKit.toast(`Importados ${records.length} registros desde CSV (sin fotografías).`);
    };
    reader.readAsText(file, 'UTF-8');
  },

  // 2. Vincular fotografía individual (JPG/PNG) a usuario o libro
  attachPhoto(file, targetType, idOrMat) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64Img = e.target.result;
      if (targetType === 'users') {
        const u = S.users.find(x => x.mat === idOrMat);
        if (u) u.foto = base64Img;
      } else {
        const b = S.books.find(x => x.id === Number(idOrMat));
        if (b) b.foto = base64Img;
      }
      this.saveState();
      App.render();
      UIKit.toast('Fotografía vinculada correctamente.');
    };
    reader.readAsDataURL(file);
  },

  // 3. Exportar estado actual a CSV (con préstamos interconectados)
  exportCSV(targetType) {
    let csv = '';
    if (targetType === 'users') {
      csv = 'mat,name,tipo,estado,multa,tiene_foto,libros_prestados\n';
      csv += S.users.map(u => {
        const prestados = S.loans.filter(l => l.user === u.mat).map(l => l.cod).join('|') || 'Ninguno';
        return `${u.mat},"${u.name}",${u.tipo},${u.estado},${u.multa},${u.foto ? 'SI' : 'NO'},${prestados}`;
      }).join('\n');
    } else {
      csv = 'id,t,a,y,cat,isbn,disponibles,total_ejemplares,tiene_portada\n';
      csv += S.books.map(b => {
        const disp = DataService.getAvailableCount(b);
        return `${b.id},"${b.t}","${b.a}",${b.y},${b.cat},${b.isbn},${disp},${b.ej.length},${b.foto ? 'SI' : 'NO'}`;
      }).join('\n');
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${targetType}_biblioteca_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    UIKit.toast(`Archivo ${targetType}.csv exportado.`);
  },

  saveState() {
    try {
      localStorage.setItem('unad_biblio_state', JSON.stringify({ users: S.users, books: S.books, loans: S.loans }));
    } catch (e) { /* Ignorar si supera cuota de localStorage por fotos muy pesadas */ }
  },

  loadState() {
    try {
      const raw = localStorage.getItem('unad_biblio_state');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.users) S.users = saved.users;
      if (saved.books) S.books = saved.books;
      if (saved.loans) S.loans = saved.loans;
    } catch (e) {}
  }
};