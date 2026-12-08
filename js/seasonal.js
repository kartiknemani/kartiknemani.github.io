/* ==========================================================================
       SEASON CONTROLLER
       To switch seasons, simply change ACTIVE_SEASON below:
       'SPRING' | 'SUMMER' | 'FALL' | 'WINTER' | 'RAIN'
       ========================================================================== */
    const ACTIVE_SEASON = 'WINTER';

    const fxCanvas = document.getElementById('fxCanvas');
    const fxCtx = fxCanvas.getContext('2d');
    const seasonBtn = document.getElementById('seasonToggleBtn');

    function resizeFxCanvas() {
        if (!fxCanvas) return;
        fxCanvas.width = window.innerWidth;
        fxCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeFxCanvas);
    resizeFxCanvas();

    function toggleActiveSeason() {
        switch (ACTIVE_SEASON) {
            case 'SPRING': toggleBlossoms(); break;
            case 'SUMMER': toggleSummer(); break;
            case 'FALL':   toggleFallLeaves(); break;
            case 'WINTER': toggleSnow(); break;
            case 'RAIN':   cycleRainIntensity(); break;
        }
    }

    /* ==========================================================================
       SEASON 3: FALL / AUTUMN LEAVES SIMULATION (ACTIVE)
       Features:
       - 4 Leaf Types: Maple, Oak, Birch, Willow
       - Rich Palette: Scarlet, Amber, Ochre, Golden Harvest, Russet
       - Aerodynamics: Sinusoidal horizontal sway + 3D tumbling (pitch/roll) + wind gusts
       ========================================================================== */
    let isFallRunning = false;
    let fallAnimationId = null;
    let leaves = [];
    let leafWind = 0;
    let targetLeafWind = 0;
    let leafGustTimer = null;

    const FALL_PALETTE = [
        '#922B21', // Deep Crimson
        '#B03A2E', // Scarlet Red
        '#C0392B', // Maple Vermilion
        '#D35400', // Burnt Amber
        '#E67E22', // Autumn Orange
        '#F39C12', // Golden Harvest
        '#B7950B', // Rich Ochre
        '#7E5109'  // Rust Brown
    ];

    const LEAF_SHAPES = ['maple', 'oak', 'birch', 'willow'];

    class FallLeaf {
        constructor(isInitial = false) {
            this.reset(isInitial);
        }

        reset(isInitial = false) {
            this.shape = LEAF_SHAPES[Math.floor(Math.random() * LEAF_SHAPES.length)];
            this.color = FALL_PALETTE[Math.floor(Math.random() * FALL_PALETTE.length)];

            // Depth perception (0.4 = far background, 1.0 = foreground)
            this.depth = Math.random() * 0.6 + 0.4;
            this.size = (Math.random() * 11 + 14) * this.depth;

            this.x = Math.random() * (fxCanvas.width + 400) - 200;
            this.y = isInitial ? Math.random() * fxCanvas.height : -Math.random() * 100 - 30;

            // Realistic terminal velocity: ~1.0 to 2.2 px/frame
            this.vy = (Math.random() * 0.9 + 1.1) * this.depth;

            // Horizontal sway
            this.swaySpeed = Math.random() * 0.025 + 0.015;
            this.swayPhase = Math.random() * Math.PI * 2;
            this.swayAmp = Math.random() * 1.8 + 1.0;

            // 3D rotation & flutter
            this.angle = Math.random() * Math.PI * 2;
            this.angularSpeed = (Math.random() - 0.5) * 0.028;
            this.flipAngle = Math.random() * Math.PI * 2;
            this.flipSpeed = Math.random() * 0.035 + 0.018;

            this.alpha = this.depth * 0.35 + 0.65;
        }

        update() {
            this.swayPhase += this.swaySpeed;
            this.angle += this.angularSpeed;
            this.flipAngle += this.flipSpeed;

            // Aerodynamic drift: horizontal sway + wind gust
            const sway = Math.sin(this.swayPhase) * this.swayAmp;
            this.x += sway + (leafWind * this.depth);
            this.y += this.vy;

            // Reset when reaching bottom or out of bounds
            if (this.y > fxCanvas.height + 60 || this.x < -250 || this.x > fxCanvas.width + 250) {
                this.reset(false);
            }
        }

        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);

            // 3D roll/flip compression
            const cosRoll = Math.cos(this.flipAngle);
            ctx.scale(1, Math.max(0.12, Math.abs(cosRoll)));

            ctx.globalAlpha = this.alpha;
            ctx.fillStyle = this.color;
            ctx.strokeStyle = 'rgba(0,0,0,0.18)';
            ctx.lineWidth = 0.7;

            ctx.beginPath();
            const s = this.size;

            if (this.shape === 'maple') {
                // 5-lobed maple leaf
                ctx.moveTo(0, -s);
                ctx.bezierCurveTo(s * 0.25, -s * 0.6, s * 0.8, -s * 0.6, s * 0.8, -s * 0.3);
                ctx.bezierCurveTo(s * 0.5, -s * 0.1, s * 0.9, s * 0.2, s * 0.6, s * 0.5);
                ctx.bezierCurveTo(s * 0.3, s * 0.4, s * 0.1, s * 0.8, 0, s);
                ctx.bezierCurveTo(-s * 0.1, s * 0.8, -s * 0.3, s * 0.4, -s * 0.6, s * 0.5);
                ctx.bezierCurveTo(-s * 0.9, s * 0.2, -s * 0.5, -s * 0.1, -s * 0.8, -s * 0.3);
                ctx.bezierCurveTo(-s * 0.8, -s * 0.6, -s * 0.25, -s * 0.6, 0, -s);
            } else if (this.shape === 'oak') {
                // Lobed oak leaf
                ctx.moveTo(0, -s);
                ctx.bezierCurveTo(s * 0.4, -s * 0.8, s * 0.5, -s * 0.5, s * 0.2, -s * 0.3);
                ctx.bezierCurveTo(s * 0.6, -s * 0.2, s * 0.6, s * 0.2, s * 0.2, s * 0.4);
                ctx.bezierCurveTo(s * 0.4, s * 0.6, s * 0.2, s * 0.9, 0, s);
                ctx.bezierCurveTo(-s * 0.2, s * 0.9, -s * 0.4, s * 0.6, -s * 0.2, s * 0.4);
                ctx.bezierCurveTo(-s * 0.6, s * 0.2, -s * 0.6, -s * 0.2, -s * 0.2, -s * 0.3);
                ctx.bezierCurveTo(-s * 0.5, -s * 0.5, -s * 0.4, -s * 0.8, 0, -s);
            } else if (this.shape === 'birch') {
                // Teardrop birch leaf
                ctx.moveTo(0, -s);
                ctx.quadraticCurveTo(s * 0.7, -s * 0.3, s * 0.5, s * 0.4);
                ctx.quadraticCurveTo(s * 0.2, s * 0.8, 0, s);
                ctx.quadraticCurveTo(-s * 0.2, s * 0.8, -s * 0.5, s * 0.4);
                ctx.quadraticCurveTo(-s * 0.7, -s * 0.3, 0, -s);
            } else {
                // Slender willow leaf
                ctx.moveTo(0, -s * 1.25);
                ctx.quadraticCurveTo(s * 0.35, 0, 0, s * 1.25);
                ctx.quadraticCurveTo(-s * 0.35, 0, 0, -s * 1.25);
            }

            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Central vein highlight
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.moveTo(0, -s * 0.75);
            ctx.lineTo(0, s * 0.75);
            ctx.stroke();

            ctx.restore();
        }
    }

    function scheduleLeafGust() {
        if (!isFallRunning) return;
        const wait = Math.random() * 4500 + 3500;
        leafGustTimer = setTimeout(() => {
            if (!isFallRunning) return;
            targetLeafWind = (Math.random() - 0.45) * 2.5;
            scheduleLeafGust();
        }, wait);
    }

    function updateAndRenderLeaves() {
        if (!isFallRunning) return;
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

        leafWind += (targetLeafWind - leafWind) * 0.02;

        for (let i = 0; i < leaves.length; i++) {
            leaves[i].update();
            leaves[i].draw(fxCtx);
        }

        fallAnimationId = requestAnimationFrame(updateAndRenderLeaves);
    }

    function toggleFallLeaves() {
        isFallRunning = !isFallRunning;
        if (isFallRunning) {
            seasonBtn.classList.add('fall-active');
            seasonBtn.innerHTML = '<span>🍂</span> Pause Fall';
            fxCanvas.style.display = 'block';

            const COUNT = 35; // Readable and pleasant without clutter
            leaves = [];
            for (let i = 0; i < COUNT; i++) {
                leaves.push(new FallLeaf(true));
            }

            leafWind = 0;
            targetLeafWind = 0.6;
            scheduleLeafGust();
            fallAnimationId = requestAnimationFrame(updateAndRenderLeaves);
        } else {
            seasonBtn.classList.remove('fall-active');
            seasonBtn.innerHTML = '<span>🍁</span> Fall Foliage';
            fxCanvas.style.display = 'none';

            if (fallAnimationId) {
                cancelAnimationFrame(fallAnimationId);
                fallAnimationId = null;
            }
            clearTimeout(leafGustTimer);
            leaves = [];
            fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        }
    }

    /* ==========================================================================
       DIMMED SEASONS (Ordered: Spring -> Summer -> Winter -> Rain)
       All preserved and ready to plug in when ACTIVE_SEASON is changed.
       ========================================================================== */

    /* --- SEASON 1: SPRING BLOSSOMS (DIMMED) --- */
    function toggleBlossoms() {
        console.log("Spring blossoms mode is currently dimmed.");
    }

    /* --- SEASON 2: SUMMER VIBES (DIMMED) --- */
    function toggleSummer() {
        console.log("Summer vibes mode is currently dimmed.");
    }

/* --- SEASON 4: WINTER SNOW (ACTIVE) --- */
let isWinterRunning = false, winterAnimId = null, flakes = [];
let snowWind = 0, targetSnowWind = 0, snowGustTimer = null;
let ground = [], balls = [], heldBall = null, buildMode = false, buildBtn = null, frameCount = 0;

const COL = 4;
const BASE_CAP = 10;
const EDGE_CAP = 110;
const EDGE_REACH = 170;
const ACCUM = 4;
const FLAKE_COUNT = 140;

function initGround() {
    ground = new Array(Math.ceil(fxCanvas.width / COL) + 1).fill(0);
    balls = [];
}
function capAt(i) {
    const x = i * COL, d = Math.min(x, fxCanvas.width - x);
    const f = Math.max(0, 1 - d / EDGE_REACH);
    return BASE_CAP + EDGE_CAP * f * f;
}
function colOf(x) { return Math.max(0, Math.min(ground.length - 1, Math.round(x / COL))); }
function groundAt(x) { return ground[colOf(x)]; }

function depositSnow(x) {
    const i = colOf(x);
    let t = i;
    const dir = (i * COL < fxCanvas.width / 2) ? -1 : 1;
    while (t > 0 && t < ground.length - 1 && ground[t] >= capAt(t)) t += dir;
    ground[t] = Math.min(capAt(t), ground[t] + ACCUM);
    if (t > 0) ground[t - 1] = Math.min(capAt(t - 1), ground[t - 1] + ACCUM * 0.5);
    if (t < ground.length - 1) ground[t + 1] = Math.min(capAt(t + 1), ground[t + 1] + ACCUM * 0.5);
}
function smoothGround() {
    const g = ground.slice();
    for (let i = 1; i < g.length - 1; i++)
        ground[i] = g[i] * 0.6 + (g[i - 1] + g[i + 1]) * 0.2;
}

class Flake {
    constructor(initial) { this.reset(initial); }
    reset(initial) {
        this.depth = Math.random() * 0.6 + 0.4;
        this.r = (Math.random() * 2 + 1.2) * this.depth + 0.5;
        this.x = Math.random() * (fxCanvas.width + 200) - 100;
        this.y = initial ? Math.random() * fxCanvas.height : -Math.random() * 60 - 10;
        this.vy = (Math.random() * 0.8 + 0.7) * this.depth + 0.3;
        this.phase = Math.random() * Math.PI * 2;
        this.sway = Math.random() * 0.02 + 0.01;
    }
    update() {
        this.phase += this.sway;
        this.x += Math.sin(this.phase) * 0.5 + snowWind * this.depth;
        this.y += this.vy;
        if (this.x < -100) this.x = fxCanvas.width + 100;
        if (this.x > fxCanvas.width + 100) this.x = -100;
        if (this.y >= fxCanvas.height - groundAt(this.x)) {
            depositSnow(this.x);
            this.reset(false);
        }
    }
    draw(ctx) {
        ctx.globalAlpha = this.depth * 0.4 + 0.6;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawGround(ctx) {
    const W = fxCanvas.width, H = fxCanvas.height;
    const grad = ctx.createLinearGradient(0, H - 130, 0, H);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#d6e4f2');
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(120,140,170,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i < ground.length; i++) ctx.lineTo(i * COL, H - ground[i]);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < ground.length; i++) {
        const px = i * COL, py = H - ground[i];
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
}

function updateBalls() {
    const H = fxCanvas.height;
    for (const b of balls) {
        if (b.state !== 'fall') continue;
        b.vy += 0.6;
        b.y += b.vy;
        let restY = H - b.r - Math.max(groundAt(b.x), groundAt(b.x - b.r * 0.5), groundAt(b.x + b.r * 0.5)) + b.r * 0.35;
        let support = null;
        for (const o of balls) {
            if (o === b || o.state !== 'rest') continue;
            if (Math.abs(b.x - o.x) < o.r * 0.75) {
                const y = o.y - (o.r + b.r) * 0.85;
                if (y < restY) { restY = y; support = o; }
            }
        }
        if (b.y >= restY) {
            b.y = restY; b.vy = 0; b.state = 'rest';
            b.support = support;
            b.level = support ? support.level + 1 : 0;
            if (support) b.x = support.x;
        }
    }
}

function drawBall(ctx, b) {
    const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#cfe0f0');
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(100,120,150,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (b.state !== 'rest') return;
    const r = b.r;
    if (b.level === 2) {
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(b.x - r * 0.3, b.y - r * 0.15, Math.max(1.5, r * 0.09), 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(b.x + r * 0.3, b.y - r * 0.15, Math.max(1.5, r * 0.09), 0, 7); ctx.fill();
        ctx.fillStyle = '#ff7f2a';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + r * 0.9, b.y + r * 0.12);
        ctx.lineTo(b.x, b.y + r * 0.25);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#222';
        ctx.fillRect(b.x - r * 0.9, b.y - r * 0.95, r * 1.8, r * 0.18);
        ctx.fillRect(b.x - r * 0.55, b.y - r * 1.65, r * 1.1, r * 0.75);
    } else if (b.level === 1 && balls.some(o => o.support === b && o.level === 2)) {
        ctx.fillStyle = '#222';
        for (let k = -1; k <= 1; k++) {
            ctx.beginPath(); ctx.arc(b.x, b.y + k * r * 0.4, Math.max(1.5, r * 0.07), 0, 7); ctx.fill();
        }
    }
}

fxCanvas.addEventListener('pointerdown', e => {
    if (!buildMode) return;
    fxCanvas.setPointerCapture(e.pointerId);
    heldBall = { x: e.clientX, y: e.clientY, r: 10, vy: 0, state: 'held', level: 0, support: null, dist: 0 };
    balls.push(heldBall);
    fxCanvas.style.cursor = 'grabbing';
});
fxCanvas.addEventListener('pointermove', e => {
    if (!heldBall) return;
    heldBall.dist += Math.hypot(e.clientX - heldBall.x, e.clientY - heldBall.y);
    heldBall.r = Math.min(70, 10 + heldBall.dist * 0.08);
    heldBall.x = e.clientX; heldBall.y = e.clientY;
});
function releaseBall() {
    if (!heldBall) return;
    heldBall.state = 'fall';
    heldBall = null;
    fxCanvas.style.cursor = buildMode ? 'grab' : '';
}
fxCanvas.addEventListener('pointerup', releaseBall);
fxCanvas.addEventListener('pointercancel', releaseBall);
fxCanvas.addEventListener('dblclick', () => { if (buildMode) balls = []; });

function toggleBuildMode() {
    buildMode = !buildMode;
    fxCanvas.style.pointerEvents = buildMode ? 'auto' : 'none';
    fxCanvas.style.cursor = buildMode ? 'grab' : '';
    buildBtn.innerHTML = buildMode ? '<span>✋</span> Stop Building' : '<span>⛄</span> Build Snowman';
    buildBtn.classList.toggle('winter-active', buildMode);
}

window.addEventListener('resize', () => { if (isWinterRunning) initGround(); });

function scheduleSnowGust() {
    if (!isWinterRunning) return;
    snowGustTimer = setTimeout(() => {
        if (!isWinterRunning) return;
        targetSnowWind = (Math.random() - 0.5) * 1.6;
        scheduleSnowGust();
    }, Math.random() * 5000 + 4000);
}

function updateAndRenderSnow() {
    if (!isWinterRunning) return;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    snowWind += (targetSnowWind - snowWind) * 0.02;
    if (++frameCount % 20 === 0) smoothGround();

    drawGround(fxCtx);
    updateBalls();
    for (const b of balls) drawBall(fxCtx, b);

    fxCtx.fillStyle = '#ffffff';
    fxCtx.shadowColor = 'rgba(60,80,120,0.35)';
    fxCtx.shadowBlur = 3;
    for (const f of flakes) { f.update(); f.draw(fxCtx); }
    fxCtx.shadowBlur = 0;
    fxCtx.globalAlpha = 1;

    winterAnimId = requestAnimationFrame(updateAndRenderSnow);
}

function toggleSnow() {
    isWinterRunning = !isWinterRunning;
    if (isWinterRunning) {
        seasonBtn.classList.add('winter-active');
        seasonBtn.innerHTML = '<span>❄️</span> Pause Winter';
        fxCanvas.style.display = 'block';

        initGround();
        flakes = Array.from({ length: FLAKE_COUNT }, () => new Flake(true));
        snowWind = 0; targetSnowWind = 0.3;
        scheduleSnowGust();

        buildBtn = document.createElement('button');
        buildBtn.className = 'season-btn build-btn';
        buildBtn.innerHTML = '<span>⛄</span> Build Snowman';
        buildBtn.addEventListener('click', toggleBuildMode);
        document.body.appendChild(buildBtn);

        winterAnimId = requestAnimationFrame(updateAndRenderSnow);
    } else {
        seasonBtn.classList.remove('winter-active');
        seasonBtn.innerHTML = '<span>⛄</span> Winter Snow';
        if (buildMode) toggleBuildMode();
        if (buildBtn) { buildBtn.remove(); buildBtn = null; }
        fxCanvas.style.display = 'none';
        cancelAnimationFrame(winterAnimId); winterAnimId = null;
        clearTimeout(snowGustTimer);
        flakes = []; balls = []; heldBall = null; ground = [];
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }
}
    }

    /* --- BONUS: RAIN MODE (DIMMED / PRESERVED) --- */
    const RAIN_REGIMES = [
        { label: 'Rain Mode', count: 0, icon: '🌧️' },
        { label: 'Light Drizzle', count: 45, vMin: 6, vMax: 11, lMin: 6, lMax: 12, wMin: 0.4, wMax: 0.8, icon: '🌦️', windScale: 2.2 },
        { label: 'Fast Drizzle', count: 110, vMin: 12, vMax: 18, lMin: 12, lMax: 22, wMin: 0.5, wMax: 1.0, icon: '🌧️', windScale: 3.5 },
        { label: 'Rain', count: 220, vMin: 17, vMax: 26, lMin: 20, lMax: 36, wMin: 0.6, wMax: 1.3, icon: '🌧️', windScale: 5.0 },
        { label: 'Downpour', count: 420, vMin: 25, vMax: 38, lMin: 32, lMax: 54, wMin: 0.8, wMax: 1.7, icon: '⛈️', windScale: 7.5 }
    ];
    let currentRainIndex = 0;
    function cycleRainIntensity() {
        console.log("Rain mode is currently dimmed. Set ACTIVE_SEASON = 'RAIN' to re-enable.");
    }
