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
//carga de usuarios y libros desde CSV, con respaldo en IndexedDB para uso offline
const S = {
  role: null, view: 'login', bookId: null, cat: 'Todas', disp: false, q: '', selRole: 'estudiante',
  user: {
    estudiante: null,
    docente: null,
    bibliotecario: null,
    administrador: null
  },
  params: { estudiante: { dias: 7, max: 3, renov: 1 }, docente: { dias: 15, max: 5, renov: 2 }, multa: 25, avisoDias: 2, retiroDias: 2 },
  // Datos de respaldo por si se abre con file:/// sin servidor local
  books: [
    {id:1,t:'Análisis y diseño de sistemas',a:'Kendall y Kendall',y:2011,cat:'Informática',isbn:'978-607-32-0577-1',desc:'Métodos para levantar requisitos, modelar procesos y diseñar sistemas.',foto:null,ej:[{cod:'INF-001',ubic:'Sala A · Estante 3',estado:'Disponible'}]}
  ].map((b, i) => ({ ...b, c: COLORS[i % COLORS.length] })),
  loans: [],
  resv: [],
  users: [
    {mat:'2024-0101',name:'Ana Pérez',tipo:'Estudiante',estado:'Activo',multa:0,pass:'1234',foto:null},
    {mat:'D-0042',name:'Prof. Luis Gómez',tipo:'Docente',estado:'Activo',multa:0,pass:'1234',foto:null}
  ],
  notes: [
    {id:1,t:'Sistema conectado a CSV',d:'Bases de datos vinculadas a main/usuarios.csv y main/libros.csv.',nuevo:true}
  ]
};
// Bloque de métricas y estadísticas
const DataService = {
  getBookById: (id) => S.books.find(b => b.id === Number(id)),
  getAvailableCount: (book) => (book?.ej || []).filter(e => e.estado === 'Disponible').length,
  getCurrentUser: () => S.user[S.role] || { name: 'Invitado', mat: '', tipo: 'Invitado', estado: 'Activo', multa: 0, foto: null },
  getUserRecord: (mat) => S.users.find(u => (u.mat || '').toLowerCase() === String(mat || '').toLowerCase()),
  getMyLoans: () => {
    const current = DataService.getCurrentUser();
    return current?.mat ? S.loans.filter(l => l.user === current.mat) : [];
  },
  getUnreadNotesCount: () => S.notes.filter(n => n.nuevo).length,
  
  // Validar inicio de sesión contra S.users (cargados desde main/usuarios.csv o IndexedDB)
  authenticate(mat, pass) {
    const cleanMat = String(mat).trim();
    const cleanPass = String(pass).trim();

    const foundUser = S.users.find(u => (u.mat || '').toLowerCase() === cleanMat.toLowerCase());
    if (foundUser) {
      const validPass = foundUser.pass || '1234';
      if (cleanPass !== validPass) {
        return { ok: false, msg: 'Contraseña incorrecta. (Usa 1234 por defecto).' };
      }
      if (foundUser.estado === 'Inactivo') {
        return { ok: false, msg: 'Este usuario está Inactivo en usuarios.csv.' };
      }
      const roleKey = foundUser.tipo.toLowerCase().includes('docente') ? 'docente'
                    : foundUser.tipo.toLowerCase().includes('biblio') ? 'bibliotecario'
                    : foundUser.tipo.toLowerCase().includes('admin') ? 'administrador'
                    : 'estudiante';

      S.user[roleKey] = {
        name: foundUser.name,
        mat: foundUser.mat,
        tipo: foundUser.tipo,
        estado: foundUser.estado || 'Activo',
        multa: Number(foundUser.multa || 0),
        foto: foundUser.foto || null
      };
      S.role = roleKey;
      return { ok: true, role: roleKey, user: S.user[roleKey] };
    }

    // Cuentas staff si no están incluidas en usuarios.csv
    const staffEntry = Object.entries(S.user).find(([_, u]) => (u?.mat || '').toLowerCase() === cleanMat.toLowerCase());
    if (staffEntry && (cleanPass === '1234' || cleanPass === 'admin')) {
      S.role = staffEntry[0];
      return { ok: true, role: staffEntry[0], user: staffEntry[1] };
    }

    return { ok: false, msg: 'Matrícula o ID no encontrado en usuarios.csv.' };
  },
metrics: {
    meses: [],
    kpis: {},
    topLibros: []
  },  // Asignar préstamo interconectado (Usuario <-> Libro)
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
  dbName: 'BibliotecaUNAD_DB',
  storeName: 'estado_app',
  dirHandle: null,

  csvPaths: {
    users: '../main/usuarios.csv',
    books: '../main/libros.csv'
  },

  openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(this.storeName);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  syncDemoProfiles() {
    if (!S.users || !S.users.length) return;
    const findByRole = (keyword) => S.users.find(u => (u.tipo || '').toLowerCase().includes(keyword));

    const est = findByRole('estudiante') || S.users[0];
    const doc = findByRole('docente') || S.users[0];
    const bib = findByRole('biblio') || S.users[0];
    const adm = findByRole('admin') || S.users[0];

    if (est) S.user.estudiante = { name: est.name, mat: est.mat, tipo: est.tipo, foto: est.foto || null };
    if (doc) S.user.docente = { name: doc.name, mat: doc.mat, tipo: doc.tipo, foto: doc.foto || null };
    if (bib) S.user.bibliotecario = { name: bib.name, mat: bib.mat, tipo: bib.tipo, foto: bib.foto || null };
    if (adm) S.user.administrador = { name: adm.name, mat: adm.mat, tipo: adm.tipo, foto: adm.foto || null };
  },

  async saveState() {
    try {
      const db = await CsvMediaService.openDB();
      const tx = db.transaction(CsvMediaService.storeName, 'readwrite');
      tx.objectStore(CsvMediaService.storeName).put({ users: S.users, books: S.books, loans: S.loans }, 'backup');
    } catch (e) {
      console.error('Error guardando en IndexedDB:', e);
    }
  },

  async loadState() {
    try {
      const db = await CsvMediaService.openDB();
      const tx = db.transaction(CsvMediaService.storeName, 'readonly');
      const req = tx.objectStore(CsvMediaService.storeName).get('backup');

      req.onsuccess = async () => {
        if (req.result && req.result.users && req.result.users.length && req.result.books) {
          S.users = req.result.users;
          S.books = req.result.books;
          S.loans = req.result.loans || [];
          CsvMediaService.syncDemoProfiles();
          App.render();
        } else {
          await CsvMediaService.loadFromProjectCSVs();
        }
      };

      req.onerror = async () => {
        await CsvMediaService.loadFromProjectCSVs();
      };
    } catch (e) {
      await CsvMediaService.loadFromProjectCSVs();
    }
  },

  async loadFromProjectCSVs() {
    try {
      const [resUsers, resBooks, resMetrics] = await Promise.all([
        fetch(CsvMediaService.csvPaths.users),
        fetch(CsvMediaService.csvPaths.books),
        fetch(CsvMediaService.csvPaths.metrics)
      ]);

      if (resUsers.ok) {
        const parsedUsers = CsvMediaService.parseCSVText(await resUsers.text(), 'users');
        if (parsedUsers.length) S.users = parsedUsers;
      }

      if (resBooks.ok) {
        const parsedBooks = CsvMediaService.parseCSVText(await resBooks.text(), 'books');
        if (parsedBooks.length) S.books = parsedBooks;
      }

      if (resMetrics.ok) {
        S.metrics = CsvMediaService.parseMetricsCSV(await resMetrics.text());
      }

      CsvMediaService.syncDemoProfiles();
      await CsvMediaService.saveState();
      App.render();
    } catch (err) {
      console.warn('Error leyendo archivos CSV desde main/:', err);
    }
  },

  parseMetricsCSV(csvText) {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim());

    return lines.slice(1).map((line, index) => {
      const values = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g)?.map(v => v.trim().replace(/^"|"$/g, '')) || line.split(',').map(v => v.trim());
      const obj = {};
      headers.forEach((h, i) => obj[h] = values[i] !== undefined ? values[i] : '');

      if (targetType === 'users') {
        return {
          mat: obj.mat || `USR-${index + 1}`,
          name: obj.name || 'Sin nombre',
          tipo: obj.tipo || 'Estudiante',
          estado: obj.estado || 'Activo',
          multa: Number(obj.multa || 0),
          pass: obj.pass || '1234',
          foto: obj.foto && obj.foto !== 'null' && obj.foto !== '' ? obj.foto : null
        };
      } else {
        const totalEj = Math.max(1, Number(obj.ejemplares || obj.total_ejemplares || 1));
        const dispEj = obj.disponibles !== undefined && obj.disponibles !== '' ? Number(obj.disponibles) : totalEj;
        const prefix = (obj.cat || 'LIB').normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, 3).toUpperCase();

        const ejemplares = Array.from({ length: totalEj }, (_, k) => ({
          cod: `${prefix}-${String(obj.id || index + 1).padStart(2, '0')}${k + 1}`,
          ubic: 'Sala General · Estante 1',
          estado: k < dispEj ? 'Disponible' : 'Prestado'
        }));

        return {
          id: Number(obj.id || Date.now() + index),
          t: obj.t || 'Título sin especificar',
          a: obj.a || 'Autor desconocido',
          y: Number(obj.y || 2024),
          cat: obj.cat || 'General',
          isbn: obj.isbn || '000-000-000',
          desc: obj.desc || 'Registro vinculado desde main/libros.csv.',
          c: COLORS[index % COLORS.length],
          ej: ejemplares,
          foto: obj.foto && obj.foto !== 'null' && obj.foto !== '' ? obj.foto : null
        };
      }
    });

  },

  importCSV(file, targetType) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const records = CsvMediaService.parseCSVText(e.target.result, targetType);
      if (!records.length) return UIKit.toast('El archivo CSV está vacío o tiene formato inválido.');

      if (targetType === 'users') {
        S.users = records;
        CsvMediaService.syncDemoProfiles();
      }
      if (targetType === 'books') S.books = records;

      CsvMediaService.saveState();
      App.render();
      UIKit.toast(`Importados ${records.length} registros desde ${file.name}.`);
    };
    reader.readAsText(file, 'UTF-8');
  },

  async attachPhoto(file, targetType, idOrMat) {
    const ext = file.name.split('.').pop().toLowerCase() || 'jpg';
    const cleanId = String(idOrMat).replace(/[^a-zA-Z0-9_-]/g, '');
    const newFileName = `${cleanId}.${ext}`;

    let subFolders = [];
    if (targetType === 'users') {
      subFolders = ['usuarios'];
    } else {
      const book = S.books.find(x => x.id === Number(idOrMat));
      const cleanCat = (book?.cat || 'General')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_');
      subFolders = ['libros', cleanCat];
    }

    try {
      if ('showDirectoryPicker' in window) {
        if (!CsvMediaService.dirHandle) {
          UIKit.toast('Selecciona la carpeta: funciones > app.init > foto');
          CsvMediaService.dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        }

        let currentDir = CsvMediaService.dirHandle;
        for (const folderName of subFolders) {
          currentDir = await currentDir.getDirectoryHandle(folderName, { create: true });
        }

        const fileHandle = await currentDir.getFileHandle(newFileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(file);
        await writable.close();

        const relativePath = `../funciones/app.init/foto/${subFolders.join('/')}/${newFileName}`;
        CsvMediaService.assignPhotoPath(targetType, idOrMat, relativePath);
        UIKit.toast(`Guardado en: foto/${subFolders.join('/')}/${newFileName}`);
        return;
      }
    } catch (err) {
      console.warn('No se seleccionó carpeta física, usando respaldo en IndexedDB:', err);
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      CsvMediaService.assignPhotoPath(targetType, idOrMat, e.target.result);
      UIKit.toast(`Foto vinculada al ID ${cleanId} en memoria del navegador.`);
    };
    reader.readAsDataURL(file);
  },

  assignPhotoPath(targetType, idOrMat, photoValue) {
    if (targetType === 'users') {
      const u = S.users.find(x => x.mat === idOrMat);
      if (u) u.foto = photoValue;
    } else {
      const b = S.books.find(x => x.id === Number(idOrMat));
      if (b) b.foto = photoValue;
    }
    CsvMediaService.saveState();
    App.render();
  },

  exportCSV(targetType) {
    if (S.role !== 'administrador') {
      UIKit.toast('Acceso denegado: solo el Administrador puede exportar archivos CSV.');
      return;
    }

    let csv = '';
    if (targetType === 'users') {
      csv = 'mat,name,tipo,estado,multa,pass,foto,libros_prestados\n';
      csv += S.users.map(u => {
        const prestados = S.loans.filter(l => l.user === u.mat).map(l => l.cod).join('|') || 'Ninguno';
        const fotoVal = u.foto && !u.foto.startsWith('data:') ? u.foto : (u.foto ? 'FOTO_EN_NAVEGADOR' : '');
        return `${u.mat},"${u.name}",${u.tipo},${u.estado},${u.multa},${u.pass || '1234'},${fotoVal},${prestados}`;
      }).join('\n');
    } else {
      csv = 'id,t,a,y,cat,isbn,disponibles,ejemplares,foto\n';
      csv += S.books.map(b => {
        const disp = DataService.getAvailableCount(b);
        const fotoVal = b.foto && !b.foto.startsWith('data:') ? b.foto : (b.foto ? 'FOTO_EN_NAVEGADOR' : '');
        return `${b.id},"${b.t}","${b.a}",${b.y},${b.cat},${b.isbn},${disp},${b.ej.length},${fotoVal}`;
      }).join('\n');
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = targetType === 'users' ? 'usuarios.csv' : 'libros.csv';
    link.click();
    UIKit.toast(`Archivo ${targetType === 'users' ? 'usuarios.csv' : 'libros.csv'} descargado.`);
  },
 
};
