// Cartes dessinées de la tablette causale (canevas 2D), dans le style du jeu :
// fond bleu nuit à pois, boutons lumineux (mêmes couleurs que tablette.css).
// - TabletCard.drawCard(ctx, width, height) : motif seul, sans texte ni solution
//   (sert à générer l'image d'aperçu des liens, images/tablette-og.png) ;
// - TabletCard.drawCard(ctx, width, height, { label, time, highlight, footer }) :
//   carte d'un résultat, jointe au partage sur téléphone.
// Aucune flèche de la solution n'est jamais dessinée.
(function (root) {
    'use strict';

    const LIGHTS = {
        off: { stops: [[0, '#3b5067'], [.45, '#202e40'], [1, '#101b2a']], border: '#8293a8', lit: false },
        on: { stops: [[0, '#e0e7ef'], [.65, '#cdd8e4'], [1, '#b7c7d8']], border: '#d7e3ef', lit: true, glow: 'rgba(209, 223, 237, .55)' },
        'interv-off': { stops: [[0, '#793d40'], [.5, '#4b1c26'], [1, '#2e101c']], border: '#c77d80', lit: false, lock: '#fce9e3' },
        'interv-on': { stops: [[0, '#f0b5a9'], [.6, '#e18b7e'], [1, '#c55c54']], border: '#efb3a8', lit: true, glow: 'rgba(224, 120, 104, .7)', lock: '#632d35' }
    };
    // Verrou de l'intervention (même tracé que l'icône du jeu, repère 24 × 24).
    const LOCK = ['M7 10h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M8 10V7a4 4 0 0 1 8 0v3', 'M12 14v3'];

    function drawLight(ctx, x, y, r, state) {
        const style = LIGHTS[state];
        ctx.save();
        ctx.shadowColor = style.lit ? style.glow : 'rgba(0, 0, 0, .45)';
        ctx.shadowBlur = style.lit ? r * .9 : r * .32;
        ctx.shadowOffsetY = style.lit ? 0 : r * .13;
        // Allumé : lumière centrée ; éteint : reflet en haut à gauche.
        const gradient = style.lit
            ? ctx.createRadialGradient(x - r * .04, y - r * .12, 0, x, y, r)
            : ctx.createRadialGradient(x - r * .2, y - r * .6, 0, x - r * .2, y - r * .6, r * 1.7);
        style.stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = Math.max(1.5, r * .053);
        ctx.strokeStyle = style.border;
        ctx.stroke();
        if (!style.lit) {
            const shine = ctx.createLinearGradient(x, y - r * .8, x, y - r * .24);
            shine.addColorStop(0, 'rgba(255, 255, 255, .19)');
            shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.beginPath();
            ctx.ellipse(x, y - r * .52, r * .56, r * .28, 0, 0, 2 * Math.PI);
            ctx.fillStyle = shine;
            ctx.fill();
        }
        if (style.lock && typeof Path2D !== 'undefined') {
            const size = r * 16 / 38;
            ctx.translate(x - size / 2, y + r - r * 12 / 38 - size);
            ctx.scale(size / 24, size / 24);
            ctx.lineWidth = 1.8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = style.lock;
            LOCK.forEach(path => ctx.stroke(new Path2D(path)));
        }
        ctx.restore();
    }

    function drawBackground(ctx, width, height) {
        ctx.fillStyle = '#111f32';
        ctx.fillRect(0, 0, width, height);
        const glow = ctx.createRadialGradient(width / 2, height * .4, 0, width / 2, height * .4, Math.max(width, height) * .6);
        glow.addColorStop(0, '#1d3450');
        glow.addColorStop(1, 'rgba(29, 52, 80, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
        const step = Math.round(width / 50);
        ctx.fillStyle = 'rgba(139, 171, 197, .16)';
        for (let y = step / 2; y < height; y += step) {
            for (let x = step / 2; x < width; x += step) {
                ctx.beginPath();
                ctx.arc(x, y, Math.max(1, width / 1200), 0, 2 * Math.PI);
                ctx.fill();
            }
        }
    }

    // Une couronne de boutons, quelques-uns allumés ou en intervention (motif décoratif).
    function drawRing(ctx, cx, cy, rx, ry, r, states) {
        states.forEach((state, index) => {
            const angle = -Math.PI / 2 + index * 2 * Math.PI / states.length;
            drawLight(ctx, cx + rx * Math.cos(angle), cy + ry * Math.sin(angle), r, state);
        });
    }

    // Flèche d'hypothèse en pointillés orange, comme pendant le tracé dans le jeu.
    function drawDraftArrow(ctx, from, to, bend, scale) {
        const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy);
        const cx = (from.x + to.x) / 2 - dy / length * bend, cy = (from.y + to.y) / 2 + dx / length * bend;
        ctx.save();
        ctx.strokeStyle = '#f2b66d';
        ctx.fillStyle = '#f2b66d';
        ctx.lineWidth = 3 * scale;
        ctx.setLineDash([12 * scale, 10 * scale]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(cx, cy, to.x, to.y);
        ctx.stroke();
        const angle = Math.atan2(to.y - cy, to.x - cx), head = 18 * scale;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(to.x, to.y);
        ctx.lineTo(to.x - head * Math.cos(angle - .45), to.y - head * Math.sin(angle - .45));
        ctx.lineTo(to.x - head * Math.cos(angle + .45), to.y - head * Math.sin(angle + .45));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    const RING = ['on', 'off', 'interv-on', 'off', 'off', 'on', 'off', 'interv-off', 'off'];

    function drawCard(ctx, width, height, text = null) {
        const scale = width / 1200;
        drawBackground(ctx, width, height);
        if (!text) {
            // Aperçu des liens : motif centré, qui reste entier si l'application recadre l'image en carré.
            const cx = width / 2, cy = height / 2, rx = 250 * scale, ry = 205 * scale, r = 46 * scale;
            const point = index => {
                const angle = -Math.PI / 2 + index * 2 * Math.PI / RING.length;
                return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
            };
            const from = point(2), to = point(5);
            const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy);
            const gap = r + 14 * scale;
            drawDraftArrow(ctx, { x: from.x + dx / length * gap, y: from.y + dy / length * gap },
                { x: to.x - dx / length * gap, y: to.y - dy / length * gap }, -40 * scale, scale);
            drawRing(ctx, cx, cy, rx, ry, r, RING);
            return;
        }
        // Carte d'un résultat : texte à gauche, petite couronne de boutons à droite.
        drawRing(ctx, 930 * scale, 315 * scale, 150 * scale, 150 * scale, 40 * scale,
            ['on', 'off', 'interv-on', 'off', 'on', 'off', 'interv-off']);
        const left = 90 * scale;
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#bacade';
        ctx.font = `600 ${38 * scale}px Inter, "Segoe UI", sans-serif`;
        ctx.fillText(text.label || '', left, 205 * scale, 640 * scale);
        ctx.fillStyle = '#f3f7fc';
        ctx.font = `700 ${170 * scale}px Inter, "Segoe UI", sans-serif`;
        ctx.fillText(text.time || '', left, 375 * scale, 640 * scale);
        if (text.highlight) {
            ctx.fillStyle = '#f8d978';
            ctx.font = `700 ${42 * scale}px Inter, "Segoe UI", sans-serif`;
            ctx.fillText(text.highlight, left, 445 * scale, 640 * scale);
        }
        ctx.fillStyle = '#8fa6c2';
        ctx.font = `600 ${30 * scale}px Inter, "Segoe UI", sans-serif`;
        ctx.fillText(text.footer || '', left, 560 * scale, 640 * scale);
    }

    root.TabletCard = Object.freeze({ drawCard });
})(window);
