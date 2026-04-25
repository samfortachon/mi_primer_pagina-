/**
 * Motor de Juegos TEA - Lógica General
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let gameActive = false, currentGame = '', loopId;
let score = 0, keys = {};
let gameDifficulty = 1, bossRematchReady = false;

// --- SISTEMA DE ESTADÍSTICAS ---
function getAccounts() {
    return JSON.parse(localStorage.getItem('tea_accounts') || '{}');
}

function getCurrentUser() {
    const sessionName = localStorage.getItem('tea_session');
    if (!sessionName) return null;
    const accounts = getAccounts();
    return accounts[sessionName] || null;
}

let activeUser = getCurrentUser();
let playerStats = activeUser ? (activeUser.stats || { wins: 0, losses: 0, level: 1 }) : { wins: 0, losses: 0, level: 1 };

function saveStats() {
    if (window.jsActive === false) return;
    if (activeUser) {
        const accounts = getAccounts();
        if (accounts[activeUser.name]) {
            accounts[activeUser.name].stats = playerStats;
            localStorage.setItem('tea_accounts', JSON.stringify(accounts));
        }
    } else {
        localStorage.setItem('tea_stats', JSON.stringify(playerStats));
    }
    updateStatsUI();
}

function updateStatsUI() {
    if(document.getElementById('stat-wins')) {
        document.getElementById('stat-wins').innerText = playerStats.wins;
        document.getElementById('stat-losses').innerText = playerStats.losses;
        document.getElementById('stat-level').innerText = playerStats.level;
    }
}

function trackWin() {
    playerStats.wins++;
    playerStats.level = Math.max(playerStats.level, Math.floor(playerStats.wins / 5) + 1);
    saveStats();
}

function trackLoss() {
    playerStats.losses++;
    saveStats();
}

// Inicializar UI
window.addEventListener('load', updateStatsUI);

// Lógica de Usuario
function checkUserSession() {
    const currentUserName = localStorage.getItem('tea_session');
    if (currentUserName && document.getElementById('portalGreeting')) {
        document.getElementById('portalGreeting').innerText = `Hola, ${currentUserName}`;
    }
}
window.addEventListener('load', checkUserSession);

const IMAGES = {};
const ENTITIES_IMAGES = {
    car: 'assets/car_player.png',
    mystic: 'assets/hero_mystic_premium.png',
    enemy: 'assets/enemy_shadow.png'
};

// --- LÓGICA DEL PORTAL ---
function rectIntersect(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x2 < x1 + w1 && x2 + w2 > x1 && y2 < y1 + h1 && y2 + h2 > y1;
}

function cleanImage(img) {
    try {
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = img.width;
        tempCanvas.height = img.height;
        tempCtx.drawImage(img, 0, 0);
        const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        const data = imageData.data;
        const r = data[0], g = data[1], b = data[2];
        const tolerance = 45;

        for (let i = 0; i < data.length; i += 4) {
            const diff = Math.abs(data[i] - r) + Math.abs(data[i+1] - g) + Math.abs(data[i+2] - b);
            if (diff < tolerance || (data[i] > 230 && data[i+1] > 230 && data[i+2] > 230)) {
                data[i+3] = 0;
            }
        }
        tempCtx.putImageData(imageData, 0, 0);
        return tempCanvas;
    } catch (e) {
        return img;
    }
}

function openModal(id, title, desc, img) {
    if (window.jsActive === false) return;
    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalDesc').innerText = desc;
    document.getElementById('modalImg').src = img;
    document.getElementById('modalOverlay').classList.add('active');
    document.getElementById('playBtn').onclick = () => startGame(id);
}

function hideModal() { document.getElementById('modalOverlay').classList.remove('active'); }

function searchGames() {
    if (window.jsActive === false) return;
    const q = document.getElementById('searchInput').value.toLowerCase();
    document.querySelectorAll('.game-card').forEach(card => {
        const name = card.querySelector('.game-info').innerText.toLowerCase();
        card.style.display = name.includes(q) ? 'block' : 'none';
    });
}

function exitGame() {
    gameActive = false; if(loopId) cancelAnimationFrame(loopId);
    bossRematchReady = false;
    document.getElementById('gameOverlay').classList.remove('active');
    document.getElementById('gameOverPanel').style.display='none';
    document.getElementById('imperio-hud-top').style.display='none';
    document.getElementById('imperio-hud-bottom').style.display='none';
    document.getElementById('generalStats').style.display='block';
    keys = {};
}

function notify(t) { 
    const n=document.getElementById('notification'); 
    if (!n) return;
    n.innerText=t; n.style.opacity='1'; 
    setTimeout(()=>n.style.opacity='0',2000); 
}

function retryActiveGame() { 
    if (window.jsActive === false) return;
    const isRematch = (currentGame === 'Mystic Worlds' && bossRematchReady);
    exitGame(); 
    if(isRematch) startGame('Mystic Worlds', 500);
    else startGame(currentGame); 
}

window.addEventListener('keydown', e => { 
    if (window.jsActive === false) return;
    const key = e.key.toLowerCase();
    keys[key] = true; 
    keys[e.key] = true;
    if(gameActive && e.code === 'Space') e.preventDefault(); 
});

window.addEventListener('keyup', e => {
    const key = e.key.toLowerCase();
    keys[key] = false;
    keys[e.key] = false;
});

function startGame(id, startScore) {
    if (window.jsActive === false) return;
    hideModal();
    const ls = document.getElementById('loadingScreen');
    ls.classList.add('active');
    currentGame = id;
    score = (startScore !== undefined) ? startScore : 0;

    setTimeout(() => {
        ls.classList.remove('active');
        document.getElementById('gameOverlay').classList.add('active');
        gameActive = true;
        if(id === 'Space Explorer') initSpace();
        else if(id === 'Drift City') initDrift();
        else if(id === 'Mystic Worlds') initMystic();
        else if(id === 'Imperio Medieval') initImperio();
    }, 1500);
}

// --- 1. SPACE EXPLORER ---
let playerSpace, obstaclesSpace;
function initSpace() {
    canvas.width = 400; canvas.height = 600;
    playerSpace = { x: 185, y: 520, w: 30, h: 30 };
    obstaclesSpace = [];
    document.getElementById('generalStats').innerText = "SCORE: 0";
    document.getElementById('gameHint').innerText = "USA WASD O ← → PARA PILOTAR";
    spaceLoop();
}
function spaceLoop() {
    if(!gameActive) return;
    if(window.jsActive === false) return loopId = requestAnimationFrame(spaceLoop);

    ctx.clearRect(0,0,400,600);
    ctx.fillStyle = '#fff'; for(let i=0; i<15; i++) ctx.fillRect(Math.random()*400, Math.random()*600, 1, 1);
    
    if((keys['ArrowLeft'] || keys['a']) && playerSpace.x > 0) playerSpace.x -= 7;
    if((keys['ArrowRight'] || keys['d']) && playerSpace.x < 370) playerSpace.x += 7;

    ctx.fillStyle = '#4a90e2';
    ctx.beginPath(); ctx.moveTo(playerSpace.x+15, playerSpace.y); ctx.lineTo(playerSpace.x, playerSpace.y+30); ctx.lineTo(playerSpace.x+30, playerSpace.y+30); ctx.fill();

    if(Math.random() < 0.05) obstaclesSpace.push({ x: Math.random()*370, y: -30, size: 25+Math.random()*20, spd: 3+score/1000 });
    ctx.fillStyle = '#94a3b8';
    for(let i=obstaclesSpace.length-1; i>=0; i--) {
        const o = obstaclesSpace[i]; o.y += o.spd;
        ctx.beginPath(); ctx.arc(o.x+o.size/2, o.y+o.size/2, o.size/2, 0, Math.PI*2); ctx.fill();
        if(playerSpace.x < o.x+o.size && playerSpace.x+30 > o.x && playerSpace.y < o.y+o.size && playerSpace.y+30 > o.y) endGame("Impacto detectado.");
        if(o.y > 600) { obstaclesSpace.splice(i,1); score += 10; document.getElementById('generalStats').innerText = `SCORE: ${score}`; }
    }
    loopId = requestAnimationFrame(spaceLoop);
}

// --- 2. DRIFT CITY ---
let playerDrift, trafficDrift, roadOff, particlesDrift, carImg;
function initDrift() {
    canvas.width = 400; canvas.height = 600;
    playerDrift = { x: 200, y: 480, w: 40, h: 80, angle: 0, turn: 0, speed: 5 };
    trafficDrift = []; particlesDrift = []; roadOff = 0;
    carImg = new Image(); carImg.src = ENTITIES_IMAGES.car;
    document.getElementById('gameHint').innerText = "USA WASD O ← → PARA DERRAPAR";
    driftLoop();
}
function driftLoop() {
    if(!gameActive) return;
    if(window.jsActive === false) return loopId = requestAnimationFrame(driftLoop);

    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(0,0,400,600);
    roadOff = (roadOff + 10) % 100;
    ctx.strokeStyle = '#fff'; ctx.setLineDash([40, 60]); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(200, -100 + roadOff); ctx.lineTo(200, 700 + roadOff); ctx.stroke(); ctx.setLineDash([]);

    if(keys['ArrowLeft'] || keys['a']) playerDrift.turn -= 0.04;
    if(keys['ArrowRight'] || keys['d']) playerDrift.turn += 0.04;
    playerDrift.turn *= 0.9; playerDrift.angle += playerDrift.turn * 0.1;
    playerDrift.x += Math.sin(playerDrift.angle) * 7;
    if(playerDrift.x < 50 || playerDrift.x > 350) endGame("Chocaste contra el muro.");

    ctx.save(); ctx.translate(playerDrift.x, playerDrift.y); ctx.rotate(playerDrift.angle);
    if(carImg.complete) ctx.drawImage(carImg, -20, -40, 40, 80);
    else { ctx.fillStyle='red'; ctx.fillRect(-20, -40, 40, 80); }
    ctx.restore();

    if(Math.random()<0.02) trafficDrift.push({ x: 80 + Math.floor(Math.random()*4)*80, y: -100, color: 'hsl('+Math.random()*360+',70%,50%)' });
    for(let i=trafficDrift.length-1; i>=0; i--) {
        const t = trafficDrift[i]; t.y += 8; ctx.fillStyle = t.color; ctx.fillRect(t.x-20, t.y-40, 40, 80);
        if(Math.hypot(playerDrift.x-t.x, playerDrift.y-t.y) < 60) endGame("¡Choque frontal!");
        if(t.y > 700) { trafficDrift.splice(i,1); score += 50; document.getElementById('generalStats').innerText = `SCORE: ${score}`; }
    }
    loopId = requestAnimationFrame(driftLoop);
}

// --- 3. MYSTIC WORLDS ---
let plrM, platformsM, spellsM, enemiesM, eProjectilesM, camX, stillTimer, bossM, spritesM={}, particlesM=[], flashM=0;
function initMystic() {
    canvas.width = 800; canvas.height = 400; stillTimer = 0;
    const isSkip = bossRematchReady && score >= 500;
    camX = isSkip ? 20000 : 0;
    
    plrM = { 
        x: isSkip ? 20100 : 100, y: 200, vx: 0, vy: 0, w: 40, h: 50, jump: false, dir: 1, 
        lives: 3, lastShot: 0, invincibility: 0, landTimer: 0,
        acc: 0.6, fric: 0.85, maxSpd: 6, idleTime: 0
    };

    if(isSkip) {
        platformsM = [
            { x: 20000, y: 340, w: 800, h: 60, falling: false, isArena: true },
            { x: 20000, y: 0, w: 800, h: 40, falling: false },
            { x: 20000, y: 0, w: 20, h: 400, falling: false },
            { x: 20780, y: 0, w: 20, h: 400, falling: false }
        ];
        bossM = null;
        flashM = 0;
        spellsM = []; enemiesM = []; eProjectilesM = []; particlesM = [];
    } else {
        platformsM = [{ x: 0, y: 300, w: 400, h: 20, timer: 0, falling: false }];
        spellsM = []; enemiesM = []; eProjectilesM = []; particlesM = []; bossM = null; flashM = 0;
        for(let i=1; i<5; i++) spawnPlatform(i*300);
    }
    
    const hImg = new Image(); hImg.onload = () => { spritesM.h = cleanImage(hImg); }; hImg.src = ENTITIES_IMAGES.mystic;
    const eImg = new Image(); eImg.onload = () => { spritesM.e = cleanImage(eImg); }; eImg.src = ENTITIES_IMAGES.enemy;

    document.getElementById('gameHint').innerText = "WASD / ARROWS: MOVER, ESPACIO: HECHIZO";
    mysticLoop();
}

function spawnPlatform(x) {
    const y = 200 + Math.random()*150;
    platformsM.push({ x, y, w: 150+Math.random()*100, h: 20, timer: 0, falling: false });
    if(Math.random() < 0.6 && enemiesM.length < 15) { 
        const chance = Math.random();
        if(chance < 0.5) enemiesM.push({ type: 'flyer', x: x+100, y: 50, w: 50, h: 50, spd: 1.0 + Math.random()*0.8, offset: Math.random()*40-20 });
        else enemiesM.push({ type: 'archer', x: x+20, y: y-55, w: 45, h: 55, lastShot: 0, pX: x });
    }
}

function mysticLoop() {
    if(!gameActive) return;
    if(window.jsActive === false) return loopId = requestAnimationFrame(mysticLoop);

    ctx.clearRect(0,0,800,400); 
    ctx.fillStyle='#0f172a'; ctx.fillRect(0,0,800,400);
    
    if(flashM > 0) flashM -= 0.05;
    
    ctx.save(); 
    if(bossM && bossM.shake > 0) { ctx.translate((Math.random()-0.5)*bossM.shake, (Math.random()-0.5)*bossM.shake); bossM.shake *= 0.9; if(bossM.shake < 0.1) bossM.shake = 0; }
    ctx.translate(-camX, 0);
    
    // Movimiento Jugador
    if(keys['a']||keys['ArrowLeft']) { plrM.vx -= plrM.acc; plrM.dir = -1; plrM.idleTime = 0; }
    else if(keys['d']||keys['ArrowRight']) { plrM.vx += plrM.acc; plrM.dir = 1; plrM.idleTime = 0; }
    else { plrM.vx *= plrM.fric; if (Math.abs(plrM.vx) < 0.1) plrM.vx = 0; plrM.idleTime += 0.016; }
    if (Math.abs(plrM.vx) > plrM.maxSpd) plrM.vx = Math.sign(plrM.vx) * plrM.maxSpd;
    if((keys['w']||keys['ArrowUp']) && !plrM.jump) { plrM.vy = -15; plrM.jump = true; for(let i=0; i<8; i++) particlesM.push({x: plrM.x+plrM.w/2, y: plrM.y+plrM.h, vx: (Math.random()-0.5)*4, vy: -Math.random()*2, life: 1, c: '#ccc'}); }

    const gravity = (keys['s'] || keys['ArrowDown']) ? 2.0 : 0.8;
    plrM.vy += gravity; 
    
    plrM.y += plrM.vy;
    platformsM.forEach(p => {
        if(p.falling) p.y += 10;
        if(plrM.x+plrM.w-5 > p.x && plrM.x+5 < p.x+p.w) {
            if(plrM.vy > 0 && plrM.y+plrM.h > p.y && plrM.y+plrM.h < p.y+p.h+10) {
                if(!p.falling) {
                    if (plrM.vy > 5) { plrM.landTimer = 10; for(let i=0; i<10; i++) particlesM.push({x: plrM.x+plrM.w/2, y: p.y, vx: (Math.random()-0.5)*6, vy: -Math.random()*3, life: 1, c: '#ccc'}); }
                    plrM.y = p.y - plrM.h; plrM.vy = 0; plrM.jump = false;
                    if(plrM.vx === 0) { p.timer += 0.016; if(p.timer > 20) p.falling = true; }
                }
            } else if(plrM.vy < 0 && plrM.y < p.y+p.h && plrM.y > p.y+p.h-10) { plrM.y = p.y + p.h; plrM.vy = 0; }
        }
    });

    plrM.x += plrM.vx;
    platformsM.forEach(p => {
        if(!p.falling && plrM.y+plrM.h > p.y && plrM.y < p.y+p.h) {
            if(plrM.vx > 0 && plrM.x+plrM.w > p.x && plrM.x+plrM.w < p.x+10) plrM.x = p.x - plrM.w;
            else if(plrM.vx < 0 && plrM.x < p.x+p.w && plrM.x > p.x+p.w-10) plrM.x = p.x + p.w;
        }
    });

    if(plrM.y > 600) endGame("Física brutal: Caíste al vacío.");
    if(plrM.x > camX + 500) camX = (camX * 0.9) + ((plrM.x - 500) * 0.1);

    if(keys[' '] && performance.now() - plrM.lastShot > 400) { spellsM.push({ x: plrM.x+20, y: plrM.y+20, vx: plrM.dir*10 }); plrM.lastShot = performance.now(); }

    platformsM = platformsM.filter(p => !p.falling || p.y < 600);
    platformsM.forEach(p => { ctx.fillStyle = (p.timer > 15) ? '#ef4444' : '#334155'; ctx.fillRect(p.x, p.y, p.w, p.h); });
    platformsM = platformsM.filter(p => p.x + p.w >= camX - 100);

    if(!bossM && platformsM[platformsM.length-1].x < camX + 1000) spawnPlatform(platformsM[platformsM.length-1].x + 300);

    if(score >= 500 && !bossM) {
        const arenaX = 20000;
        bossM = { x: arenaX + 340, y: 130, hp: 1700 + (gameDifficulty * 300), maxHp: 1700 + (gameDifficulty * 300), lastShot: performance.now() + 2000, flicker: 0, asleep: true, shake: 0, moveDir: 1, nextAttack: 0, attackCount: 0, trail: [] };
        platformsM = [{ x: arenaX, y: 340, w: 800, h: 60, falling: false, isArena: true }, { x: arenaX, y: 0, w: 800, h: 40, falling: false }, { x: arenaX, y: 0, w: 20, h: 400, falling: false }, { x: arenaX + 780, y: 0, w: 20, h: 400, falling: false }];
        enemiesM = []; eProjectilesM = []; spellsM = [];
        plrM.x = arenaX + 100; plrM.y = 200; plrM.vx = 0; plrM.vy = 0; camX = arenaX; flashM = 1.0; plrM.lives = 3; 
    }

    if(plrM.invincibility > 0) plrM.invincibility -= 0.016;

    if(bossM) {
        camX = 20000;
        const pulse = bossM.asleep ? 5 : 20; 
        const breathe = Math.sin(performance.now()/ (bossM.asleep ? 1000 : 200)) * (bossM.asleep ? 5 : 20);
        bossM.y = 80 + breathe;
        
        if(!bossM.asleep) {
            const bossSpeed = 3 + (gameDifficulty - 1) * 2;
            bossM.x += bossM.moveDir * bossSpeed;
            if(bossM.x < 20020) bossM.moveDir = 1;
            if(bossM.x > 20660) bossM.moveDir = -1;
            if(!bossM.trail) bossM.trail = [];
            bossM.trail.push({x: bossM.x, y: bossM.y});
            if(bossM.trail.length > 20) bossM.trail.shift();
        }
        
        ctx.save();
        if(gameDifficulty > 1 && bossM.trail) {
            bossM.trail.forEach((t, i) => { if(i % 5 === 0) { ctx.globalAlpha = i / 40; if (spritesM.e) ctx.drawImage(spritesM.e, t.x, t.y, 120, 120); } });
        }
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = pulse; ctx.shadowColor = '#4c1d95';
        if(bossM.flicker > 0) ctx.filter = 'brightness(5)';
        if (spritesM.e) ctx.drawImage(spritesM.e, bossM.x, bossM.y, 120, 120);
        if(bossM.flicker > 0) bossM.flicker--;
        ctx.restore();

        if(bossM.asleep) {
            let hit = false;
            spellsM.forEach(s => { if(Math.hypot(s.x-(bossM.x+60), s.y-(bossM.y+60)) < 80) hit = true; });
            if (hit) { bossM.asleep = false; bossM.shake = 40; bossM.lastShot = performance.now(); const pool = (gameDifficulty > 1) ? [0, 1, 3, 4, 5] : [0, 1, 3]; bossM.nextAttack = pool[Math.floor(Math.random() * pool.length)]; notify("¡LA SOMBRA SUPREMA HA DESPERTADO!"); }
        } else {
            let attackCooldown = Math.max(2000, 5000 - (gameDifficulty - 1) * 1000);
            const isEnraged = bossM.hp < bossM.maxHp * 0.3;
            if(isEnraged) attackCooldown *= 0.7;
            const timeSinceLast = performance.now() - bossM.lastShot;

            if (timeSinceLast > attackCooldown - 1000) {
                bossM.flicker = 2;
                ctx.save(); ctx.translate(bossM.x + 60, bossM.y + 60);
                const colors = ['#a855f7', '#ef4444', '#3b82f6', '#eab308', '#22c55e', '#06b6d4'];
                ctx.strokeStyle = colors[bossM.nextAttack] || '#fff';
                ctx.shadowBlur = 15; ctx.shadowColor = ctx.strokeStyle; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(0, 0, 80 * (1 - (attackCooldown - timeSinceLast)/1000), 0, Math.PI*2); ctx.stroke();
                ctx.restore();
            }

            if(timeSinceLast > attackCooldown) {
                const type = bossM.nextAttack; const bx = bossM.x + 60, by = bossM.y + 60, shotMult = isEnraged ? 2 : 1;
                if (type === 0) { const baseA = Math.atan2(plrM.y+25 - by, plrM.x+20 - bx); for(let i=-1; i<=1; i++) eProjectilesM.push({ type: 'boss_spell', x: bx, y: by, vx: Math.cos(baseA + i * 0.3)*8, vy: Math.sin(baseA + i * 0.3)*8 }); }
                else if (type === 1) { const count = 12 * shotMult; for(let i=0; i<count; i++) { const a = (i / count) * Math.PI * 2; eProjectilesM.push({ type: 'boss_spell', x: bx, y: by, vx: Math.cos(a)*6, vy: Math.sin(a)*6 }); } }
                else if (type === 2) { const count = 10 * shotMult; for(let i=0; i<count; i++) eProjectilesM.push({ type: 'boss_spell', x: 20040 + Math.random()*720, y: 50, vx: (Math.random()-0.5)*2, vy: 5 + Math.random()*3 }); }
                else if (type === 3) { const count = 8 * shotMult; for(let i=0; i<count; i++) { const a = (i / count) * Math.PI * 2; eProjectilesM.push({ type: 'boss_spell', x: bx, y: by, vx: Math.cos(a)*10, vy: Math.sin(a)*10 }); } }
                else if (type === 4) { for(let i=0; i<5 * shotMult; i++) setTimeout(() => { if(!gameActive || !bossM || window.jsActive===false) return; const a = Math.atan2(plrM.y+25 - (bossM.y+60), plrM.x+20 - (bossM.x+60)); eProjectilesM.push({ type: 'boss_spell', x: bossM.x+60, y: bossM.y+60, vx: Math.cos(a)*12, vy: Math.sin(a)*12, color: '#22c55e' }); }, i * 150); }
                else if (type === 5) { const count = 15 * shotMult; for(let i=0; i<count; i++) { const a = (i / 15) * Math.PI * 4; eProjectilesM.push({ type: 'boss_spell', x: bx, y: by, vx: Math.cos(a)*(4+i*0.2), vy: Math.sin(a)*(4+i*0.2), color: '#06b6d4' }); } }
                bossM.lastShot = performance.now(); bossM.attackCount++;
                if(bossM.attackCount % 4 === 3) bossM.nextAttack = 2; else { const pool = (gameDifficulty > 1) ? [0, 1, 3, 4, 5] : [0, 1, 3]; bossM.nextAttack = pool[Math.floor(Math.random() * pool.length)]; }
            }
        }
        if(plrM.invincibility <= 0 && rectIntersect(plrM.x+5, plrM.y+5, plrM.w-10, plrM.h-10, bossM.x+20, bossM.y+20, 80, 80)) dealPlayerDamage("¡La Sombra Suprema te ha aplastado!");
    }

    // Dibujo del Personaje (Animaciones Procedurales)
    if(plrM.invincibility > 0 && Math.floor(performance.now()/100)%2===0) { } 
    else {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(plrM.x + plrM.w/2, plrM.y + plrM.h, 15, 5, 0, 0, Math.PI*2); ctx.fill();
        let scaleX = 1.0, scaleY = 1.0, rotation = 0;
        if (plrM.jump) { scaleY = 1.0 + Math.min(Math.abs(plrM.vy) * 0.03, 0.4); scaleX = 1.0 / scaleY; rotation = plrM.vx * 0.05; }
        else if (plrM.landTimer > 0) { scaleY = 0.75; scaleX = 1.25; plrM.landTimer--; }
        else if (plrM.vx === 0) { const breath = Math.sin(plrM.idleTime * 4) * 0.03; scaleY = 1.0 + breath; scaleX = 1.0 - breath; }
        else { rotation = Math.PI * (plrM.vx / plrM.maxSpd) * 0.1; }
        ctx.translate(plrM.x + plrM.w/2, plrM.y + plrM.h/2); ctx.rotate(rotation);
        if(plrM.dir === 1) ctx.scale(-1, 1); 
        ctx.scale(scaleX, scaleY);
        if (spritesM.h) ctx.drawImage(spritesM.h, -plrM.w/2, -plrM.h/2, plrM.w, plrM.h);
        ctx.restore();
        if(plrM.invincibility > 0) { ctx.save(); ctx.translate(plrM.x + plrM.w/2, plrM.y + plrM.h/2); ctx.strokeStyle = '#3498db'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(performance.now()/100)*5, 0, Math.PI*2); ctx.stroke(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#3498db'; ctx.fill(); ctx.restore(); }
    }
    
    // Enemigos AI
    for(let i=enemiesM.length-1; i>=0; i--) {
        const e = enemiesM[i];
        if(e.x + e.w < camX - 100) { enemiesM.splice(i, 1); continue; }
        if(e.type === 'flyer') {
            const osc = Math.sin(performance.now()/300) * 2;
            const angle = Math.atan2(plrM.y+e.offset - e.y, plrM.x - e.x);
            let rx=0, ry=0;
            enemiesM.forEach(other => { if(other !== e && other.type === 'flyer') { const d = Math.hypot(e.x - other.x, e.y - other.y); if(d < 40) { rx += (e.x-other.x)/d * 2; ry += (e.y-other.y)/d * 2; } } });
            e.x += Math.cos(angle) * e.spd + rx; e.y += Math.sin(angle) * e.spd + osc + ry;
            if (spritesM.e) ctx.drawImage(spritesM.e, e.x, e.y, e.w, e.h);
            if(plrM.invincibility <= 0 && rectIntersect(plrM.x+8, plrM.y+8, plrM.w-16, plrM.h-16, e.x+5, e.y+5, e.w-10, e.h-10)) dealPlayerDamage("¡Acecho cercano!");
        } else if(e.type === 'archer') {
            const p = platformsM.find(plat => e.pX === plat.x); if(p && p.falling) e.y += 10;
            if (spritesM.e) { ctx.filter = 'hue-rotate(280deg)'; ctx.drawImage(spritesM.e, e.x, e.y, e.w, e.h); ctx.filter = 'none'; }
            if(performance.now() - e.lastShot > 2800 && Math.abs(plrM.x - e.x) < 600) { const a = Math.atan2(plrM.y+20 - (e.y+20), plrM.x+20 - (e.x+20)); eProjectilesM.push({ type: 'spell', x: e.x+20, y: e.y+20, vx: Math.cos(a)*6, vy: Math.sin(a)*6 }); e.lastShot = performance.now(); }
            if(plrM.invincibility <= 0 && rectIntersect(plrM.x+8, plrM.y+8, plrM.w-16, plrM.h-16, e.x+5, e.y+5, e.w-10, e.h-10)) dealPlayerDamage("Contacto tenebroso.");
        }
    }

    eProjectilesM = eProjectilesM.filter(p => {
        p.x += p.vx; p.y += p.vy;
        ctx.save(); ctx.fillStyle = p.color || (p.type==='boss_spell' ? '#f472b6' : '#9333ea'); ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle;
        const r = p.type==='boss_spell'?12:8; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI*2); ctx.fill(); ctx.restore();
        if(plrM.invincibility <= 0 && rectIntersect(plrM.x+5, plrM.y+5, plrM.w-10, plrM.h-10, p.x-r, p.y-r, r*2, r*2)) { dealPlayerDamage("¡Hechizo directo!"); return false; }
        let hitP = false; platformsM.forEach(plat => { if(!plat.falling && p.x > plat.x && p.x < plat.x+plat.w && p.y > plat.y && p.y < plat.y+plat.h) hitP = true; });
        if(hitP || Math.abs(p.x - camX) > 1200 || p.y > 600 || p.y < -200) return false;
        return true;
    });

    function dealPlayerDamage(msg) {
        if(bossM && plrM.lives > 1) { plrM.lives--; plrM.invincibility = 3.0; notify(`¡GOLPE! Te quedan ${plrM.lives} vidas`); }
        else endGame(msg);
    }

    spellsM.forEach((s, idx) => {
        s.x += s.vx; ctx.fillStyle = '#60a5fa'; ctx.shadowBlur = 15; ctx.shadowColor = '#60a5fa'; ctx.beginPath(); ctx.arc(s.x, s.y, 20, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
        enemiesM.forEach((e, ei) => { if(Math.hypot(s.x-e.x, s.y-e.y) < (e.type==='flyer'?35:45)) { enemiesM.splice(ei,1); spellsM.splice(idx,1); score+=100; } });
        platformsM.forEach(plat => { if(!plat.falling && s.x > plat.x && s.x < plat.x+plat.w && s.y > plat.y && s.y < plat.y+plat.h) spellsM.splice(idx, 1); });
        if(bossM && Math.hypot(s.x-bossM.x-50, s.y-bossM.y-50) < 60) { bossM.hp -= 150; bossM.flicker=5; spellsM.splice(idx,1); if(bossM.hp<=0) winGame(); }
        if(Math.abs(s.x - camX) > 1000) spellsM.splice(idx, 1);
    });

    for(let i=particlesM.length-1; i>=0; i--) { const p = particlesM[i]; p.x += p.vx; p.y += p.vy; p.life -= 0.05; if(p.life <= 0) particlesM.splice(i, 1); else { ctx.globalAlpha = p.life; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * p.life, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1.0; } }

    ctx.restore();
    if (bossM) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(200, 20, 400, 10);
        ctx.fillStyle = '#9333ea'; ctx.fillRect(200, 20, 400 * (bossM.hp/bossM.maxHp), 10);
        ctx.fillStyle = 'white'; ctx.font = '12px Cinzel'; ctx.fillText("SOMBRA SUPREMA", 200, 15);
        ctx.fillStyle = 'white'; ctx.font = 'bold 20px Inter'; ctx.fillText('❤️'.repeat(plrM.lives), 20, 30);
    }
    document.getElementById('generalStats').innerText = `SCORE: ${score}`;
    if(flashM > 0) { ctx.fillStyle = `rgba(255,255,255,${flashM})`; ctx.fillRect(0,0,800,400); }
    loopId = requestAnimationFrame(mysticLoop);
}

// --- 4. IMPERIO MEDIEVAL ---
let impS = {}, impI={};
const IMP_B = {
    TC: { n:'Centro Urbano', hp:3000, size:130, sx:0, sy:0, cost:{f:0,w:0,g:0} },
    FARM: { n:'Granja', hp:500, size:70, sx:512, sy:512, cost:{w:100}, res:2 },
    BARR: { n:'Cuartel', hp:1200, size:90, sx:512, sy:0, cost:{w:150,g:60} },
    TEMP: { n:'Templo', hp:1000, size:90, sx:0, sy:512, cost:{w:100,g:200} }
};

function initImperio() {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    document.getElementById('imperio-hud-top').style.display='flex';
    document.getElementById('imperio-hud-bottom').style.display='block';
    document.getElementById('generalStats').style.display='none';
    impS = { res: {f:1000, w:500, g:400, fav:0}, timer: 300, age: 0, buildings: [{type:'TC', x:canvas.width/2-65, y:canvas.height/2-65, hp:3000, id:'start'}], units: [], enemies: [], selected: null, isPlacing: null, mouse: {x:0,y:0}, lastTick: performance.now(), wave: 0 };
    const I = {t: 'assets/games/terrain.png', b: 'assets/games/buildings.png'}; // Rutas corregidas
    Object.entries(I).forEach(([k,v]) => { const img = new Image(); img.src = v; impI[k] = img; });
    window.onmousedown = e => { if(!gameActive || currentGame !== 'Imperio Medieval' || window.jsActive===false) return; const r = canvas.getBoundingClientRect(), mx = e.clientX-r.left, my = e.clientY-r.top; if(e.button===0) { if(impS.isPlacing) { const d = IMP_B[impS.isPlacing]; if(impS.res.f >= (d.cost.f||0) && impS.res.w >= (d.cost.w||0) && impS.res.g >= (d.cost.g||0)) { impS.res.f -= (d.cost.f||0); impS.res.w -= (d.cost.w||0); impS.res.g -= (d.cost.g||0); impS.buildings.push({type:impS.isPlacing, x:mx-d.size/2, y:my-d.size/2, hp:d.hp, id:Date.now()}); impS.isPlacing = null; updateImpHUD(); } else notify("Sin recursos"); } else { impS.selected = impS.units.find(u => Math.hypot(u.x-mx, u.y-my)<20) || impS.buildings.find(b => { const s = IMP_B[b.type].size; return mx > b.x && mx < b.x+s && my > b.y && my < b.y+s; }); updateImpHUD(); } } };
    window.oncontextmenu = e => { e.preventDefault(); if(impS.selected && impS.units.includes(impS.selected) && window.jsActive!==false) impS.selected.target = {x:e.clientX, y:e.clientY}; };
    window.onmousemove = e => { if(window.jsActive!==false) impS.mouse = {x:e.clientX, y:e.clientY}; };
    updateImpHUD(); impLoop();
}

function trainImp(t) { if(window.jsActive===false) return; const c = t==='VIL'?50:70; if(impS.res.f<c) return notify("Falta alimento"); impS.res.f-=c; const tc = impS.buildings[0]; impS.units.push({type:t, x:tc.x+70, y:tc.y+150, hp:100, id:Date.now()}); updateImpHUD(); }
function ageUpImp() { if(window.jsActive===false) return; const cost = [500, 800, 1500][impS.age]; if(impS.res.f >= cost) { impS.res.f -= cost; impS.age++; document.getElementById('imp-info').innerText = 'EDAD ' + ["CLÁSICA","HEROICA","MÍTICA"][impS.age-1]; notify("¡EDAD AVANZADA!"); updateImpHUD(); } }
function powerImp() { if(window.jsActive===false) return; if (impS.res.fav < 50) return notify("Falta Favor (50)"); let target = impS.enemies.find(e => Math.hypot(e.x-impS.mouse.x, e.y-impS.mouse.y) < 100); if(target) { impS.res.fav -= 50; target.hp -= 2000; notify("¡PODER DE ZEUS!"); } }

function updateImpHUD() {
    if(window.jsActive === false) return;
    document.getElementById('res-f').innerText = Math.floor(impS.res.f); document.getElementById('res-w').innerText = Math.floor(impS.res.w); document.getElementById('res-g').innerText = Math.floor(impS.res.g); document.getElementById('res-fav').innerText = Math.floor(impS.res.fav); const m = Math.floor(impS.timer/60), s = Math.floor(impS.timer%60); document.getElementById('imp-timer').innerText = `${m}:${s.toString().padStart(2,'0')}`;
    const act = document.getElementById('imperio-actions'); act.innerHTML = '';
    const add = (n, cb) => { const b = document.createElement('div'); b.className='action-btn'; b.innerText=n; b.onclick=e=>{e.stopPropagation();cb();}; act.appendChild(b); };
    const sn = document.getElementById('imp-sel-name'), sh = document.getElementById('imp-sel-hp');
    if (impS.selected) { const s = impS.selected; if (impS.buildings.includes(s)) { sn.innerText = IMP_B[s.type].n.toUpperCase(); sh.innerText = `SALUD: ${Math.floor(s.hp)}`; if(s.type==='TC') { add("ALDEANO (50F)", ()=>trainImp('VIL')); if(impS.age<3) add("EDAD", ageUpImp); } else if(s.type==='BARR') add("SOLDADO (70F)", ()=>trainImp('SOL')); } else { sn.innerText = s.type==='VIL'?'ALDEANO':'SOLDADO'; sh.innerText = `SALUD: ${Math.floor(s.hp)}`; } }
    else { sn.innerText = "OLIMPO"; sh.innerText = "Tiempos de gloria"; add("GRANJA (100W)", ()=>impS.isPlacing='FARM'); if(impS.age>=1) { add("CUARTEL (150W)", ()=>impS.isPlacing='BARR'); add("TEMPLO (200G)", ()=>impS.isPlacing='TEMP'); } if(impS.age>=2) add("⚡ ZEUS (50Fav)", powerImp); }
}

function spawnImpWave() { if(window.jsActive===false) return; impS.wave++; notify(`¡OLEADA ${impS.wave}!`); for(let i=0; i<5+impS.wave*2; i++) { const side = Math.floor(Math.random()*4); let x,y; if(side===0){x=Math.random()*canvas.width; y=-50;} else if(side===1){x=canvas.width+50;y=Math.random()*canvas.height;} else if(side===2){x=Math.random()*canvas.width;y=canvas.height+50;} else {x=-50;y=Math.random()*canvas.height;} impS.enemies.push({x,y,hp:100+impS.wave*50, att:10+impS.wave*5, spd:40+impS.wave, id:Date.now()}); } }

function impLoop(t) {
    if(!gameActive) return;
    if(window.jsActive === false) return loopId = requestAnimationFrame(impLoop);
    const dt = (t - impS.lastTick)/1000; impS.lastTick = t;
    if(impS.timer > 0) { impS.timer -= dt; if(impS.timer <= 0) { impS.timer = 0; spawnImpWave(); } } else if(Math.floor(t/1000)%60===0 && Math.floor((t-dt*1000)/1000)%60!==0) spawnImpWave();
    impS.buildings.forEach(b => { if(b.type==='FARM') impS.res.f+=1.5*dt; else if(b.type==='TEMP') impS.res.fav+=0.4*dt; });
    const v = impS.units.filter(u=>u.type==='VIL').length; impS.res.w+=v*0.4*dt; impS.res.g+=v*0.2*dt;
    impS.units.forEach(u => { if(u.target) { const d = Math.hypot(u.target.x-u.x, u.target.y-u.y); if(d>5) { const a = Math.atan2(u.target.y-u.y, u.target.x-u.x); u.x+=Math.cos(a)*80*dt; u.y+=Math.sin(a)*80*dt; } } });
    impS.enemies.forEach(e => { let target = null, minDist = Infinity; impS.buildings.forEach(b => { const d = Math.hypot(b.x+IMP_B[b.type].size/2-e.x, b.y+IMP_B[b.type].size/2-e.y); if(d<minDist){minDist=d; target=b;} }); if(target) { const sz = IMP_B[target.type].size; if(minDist > sz/2+10) { const a=Math.atan2(target.y+sz/2-e.y, target.x+sz/2-e.x); e.x+=Math.cos(a)*e.spd*dt; e.y+=Math.sin(a)*e.spd*dt; } else { target.hp -= e.att*dt; if(target.hp<=0) { impS.buildings = impS.buildings.filter(b=>b.id!==target.id); if(target.type==='TC') endGame("Tu capital ha caído."); } } } impS.units.filter(u=>u.type==='SOL').forEach(u => { if(Math.hypot(u.x-e.x, u.y-e.y)<30) { e.hp-=40*dt; u.hp-=e.att*dt; } }); });
    impS.enemies = impS.enemies.filter(e=>e.hp>0); impS.units = impS.units.filter(u=>u.hp>0);
    updateImpHUD(); drawImp(); loopId = requestAnimationFrame(impLoop);
}

function drawImp() {
    if(window.jsActive === false) return;
    ctx.clearRect(0,0,canvas.width,canvas.height); if(impI.t) ctx.fillStyle = ctx.createPattern(impI.t, 'repeat'); else ctx.fillStyle='#2d5a27'; ctx.fillRect(0,0,canvas.width,canvas.height);
    impS.buildings.forEach(b => { const d = IMP_B[b.type]; if(impI.b) ctx.drawImage(impI.b, d.sx, d.sy, 512, 512, b.x, b.y, d.size, d.size); ctx.fillStyle='white'; ctx.fillText(d.n, b.x, b.y-5); ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(b.x, b.y-12, d.size, 4); ctx.fillStyle='#2ecc71'; ctx.fillRect(b.x, b.y-12, (b.hp/d.hp)*d.size, 4); if(impS.selected === b) { ctx.strokeStyle='gold'; ctx.strokeRect(b.x-2, b.y-2, d.size+4, d.size+4); } });
    impS.units.forEach(u => { ctx.beginPath(); ctx.arc(u.x, u.y, 8, 0, Math.PI*2); ctx.fillStyle=u.type==='VIL'?'#4a90e2':'#f1c40f'; ctx.fill(); if(impS.selected === u) { ctx.beginPath(); ctx.arc(u.x, u.y, 12, 0, Math.PI*2); ctx.strokeStyle='gold'; ctx.stroke(); } });
    impS.enemies.forEach(e => { ctx.beginPath(); ctx.arc(e.x, e.y, 10, 0, Math.PI*2); ctx.fillStyle='red'; ctx.fill(); });
    if (impS.isPlacing) { const d = IMP_B[impS.isPlacing]; ctx.globalAlpha=0.5; if(impI.b) ctx.drawImage(impI.b, d.sx, d.sy, 512, 512, impS.mouse.x-d.size/2, impS.mouse.y-d.size/2, d.size, d.size); ctx.globalAlpha=1.0; }
}

// --- SHARED END GAME ---
function endGame(msg) {
    if(window.jsActive === false) return;
    gameActive = false; trackLoss();
    const p = document.getElementById('gameOverPanel');
    document.getElementById('retryBtn').innerText = "REINTENTAR";
    document.getElementById('goTitle').innerText = "¡FIN DEL JUEGO!";
    document.getElementById('goMsg').innerText = msg;
    document.getElementById('goScoreDisplay').innerText = `Puntaje Final: ${score}`;
    p.style.display = 'block';
}

function winGame() {
    if(window.jsActive === false) return;
    gameActive = false; trackWin(); bossRematchReady = true; gameDifficulty++;
    const p = document.getElementById('gameOverPanel');
    document.getElementById('retryBtn').innerText = "ACEPTAR REVANCHA";
    document.getElementById('goTitle').innerText = `¡DIOS CAÍDO! (Lv. ${gameDifficulty-1})`;
    document.getElementById('goMsg').innerText = "EL JEFE EXCLAMA: '¿Crees que esto ha terminado? Mi oscuridad es eterna... ¡Te reto a una REVANCHA si te atreves!'";
    score += 2000;
    document.getElementById('goScoreDisplay').innerText = `Puntaje Final: ${score}`;
    p.style.display = 'block';
}
