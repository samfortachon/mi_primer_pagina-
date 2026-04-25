/**
 * Gestión de Cuentas y Sesiones - TEA Games
 */

function getAccounts() {
    let accounts = JSON.parse(localStorage.getItem('tea_accounts') || '{}');
    // Migración de usuario antiguo si existe
    const oldUser = localStorage.getItem('tea_user');
    if (oldUser && !localStorage.getItem('tea_migrated')) {
        const user = JSON.parse(oldUser);
        accounts[user.name] = user;
        localStorage.setItem('tea_accounts', JSON.stringify(accounts));
        localStorage.setItem('tea_migrated', 'true');
    }
    return accounts;
}

function checkAccount() {
    // Si JS está apagado por el modo aprendizaje, no hacemos nada
    if (window.jsActive === false) return;

    const currentUserName = localStorage.getItem('tea_session');
    const linkContainer = document.getElementById('linkContainer');
    const homeStats = document.getElementById('homeStats');
    
    if (currentUserName) {
        const accounts = getAccounts();
        const user = accounts[currentUserName];
        
        // Reset de stats compartidas antiguas
        if (!user.stats || (user.stats.wins === 2 && user.stats.losses === 15)) {
            user.stats = { wins: 0, losses: 0, level: 1 };
            localStorage.setItem('tea_accounts', JSON.stringify(accounts));
            localStorage.removeItem('tea_stats');
        }

        linkContainer.innerHTML = `
            <div style="margin-bottom: 20px;">
                <span style="display: block; color: #4ade80; font-weight: 700; margin-bottom: 5px;">¡Listo para jugar, ${currentUserName}!</span>
                <span style="font-size: 12px; color: #64748b;">Tu progreso está vinculado a tu cuenta</span>
            </div>
            <a href="games.html" class="enter-link">Entrar a los Juegos</a>
            <br>
            <button onclick="logout()" class="logout-btn">CERRAR SESIÓN</button>
        `;
        
        homeStats.style.display = 'block';
        document.getElementById('home-wins').innerText = user.stats.wins;
        document.getElementById('home-level').innerText = user.stats.level;
    } else {
        if (homeStats) homeStats.style.display = 'none';
        linkContainer.innerHTML = `
            <button class="primary-btn" onclick="openModal()">Crea tu cuenta</button>
            <p style="font-size: 13px; margin-top: 15px; color: #94a3b8;">
                ¿Ya tienes cuenta? <a href="#" onclick="openLogin()" style="color: #818cf8; font-weight: 700; text-decoration: none;">Inicia sesión aquí</a>
            </p>
        `;
    }
}

function openModal() { 
    if (window.jsActive === false) return;
    document.getElementById('accountModal').querySelector('h2').innerText = "Crea tu Cuenta";
    document.getElementById('nameLabel').innerText = "¿Cómo te quieres llamar?";
    document.getElementById('regName').placeholder = "Tu nombre o nick...";
    document.getElementById('accountModal').querySelector('.primary-btn').innerText = "Registrarse ahora";
    document.getElementById('accountModal').querySelector('.primary-btn').onclick = registerUser;
    document.getElementById('accountModal').classList.add('active'); 
}

function openLogin() {
    if (window.jsActive === false) return;
    document.getElementById('accountModal').querySelector('h2').innerText = "Inicia Sesión";
    document.getElementById('nameLabel').innerText = "Nombre de Usuario";
    document.getElementById('regName').placeholder = "Ingresa tu nombre...";
    document.getElementById('accountModal').querySelector('.primary-btn').innerText = "Entrar";
    document.getElementById('accountModal').querySelector('.primary-btn').onclick = loginUser;
    document.getElementById('accountModal').classList.add('active');
}

function closeModal() { document.getElementById('accountModal').classList.remove('active'); }

function registerUser() {
    if (window.jsActive === false) return;
    const name = document.getElementById('regName').value.trim();
    const pass = document.getElementById('regPass').value.trim();
    if (!name || !pass) return alert("Completa los campos");
    
    let accounts = getAccounts();
    if (accounts[name]) {
        alert("Este nombre ya está en uso. ¡Prueba con otro o inicia sesión!");
        return;
    }
    
    accounts[name] = { 
        name, 
        pass,
        stats: { wins: 0, losses: 0, level: 1 }
    };
    localStorage.setItem('tea_accounts', JSON.stringify(accounts));
    localStorage.setItem('tea_session', name);
    closeModal(); checkAccount();
}

function loginUser() {
    if (window.jsActive === false) return;
    const name = document.getElementById('regName').value.trim();
    const pass = document.getElementById('regPass').value.trim();
    const accounts = getAccounts();
    
    const user = accounts[name];
    if (user && user.pass === pass) {
        localStorage.setItem('tea_session', name);
        closeModal(); checkAccount();
    } else {
        alert("Usuario o contraseña incorrectos. Si no tienes cuenta, ¡regístrate!");
    }
}

function logout() {
    if (window.jsActive === false) return;
    if (confirm("¿Cerrar sesión?")) {
        localStorage.removeItem('tea_session');
        checkAccount();
    }
}

// Inicialización
window.addEventListener('load', checkAccount);
