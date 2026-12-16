(() => {
  'use strict';
  const rows = [...document.querySelectorAll('.choices article')];
  const samples = [...document.querySelectorAll('#stage figure')];
  const modal = document.querySelector('dialog');
  const movie = modal.querySelector('video');
  const next = modal.querySelector('.next');
  const fallback = document.getElementById('fallback');
  const form = document.querySelector('#shot form');
  const hint = document.querySelector('#shot .hint');
  const replay = form.querySelector('button');
  const canvas = document.querySelector('#stage canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = null;

  // Draw only the two user-supplied figures. No values are sent to another site.
  function paint(values, t) {
    const ctx = canvas.getContext('2d');
    const ease = (a, b) => {
      const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
    ctx.setTransform(canvas.width / 960, 0, 0, canvas.height / 540, 0, 0);
    const background = ctx.createLinearGradient(0, 0, 0, 540);
    background.addColorStop(0, '#302f2c');
    background.addColorStop(1, '#100f0d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = 'rgba(255,255,255,.045)';
    for (let x = 0; x < 960; x += 48) ctx.fillRect(x, 0, 1, 540);
    for (let y = 0; y < 540; y += 48) ctx.fillRect(0, y, 960, 1);
    ctx.fillStyle = '#ffc637';
    ctx.fillRect(48, 42, 109, 42);
    ctx.fillStyle = '#e8ab29';
    ctx.fillRect(480, 119, 480, 380);
    ctx.fillStyle = '#fff';
    ctx.fillRect(478, 119, 5, 380 * ease(.05, .8));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '500 25px Menlo, monospace';
    ctx.fillText('Weekly signups', 181, 65);
    ctx.fillStyle = '#17191c';
    ctx.textAlign = 'center';
    ctx.fillText('BRIEF', 103, 64);
    values.forEach((value, i) => {
      const x = i ? 720 : 245;
      ctx.fillStyle = i ? '#17191c' : '#fff';
      ctx.font = '600 29px Arial, sans-serif';
      ctx.fillText(i ? 'AFTER' : 'BEFORE', x, 220);
      ctx.font = '900 115px Arial, sans-serif';
      ctx.fillText(Math.round(value * ease(i * .22, .52 + i * .22)), x, 329, 399);
    });
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    form.classList.remove('playing');
    replay.querySelector('span').textContent = 'Replay';
  }
  function update() {
    stop();
    replay.hidden = reduced.matches;
    const valid = form.checkValidity();
    replay.disabled = !valid;
    hint.hidden = valid;
    if (!valid) return;
    const values = [...form.querySelectorAll('input')].map(el => el.valueAsNumber);
    paint(values, 1);
    canvas.setAttribute('aria-label', 'Weekly signups. Sample data, before '+values[0]+' and after '+values[1]+'.');
    return values;
  }
  form.hidden = false;
  form.addEventListener('input', update);
  reduced.addEventListener('change', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (frame !== null || reduced.matches) return update();
    const values = update();
    if (!values) return;
    const start = performance.now();
    form.classList.add('playing');
    replay.querySelector('span').textContent = 'Stop';
    function tick(now) {
      const t = Math.max(0, (now - start) / 4000);
      if (t >= 1) return update();
      paint(values, t);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  });

  const examples = document.getElementById('examples');
  function select(index) {
    stop();
    rows.forEach((row, i) => {
      const active = i === index;
      const button = row.querySelector('button');
      button.setAttribute('aria-expanded', String(active));
      button.setAttribute('aria-disabled', String(active));
      row.classList.toggle('selected', active);
      row.querySelector('.detail').hidden = !active;
      samples[i].hidden = !active;
    });
    if (!samples[index].querySelector('canvas')) return;
    update();
  }
  rows.forEach((row, index) => row.querySelector('button').addEventListener('click', () => {
    if (row.classList.contains('selected')) return;
    select(index);
    history.replaceState(null, '', '#'+row.id);
    const box = row.closest('.work').getBoundingClientRect();
    if (innerWidth < 768 && (box.top < 0 || box.bottom > innerHeight)) {
      examples.scrollIntoView();
    }
  }));
  function fromHash() {
    const index = rows.findIndex(row => '#'+row.id === location.hash);
    if (index >= 0) {
      select(index);
      examples.scrollIntoView();
    }
  }
  select(0);
  fromHash();
  window.addEventListener('hashchange', fromHash);

  const clips = {
    reel: ['SnapSnap reel', 'Launchry shows a product in use. Loretry draws a sine wave. Motionry compares two sample values.'],
    stitch: ['Stitch Loop', 'In this concept demo, a product agent takes a goal, makes a change and tracks the result. The figures are illustrative.'],
    sine: ['How does a circle draw a wave?', 'The moving point’s height traces a sine wave over one full turn. This is an earlier cut of the Loretry example.']
  };
  // Keep the first cue available even when the video takes all the bandwidth.
  const captions = document.getElementById('stitch-captions').textContent;
  const captionURL = URL.createObjectURL(new Blob([captions], {type: 'text/vtt'}));
  function attachCaptions() {
    const track = document.createElement('track');
    track.kind = 'captions';
    track.label = 'English';
    track.srclang = 'en';
    track.src = captionURL;
    track.default = true;
    movie.append(track);
  }
  function openVideo(event) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (frame !== null) update();
    const link = event.currentTarget;
    const name = link.dataset.open;
    const [title, description] = clips[name];
    document.getElementById('playing').textContent = title;
    document.getElementById('synopsis').textContent = description;
    fallback.hidden = true;
    fallback.querySelector('a').href = link.href;
    next.replaceChildren();
    if (name === 'reel') {
      rows.forEach((row, i) => {
        const target = document.createElement('a');
        target.textContent = row.querySelector('.out').textContent.trim().replace(/^Open /, '');
        target.href = '#'+row.id;
        target.addEventListener('click', e => {
          e.preventDefault();
          modal.close();
          history.replaceState(null, '', target.hash);
          select(i);
          examples.scrollIntoView();
          row.querySelector('button').focus({preventScroll: true});
        });
        next.append(target);
      });
    } else {
      next.append(link.closest('figure') === samples[0]
        ? rows[0].querySelector('.out').cloneNode(true)
        : rows[1].querySelector('.out').cloneNode(true));
      if (name === 'sine') {
        const source = document.createElement('a');
        source.href = 'https://github.com/SnapSnap-LLC/awesome-storytelling-skills/tree/main/skills/loretry-cold-start';
        source.textContent = 'View editable example';
        next.append(source);
      }
    }
    movie.replaceChildren();
    if (name === 'stitch') attachCaptions();
    movie.poster = 'media/'+(name === 'sine' ? 'sine' : 'stitch')+'.jpg';
    movie.src = link.href;
    movie.setAttribute('aria-label', title);
    modal.showModal();
    movie.play().catch(() => { if (movie.error && modal.open) fallback.hidden = false; });
  }
  if (typeof modal.showModal === 'function') {
    document.querySelectorAll('[data-open]').forEach(link => link.addEventListener('click', openVideo));
  }
  movie.addEventListener('error', () => { if (modal.open) fallback.hidden = false; });
  document.getElementById('close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => {
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  });
  modal.addEventListener('close', () => {
    if (modal.open) return;
    movie.pause();
    movie.removeAttribute('src');
    movie.replaceChildren();
    movie.load();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      movie.pause();
      if (frame !== null) update();
    }
  });
})();
