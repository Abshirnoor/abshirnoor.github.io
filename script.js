// Load shared menu
function loadMenu() {
    // Prevent loading menu multiple times
    if (document.querySelector('.mobile-nav')) {
        return;
    }
    
    fetch('menu.html')
        .then(response => response.text())
        .then(html => {
            // Insert menu at the beginning of body
            document.body.insertAdjacentHTML('afterbegin', html);
            
            // Initialize menu functionality after loading
            initializeMenu();
            
            // Highlight current page in menu
            highlightCurrentPage();
        })
        .catch(() => {
            // Silently handle menu loading errors
        });
}

// Initialize menu functionality
function initializeMenu() {
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const mobileMenuFullscreen = document.querySelector('.mobile-menu-fullscreen');
    const mobileMenuClose = document.querySelector('.mobile-menu-close');

    // Remove any existing event listeners to prevent conflicts
    if (mobileMenuToggle) {
        const newToggle = mobileMenuToggle.cloneNode(true);
        mobileMenuToggle.parentNode.replaceChild(newToggle, mobileMenuToggle);
        
        newToggle.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            mobileMenuFullscreen.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    }

    // Close mobile menu
    if (mobileMenuClose) {
        const newClose = mobileMenuClose.cloneNode(true);
        mobileMenuClose.parentNode.replaceChild(newClose, mobileMenuClose);
        
        newClose.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            mobileMenuFullscreen.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    // Close menu when clicking outside (only add once)
    if (!document.menuOutsideClickAdded) {
        document.addEventListener('click', (e) => {
            if (mobileMenuFullscreen && mobileMenuFullscreen.classList.contains('active')) {
                if (!mobileMenuFullscreen.contains(e.target) && !mobileMenuToggle?.contains(e.target)) {
                    mobileMenuFullscreen.classList.remove('active');
                    document.body.style.overflow = '';
                }
            }
        });
        document.menuOutsideClickAdded = true;
    }
}

// Highlight current page in menu and set page title
function highlightCurrentPage() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const menuLinks = document.querySelectorAll('.menu-items a, .mobile-menu-items a');
    
    // Set page title in header
    const pageTitle = document.getElementById('page-title');
    const pageHeader = document.getElementById('page-header');
    
    if (pageTitle && pageHeader) {
        const titles = {
            'biography.html': 'About',
            'projects.html': 'Portfolio',
            'services.html': 'Services',
            'repositories.html': 'Repositories',
            'cv.html': 'Curriculum Vitae'
        };
        
        if (titles[currentPage]) {
            pageTitle.textContent = titles[currentPage];
            pageHeader.style.display = 'flex';
        } else {
            // Hide header on home page
            pageHeader.style.display = 'none';
        }
    }
    
    menuLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.includes(currentPage.replace('.html', ''))) {
            link.classList.add('active');
        }
    });
}

// Load menu when page loads
document.addEventListener('DOMContentLoaded', () => {
    // Load menu with a small delay to prevent blocking the main thread
    setTimeout(() => {
        loadMenu();
    }, 10);
    
    // CV page: request form
    if (document.getElementById('cv-request-form')) {
        initCvRequestForm();
    }

    // Repositories page: load repos live from GitHub
    if (document.getElementById('repo-grid')) {
        loadGitHubRepos();
    }

    // Handle GitHub avatar fallback
    const githubAvatar = document.getElementById('github-avatar');
    if (githubAvatar) {
        githubAvatar.addEventListener('error', function() {
            this.src = 'https://github.com/identicons/Abshirnoor.png';
        });
    }
    
});

// Portfolio: show the rest of the work list
document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('work-toggle');
    if (!toggle) return;

    const extra = document.querySelectorAll('.work-item.is-extra');
    const label = toggle.querySelector('.work-toggle-label');
    label.textContent = `Show all projects (${extra.length} more)`;

    toggle.addEventListener('click', () => {
        const open = toggle.getAttribute('aria-expanded') === 'true';
        extra.forEach(item => { item.hidden = open; });
        toggle.setAttribute('aria-expanded', String(!open));
        label.textContent = open ? `Show all projects (${extra.length} more)` : 'Show fewer projects';
        if (open) document.getElementById('work').scrollIntoView({ behavior: 'smooth' });
    });
});

// Repositories page: every public repository, newest activity first, synced from GitHub
const GITHUB_USER = 'Abshirnoor';
const REPOS_SHOWN = 6;
const REPOS_HIDDEN = ['abshirnoor']; // profile README repo, not a project

function loadGitHubRepos() {
    const grid = document.getElementById('repo-grid');
    const toggle = document.getElementById('repo-toggle');
    const statsBox = document.getElementById('github-stats');

    fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`)
        .then(res => res.ok ? res.json() : Promise.reject(res.status))
        .then(repos => {
            const list = repos
                .filter(repo => !repo.fork && !repo.archived && !REPOS_HIDDEN.includes(repo.name.toLowerCase()))
                .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
            if (!list.length) return; // keep the fallback cards

            grid.replaceChildren(...list.map((repo, i) => {
                const card = buildRepoCard(repo);
                if (i >= REPOS_SHOWN) {
                    card.classList.add('is-extra');
                    card.hidden = true;
                }
                return card;
            }));

            if (statsBox) {
                const stars = list.reduce((sum, repo) => sum + repo.stargazers_count, 0);
                document.getElementById('repo-count').textContent =
                    `${list.length} public repositories` + (stars ? ` · ${stars} star${stars === 1 ? '' : 's'}` : '');
                statsBox.hidden = false;
            }

            const extra = list.length - REPOS_SHOWN;
            if (toggle && extra > 0) {
                const closedText = `Show all repositories (${extra} more)`;
                toggle.textContent = closedText;
                toggle.hidden = false;
                toggle.addEventListener('click', () => {
                    const open = toggle.getAttribute('aria-expanded') === 'true';
                    grid.querySelectorAll('.repo-card.is-extra').forEach(card => { card.hidden = open; });
                    toggle.setAttribute('aria-expanded', String(!open));
                    toggle.textContent = open ? closedText : 'Show fewer repositories';
                });
            }
        })
        .catch(() => {
            // GitHub unreachable or rate-limited: the fallback cards stay on the page
        });
}

function buildRepoCard(repo) {
    const card = document.createElement('div');
    card.className = 'repo-card';

    const title = document.createElement('h3');
    title.textContent = repo.name;

    const desc = document.createElement('p');
    desc.className = 'repo-description';
    desc.textContent = repo.description || 'No description yet.';

    const meta = document.createElement('div');
    meta.className = 'repo-meta';
    const tags = [];
    if (repo.language) tags.push(repo.language);
    if (repo.stargazers_count) tags.push(`★ ${repo.stargazers_count}`);
    tags.push('Updated ' + new Date(repo.pushed_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }));
    tags.forEach(text => {
        const tag = document.createElement('span');
        tag.className = 'language';
        tag.textContent = text;
        meta.appendChild(tag);
    });

    const link = document.createElement('a');
    link.className = 'repo-link';
    link.href = repo.html_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'View on GitHub';

    const actions = [link];
    if (repo.homepage) {
        const live = document.createElement('a');
        live.className = 'repo-link';
        live.href = repo.homepage;
        live.target = '_blank';
        live.rel = 'noopener noreferrer';
        live.textContent = 'Live site';
        actions.push(live);
    }
    const row = document.createElement('div');
    row.className = 'repo-actions';
    row.append(...actions);

    card.append(title, desc, meta, row);
    return card;
}

// CV request form
// Requests are sent through Web3Forms (free, works on GitHub Pages) to the inbox
// linked to the access key below. Until a key is set, or if sending fails,
// the visitor's email app opens with the request already written.
const WEB3FORMS_ACCESS_KEY = '4836ceea-37ab-4f74-aa9e-dbe37c454453';
const CV_REQUEST_EMAIL = 'abshirceynte9@gmail.com';

function initCvRequestForm() {
    const form = document.getElementById('cv-request-form');
    const sentNote = document.getElementById('cv-request-sent');
    const errorNote = document.getElementById('cv-request-error');
    const button = document.getElementById('cv-request-submit');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorNote.hidden = true;

        if (!form.reportValidity()) return;
        const data = new FormData(form);
        if (data.get('botcheck')) return; // spam bot

        const name = (data.get('name') || '').toString().trim();
        const email = (data.get('email') || '').toString().trim();
        const organisation = (data.get('organisation') || '').toString().trim();
        const message = (data.get('message') || '').toString().trim();

        if (!WEB3FORMS_ACCESS_KEY) {
            openCvRequestEmail(name, email, organisation, message);
            return;
        }

        button.disabled = true;
        button.textContent = 'Sending...';
        try {
            const res = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    access_key: WEB3FORMS_ACCESS_KEY,
                    subject: `CV request from ${name}`,
                    from_name: 'Portfolio CV request',
                    replyto: email,
                    name,
                    email,
                    organisation: organisation || '-',
                    message: message || '-'
                })
            });
            const result = await res.json();
            if (!res.ok || !result.success) throw new Error(result.message || 'Request failed');

            form.hidden = true;
            sentNote.hidden = false;
        } catch (error) {
            errorNote.textContent = 'The form could not send right now, so your email app will open with the request ready to send.';
            errorNote.hidden = false;
            openCvRequestEmail(name, email, organisation, message);
        } finally {
            button.disabled = false;
            button.textContent = 'Request CV';
        }
    });
}

function openCvRequestEmail(name, email, organisation, message) {
    const body = [
        'Hello Abshir,',
        '',
        'I would like to request a copy of your CV.',
        '',
        `Name: ${name}`,
        `Email: ${email}`,
        organisation ? `Organisation: ${organisation}` : '',
        message ? `\nMessage:\n${message}` : '',
    ].filter(Boolean).join('\n');
    window.location.href = `mailto:${CV_REQUEST_EMAIL}?subject=${encodeURIComponent('CV Request - Abshir Ali')}&body=${encodeURIComponent(body)}`;
}
