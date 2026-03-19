const http = require('http');
const https = require('https');
const readline = require('readline');
const sqlite3 = require('sqlite3').verbose();
const url = require('url');

const PORT = 8000;
const TMDB_API_KEY = 'ba04312c5d9f6cf21f6f9cdf9444059a'; 

// 1. INICIALIZAR BASE DE DATOS
const db = new sqlite3.Database('./cine.db');

db.serialize(() => {
    // Tabla de películas favoritas
    db.run(`CREATE TABLE IF NOT EXISTS favoritos (
        id INTEGER PRIMARY KEY,
        titulo TEXT,
        rating REAL
    )`);

    // NUEVA TABLA: Usuarios para el registro
    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT
    )`);
    console.log('✅ Base de datos lista (Tablas: favoritos, usuarios)');
});

let peliculasGuardadas = [];
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// 2. SERVIDOR BACKEND
const server = http.createServer((req, res) => {
    // Encabezados CORS (Importante para el Registro)
    res.setHeader('Access-Control-Allow-Origin', '*'); 
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Manejo de peticiones preflight (OPTIONS)
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    const query = parsedUrl.query.query;

    // --- RUTA: OBTENER PELÍCULAS ---
    if (parsedUrl.pathname === '/api/peliculas' && req.method === 'GET') {
        let urlTMDB = query 
            ? `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=es-MX`
            : `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&language=es-MX`;

        https.get(urlTMDB, (apiRes) => {
            let data = '';
            apiRes.on('data', (chunk) => { data += chunk; });
            apiRes.on('end', () => {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(data); 
            });
        });
        return;
    }

    // --- NUEVA RUTA: REGISTRO DE USUARIOS ---
    if (parsedUrl.pathname === '/api/registro' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                const { username, password } = JSON.parse(body);
                
                const stmt = db.prepare("INSERT INTO usuarios (username, password) VALUES (?, ?)");
                stmt.run(username, password, function(err) {
                    if (err) {
                        res.writeHead(400, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: "Ese nombre de usuario ya existe." }));
                    } else {
                        res.writeHead(201, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ mensaje: "¡Usuario creado con éxito!", id: this.lastID }));
                        console.log(`👤 Nuevo usuario registrado: ${username}`);
                    }
                });
                stmt.finalize();
            } catch (e) {
                res.writeHead(400);
                res.end(JSON.stringify({ error: "Datos inválidos" }));
            }
        });
        return;
    }

    // Si no encuentra la ruta
    if (parsedUrl.pathname.startsWith('/api/')) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: "Ruta no encontrada" }));
    }
});

// 3. LÓGICA DE TERMINAL
function mostrarMenuPrincipal() {
    console.log('\n--- CINESPHERE ACTIVO ---');
    console.log('1. Ver Catálogo Popular');
    console.log('2. Buscar Película');
    console.log('3. Ver Favoritos');
    console.log('q. Salir');

    rl.question('Opción: ', (opcion) => {
        if (opcion === '1') obtenerCatalogo();
        else if (opcion === '2') buscarPelicula();
        else if (opcion === '3') verFavoritos();
        else if (opcion.toLowerCase() === 'q') { db.close(); process.exit(); }
        else mostrarMenuPrincipal();
    });
}

// (Funciones obtenerCatalogo, buscarPelicula, etc. se mantienen igual)
function obtenerCatalogo() {
    const urlAPI = `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&language=es-MX`;
    https.get(urlAPI, (res) => {
        let data = '';
        res.on('data', (c) => data += c);
        res.on('end', () => {
            peliculasGuardadas = JSON.parse(data).results.slice(0, 2);
            peliculasGuardadas.forEach((p, i) => console.log(`${i+1}. ${p.title}`));
            seleccionarPelicula();
        });
    });
}

function buscarPelicula() {
    rl.question('Nombre: ', (n) => {
        const urlAPI = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(n)}&language=es-MX`;
        https.get(urlAPI, (res) => {
            let data = '';
            res.on('data', (c) => data += c);
            res.on('end', () => {
                const todas = JSON.parse(data).results;
                if (todas.length === 0) { console.log('Sin resultados.'); mostrarMenuPrincipal(); }
                else {
                    peliculasGuardadas = todas.slice(0, 2);
                    peliculasGuardadas.forEach((p, i) => console.log(`${i+1}. ${p.title}`));
                    seleccionarPelicula();
                }
            });
        });
    });
}

function seleccionarPelicula() {
    rl.question('\n(1-2) Detalle, (r) Volver: ', (c) => {
        if (c === 'r') return mostrarMenuPrincipal();
        const p = peliculasGuardadas[parseInt(c)-1];
        if (p) {
            console.log(`\n🎥 ${p.title}\n📝 ${p.overview}`);
            rl.question('¿Guardar en favoritos? (g/n): ', (acc) => {
                if (acc === 'g') {
                    db.run(`INSERT OR IGNORE INTO favoritos (id, titulo, rating) VALUES (?, ?, ?)`, [p.id, p.title, p.vote_average], () => {
                        console.log('✅ Guardado.');
                        mostrarMenuPrincipal();
                    });
                } else mostrarMenuPrincipal();
            });
        } else mostrarMenuPrincipal();
    });
}

function verFavoritos() {
    db.all("SELECT * FROM favoritos", [], (err, rows) => {
        console.log('\n--- FAVORITOS ---');
        if (rows.length === 0) console.log('Vacío.');
        else rows.forEach(r => console.log(`- ${r.titulo}`));
        rl.question('\nPresiona ENTER...', () => mostrarMenuPrincipal());
    });
}

server.listen(PORT, () => {
    mostrarMenuPrincipal();
});