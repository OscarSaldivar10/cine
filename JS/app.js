// --- CONFIGURACIÓN ---
const API_BASE_URL = 'http://localhost:8000/api';
const IMG_URL = 'https://image.tmdb.org/t/p/w500';

// Elementos del DOM
const movieGrid = document.getElementById('movieGrid');
const searchBtn = document.getElementById('searchBtn');
const searchInput = document.getElementById('searchInput');
const loader = document.getElementById('loader');
const errorMessage = document.getElementById('errorMessage');
const loginForm = document.getElementById('loginForm');
const loginOverlay = document.getElementById('loginOverlay');
const showLoginBtn = document.getElementById('showLoginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const closeAuth = document.getElementById('closeAuth');

// Elementos para el Registro
const toggleRegister = document.getElementById('toggleRegister');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');
const loginBtn = document.getElementById('loginBtn');
const feedback = document.getElementById('loginFeedback');

let isRegistering = false; 

/**
 * 1. LÓGICA DE INTERFAZ (MODAL)
 */
if (showLoginBtn) {
    showLoginBtn.onclick = () => { loginOverlay.style.display = 'flex'; };
}

if (closeAuth) {
    closeAuth.onclick = () => { 
        loginOverlay.style.display = 'none'; 
        resetAuthForm(); 
    };
}

window.onclick = (e) => {
    if (e.target == loginOverlay) {
        loginOverlay.style.display = 'none';
        resetAuthForm();
    }
};

/**
 * 2. ALTERNAR LOGIN / REGISTRO
 */
if (toggleRegister) {
    toggleRegister.onclick = () => {
        isRegistering = !isRegistering;
        feedback.innerText = ""; 
        
        if (isRegistering) {
            authTitle.innerText = "Crea tu Cuenta";
            authSubtitle.innerText = "Únete a la comunidad CineSphere";
            loginBtn.innerText = "Registrarse";
            toggleRegister.innerText = "¿Ya tienes cuenta? Inicia sesión";
        } else {
            resetAuthForm();
        }
    };
}

function resetAuthForm() {
    isRegistering = false;
    authTitle.innerText = "CineSphere";
    authSubtitle.innerText = "Inicia sesión para funciones extra";
    loginBtn.innerText = "Entrar";
    toggleRegister.innerText = "¿No tienes cuenta? Crea un usuario";
    feedback.innerText = "";
}

/**
 * 3. LÓGICA DE PERSISTENCIA (LOGIN / REGISTRO)
 */
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        if (isRegistering) {
            // --- REGISTRO ---
            try {
                const res = await fetch(`${API_BASE_URL}/registro`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const result = await res.json();

                if (res.ok) {
                    alert(`✅ ${result.mensaje}`);
                    resetAuthForm(); 
                } else {
                    feedback.innerText = result.error || "Error al registrar.";
                }
            } catch (err) {
                feedback.innerText = "No hay conexión con el servidor.";
            }
        } else {
            // --- LOGIN CON REDIRECCIÓN ---
            if (username.toLowerCase() === 'oscar') {
                alert(`¡Acceso concedido! Bienvenido, ${username}. Redirigiendo al panel...`);
                // Redirección al nuevo panel
                window.location.href = "inicio_de_sesion.html";
            } else {
                feedback.innerText = "Usuario no reconocido (Solo 'Oscar' por ahora).";
            }
        }
    });
}

if (logoutBtn) {
    logoutBtn.onclick = () => { 
        window.location.href = "index.html"; // Regresa al inicio público
    };
}

/**
 * 4. FUNCIÓN PARA OBTENER PELÍCULAS (API)
 */
async function getMovies(endpoint) {
    if(!movieGrid) return; 
    if(loader) loader.style.display = 'block';
    movieGrid.innerHTML = '';
    if(errorMessage) errorMessage.style.display = 'none';

    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`);
        const data = await res.json();
        if(loader) loader.style.display = 'none';

        if (!data.results || data.results.length === 0) {
            mostrarError("No se encontraron resultados en CineSphere.");
            return;
        }
        showMovies(data.results);
    } catch (error) {
        if(loader) loader.style.display = 'none';
        mostrarError("Error de conexión con el servidor.");
    }
}

/**
 * 5. PINTAR EL CATÁLOGO
 */
function showMovies(movies) {
    if(!movieGrid) return;
    movieGrid.innerHTML = '';
    movies.forEach(movie => {
        const { title, poster_path, vote_average, id } = movie;
        const poster = poster_path ? IMG_URL + poster_path : 'https://via.placeholder.com/500x750?text=Sin+Imagen';

        const movieEl = document.createElement('div');
        movieEl.classList.add('movie-card');
        movieEl.innerHTML = `
            <img src="${poster}" alt="${title}">
            <div class="movie-info">
                <h3>${title}</h3>
                <span style="color: #e50914; font-weight: bold;">⭐ ${vote_average}</span>
                <button class="btn-primary" style="width:100%; margin-top:10px; font-size:0.8rem; cursor:pointer;" 
                    onclick="verDetalle(${id})">Ver Detalles</button>
            </div>
        `;
        movieGrid.appendChild(movieEl);
    });
}

/**
 * 6. EVENTOS Y BUSCADOR
 */
function mostrarError(mensaje) {
    if(errorMessage) {
        errorMessage.style.display = 'block';
        document.getElementById('errorText').innerText = mensaje;
    } else {
        alert(mensaje);
    }
}

if (searchBtn) {
    searchBtn.addEventListener('click', () => {
        const term = searchInput.value;
        if(term) {
            getMovies(`/peliculas?query=${encodeURIComponent(term)}`);
        } else {
            getMovies('/peliculas');
        }
    });
}

if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchBtn.click();
    });
}

function verDetalle(id) {
    alert("CineSphere: Mostrando detalles de la película ID " + id);
}

// INICIO
getMovies('/peliculas');