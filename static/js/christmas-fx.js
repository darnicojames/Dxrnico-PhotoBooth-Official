(() => {
    const STORAGE_KEY = 'pssc-xmas-snow';

    function injectGarland() {
        const header = document.querySelector('.topbar') || document.querySelector('.vf-header');
        if (!header || header.querySelector('.xmas-garland')) return;

        const container = document.createElement('div');
        container.className = 'xmas-garland';
        container.setAttribute('aria-hidden', 'true');

        const bulbs = [];
        const colors = ['xmas-bulb-gold', 'xmas-bulb-red', 'xmas-bulb-green', 'xmas-bulb-warm'];
        const count = 24;
        const width = 1200;
        const step = width / count;

        let pathD = `M 0 3`;
        for (let i = 0; i < count; i++) {
            const x1 = i * step;
            const xMid = x1 + step * 0.5;
            const x2 = x1 + step;
            pathD += ` Q ${xMid.toFixed(1)} 13 ${x2.toFixed(1)} 3`;
            const cls = colors[i % colors.length];
            bulbs.push(`<circle class="xmas-bulb ${cls}" cx="${xMid.toFixed(1)}" cy="9.5" r="3.1" />`);
        }

        container.innerHTML = `
            <svg viewBox="0 0 ${width} 20" preserveAspectRatio="none">
                <path class="xmas-wire" d="${pathD}" />
                ${bulbs.join('')}
            </svg>
        `;
        header.appendChild(container);
    }

    function initSnowSystem() {
        let snowEnabled = true;
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved === 'off') snowEnabled = false;
        } catch (_) {}

        const toggleBtn = document.getElementById('btnToggleSnow');

        const canvas = document.createElement('canvas');
        canvas.id = 'xmasSnowCanvas';
        canvas.className = 'xmas-snow-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        let vw = window.innerWidth;
        let vh = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        function resizeCanvas() {
            vw = window.innerWidth;
            vh = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(vw * dpr);
            canvas.height = Math.floor(vh * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        const FLAKE_COUNT = 75;
        const flakes = Array.from({ length: FLAKE_COUNT }, (_, idx) => {
            const isCrystal = idx % 5 === 0;
            const r = isCrystal ? (3.8 + Math.random() * 1.7) : (2.2 + Math.random() * 2.2);
            return {
                x: Math.random() * vw,
                y: Math.random() * vh,
                r,
                vy: 0.65 + Math.random() * 1.0,
                vx: (Math.random() - 0.5) * 0.35,
                phase: Math.random() * Math.PI * 2,
                swayAmp: 0.25 + Math.random() * 0.45,
                rot: Math.random() * Math.PI,
                vRot: (Math.random() - 0.5) * 0.018,
                alpha: 0.52 + Math.random() * 0.42,
                isCrystal,
                isGold: idx % 9 === 0
            };
        });

        const burstParticles = [];
        let animId = null;

        function isDarkMode() {
            return document.documentElement.dataset.appearance === 'dark' || document.body.classList.contains('viewfinder-popout');
        }

        function drawCrystalFlake(x, y, radius, rotation, strokeColor, alpha) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rotation);
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1.15;
            ctx.lineCap = 'round';
            for (let i = 0; i < 6; i++) {
                ctx.rotate(Math.PI / 3);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -radius);
                ctx.moveTo(0, -radius * 0.58);
                ctx.lineTo(-radius * 0.26, -radius * 0.78);
                ctx.moveTo(0, -radius * 0.58);
                ctx.lineTo(radius * 0.26, -radius * 0.78);
                ctx.stroke();
            }
            ctx.restore();
        }

        function drawStar(x, y, radius, rotation, color, alpha) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rotation);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const ang = (i * Math.PI) / 4;
                const rad = i % 2 === 0 ? radius : radius * 0.35;
                const px = Math.cos(ang) * rad;
                const py = Math.sin(ang) * rad;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        function renderFrame(time) {
            ctx.clearRect(0, 0, vw, vh);
            const dark = isDarkMode();

            if (snowEnabled) {
                for (let i = 0; i < flakes.length; i++) {
                    const f = flakes[i];
                    f.y += f.vy;
                    f.x += f.vx + Math.sin(time * 0.0012 + f.phase) * f.swayAmp;
                    f.rot += f.vRot;

                    if (f.y > vh + 10) {
                        f.y = -10;
                        f.x = Math.random() * vw;
                    }
                    if (f.x > vw + 10) f.x = -10;
                    else if (f.x < -10) f.x = vw + 10;

                    if (f.isCrystal) {
                        const strokeCol = dark
                            ? (f.isGold ? '#fde68a' : '#f0f9ff')
                            : (f.isGold ? '#b45309' : '#64748b');
                        drawCrystalFlake(f.x, f.y, f.r * 1.45, f.rot, strokeCol, f.alpha * (dark ? 0.88 : 0.72));
                    } else if (dark) {
                        ctx.beginPath();
                        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                        ctx.fillStyle = f.isGold
                            ? `rgba(253, 230, 138, ${f.alpha * 0.85})`
                            : `rgba(255, 255, 255, ${f.alpha * 0.9})`;
                        ctx.fill();
                    } else {
                        // Frost-blue outer halo + bright snow core for crisp contrast on light canvas
                        ctx.beginPath();
                        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                        ctx.fillStyle = f.isGold
                            ? `rgba(217, 119, 6, ${f.alpha * 0.55})`
                            : `rgba(100, 145, 175, ${f.alpha * 0.68})`;
                        ctx.fill();
                        ctx.beginPath();
                        ctx.arc(f.x, f.y, f.r * 0.52, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha * 0.9})`;
                        ctx.fill();
                    }
                }
            }

            for (let i = burstParticles.length - 1; i >= 0; i--) {
                const p = burstParticles[i];
                p.life += 16;
                if (p.life >= p.maxLife) {
                    burstParticles.splice(i, 1);
                    continue;
                }
                p.vy += 0.045;
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vRot;
                const progress = p.life / p.maxLife;
                const alpha = Math.max(0, 1 - progress * progress);

                if (p.kind === 'star') {
                    drawStar(p.x, p.y, p.size, p.rot, p.color, alpha);
                } else {
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            if (!document.hidden && (snowEnabled || burstParticles.length > 0)) {
                animId = requestAnimationFrame(renderFrame);
            } else {
                animId = null;
            }
        }

        function ensureRunning() {
            if (!animId && !document.hidden && (snowEnabled || burstParticles.length > 0)) {
                animId = requestAnimationFrame(renderFrame);
            }
        }

        function updateToggleUI() {
            if (!toggleBtn) return;
            toggleBtn.classList.toggle('is-active', snowEnabled);
            toggleBtn.setAttribute('aria-pressed', String(snowEnabled));
            const label = snowEnabled ? 'Snowfall ON (click to pause)' : 'Snowfall OFF (click to enable)';
            toggleBtn.title = label;
            toggleBtn.setAttribute('aria-label', label);
        }

        if (toggleBtn) {
            updateToggleUI();
            toggleBtn.addEventListener('click', () => {
                snowEnabled = !snowEnabled;
                try {
                    localStorage.setItem(STORAGE_KEY, snowEnabled ? 'on' : 'off');
                } catch (_) {}
                updateToggleUI();
                if (!snowEnabled && burstParticles.length === 0) {
                    ctx.clearRect(0, 0, vw, vh);
                }
                ensureRunning();
            });
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) ensureRunning();
        });

        window.triggerChristmasBurst = () => {
            const colors = ['#fbbf24', '#fde68a', '#ef4444', '#22c55e', '#ffffff'];
            const originX = vw * 0.5;
            const originY = vh * 0.22;
            for (let i = 0; i < 42; i++) {
                const angle = -Math.PI + Math.random() * Math.PI * 2;
                const speed = 2.0 + Math.random() * 5.2;
                burstParticles.push({
                    x: originX + (Math.random() - 0.5) * (vw * 0.28),
                    y: originY + (Math.random() - 0.5) * 60,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 1.6,
                    size: 4 + Math.random() * 5.5,
                    rot: Math.random() * Math.PI,
                    vRot: (Math.random() - 0.5) * 0.14,
                    color: colors[i % colors.length],
                    kind: i % 3 === 0 ? 'flake' : 'star',
                    life: 0,
                    maxLife: 1700 + Math.random() * 700
                });
            }
            ensureRunning();
        };

        ensureRunning();
    }

    document.addEventListener('DOMContentLoaded', () => {
        injectGarland();
        initSnowSystem();
    });
})();
