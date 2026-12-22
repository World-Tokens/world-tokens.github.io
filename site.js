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
    note: 'World Tokens completed 73 of 96 trials. The baseline completed 57. Differences use trial counts before rounding.'
  },
  libero: {
    rows: [['Spatial',99.6,97.6],['Object',98.8,98.8],['Goal',97.4,98.2],['Long',97,92.8],['Average',98.2,96.9]],
    note: 'Four suites of ten tasks each. The largest gain came on long-horizon tasks, where success rose from 92.8% to 97.0%.'
  },
  plus: {
    rows: [['Camera',58.7,49.2],['Robot state',57.1,51.1],['Language',85.6,81.1],['Lighting',94,93.2],['Background',92.5,92.6],['Sensor noise',74.3,57.3],['Layout',75.6,74],['Overall',75.3,69.1]],
    note: 'Across 10,030 perturbed tasks, the largest gain came under sensor noise (+17.0 points). This zero-shot test extends arXiv v1.'
  },
  simpler: {
    rows: [['Spoon',74,75],['Carrot',85,66.7],['Block',32,29.2],['Eggplant',95,95.8],['Average',71.5,66.7]],
    note: 'SIMPLER visual matching on WidowX. Each task asks the robot to put an object on or inside a target. The matched baseline is an additional evaluation beyond arXiv v1.'
  }
};
// The radial axes run from 0 to 100. The LIBERO plot magnifies the
// 90–100% region, where a full-range polygon would hide the differences.
function radar(rows) {
  const point = (i,r) => {
    const a = 2 * Math.PI * i / rows.length;
    return [245 + r * Math.sin(a), 174 - r * Math.cos(a)];
  };
  const nodes = (scale) => rows.map((row,i) => point(i,scale(row)*1.29).join(',')).join(' ');
  let shape = '';
  for (const count of [100,75,50,25]) {
    shape += '<polygon class="ring" points="'+nodes(()=>count)+'"/>';
  }
  rows.forEach((row,i) => {
    const [x,y] = point(i,129);
    const [tx,ty] = point(i,147);
    const align = Math.abs(tx-245)<12 ? 'middle' : tx>245 ? 'start' : 'end';
    shape += `<path class="spoke" d="M245 174 L${x} ${y}"/>
      <text class="task-name" data-point="${i}" x="${tx}" y="${ty+5}" text-anchor="${align}">${row[0]}</text>`;
  });
  for(const c of [1,2]){
    shape += `<polygon class="area m${c}" points="${nodes(row=>row[c])}"/>`;
  }
  for (const v of [25,50,75,100]) shape += `<text class="tick" text-anchor="end" x="${245-v*.48}" y="${178-v*1.13}">${v}</text>`;
  return shape + rows.map((row,i)=>[2,1].map(c=>{
    const [x,y]=point(i,row[c]*1.29);
    return `<circle class="point m${c}" data-point="${i}" cx="${x}" cy="${y}" r="${c===1?4.8:4}"><title>${row[0]} · ${c===1?'World Tokens':'Baseline'} ${row[c].toFixed(1)}%</title></circle>`;
  }).join('')).join('');
}
function detailPlot(rows) {
  const y = score => 283 - (score-90)*24;
  let shape = '';
  for(let n=90;n<=100;n+=2) {
    shape += `<path class="spoke" d="M58 ${y(n)}H460"/><text class="tick" x="49" y="${y(n)+4}" text-anchor="end">${n}%</text>`;
  }
  return shape + rows.map(([label,a,b],i)=>{
    const x = 111+98*i;
    return `<g data-point="${i}">
      <path d="M${x} ${y(a)}V${y(b)}" stroke="#a5a7a4" stroke-width="2"/>
      <circle class="point m2" cx="${x}" cy="${y(b)}" r="7"/>
      <circle class="point m1" cx="${x}" cy="${y(a)}" r="5"/>
      <text class="task-name" x="${x}" y="312" text-anchor="middle">${label}</text></g>`;
  }).join('');
}
function trials(rows) {
  return rows.map(([label,a,b],i) => {
    const x = 32 + (i%2)*242;
    const y = 17 + Math.floor(i/2)*161;
    const matrices = [a,b].map((rate,method) => {
      const successes = Math.round(rate * 24 / 100);
      const left = x + 114*method;
      return Array.from({length:24},(_,j) =>
        `<rect x="${left+(j%6)*15}" y="${y+24+Math.floor(j/6)*16}" width="11" height="11" rx="2" fill="${j>=successes?'#dfdfdb':method?'#636b72':'#fa5b12'}"/>`
      ).join('')+`<text x="${left+42}" y="${y+107}" text-anchor="middle">${successes}/24</text>`;
    }).join('');
    return `<g data-point="${i}"><text class="task-name" x="${x+100}" text-anchor="middle" y="${y+6}">${label}</text>${matrices}</g>`;
  }).join('') + '<text x="245" y="316" text-anchor="middle">One square per trial · filled squares are successes</text>';
}
const plotters = {plus:radar,libero:detailPlot,simpler:radar,real:trials};
function showResults(key) {
  const {rows, note} = suites[key];
  const chart = $('#chart');
  const table = rows.map(([name, ours, base],i)=>{
    // Use trial counts for the R1 Pro deltas before rounding the display.
    const n = i===rows.length-1 ? 96 : 24;
    const diff = key === 'real' ? (Math.round(ours*n/100)-Math.round(base*n/100))*100/n : ours-base;
    const delta = (diff>0?'+':diff<0?'−':'') + Math.abs(diff).toFixed(1);
    return `<tr data-row="${i}"><th scope="row">${name}</th><td>${base.toFixed(1)}</td><td class="ours">${ours.toFixed(1)}</td><td class="${diff>0?'pos':''}">${delta}</td></tr>`;
  }).join('');
  chart.innerHTML = `
    <div class="plot">
      <svg viewBox="0 0 490 338" aria-hidden="true">${plotters[key](rows.slice(0,-1))}</svg>
      <div class="legend"><span>World Tokens</span><span>Action-only baseline</span></div>
    </div>
    <div class="scores">
      <table aria-label="Success rates in percent">
        <thead><tr><th scope="col">Success (%)</th><th scope="col">Baseline</th><th scope="col">Ours</th><th scope="col">Δ (pp)</th></tr></thead>
        <tbody>${table}</tbody>
      </table>
      <p>${note} <span>Δ in percentage points.</span></p>
    </div>`;
  chart.querySelectorAll('[data-row], [data-point]').forEach(el => {
    const id = el.dataset.row ?? el.dataset.point;
    const marks = chart.querySelectorAll('[data-row="'+id+'"],[data-point="'+id+'"]');
    el.onpointerenter = () => marks.forEach(mark => mark.classList.add('current'));
    el.onpointerleave = () => marks.forEach(mark => mark.classList.remove('current'));
  });
}
group('.results-nav', ({suite}) => showResults(suite));
showResults('plus');
$$('[data-benchmark]').forEach(a => {
  a.onclick = () => $('[data-suite="'+a.dataset.benchmark+'"]').click();
});
$('[data-stage-link]').onclick = () => $('[data-stage=deploy]').click();
// Each pair shares a clock. The shorter recording holds its last frame.
const player = $('#player');
const videos = $$('#player video');
const slider = $('#progress');
const speed = $('#speed');
const toggle = $('#toggle');
const names = ['World Tokens','Action-only baseline'];
const canAutoPlay = !reduced.matches && !navigator.connection?.saveData;
let task = 'mango', camera = 'wrist', auto = canAutoPlay;
let visible = false, loaded = false, playing = false, generation = 0;
let pendingPosition = 0;
let startTimer;
const duration = () => Math.max(...videos.map(v => v.duration || 0));
const position = () => Math.max(...videos.map(v => v.currentTime || 0));
const timestamp = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
function refresh() {
  const total = duration();
  const now = position();
  videos.forEach(v => {
    v.closest('.screen').classList.toggle('finished', v.ended);
  });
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
  $('#failureNote').textContent = failures[task][0];
  $('#demoNote').textContent = ours === base ? 'These examples show different outcomes. Across 24 mango trials each, both policies succeeded 75.0% of the time.' : `Selected examples. Across 24 ${name.toLowerCase()} trials per policy, World Tokens succeeded ${ours.toFixed(1)}% of the time and the baseline ${base.toFixed(1)}%.`;
}
// The two cameras have slightly different start times and durations.
// Replay each ending from its own timestamp, without extending the footage.
const replay = $('#reviewDialog');
const replayViews = $$('#reviewDialog video');
const failures = {
  banana: ['The gripper briefly closes beside the banana at 16.2 s in the wrist view.', [14.8,13.2], 16.22],
  mango: ['At 16.6 s in the wrist view, the gripper closes beside the green mango.', [13.5,13], 16.60],
  strawberry: ['The baseline gripper closes repeatedly without lifting the strawberry.', [13.5,11], 14.19],
  lemon: ['The baseline reaches for the green mango instead of the yellow lemon.', [19,17], 21.0]
};
let replayId = 0, holdGrasp = false;
// Hide native overlays only on the still, so the fingers remain visible.
for (const clip of replayViews) clip.onclick = () => { clip.controls = true; };
function freezeGrasp() {
  if (!replay.open || !replayViews.every(clip => clip.readyState >= 1)) return;
  holdGrasp = false;
  const [,starts,keyFrame] = failures[task];
  replayViews.forEach((clip,i) => {
    clip.pause();
    clip.controls = false;
    clip.currentTime = starts[i] + keyFrame - starts[1];
  });
}
replayViews[1].addEventListener('timeupdate', () => {
  if (holdGrasp && replayViews[1].currentTime >= failures[task][2]) freezeGrasp();
});
async function playReview(slow) {
  const id = ++replayId;
  holdGrasp = false;
  await Promise.all(replayViews.map(clip => clip.readyState>=1 ? null :
    new Promise(resolve => clip.addEventListener('loadedmetadata',resolve,{once:true}))));
  if (!replay.open || replayId !== id) return;
  holdGrasp = slow;
  replayViews.forEach((clip,i) => {
    clip.controls = true;
    clip.currentTime = slow ? failures[task][1][i] : 0;
    clip.playbackRate = slow ? .5 : 1;
    clip.play().catch(() => {}); // Native controls remain available.
  });
}
$('#review').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  player.classList.remove('expanded');
  auto = false;
  stop();
  $('#reviewTitle').textContent = 'Baseline replay · ' + task;
  $('#reviewText').textContent = failures[task][0] + ' Slow replay pauses at the missed grasp.';
  replayViews.forEach((clip,i) => {
    clip.src = 'assets/demos/base-' + task + (i ? '-wrist' : '') + '.mp4';
    clip.preload = 'auto';
    clip.load();
  });
  replay.setAttribute('data-reviewed','');
  replay.showModal();
  playReview(true);
};
$('#freeze').onclick = freezeGrasp;
$('#ending').onclick = () => playReview(true);
$('#fullTrial').onclick = () => playReview(false);
$('#reviewDialog .icon-button').onclick = () => replay.close();
replay.onclick = e => {if(e.target===replay) replay.close()};
replay.onclose = () => {
  replayId++;
  holdGrasp = false;
  replayViews.forEach(clip => clip.pause());
};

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
    refresh();
    if (!playing || !videos.every(clip => clip.ended)) return;
    auto = false;
    stop();
    refresh();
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
  if (videos.every(v => v.ended) || replay.hasAttribute('data-reviewed')) auto = canAutoPlay;
  replay.removeAttribute('data-reviewed');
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
  visible = entry.intersectionRatio >= .5 || (entry.isIntersecting && entry.intersectionRect.height >= innerHeight * .6) || !!document.fullscreenElement;
  visibility();
}, {threshold:[0,.25,.5,.75,1]}).observe(player);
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
