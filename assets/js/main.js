// Initialize AOS (Animate On Scroll)
AOS.init({
    once: true,
    offset: 50,
    duration: 800,
    easing: 'ease-out-cubic',
});

// Vanilla Tilt initialization for elements with data-tilt
VanillaTilt.init(document.querySelectorAll("[data-tilt]"), {
    max: 10,
    speed: 400,
    glare: true,
    "max-glare": 0.2,
});

// Particles JS (tsParticles) setup
const initParticles = async () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const pColor = isDark ? "#FF7A00" : "#FF9F3F";
    const lColor = isDark ? "#ffffff" : "#FF7A00";

    await tsParticles.load("tsparticles", {
        fpsLimit: 60,
        particles: {
            number: {
                value: 40,
                density: { enable: true, value_area: 800 }
            },
            color: { value: pColor },
            shape: { type: "circle" },
            opacity: {
                value: 0.3,
                random: true,
                anim: { enable: true, speed: 1, opacity_min: 0.1, sync: false }
            },
            size: {
                value: 3,
                random: true,
                anim: { enable: true, speed: 2, size_min: 0.1, sync: false }
            },
            links: {
                enable: true,
                distance: 150,
                color: lColor,
                opacity: 0.1,
                width: 1
            },
            move: {
                enable: true,
                speed: 1,
                direction: "none",
                random: false,
                straight: false,
                outModes: { default: "bounce" },
                attract: { enable: false, rotateX: 600, rotateY: 1200 }
            }
        },
        interactivity: {
            detectsOn: "canvas",
            events: {
                onHover: { enable: true, mode: "grab" },
                onClick: { enable: true, mode: "push" },
                resize: true
            },
            modes: {
                grab: { distance: 140, links: { opacity: 0.5 } },
                push: { particles_nb: 4 }
            }
        },
        retina_detect: true
    });

    // Sidebar Particles
    await tsParticles.load("sidebar-particles", {
        fpsLimit: 60,
        particles: {
            number: { value: 15 },
            color: { value: "#00FFB2" },
            size: { value: 2 },
            opacity: { value: 0.5 },
            move: { enable: true, speed: 0.5, direction: "top", outModes: "out" }
        }
    });
};

initParticles();

// Custom Cursor Logic
const cursor = document.getElementById('cursor');
const follower = document.getElementById('cursor-follower');

if (cursor && follower) {
    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        follower.style.left = mouseX + 'px';
        follower.style.top = mouseY + 'px';
    });

    function animateCursor() {
        let dx = mouseX - cursorX;
        let dy = mouseY - cursorY;
        cursorX += dx * 0.15;
        cursorY += dy * 0.15;

        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';

        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    const interactables = document.querySelectorAll('a, button, [data-tilt]');
    interactables.forEach(el => {
        el.addEventListener('mouseenter', () => {
            cursor.style.width = '50px';
            cursor.style.height = '50px';
            cursor.style.background = 'radial-gradient(circle, rgba(0,255,178,0.6) 0%, rgba(0,255,178,0) 70%)';
        });
        el.addEventListener('mouseleave', () => {
            cursor.style.width = '80px';
            cursor.style.height = '80px';
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            cursor.style.background = isDark
                ? 'radial-gradient(circle, rgba(255,122,0,0.1) 0%, rgba(255,122,0,0) 70%)'
                : 'radial-gradient(circle, rgba(255,122,0,0.05) 0%, rgba(255,122,0,0) 70%)';
        });
    });
}

// Theme Toggle Logic
const themeToggle = document.getElementById('theme-toggle');
if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        html.setAttribute('data-theme', newTheme);

        tsParticles.dom().forEach(p => p.destroy());
        initParticles();
    });
}

// Sidebar Active Link Logic
const setActiveLink = () => {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const navItems = document.querySelectorAll('.nav-item');

    const titles = {
        'index.html': 'Financeiro',
        'Investimentos.html': 'Investimentos',
        'Cadastro.html': 'Cadastro',
        'Dados.html': 'Dados'
    };

    navItems.forEach(item => {
        const href = item.getAttribute('href');
        if (href === currentPath || (currentPath === '' && href === 'index.html')) {
            item.classList.add('active-nav');
            const headerTitle = document.getElementById('page-title');
            if (headerTitle) {
                headerTitle.innerText = titles[href] || 'Financeiro';
            }
        } else {
            item.classList.remove('active-nav');
        }
    });

    // Update Placeholder text for the current page if it exists
    const placeholderTitle = document.querySelector('.ph-rocket-launch + h2');
    if (placeholderTitle) {
        let path = currentPath === '' ? 'index.html' : currentPath;
        placeholderTitle.innerText = `Conteúdo de ${titles[path] || ''}`;
    }
};

document.addEventListener('DOMContentLoaded', setActiveLink);
