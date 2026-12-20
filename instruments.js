(() => {
    const scene = document.querySelector('.about-scene');
    const button = scene.querySelector('.instrument');
    const image = button.querySelector('img');
    const hint = scene.querySelector('.play-hint');
    const caption = hint.querySelector('span');
    const progress = scene.querySelector('.track-progress');
    const seek = progress.querySelector('input');
    const markers = scene.querySelector('.scene-index');

    const instruments = {
        magic: { image: 'recorder', name: 'Recorder', title: 'A Window to the Past', file: 'harry-potter/track' },
        mountains: { image: 'fiddle', name: 'Fiddle', title: 'Concerning Hobbits', file: 'lord-of-the-rings/track' },
        // Lágrima by Francisco Tárrega, rendered with CC0 fingerstyle samples from
        // https://github.com/facebookincubator/Meta-open-sound/tree/main/systems/instruments/meta-nylon-guitar
        storm: { image: 'classical-guitar', name: 'Classical guitar', title: 'Lágrima', file: 'lagrima/lagrima', phrases: 4 },
        questions: { image: 'synthesizer', name: 'Synthesizer', title: 'Nocturne in F-sharp minor', file: 'science/track' },
        sunset: { image: 'nyckelharpa', name: 'Nyckelharpa', file: 'stockholm/track' },
        herat: { image: 'herati-dutar', name: 'Herati dutar', title: 'Gada Mohammad', file: 'dutar/dutar', start: 1 }
    };
    let instrument = instruments.magic;
    let next = 1;
    let player = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function updateImage() {
        const animate = instrument === instruments.questions && player && !player.paused && !reducedMotion.matches;
        const src = `images/${instrument.image}.svg` + (animate ? '#playing' : '');
        if (image.getAttribute('src') !== src) image.src = src;
    }

    function updateLabels() {
        const { name, title, phrases } = instrument;
        const description = title ? `${name} · ${title}` : name;
        const play = 'Play ' + description + (phrases ? `, phrase ${next} of ${phrases}` : '');
        const toggle = (player?.paused ? 'Resume ' : 'Pause ') + description;
        button.title = player && !phrases ? toggle : play;
        button.setAttribute('aria-label', button.title);
        hint.setAttribute('aria-label', player ? toggle : play);
        hint.title = player ? toggle : play;
        hint.querySelector('i').className = 'fa-solid ' + (player?.paused ? 'fa-play' : 'fa-pause');
        scene.classList.toggle('listening', !!player);
        scene.classList.toggle('playing', !!player && !player.paused);
        markers.hidden = !!player;
        progress.hidden = !player;
        updateImage();
    }

    function clock(seconds) {
        return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
    }

    function updateProgress() {
        const duration = player?.duration;
        if (!Number.isFinite(duration) || !duration) return;
        const position = player.currentTime;
        seek.disabled = false;
        seek.max = duration;
        seek.value = position;
        seek.style.setProperty('--progress', (position / duration * 100) + '%');
        seek.setAttribute('aria-valuetext', clock(position) + ' of ' + clock(duration));
        progress.firstElementChild.textContent = clock(position);
        progress.lastElementChild.textContent = clock(duration);
    }

    seek.addEventListener('input', () => {
        if (!player) return;
        player.currentTime = seek.valueAsNumber;
        updateProgress();
    });

    function stop() {
        player?.pause();
        player = null;
        caption.textContent = 'Play me';
        updateLabels();
    }

    function play() {
        player?.pause();
        const { file, phrases, title, name, start } = instrument;
        const suffix = phrases ? '-' + next : '';
        const audio = new Audio(`files/${file}${suffix}.mp3`);
        player = audio;
        if (start) audio.currentTime = start;
        caption.textContent = phrases ? `${title} · ${next}/${phrases}` : name;
        if (phrases) next = next % phrases + 1;
        seek.disabled = true;
        seek.value = 0;
        seek.style.setProperty('--progress', '0%');
        progress.firstElementChild.textContent = '0:00';
        progress.lastElementChild.textContent = '–:––';

        // Ignore delayed events from a track superseded by another click.
        audio.addEventListener('ended', () => { if (player === audio) stop(); });
        audio.addEventListener('durationchange', updateProgress);
        audio.addEventListener('timeupdate', updateProgress);
        audio.addEventListener('error', () => failed(audio));
        resume(audio);
    }

    function failed(audio) {
        if (player !== audio) return;
        stop();
        caption.textContent = 'Audio unavailable';
        hint.setAttribute('aria-label', 'Audio unavailable. Retry ' + instrument.name);
    }

    function resume(audio) {
        audio.play().catch(error => {
            if (error.name !== 'AbortError') failed(audio);
        });
        updateLabels();
    }

    function togglePlayback() {
        if (!player) return play();
        if (player.paused) return resume(player);
        player.pause();
        updateLabels();
    }

    scene.addEventListener('scenechange', event => {
        const selected = instruments[event.detail];
        if (!selected || selected === instrument) return;
        instrument = selected;
        stop();
        button.dataset.instrument = selected.image;
    });

    reducedMotion.addEventListener('change', updateImage);
    updateLabels();
    button.disabled = false;
    hint.hidden = false;
    button.addEventListener('click', () => instrument.phrases ? play() : togglePlayback());
    hint.addEventListener('click', togglePlayback);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && player && !player.paused) togglePlayback();
    });
})();
