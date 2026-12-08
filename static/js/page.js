// ---------- Fade-in Animation ----------
function initFadeInAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.05 });

    document.querySelectorAll('.section, .hero-section, .citation-section, .footer').forEach(section => {
        section.classList.add('fade-in-section');
        observer.observe(section);
    });
}

// ---------- Scroll Spy for Sidebar ----------
function initScrollSpy() {
    const sections = document.querySelectorAll('section[id]');
    const sidebar = document.querySelector('.sidebar');
    const links = document.querySelectorAll('.sidebar-item');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute('id');
            links.forEach(link => link.classList.remove('active'));
            const active = document.querySelector(`.sidebar-item[href="#${id}"]`);
            if (!active) return;
            active.classList.add('active');
            const relativeTop = active.getBoundingClientRect().top - sidebar.getBoundingClientRect().top;
            sidebar.style.setProperty('--active-position', `${relativeTop - 32}px`);
            // keep the active item visible in the horizontal (mobile) nav
            if (sidebar.scrollWidth > sidebar.clientWidth) {
                sidebar.scrollTo({ left: active.offsetLeft - 24, behavior: 'smooth' });
            }
        });
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });

    sections.forEach(section => observer.observe(section));
}

// ---------- Lazy videos: load near the viewport, play only while visible ----------
function loadVideo(video) {
    const src = video.dataset.src;
    if (!src) return;
    video.addEventListener('loadeddata', () => video.classList.add('loaded'), { once: true });
    video.src = src;
    delete video.dataset.src;
}

function initTabs() {
    document.querySelectorAll('.tab-group').forEach(group => {
        const buttons = group.querySelectorAll(':scope > .tab-bar .tab-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.toggle('active', b === btn));
                group.querySelectorAll(':scope > .tab-panel').forEach(panel => {
                    const on = panel.id === btn.dataset.tab;
                    panel.classList.toggle('active', on);
                });
            });
        });
    });
}

// ---------- Rank highlighting (best / second best per column) ----------
function initRanking() {
    document.querySelectorAll('table.results[data-rank]').forEach(table => {
        const metricHeads = [...table.querySelectorAll('thead tr:last-child th[data-better]')];
        const rows = [...table.querySelectorAll('tbody tr')];
        metricHeads.forEach((th, col) => {
            const better = th.dataset.better;
            if (better === 'none') return;
            const cells = rows.map(r => r.querySelectorAll('td.num')[col]).filter(Boolean);
            const values = [...new Set(cells.map(td => parseFloat(td.textContent)))]
                .sort((a, b) => better === 'low' ? a - b : b - a);
            cells.forEach(td => {
                const v = parseFloat(td.textContent);
                if (v === values[0]) td.classList.add('rank-1');
                else if (table.dataset.rank !== 'best' && v === values[1]) td.classList.add('rank-2');
            });
        });
    });
}

// ---------- Driving demo: switch style, keep depth and output in sync ----------
function initDriveDemos() {
    document.querySelectorAll('.drive-demo').forEach(demo => {
        const out = demo.querySelector('.drive-out video');
        const styleImg = demo.querySelector('.drive-style img');
        demo.querySelectorAll('.drive-switch .tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                demo.querySelectorAll('.drive-switch .tab-btn').forEach(b => b.classList.toggle('active', b === btn));
                delete out.dataset.src;
                out.poster = `static/images/posters/${btn.dataset.out}.jpg`;
                out.src = `static/videos/${btn.dataset.out}.mp4`;
                styleImg.src = `static/images/app/${btn.dataset.style}.jpg`;
                out.dispatchEvent(new Event('clipchange'));
            });
        });
    });
}

// ---------- Click-to-enlarge for gallery videos ----------
function initLightbox() {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.innerHTML = '<button class="lightbox-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button><div class="lightbox-player"><video muted loop playsinline aria-label="Enlarged video"></video></div>';
    document.body.appendChild(box);
    const big = box.querySelector('video');
    const notifyPlayers = () => document.dispatchEvent(new Event('lightboxchange'));
    const close = () => {
        box.classList.remove('open');
        big.pause();
        big.removeAttribute('src');
        big.load();
        notifyPlayers();
    };
    box.querySelector('.lightbox-close').addEventListener('click', close);
    box.addEventListener('click', event => { if (event.target === box) close(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && box.classList.contains('open') && !document.fullscreenElement) close();
    });
    document.querySelectorAll('.vid.zoomable video').forEach(v => {
        v.addEventListener('click', () => {
            box.classList.add('open');
            big.setAttribute('aria-label', v.getAttribute('aria-label') || v.closest('figure')?.querySelector('figcaption')?.textContent || 'Enlarged video');
            big.src = v.currentSrc || v.src || v.dataset.src;
            big.currentTime = v.currentTime || 0;
            big.dispatchEvent(new Event('clipchange'));
            notifyPlayers();
        });
    });
}

function copyBibtex() {
    const text = document.getElementById('bibtex-code').innerText;
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.querySelector('.citation-copy-btn');
        const original = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        setTimeout(() => { btn.innerHTML = original; }, 2000);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initScrollSpy();
    initFadeInAnimations();
    initTabs();
    initRanking();
    initDriveDemos();
    initLightbox();
});
