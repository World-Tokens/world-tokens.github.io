const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function group(selector, handler) {
  const buttons = $$(selector + ' button');
  for (const button of buttons) button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    handler(button.dataset);
  });
}

const nav = $('#nav');
function menu(open) {
  nav.classList.toggle('open', open);
  $('#navToggle').setAttribute('aria-expanded', String(open));
  $('#navToggle use').setAttribute('href', open ? '#close' : '#menu');
}
$('#navToggle').onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!event.target.closest('#navToggle')) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menu(false);
    $('#player').classList.remove('expanded');
  }
});
const sections = $$('main section[id]');
const links = $$('nav a, .cite');
function updateLocation() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const current = atEnd ? sections.at(-1) : sections.filter(s => s.getBoundingClientRect().top <= innerHeight * .28).at(-1) || sections[0];
  for (const link of links) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', updateLocation, {passive:true});
addEventListener('resize', updateLocation);
updateLocation();

if (!reduced.matches) {
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('i');
    const size = 1.2 + (i * 5 % 7) * .58;
    p.style.cssText = `left:${65+i%10}%;top:${23+(i*13%15)}%;width:${size}px;height:${size}px;--dx:${4+i*7%21}vw;--dy:-${(i*17%13)}vw;--duration:${3+i%4}s;animation-delay:-${i*.87}s`;
    $('.dust').append(p);
  }
}

const trainingNote = $('#stageNote').textContent;
group('#stages', ({stage}) => {
  $('.architecture').classList.toggle('deployed', stage === 'deploy');
  $('#stageNote').textContent = stage === 'train' ? trainingNote :
    'The robot uses the vision-language model, World Adapter and action expert. One call takes 62 ms to produce eight actions. The video model and edge map are no longer needed.';
});
const figure = $('#figure');
$('#openFig').onclick = () => figure.showModal();
$('#figure button').onclick = () => figure.close();
figure.onclick = e => { if (e.target === figure) figure.close(); };

// Rates are percentages. Aggregate rows use the reported values, not rounded task means.
const suites = {
  real: {
    rows: [['Banana',75,50],['Mango',75,75],['Strawberry',83.3,58.3],['Lemon',70.8,54.2],['Overall',76,59.4]],
    note: 'Each policy ran 24 trials per fruit, for 96 trials in total. The object positions, basket position and evaluation order varied across trials.'
  },
  libero: {
    rows: [['Spatial',99.6,97.6],['Object',98.8,98.8],['Goal',97.4,98.2],['Long',97,92.8],['Average',98.2,96.9]],
    note: 'Four suites of ten tasks each. The largest gain came on long-horizon tasks, where success rose from 92.8% to 97.0%.'
  },
  plus: {
    rows: [['Camera',58.7,49.2],['Robot state',57.1,51.1],['Language',85.6,81.1],['Lighting',94,93.2],['Background',92.5,92.6],['Sensor noise',74.3,57.3],['Layout',75.6,74],['Overall',75.3,69.1]],
    note: 'Additional evaluation beyond arXiv v1. We tested the LIBERO policy on 10,030 perturbed tasks without further training. The largest gain came under sensor noise.'
  },
  simpler: {
    rows: [['Spoon',74,75],['Carrot',85,66.7],['Block',32,29.2],['Eggplant',95,95.8],['Average',71.5,66.7]],
    note: 'SIMPLER visual matching on WidowX. Each task asks the robot to put an object on or inside a target. The matched baseline is an additional evaluation beyond arXiv v1.'
  }
};
function showResults(key) {
  const suite = suites[key];
  $('#chart').innerHTML = suite.rows.map(([name, ours, base]) =>
    `<div class="pair"><span>${name}</span><div class="bars">` +
    [ours,base].map((value, i) =>
      `<div class="series" aria-label="${i ? 'Action-only baseline' : 'World Tokens'} ${value.toFixed(1)}%"><i style="--value:${value}%"></i>${value.toFixed(1)}</div>`
    ).join('') + '</div></div>'
  ).join('');
  $('#resultNote').textContent = suite.note;
}
group('.results-nav', ({suite}) => showResults(suite));
showResults('real');

// Each pair shares a clock. The shorter recording holds its last frame.
const player = $('#player');
const videos = $$('video');
const slider = $('#progress');
const speed = $('#speed');
const toggle = $('#toggle');
const names = ['World Tokens','Action-only baseline'];
let task = 'banana', camera = 'head', auto = !reduced.matches && !navigator.connection?.saveData;
let visible = false, loaded = false, playing = false, generation = 0;
let pendingPosition = 0;
let startTimer;
const duration = () => Math.max(...videos.map(v => v.duration || 0));
const position = () => Math.max(...videos.map(v => v.currentTime || 0));
const timestamp = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
function refresh() {
  const total = duration();
  const now = position();
  slider.value = total ? 1000 * now / total : 0;
  slider.style.setProperty('--fill', slider.value / 10 + '%');
  slider.setAttribute('aria-valuetext', timestamp(now) + ' of ' + timestamp(total));
  $('#time').textContent = timestamp(now) + ' / ' + timestamp(total);
}
function seek(fraction) {
  if (!videos.every(v => v.readyState >= 1)) { pendingPosition = fraction; return; }
  pendingPosition = 0;
  const time = duration() * fraction;
  videos.forEach(v => { v.currentTime = Math.min(time,v.duration); });
  refresh();
}
function setPlaying(state) {
  playing = state;
  toggle.setAttribute('aria-label', state ? 'Pause videos' : 'Play videos');
  $('#toggle use').setAttribute('href', state ? '#pause' : '#play');
}
function stop() {
  generation++;
  clearTimeout(startTimer);
  videos.forEach(v => v.pause());
  setPlaying(false);
}
function start() {
  if (!loaded) loadPair();
  if (videos.every(v => v.ended)) seek(0);
  const request = ++generation;
  setPlaying(true);
  clearTimeout(startTimer);
  // Wait for both decoders on a cold load. Some mobile browsers only
  // buffer after play() is called, so fall back to a direct start.
  if (videos.every(v => v.readyState >= 3)) playPair(request);
  else startTimer = setTimeout(() => playPair(request), 2500);
}
function playPair(request) {
  if (request !== generation || !playing) return;
  clearTimeout(startTimer);
  startTimer = undefined;
  const promises = videos.filter(v => !v.ended).map(v => {
    v.playbackRate = Number(speed.value);
    return v.play();
  });
  Promise.all(promises).then(() => {
    if (request !== generation || videos.some(v => v.ended)) return;
    const earliest = Math.min(...videos.map(v => v.currentTime));
    for (const v of videos) {
      if (v.currentTime - earliest > .12) v.currentTime = earliest;
    }
  }).catch(() => { if (request === generation) stop(); });
}
function loadPair(fraction = 0) {
  stop();
  loaded = true;
  pendingPosition = fraction;
  videos.forEach((v,i) => {
    const path = 'assets/demos/' + (i ? 'base-' : 'ours-') + task + (camera === 'head' ? '' : '-wrist');
    v.setAttribute('aria-label', names[i] + ', ' + task + ', ' + camera + ' camera');
    v.poster = path + '.jpg';
    v.preload = 'auto';
    v.src = path + '.mp4';
    v.defaultPlaybackRate = Number(speed.value);
    v.load();
  });
  player.dataset.view = camera;
  refresh();
  describePair();
}
function describePair() {
  const [name,ours,base] = suites.real.rows.find(row => row[0].toLowerCase() === task);
  $('#demoNote').textContent = `Selected examples. Across 24 ${name.toLowerCase()} trials per policy, World Tokens succeeded ${ours.toFixed(1)}% of the time and the baseline ${base.toFixed(1)}%.`;
}
describePair();
for (const v of videos) {
  v.addEventListener('loadedmetadata', () => {
    if (videos.every(clip => clip.readyState >= 1)) {
      if (pendingPosition) seek(pendingPosition);
      refresh();
    }
  });
  v.addEventListener('canplay', () => {
    if (playing && startTimer && videos.every(clip => clip.readyState >= 3)) playPair(generation);
  });
  v.addEventListener('timeupdate', refresh);
  v.addEventListener('ended', () => {
    if (!playing || !videos.every(clip => clip.ended)) return;
    seek(0);
    start();
  });
  v.addEventListener('error', () => {
    stop();
    $('#demoNote').textContent = 'The video could not load. Select another fruit or reload the page to retry.';
  });
  v.onclick = () => toggle.click();
}
toggle.onclick = () => {
  auto = !playing;
  if (playing) stop(); else start();
};
$('#reset').onclick = () => {
  if (!loaded) loadPair();
  seek(0);
  auto = true;
  start();
};
slider.oninput = () => {
  const fraction = Number(slider.value) / 1000;
  if (!loaded) loadPair(fraction);
  seek(fraction);
  if (playing) start();
};
speed.onchange = () => videos.forEach(v => {v.playbackRate = Number(speed.value);});
group('.task-list', data => {
  task = data.task;
  loadPair();
  if (auto) start();
});
group('#cameras', ({view}) => {
  const fraction = duration() ? position()/duration() : 0;
  camera = view;
  loadPair(fraction);
  if (auto) start();
});
function visibility() {
  if (visible && !document.hidden) {
    if (auto && !playing) start();
  } else if (playing) stop();
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  visibility();
}, {threshold:0.1}).observe(player);
document.addEventListener('visibilitychange', visibility);
$('#full').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (player.requestFullscreen && document.fullscreenEnabled) {
    try { await player.requestFullscreen(); return; } catch { /* use the inline view */ }
  }
  player.classList.toggle('expanded');
};

const copyText = $('#copyBib span');
let resetCopy;
$('#copyBib').onclick = async () => {
  const bib = $('#bibtex');
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copyText.textContent = 'Copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(bib);
    copyText.textContent = document.execCommand('copy') ? 'Copied' : 'Selected';
  }
  clearTimeout(resetCopy);
  resetCopy = setTimeout(() => copyText.textContent = 'Copy',2000);
};

// Last-block attention, selected independently per policy and step by target mass.
const attention = [
  [0, 'Approaching the alphabet soup', 67.3, 9.2],
  [48, 'Grasping the alphabet soup', 84.8, 25.0],
  [96, 'Carrying the can to the basket', 90.2, 23.0],
  [152, 'Reaching for the tomato sauce', 99.8, 8.9],
  [200, 'Grasping the tomato sauce', 60.4, 11.9]
];
group('.timeline', ({step}) => {
  const [frame, label, ...scores] = attention[step];
  $('.phase').textContent = label;
  $$('.map-row img').forEach((img,i) => {
    img.src = 'assets/attention/' + (i ? 'ab' : 'ours') + '-' + frame + '.webp';
    img.alt = (i ? 'Without video loss' : 'World Tokens') + ' — ' + label;
    $$('.map-row span')[i].textContent = scores[i].toFixed(1) + '%';
  });
});
