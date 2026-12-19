(() => {
    const scene = document.querySelector('.about-scene');
    const guitar = scene.querySelector('.guitar');
    const hint = scene.querySelector('.play-hint');
    const caption = hint.querySelector('span');

    // Lágrima, Francisco Tárrega. Rendered with CC0 fingerstyle samples from
    // https://github.com/facebookincubator/Meta-open-sound/tree/main/systems/instruments/meta-nylon-guitar
    const player = new Audio();
    const count = 4;
    let next = 1;
    let playing = false;

    function stop() {
        player.pause();
        playing = false;
        scene.classList.remove('playing');
        caption.textContent = 'Play me';
        hint.removeAttribute('aria-label');
    }

    function play() {
        const phrase = next;
        player.src = `files/lagrima/lagrima-${phrase}.mp3`;
        playing = true;
        scene.classList.add('playing');
        caption.textContent = `Lágrima · ${phrase}/${count}`;
        hint.setAttribute('aria-label', 'Stop Lágrima');
        next = phrase % count + 1;
        guitar.setAttribute('aria-label', `Play Lágrima by Francisco Tárrega, phrase ${next} of ${count}`);

        player.play().catch(error => {
            // Switching phrases or pressing stop can interrupt a pending play.
            if (error.name !== 'AbortError') stop();
        });
    }

    guitar.disabled = false;
    hint.hidden = false;
    guitar.addEventListener('click', play);
    hint.addEventListener('click', () => playing ? stop() : play());
    player.addEventListener('ended', stop);
    player.addEventListener('error', stop);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
    });
})();
