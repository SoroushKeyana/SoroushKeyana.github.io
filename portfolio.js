(() => {
    // Keep the preview paths and terminal output in sync with the portfolio.
    const projects = [...document.querySelectorAll('.project-item')];
    for (const project of projects) {
        const repository = project.querySelector('a[href^="https://github.com/"]');
        const preview = project.querySelector('.project-image');
        if (repository) preview.dataset.path = '~/projects/' + repository.pathname.split('/').pop();
    }

    const toggle = document.querySelector('.json-toggle');
    const story = document.getElementById('about-story');
    const json = document.getElementById('about-json');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
        story.hidden = !story.hidden;
        json.hidden = !story.hidden;
        toggle.setAttribute('aria-pressed', String(story.hidden));
        toggle.title = story.hidden ? 'Show story' : 'Show as JSON';
    });

    // Each fragment selects a scene inside the same window.
    const views = [
        ['magic', 'Harry Potter', 'A steam train crosses a forest valley below a moonlit castle.'],
        ['mountains', 'The Lord of the Rings', 'A garden path leads to a round green door beneath a glowing ring and distant peaks.'],
        ['storm', 'The Cosmere', 'A bridge spans a crystal-lined chasm beneath a storm and three moons.'],
        ['questions', 'Science & belief', 'A mountain observatory looks up at a question mark in the stars and the northern lights.'],
        ['sunset', 'Stockholm', 'Stockholm at dusk through an arched window.'],
        ['herat', 'Herat, Afghanistan', 'A kite flies above the citadel, tiled minarets and rooftops of Herat at sunset.']
    ];
    const windowView = document.querySelector('.window-view');
    const controls = document.querySelector('.sky-controls');
    const books = document.querySelector('.books');
    const about = document.getElementById('about');
    const scene = about.querySelector('.about-scene');
    const choices = about.querySelectorAll('[data-sky]');
    const clocks = Array.from(about.querySelectorAll('[data-zone]'), element => ({
        element,
        format: new Intl.DateTimeFormat('en-GB', {
            timeZone: element.dataset.zone, hour: '2-digit', minute: '2-digit'
        })
    }));
    function updateClocks() {
        const now = new Date();
        for (const { element, format } of clocks) {
            element.textContent = format.format(now);
            element.dateTime = now.toISOString();
        }
        setTimeout(updateClocks, 60000 - now.getTime() % 60000);
    }
    updateClocks();
    const markers = views.map(([, label], index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.title = label;
        button.setAttribute('aria-label', label);
        button.addEventListener('click', () => showView(index));
        controls.querySelector('.scene-index').append(button);
        return button;
    });
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeView;

    // Keep the still image separate from the browser's animated SVG cache.
    function updateSky() {
        const id = views[activeView][0];
        windowView.src = reducedMotion.matches
            ? `images/stockholm.svg?still=${id}#${id}-still`
            : 'images/stockholm.svg#' + id;
    }

    function showView(index) {
        const next = (index + views.length) % views.length;
        if (next === activeView) return;
        activeView = next;
        const [id, label, description] = views[activeView];
        updateSky();
        windowView.alt = description;
        about.dataset.view = id;
        scene.dispatchEvent(new CustomEvent('scenechange', { detail: id }));
        controls.querySelector('.scene-title').textContent = label;
        markers.forEach((marker, i) => marker.setAttribute('aria-pressed', i === activeView));
        choices.forEach(button => button.setAttribute('aria-pressed', button.dataset.sky === id));
    }

    controls.hidden = books.hidden = false;
    reducedMotion.addEventListener('change', updateSky);
    controls.firstElementChild.addEventListener('click', () => showView(activeView - 1));
    controls.lastElementChild.addEventListener('click', () => showView(activeView + 1));
    books.addEventListener('click', () => showView(activeView + 1));
    let touchStart;
    scene.addEventListener('touchstart', event => {
        touchStart = event.touches.length === 1 && !event.target.closest('.sky-controls') ? event.touches[0] : null;
    }, { passive: true });
    scene.addEventListener('touchend', event => {
        if (!touchStart) return;
        const dx = event.changedTouches[0].clientX - touchStart.clientX;
        const dy = event.changedTouches[0].clientY - touchStart.clientY;
        touchStart = null;
        if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) showView(activeView - Math.sign(dx));
    }, { passive: true });
    choices.forEach(button => {
        const index = views.findIndex(([id]) => id === button.dataset.sky);
        button.addEventListener('pointermove', event => {
            if (event.pointerType === 'mouse' && !scene.classList.contains('listening')) showView(index);
        });
        button.addEventListener('click', () => {
            showView(index);
            if (windowView.getBoundingClientRect().top < document.querySelector('.navbar').offsetHeight) {
                windowView.scrollIntoView({ block: 'center' });
            }
        });
    });
    showView(0);

    const terminal = document.getElementById('terminal');
    if (!terminal.showModal) return;

    const history = terminal.querySelector('.shell-history');
    const input = terminal.querySelector('#command');
    const roles = [...document.querySelectorAll('.experience-timeline li')];
    const sections = new Map([...document.querySelectorAll('#navbarNav a')].map(link =>
        [link.textContent.trim().toLowerCase().split(' ')[0], link.hash]
    ));

    function goTo(hash) {
        terminal.close();
        if (location.hash === hash) document.querySelector(hash).scrollIntoView();
        else location.hash = hash;
    }

    // Only the portfolio actions below are available. Input is always plain text.
    const commands = {
        help: () => [
            'whoami       About Soroush',
            'git log      Work history',
            'ls           List projects',
            'cd <section> ' + [...sections.keys()].join(', '),
            'contact      Email and phone',
            'play         Play the instrument in the window',
            'clear        Clear the screen',
            'exit         Close the terminal'
        ].join('\n'),
        whoami: () => [
            document.getElementById('hero-name').textContent,
            document.getElementById('wd').textContent,
            roles[0].querySelector('h3').textContent + ' @ ' + roles[0].querySelector('.company').textContent,
            roles[0].querySelector('.location').textContent
        ].join('\n'),
        'git log': () => roles.map(role =>
            role.querySelector('time').textContent + '  ' + role.querySelector('.company').textContent +
            '\n          ' + role.querySelector('h3').textContent
        ).join('\n'),
        ls: () => projects.map(project => project.querySelector('.project-title').textContent).join('\n'),
        contact: () => [...document.querySelectorAll('.about-contact a')].slice(0, 2).map(link => link.textContent).join('\n'),
        play: () => {
            goTo('#about');
            document.querySelector('.instrument').click();
        },
        clear: () => history.replaceChildren(),
        exit: () => terminal.close()
    };

    function run(value) {
        const command = value.trim().toLowerCase().replace(/\s+/g, ' ');
        if (!command) return;
        input.value = '';
        const line = document.createElement('div');
        line.textContent = '❯ ' + command;
        history.append(line);
        const destination = sections.get(command.slice(3));
        if (command.startsWith('cd ') && destination) return goTo(destination);

        const result = Object.hasOwn(commands, command) ? commands[command]() : 'Unknown command. Try help.';
        if (result) {
            const output = document.createElement('p');
            output.textContent = result;
            history.append(output);
        }
        while (history.childElementCount > 60) history.firstChild.remove();
        if (line.isConnected) history.scrollTop += line.getBoundingClientRect().top - history.getBoundingClientRect().top - 12;
        if (terminal.open) input.focus({ preventScroll: true });
    }

    for (const button of document.querySelectorAll('[aria-controls="terminal"]')) {
        button.hidden = false;
        button.addEventListener('click', () => {
            terminal.showModal();
            if (!history.childElementCount) run('whoami');
        });
    }
    terminal.querySelector('header button').addEventListener('click', () => terminal.close());
    terminal.addEventListener('click', event => {
        if (event.target === terminal) terminal.close();
    });
    terminal.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        run(input.value);
    });
    terminal.querySelector('.shell-shortcuts').addEventListener('click', event => {
        if (event.target.matches('button')) run(event.target.textContent);
    });
})();
