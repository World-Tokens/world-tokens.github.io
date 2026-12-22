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
    note: 'SIMPLER visual matching on WidowX (71.5% avg., and 82.1% across all four Google Robot tasks). The matched baseline extends arXiv v1.'
  },
  latency: {
    custom: true,
    // [name, latency_ms, long_sr, avg_sr, kind ('ours'|'vla'|'wam'), labelDx, labelDy, anchor]
    items: [
      ['π₀', 43, 85.2, 94.2, 'vla', 9, 4, 'start'],
      ['π₀.₅', 47, 92.4, 96.9, 'vla', -8, -7, 'end'],
      ['Qwen-DiT', 52, 92.8, 96.9, 'vla', 0, 17, 'middle'],
      ['World Tokens', 62, 97.0, 98.2, 'ours', 9, -6, 'start'],
      ['OpenVLA-OFT', 76, 94.5, 97.1, 'vla', 9, 12, 'start'],
      ['StarVLA', 88, 94.2, 97.8, 'vla', 9, 3, 'start'],
      ['Fast-WAM', 182, 95.2, 97.6, 'wam', 9, 4, 'start'],
      ['Cosmos Policy', 454, 97.6, 98.5, 'wam', 9, 4, 'start'],
      ['Motus', 2033, 97.6, 97.7, 'wam', -9, 4, 'end']
    ],
    legend: ['World Tokens (62 ms)', 'VLAs (43–95 ms)', 'WAMs (182–2,033 ms)'],
    note: 'End-to-end latency per 8-step action chunk on one H100 GPU. World Tokens runs within the VLA latency band and at least 2.9× faster than every compared WAM.'
  },
  ablation: {
    custom: true,
    // [name, sublabel, long_sr, avg_sr, kind ('ours'|'ref'|'drop')]
    items: [
      ['World Tokens', 'Exclusive tokens + Canny cue', 97.0, 98.2, 'ours'],
      ['w/o world model', 'Action loss only (no video branch)', 95.0, 97.4, 'ref'],
      ['w/ VLM bypass', 'Action expert also reads full VLM', 94.1, 97.2, 'drop'],
      ['FFN adapter', 'Feed-forward replaces learned queries', 93.4, 97.0, 'drop'],
      ['RGB first-frame cue', 'Video branch sees full RGB frame', 91.5, 96.2, 'drop']
    ],
    legend: ['Full World Tokens', 'No world model (95.0% ref.)', 'Shortcut / non-query variants'],
    note: 'Controlled LIBERO ablations. Giving either the action expert (VLM bypass) or the video denoiser (RGB cue) a shortcut around the world tokens drops accuracy below using no world model at all.'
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
function latencyPlot(items) {
  const minLog = Math.log10(36), maxLog = Math.log10(2450);
  const x = ms => 56 + (Math.log10(ms) - minLog) / (maxLog - minLog) * 408;
  const y = sr => 274 - (sr - 93.5) / (99.0 - 93.5) * 238;
  let shape = `<rect x="${x(43)}" y="34" width="${x(95) - x(43)}" height="244" rx="6" fill="#ff751712"/>
    <text class="tick" x="${(x(43)+x(95))/2}" y="28" text-anchor="middle" fill="#bf4307">VLA band (43–95 ms)</text>`;
  for (const n of [94, 95, 96, 97, 98, 99]) {
    shape += `<path class="spoke" d="M56 ${y(n)}H464"/><text class="tick" x="48" y="${y(n)+4}" text-anchor="end">${n}%</text>`;
  }
  for (const ms of [50, 100, 200, 500, 2000]) {
    shape += `<path class="spoke" stroke-dasharray="3 3" d="M${x(ms)} 34V278"/><text class="tick" x="${x(ms)}" y="295" text-anchor="middle">${ms} ms</text>`;
  }
  shape += '<text class="tick" x="260" y="319" text-anchor="middle">Inference latency per action chunk (log scale, lower is faster)</text>';
  return shape + items.map(([name, ms, , avg, kind, dx, dy, anchor], i) => {
    const cx = x(ms), cy = y(avg);
    const cls = kind === 'ours' ? 'm1' : kind === 'wam' ? 'm3' : 'm2';
    const r = kind === 'ours' ? 6.4 : 4.6;
    return `<g data-point="${i}">
      <circle class="point ${cls}" cx="${cx}" cy="${cy}" r="${r}"><title>${name} · ${ms} ms · ${avg.toFixed(1)}% LIBERO Avg.</title></circle>
      <text class="task-name ${kind==='ours'?'ours-label':''}" x="${cx+dx}" y="${cy+dy}" text-anchor="${anchor}" style="font-size:12px">${name}</text>
    </g>`;
  }).join('');
}
function ablationPlot(items) {
  const x = sr => 168 + (sr - 90) / (98.2 - 90) * 292;
  let shape = '';
  for (const n of [90, 92, 94, 96, 98]) {
    shape += `<path class="spoke" d="M${x(n)} 34V278"/><text class="tick" x="${x(n)}" y="296" text-anchor="middle">${n}%</text>`;
  }
  const refX = x(95.0);
  shape += `<path d="M${refX} 28V280" stroke="#606872" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text class="tick" x="${refX}" y="22" text-anchor="middle">w/o world model (95.0%)</text>
    <text class="tick" x="314" y="319" text-anchor="middle">LIBERO-Long success rate (%)</text>`;
  return shape + items.map(([name, , longSr, , kind], i) => {
    const cy = 60 + i * 48;
    const barEnd = x(longSr);
    const fill = kind === 'ours' ? '#fc5b12' : kind === 'ref' ? '#606872' : '#b7b9b5';
    return `<g data-point="${i}">
      <text class="task-name ${kind==='ours'?'ours-label':''}" x="158" y="${cy+4}" text-anchor="end" style="font-size:12.5px">${name}</text>
      <path d="M${x(90)} ${cy}H${barEnd}" stroke="${fill}" stroke-width="${kind==='ours'?10:8}" stroke-linecap="round"/>
      <circle class="point ${kind==='ours'?'m1':kind==='ref'?'m2':'m3'}" cx="${barEnd}" cy="${cy}" r="${kind==='ours'?5.5:4.5}"/>
      <text class="tick" x="${barEnd+8}" y="${cy+4}" style="font-weight:${kind==='ours'?700:500};fill:${kind==='ours'?'#bf4307':'#393a38'}">${longSr.toFixed(1)}%</text>
    </g>`;
  }).join('');
}

const plotters = {plus:radar,libero:detailPlot,simpler:radar,real:trials};
function showResults(key) {
  const suite = suites[key];
  const chart = $('#chart');
  if (key === 'latency') {
    const rowsHtml = suite.items.map(([name, ms, longSr, avgSr, kind], i) => {
      const ratio = ms === 62 ? '1.0×' : (ms / 62).toFixed(1) + '×';
      return `<tr data-row="${i}" class="${kind==='ours'?'highlight-row':''}"><th scope="row">${name}</th><td>${ms} ms</td><td>${longSr.toFixed(1)}</td><td class="${kind==='ours'?'ours':''}">${avgSr.toFixed(1)}</td><td class="${ms>95?'muted-cell':kind==='ours'?'pos':''}">${ratio}</td></tr>`;
    }).join('');
    chart.innerHTML = `
      <div class="plot">
        <svg viewBox="0 0 490 338" aria-hidden="true">${latencyPlot(suite.items)}</svg>
        <div class="legend legend-3"><span>${suite.legend[0]}</span><span>${suite.legend[1]}</span><span>${suite.legend[2]}</span></div>
      </div>
      <div class="scores">
        <table aria-label="LIBERO latency and success rates">
          <thead><tr><th scope="col">Policy</th><th scope="col">Latency</th><th scope="col">Long</th><th scope="col">Avg. (%)</th><th scope="col">Time</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <p>${suite.note}</p>
      </div>`;
  } else if (key === 'ablation') {
    const rowsHtml = suite.items.map(([name, sub, longSr, avgSr, kind], i) => {
      const diff = longSr - 97.0;
      const delta = kind === 'ours' ? '—' : (diff > 0 ? '+' : '−') + Math.abs(diff).toFixed(1);
      return `<tr data-row="${i}" class="${kind==='ours'?'highlight-row':''}"><th scope="row">${name}<small class="row-sub">${sub}</small></th><td class="${kind==='ours'?'ours':''}">${longSr.toFixed(1)}</td><td>${avgSr.toFixed(1)}</td><td class="${diff<0?'neg':''}">${delta}</td></tr>`;
    }).join('');
    chart.innerHTML = `
      <div class="plot">
        <svg viewBox="0 0 490 338" aria-hidden="true">${ablationPlot(suite.items)}</svg>
        <div class="legend legend-3"><span>${suite.legend[0]}</span><span>${suite.legend[1]}</span><span>${suite.legend[2]}</span></div>
      </div>
      <div class="scores">
        <table aria-label="Controlled LIBERO ablations">
          <thead><tr><th scope="col">Variant</th><th scope="col">Long (%)</th><th scope="col">Avg. (%)</th><th scope="col">Δ Long</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <p>${suite.note}</p>
      </div>`;
  } else {
    const {rows, note} = suite;
    const table = rows.map(([name, ours, base],i)=>{
      // Use trial counts for the R1 Pro deltas before rounding the display.
      const n = i===rows.length-1 ? 96 : 24;
      const diff = key === 'real' ? (Math.round(ours*n/100)-Math.round(base*n/100))*100/n : ours-base;
      const delta = (diff>0?'+':diff<0?'−':'') + Math.abs(diff).toFixed(1);
      return `<tr data-row="${i}" class="${i===rows.length-1?'summary-row':''}"><th scope="row">${name}</th><td>${base.toFixed(1)}</td><td class="ours">${ours.toFixed(1)}</td><td class="${diff>0?'pos':''}">${delta}</td></tr>`;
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
  }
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
  a.onclick = () => $('[data-suite="'+a.dataset.benchmark+'"]')?.click();
});
$('[data-stage-link]')?.addEventListener('click', () => $('[data-stage=deploy]')?.click());

// Each pair shares a clock. The shorter recording holds its last frame.
const player = $('#player');
const videos = $$('#player video');
const badges = $$('#player .rate-badge');
const slider = $('#progress');
const speed = $('#speed');
const toggle = $('#toggle');
const names = ['World Tokens','Action-only baseline'];
const canAutoPlay = !reduced.matches && !navigator.connection?.saveData;
let task = 'strawberry', camera = 'head', auto = canAutoPlay;
let visible = false, loaded = false, playing = false, generation = 0;
let pendingPosition = 0;
let startTimer;
const duration = () => Math.max(...videos.map(v => v.duration || 0));
const position = () => Math.max(...videos.map(v => v.currentTime || 0));
const timestamp = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');

function syncRate(rate) {
  const numeric = Number(rate);
  speed.value = String(rate);
  badges.forEach(b => { b.textContent = rate + '×'; });
  videos.forEach(v => {
    v.defaultPlaybackRate = numeric;
    v.playbackRate = numeric;
  });
}

function refresh() {
  const total = duration();
  const now = position();
  videos.forEach(v => {
    v.closest('.screen').classList.toggle('finished', v.ended);
  });
  // Keep both decoders tightly synchronized even at 3×–4× playback.
  if (playing && videos.every(v => !v.paused && !v.ended && v.readyState >= 2)) {
    const lead = Math.min(videos[0].currentTime, videos[1].currentTime);
    for (const v of videos) {
      if (v.currentTime - lead > .24) v.currentTime = lead;
    }
  }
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
  const endedAll = !state && loaded && videos.every(v => v.ended);
  toggle.setAttribute('aria-label', state ? 'Pause videos' : endedAll ? 'Replay videos' : 'Play videos');
  $('#toggle use').setAttribute('href', state ? '#pause' : endedAll ? '#restart' : '#play');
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
  const rate = Number(speed.value);
  const promises = videos.filter(v => !v.ended).map(v => {
    v.defaultPlaybackRate = rate;
    v.playbackRate = rate;
    return v.play();
  });
  Promise.all(promises).then(() => {
    if (request !== generation || videos.some(v => v.ended)) return;
    const earliest = Math.min(...videos.map(v => v.currentTime));
    for (const v of videos) {
      v.playbackRate = rate;
      if (v.currentTime - earliest > .12) v.currentTime = earliest;
    }
  }).catch(() => { if (request === generation) stop(); });
}
function loadPair(fraction = 0) {
  stop();
  loaded = true;
  pendingPosition = fraction;
  const rate = Number(speed.value);
  const altSuffix = camera === 'head' ? '-wrist' : '';
  videos.forEach((v,i) => {
    const stem = 'assets/demos/' + (i ? 'base-' : 'ours-') + task;
    const path = stem + (camera === 'head' ? '' : '-wrist');
    v.setAttribute('aria-label', names[i] + ', ' + task + ', ' + camera + ' camera');
    v.poster = path + '.jpg?v=5';
    v.preload = 'auto';
    v.src = path + '.mp4?v=5';
    v.defaultPlaybackRate = rate;
    v.playbackRate = rate;
    v.load();
    // Warm up alternate camera poster so switching views never flashes blank.
    const preloadPoster = new Image();
    preloadPoster.src = stem + altSuffix + '.jpg?v=5';
  });
  player.dataset.view = camera;
  refresh();
  describePair();
}
function describePair() {
  const [name,ours,base] = suites.real.rows.find(row => row[0].toLowerCase() === task);
  $('#demoNote').textContent = ours === base ?
    `Both policies succeeded in 18 of 24 mango trials (75.0%). Shown at ${speed.value}× playback speed.` :
    `Across 24 ${name.toLowerCase()} trials per policy, World Tokens succeeded ${ours.toFixed(1)}% of the time vs. ${base.toFixed(1)}% for the baseline (+${(ours - base).toFixed(1)} pp). Shown at ${speed.value}× speed.`;
}
syncRate(speed.value);
describePair();
for (const v of videos) {
  v.addEventListener('loadedmetadata', () => {
    v.playbackRate = Number(speed.value);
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
speed.onchange = () => {
  syncRate(speed.value);
  describePair();
};
$('button.rate-badge')?.addEventListener('click', event => {
  event.stopPropagation();
  const cycle = ['1', '2', '3', '4'];
  const next = cycle[(cycle.indexOf(speed.value) + 1) % cycle.length];
  syncRate(next);
  describePair();
});
group('.task-list', data => {
  if (videos.every(v => v.ended)) auto = canAutoPlay;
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
const stepButtons = $$('.timeline button');
const meters = $$('.attn-meter i');
let attnStep = 0, attnPlaying = !reduced.matches, attnVisible = false, attnTimer;

function renderAttention(index) {
  attnStep = index;
  stepButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  const [frame, label, ...scores] = attention[index];
  $('.phase').textContent = label;
  $$('.map-row img').forEach((img,i) => {
    img.src = 'assets/attention/' + (i ? 'ab' : 'ours') + '-' + frame + '.webp';
    img.alt = (i ? 'Without video loss' : 'World Tokens') + ' — ' + label;
    $$('.map-row span')[i].textContent = scores[i].toFixed(1) + '%';
    if (meters[i]) meters[i].style.width = scores[i] + '%';
  });
}
function updateAttnLoop() {
  clearInterval(attnTimer);
  const btn = $('#attnPlay');
  if (btn) {
    btn.setAttribute('aria-pressed', String(attnPlaying));
    btn.setAttribute('aria-label', attnPlaying ? 'Pause step animation' : 'Play step animation');
    $('#attnPlay use').setAttribute('href', attnPlaying ? '#pause' : '#play');
  }
  if (attnPlaying && attnVisible && !document.hidden) {
    attnTimer = setInterval(() => renderAttention((attnStep + 1) % attention.length), 2200);
  }
}
stepButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    attnPlaying = false;
    renderAttention(idx);
    updateAttnLoop();
  });
});
$('#attnPlay')?.addEventListener('click', () => {
  attnPlaying = !attnPlaying;
  if (attnPlaying) renderAttention((attnStep + 1) % attention.length);
  updateAttnLoop();
});
new IntersectionObserver(([entry]) => {
  attnVisible = entry.isIntersecting;
  updateAttnLoop();
}, {threshold: 0.35}).observe($('#analysis'));
document.addEventListener('visibilitychange', updateAttnLoop);
addEventListener('load', () => {
  for (const [frame] of attention) {
    for (const prefix of ['ours', 'ab']) {
      const img = new Image();
      img.src = `assets/attention/${prefix}-${frame}.webp`;
    }
  }
});
