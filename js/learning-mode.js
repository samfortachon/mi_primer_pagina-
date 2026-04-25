/**
 * Panel de Aprendizaje - Lógica Core
 * Este script permite apagar/prender las 3 capas de la web para aprender qué hace cada una.
 */

window.jsActive = true;

function initLearningMode() {
    const panel = document.createElement('div');
    panel.id = 'learning-controls';
    panel.innerHTML = `
        <h4>Modo Aprendizaje</h4>
        <button class="control-btn btn-html" id="toggle-html" onclick="toggleHTML()">
            <span>ESTRUCTURA (HTML)</span>
            <div class="status-dot"></div>
        </button>
        <button class="control-btn btn-css" id="toggle-css" onclick="toggleCSS()">
            <span>DISEÑO (CSS)</span>
            <div class="status-dot"></div>
        </button>
        <button class="control-btn btn-js" id="toggle-js" onclick="toggleJS()">
            <span>LÓGICA (JS)</span>
            <div class="status-dot"></div>
        </button>
        <p style="margin: 5px 0 0; font-size: 10px; color: #94a3b8; text-align: center;">
            Prueba a apagar cada uno
        </p>
    `;
    document.body.appendChild(panel);
}

function toggleHTML() {
    const btn = document.getElementById('toggle-html');
    const content = document.querySelector('.main-card') || document.querySelector('.container') || document.querySelector('.gallery');
    const stats = document.getElementById('playerStats') || document.getElementById('homeStats');
    
    btn.classList.toggle('off');
    
    const isOff = btn.classList.contains('off');
    if (content) content.style.display = isOff ? 'none' : '';
    if (stats) stats.style.display = isOff ? 'none' : '';
    
    // Si quitamos el HTML, mostramos un mensaje de "vacío"
    let placeholder = document.getElementById('html-placeholder');
    if (isOff) {
        if (!placeholder) {
            placeholder = document.createElement('div');
            placeholder.id = 'html-placeholder';
            placeholder.style.cssText = 'color: white; text-align: center; margin-top: 100px; font-family: monospace;';
            placeholder.innerHTML = '<h1>[Cuerpo del HTML oculto]</h1><p>Sin HTML, la página no tiene contenido que mostrar.</p>';
            document.body.appendChild(placeholder);
        }
    } else if (placeholder) {
        placeholder.remove();
    }
}

function toggleCSS() {
    const btn = document.getElementById('toggle-css');
    btn.classList.toggle('off');
    
    const isOff = btn.classList.contains('off');
    
    // Buscamos todas las hojas de estilo excepto la del panel de aprendizaje
    for (let i = 0; i < document.styleSheets.length; i++) {
        const sheet = document.styleSheets[i];
        const href = sheet.href || '';
        // No apagar el estilo del panel ni el de las fuentes de google
        if (!href.includes('learning-mode.css') && !href.includes('fonts.googleapis')) {
            sheet.disabled = isOff;
        }
        // También apagar estilos internos si los hay
        if (sheet.ownerNode.tagName === 'STYLE' && sheet.ownerNode.id !== 'learning-styles') {
            sheet.disabled = isOff;
        }
    }
}

function toggleJS() {
    const btn = document.getElementById('toggle-js');
    btn.classList.toggle('off');
    
    window.jsActive = !btn.classList.contains('off');
    
    if (!window.jsActive) {
        console.warn("JavaScript ha sido pausado desde el panel de aprendizaje.");
        // Si estamos en el portal de juegos, podríamos mostrar una notificación
        if (typeof notify === 'function') notify("¡JavaScript Detenido! Nada funcionará.");
    } else {
        if (typeof notify === 'function') notify("¡JavaScript Activado!");
    }
}

// Iniciar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initLearningMode);
