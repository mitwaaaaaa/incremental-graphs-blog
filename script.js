
/* ═══════════════════════════════════════════════════════════
   ALMOST-LINEAR TIME INCREMENTAL GRAPHS — Interactive Blog
   script.js
═══════════════════════════════════════════════════════════ */

// ─── Sidebar toggle ───────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ─── Active nav link on scroll ────────────────────────────
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(l => l.classList.remove('active'));
      const link = document.querySelector(`.nav-link[href="#${e.target.id}"]`);
      if (link) link.classList.add('active');
    }
  });
}, { threshold: 0.3 });

sections.forEach(s => sectionObserver.observe(s));

// ─── Scroll-in animations ─────────────────────────────────
const fadeObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('visible');
  });
}, { threshold: 0.1 });

document.querySelectorAll('.section-inner').forEach(el => fadeObserver.observe(el));

// ─── Cost bars animate on scroll ─────────────────────────
const costObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      setTimeout(() => { document.querySelector('.naive-bar').style.width = '92%'; }, 200);
      setTimeout(() => { document.querySelector('.smart-bar').style.width = '18%'; }, 500);
    }
  });
}, { threshold: 0.5 });
const costSection = document.querySelector('.cost-compare');
if (costSection) costObserver.observe(costSection);

/* ═══════════════════════════════════════════════════════════
   HERO CANVAS — animated floating graph
═══════════════════════════════════════════════════════════ */
(function initHeroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  const ctx = canvas.getContext('2d');
  let W, H, nodes, edges, raf;

  function resize() {
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function makeNodes(n) {
    return Array.from({ length: n }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: 2 + Math.random() * 3,
      hue: Math.random() < 0.5 ? 240 : 160
    }));
  }

  function makeEdges(nodes) {
    const e = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        if (Math.sqrt(dx * dx + dy * dy) < 130) e.push([i, j]);
      }
    }
    return e;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    nodes.forEach(n => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
    });
    edges.length = 0;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(129,140,248,${0.15 * (1 - d / 130)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    nodes.forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = n.hue === 240 ? 'rgba(129,140,248,0.7)' : 'rgba(52,211,153,0.7)';
      ctx.fill();
    });
    raf = requestAnimationFrame(draw);
  }

  resize();
  nodes = makeNodes(55);
  edges = [];
  draw();
  window.addEventListener('resize', () => { resize(); nodes = makeNodes(55); });
})();

/* ═══════════════════════════════════════════════════════════
   GROWING GRAPH — Section 1
═══════════════════════════════════════════════════════════ */
(function initGrowingGraph() {
  const svg = d3.select('#growing-graph').attr('height', 260);
  let W = 0;
  const allNodes = [
    { id: 0, label: 'A' }, { id: 1, label: 'B' }, { id: 2, label: 'C' },
    { id: 3, label: 'D' }, { id: 4, label: 'E' }, { id: 5, label: 'F' },
    { id: 6, label: 'G' }, { id: 7, label: 'H' }
  ];
  const allEdges = [
    [0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2],[4,6],[6,7],[7,3],[0,5],[6,2]
  ];

  let currentEdgeIdx = 0;
  let playing = false;
  let timer = null;
  let speed = 800;

  const positions = [
    [0.15,0.25],[0.45,0.12],[0.75,0.25],[0.55,0.55],
    [0.25,0.55],[0.55,0.82],[0.82,0.65],[0.82,0.35]
  ];

  function getW() { return document.getElementById('growing-graph').getBoundingClientRect().width || 340; }

  function render() {
    W = getW();
    svg.attr('width', W);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    const marker = defs.append('marker')
      .attr('id', 'arrow-grow').attr('viewBox','0 -5 10 10')
      .attr('refX',18).attr('refY',0)
      .attr('markerWidth',6).attr('markerHeight',6)
      .attr('orient','auto');
    marker.append('path').attr('d','M0,-5L10,0L0,5').attr('fill','rgba(129,140,248,0.6)');

    const visibleEdges = allEdges.slice(0, currentEdgeIdx);
    const usedNodeIds = new Set(visibleEdges.flat());
    if (currentEdgeIdx === 0) usedNodeIds.add(0);

    visibleEdges.forEach(([s, t], i) => {
      const sx = positions[s][0] * W, sy = positions[s][1] * 240;
      const tx = positions[t][0] * W, ty = positions[t][1] * 240;
      svg.append('line')
        .attr('x1', sx).attr('y1', sy + 10)
        .attr('x2', tx).attr('y2', ty + 10)
        .attr('stroke', i === currentEdgeIdx - 1 ? '#f472b6' : 'rgba(129,140,248,0.5)')
        .attr('stroke-width', i === currentEdgeIdx - 1 ? 2.5 : 1.5)
        .attr('marker-end', 'url(#arrow-grow)')
        .style('opacity', 0)
        .transition().duration(400).style('opacity', 1);
    });

    allNodes.forEach(n => {
      if (!usedNodeIds.has(n.id)) return;
      const x = positions[n.id][0] * W, y = positions[n.id][1] * 240 + 10;
      const g = svg.append('g').attr('transform', `translate(${x},${y})`);
      g.append('circle').attr('r', 14)
        .attr('fill', 'rgba(129,140,248,0.15)')
        .attr('stroke', '#818cf8').attr('stroke-width', 1.5);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','11px').attr('font-weight','700')
        .text(n.label);
    });

    // edge count badge
    svg.append('text')
      .attr('x', W - 10).attr('y', 20)
      .attr('text-anchor','end').attr('fill','rgba(129,140,248,0.7)')
      .attr('font-size','12px')
      .text(`${currentEdgeIdx} / ${allEdges.length} edges`);
  }

  function step() {
    if (currentEdgeIdx < allEdges.length) { currentEdgeIdx++; render(); }
    else { clearInterval(timer); playing = false; document.getElementById('grow-play').textContent = '▶ Play'; }
  }

  document.getElementById('grow-play').addEventListener('click', () => {
    if (playing) {
      clearInterval(timer); playing = false;
      document.getElementById('grow-play').textContent = '▶ Play';
    } else {
      if (currentEdgeIdx >= allEdges.length) { currentEdgeIdx = 0; render(); }
      playing = true;
      document.getElementById('grow-play').textContent = '⏸ Pause';
      timer = setInterval(step, speed);
    }
  });

  document.getElementById('grow-reset').addEventListener('click', () => {
    clearInterval(timer); playing = false;
    document.getElementById('grow-play').textContent = '▶ Play';
    currentEdgeIdx = 0; render();
  });

  document.getElementById('grow-speed').addEventListener('input', function() {
    speed = 2200 - parseInt(this.value);
    if (playing) { clearInterval(timer); timer = setInterval(step, speed); }
  });

  render();
  window.addEventListener('resize', render);
})();

/* ═══════════════════════════════════════════════════════════
   INCREMENTAL GRAPH — edges arrive over time (Section 02)
═══════════════════════════════════════════════════════════ */
(function initIncrementalGraph() {
  const svg = d3.select('#incremental-graph').attr('height', 220);
  const counter = document.getElementById('incr-counter');
  const TOTAL = 12;
  let idx = 0, playing = false, timer = null;

  const nodePos = [
    [0.12,0.20],[0.35,0.10],[0.60,0.18],[0.85,0.22],
    [0.12,0.55],[0.35,0.65],[0.60,0.55],[0.85,0.60],
    [0.22,0.85],[0.50,0.88],[0.78,0.82]
  ];
  const allEdges = [
    [0,1],[1,2],[2,3],[0,4],[4,5],[5,6],[6,7],[3,7],[1,5],[2,6],[4,8],[8,9],[9,10],[10,7]
  ].slice(0, TOTAL);

  function getW() { return document.getElementById('incremental-graph').getBoundingClientRect().width || 340; }

  function render() {
    const W = getW(), H = 210;
    svg.attr('width', W).selectAll('*').remove();
    const defs = svg.append('defs');
    defs.append('marker').attr('id','arr-incr').attr('viewBox','0 -5 10 10')
      .attr('refX',16).attr('refY',0).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
      .append('path').attr('d','M0,-5L10,0L0,5').attr('fill','rgba(129,140,248,0.5)');
    defs.append('marker').attr('id','arr-incr-new').attr('viewBox','0 -5 10 10')
      .attr('refX',16).attr('refY',0).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
      .append('path').attr('d','M0,-5L10,0L0,5').attr('fill','#f472b6');

    const visible = allEdges.slice(0, idx);
    const usedNodes = new Set(visible.flat());
    if (idx === 0) usedNodes.add(0);

    visible.forEach(([s,t], i) => {
      const isNew = i === idx - 1;
      svg.append('line')
        .attr('x1', nodePos[s][0]*W).attr('y1', nodePos[s][1]*H+5)
        .attr('x2', nodePos[t][0]*W).attr('y2', nodePos[t][1]*H+5)
        .attr('stroke', isNew ? '#f472b6' : 'rgba(129,140,248,0.45)')
        .attr('stroke-width', isNew ? 2.5 : 1.5)
        .attr('marker-end', isNew ? 'url(#arr-incr-new)' : 'url(#arr-incr)');
    });

    nodePos.forEach(([nx,ny], i) => {
      if (!usedNodes.has(i)) return;
      const g = svg.append('g').attr('transform',`translate(${nx*W},${ny*H+5})`);
      g.append('circle').attr('r',12).attr('fill','rgba(129,140,248,0.1)').attr('stroke','#818cf8').attr('stroke-width',1.5);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em').attr('fill','#e2e8f0').attr('font-size','10px').attr('font-weight','700').text(i);
    });

    if (counter) counter.textContent = `${idx} / ${TOTAL} edges inserted`;
  }

  function step() {
    if (idx < TOTAL) { idx++; render(); }
    else { clearInterval(timer); playing = false; document.getElementById('incr-play').textContent = '▶ Play'; }
  }

  document.getElementById('incr-play').addEventListener('click', () => {
    if (playing) { clearInterval(timer); playing = false; document.getElementById('incr-play').textContent = '▶ Play'; }
    else {
      playing = true; document.getElementById('incr-play').textContent = '⏸ Pause';
      if (idx >= TOTAL) { idx = 0; render(); }
      const speed = 2200 - parseInt(document.getElementById('incr-speed').value);
      timer = setInterval(step, speed);
    }
  });
  document.getElementById('incr-reset').addEventListener('click', () => {
    clearInterval(timer); playing = false; idx = 0;
    document.getElementById('incr-play').textContent = '▶ Play';
    render();
  });
  document.getElementById('incr-speed').addEventListener('input', function() {
    if (playing) { clearInterval(timer); timer = setInterval(step, 2200 - parseInt(this.value)); }
  });

  render();
  window.addEventListener('resize', render);
})();

/* ═══════════════════════════════════════════════════════════
   IMPACT GRAPH — Global vs Local update toggle (Section 03)
═══════════════════════════════════════════════════════════ */
(function initImpactGraph() {
  const svg  = d3.select('#impact-graph').attr('height', 220);
  const desc = document.getElementById('impact-desc');
  let mode = 'global', timer = null;

  const nodes = [
    {id:0,x:0.10,y:0.20},{id:1,x:0.32,y:0.10},{id:2,x:0.55,y:0.18},
    {id:3,x:0.78,y:0.10},{id:4,x:0.90,y:0.28},{id:5,x:0.10,y:0.60},
    {id:6,x:0.32,y:0.72},{id:7,x:0.55,y:0.60},{id:8,x:0.78,y:0.72},
    {id:9,x:0.90,y:0.55},{id:10,x:0.50,y:0.90}
  ];
  const edges = [[0,1],[1,2],[2,3],[3,4],[0,5],[1,6],[2,7],[3,8],[4,9],[5,6],[6,7],[7,8],[8,9],[6,10],[8,10]];
  const newEdge = [0, 2];
  const localAffected = new Set([0,1,2,5,6,7]);

  function getW() { return document.getElementById('impact-graph').getBoundingClientRect().width || 340; }

  function render(highlight) {
    const W = getW(), H = 210;
    svg.attr('width', W).selectAll('*').remove();
    const defs = svg.append('defs');
    ['imp-def','imp-red','imp-pink'].forEach((id,i) => {
      const col = id==='imp-red'?'rgba(248,113,113,0.6)':id==='imp-pink'?'#f472b6':'rgba(129,140,248,0.4)';
      defs.append('marker').attr('id',id).attr('viewBox','0 -5 10 10')
        .attr('refX',16).attr('refY',0).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',col);
    });

    edges.forEach(([s,t]) => {
      const isAffected = mode==='global' ? highlight : (highlight && localAffected.has(s) && localAffected.has(t));
      svg.append('line')
        .attr('x1',nodes[s].x*W).attr('y1',nodes[s].y*H+5)
        .attr('x2',nodes[t].x*W).attr('y2',nodes[t].y*H+5)
        .attr('stroke', isAffected ? (mode==='global'?'#f87171':'#4ade80') : 'rgba(129,140,248,0.25)')
        .attr('stroke-width', isAffected ? 2 : 1.2)
        .attr('marker-end', isAffected ? (mode==='global'?'url(#imp-red)':'url(#imp-def)') : 'url(#imp-def)');
    });

    // new edge
    svg.append('line')
      .attr('x1',nodes[newEdge[0]].x*W).attr('y1',nodes[newEdge[0]].y*H+5)
      .attr('x2',nodes[newEdge[1]].x*W).attr('y2',nodes[newEdge[1]].y*H+5)
      .attr('stroke','#f472b6').attr('stroke-width',2.5).attr('stroke-dasharray','5,3')
      .attr('marker-end','url(#imp-pink)');

    nodes.forEach(n => {
      const isAffected = mode==='global' ? highlight : (highlight && localAffected.has(n.id));
      const col = isAffected ? (mode==='global'?'#f87171':'#4ade80') : '#818cf8';
      const fill = isAffected ? (mode==='global'?'rgba(248,113,113,0.18)':'rgba(74,222,128,0.18)') : 'rgba(129,140,248,0.07)';
      const g = svg.append('g').attr('transform',`translate(${n.x*W},${n.y*H+5})`);
      g.append('circle').attr('r',12).attr('fill',fill).attr('stroke',col).attr('stroke-width',isAffected?2:1.2);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em').attr('fill','#e2e8f0').attr('font-size','10px').attr('font-weight','700').text(n.id);
    });
  }

  function runAnim() {
    clearTimeout(timer);
    render(false);
    timer = setTimeout(() => {
      render(true);
      if (desc) desc.innerHTML = mode==='global'
        ? '<strong>Global:</strong> One new edge (pink) forces us to recompute everything — all nodes light up.'
        : '<strong>Local:</strong> Only the directly affected nodes need updating — the rest stay untouched.';
    }, 500);
  }

  window.setImpact = function(m) {
    mode = m;
    document.getElementById('toggle-global').classList.toggle('active', m==='global');
    document.getElementById('toggle-local').classList.toggle('active', m==='local');
    runAnim();
  };

  render(false);
  window.addEventListener('resize', () => render(false));
  setTimeout(() => runAnim(), 400);
})();

/* ═══════════════════════════════════════════════════════════
   CHAIN REACTION GRAPH — Section 03
═══════════════════════════════════════════════════════════ */
(function initChainReaction() {
  const svg        = d3.select('#chain-graph').attr('height', 280);
  const annotation = document.getElementById('chain-annotation');
  const stepLabel  = document.getElementById('chain-step-label');
  let step = -1, timer = null;

  const nodes = [
    {id:'A',x:0.08,y:0.50},
    {id:'B',x:0.30,y:0.20},
    {id:'C',x:0.55,y:0.20},
    {id:'G',x:0.55,y:0.75},
    {id:'F',x:0.78,y:0.50}
  ];
  const baseEdges = [
    {s:'A',t:'B',w:1},{s:'A',t:'F',w:3},
    {s:'B',t:'C',w:2},{s:'C',t:'G',w:2},
    {s:'F',t:'G',w:3}
  ];
  const insertedEdge = {s:'B',t:'G',w:1};
  const cycleEdge    = {s:'G',t:'B',w:2};

  const STEPS = [
    { label:'Initial graph', ann:'The graph before any insertion. Shortest path A→G goes via F (cost 6).' },
    { label:'Edge B→G inserted', ann:'New edge B→G (cost 1) is inserted. A new shorter path A→B→G (cost 2) now exists.' },
    { label:'Shortest path updated', ann:'The shortest path A→G is now A→B→G (yellow). Old path A→F→G is dimmed.' },
    { label:'Cycle detected', ann:'The mismatch creates a cycle B→C→G→B (green). This is the cycle IPM will use.' },
    { label:'Affected region', ann:'Blue region shows nodes affected by the update. Only these need recomputation.' }
  ];

  function getW() { return document.getElementById('chain-graph').getBoundingClientRect().width || 400; }
  function px(id,W) { return nodes.find(n=>n.id===id).x*W; }
  function py(id,H) { return nodes.find(n=>n.id===id).y*H; }

  function render(s) {
    const W = getW(), H = 265;
    svg.attr('width',W).selectAll('*').remove();
    const defs = svg.append('defs');
    ['ch-def','ch-yellow','ch-green','ch-blue','ch-pink','ch-grey'].forEach(id => {
      const col = id==='ch-yellow'?'#fbbf24':id==='ch-green'?'#4ade80':id==='ch-blue'?'#60a5fa':id==='ch-pink'?'#f472b6':id==='ch-grey'?'rgba(100,100,120,0.4)':'rgba(129,140,248,0.45)';
      defs.append('marker').attr('id',id).attr('viewBox','0 -5 10 10')
        .attr('refX',16).attr('refY',0).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',col);
    });

    const newPath  = new Set(['A-B','B-G']);
    const oldPath  = new Set(['A-F','F-G']);
    const cycleSet = new Set(['B-C','C-G','G-B']);
    const affected = new Set(['A','B','C','G']);

    baseEdges.forEach(e => {
      const key = `${e.s}-${e.t}`;
      let col = 'rgba(129,140,248,0.3)', sw = 1.5, mark = 'url(#ch-def)', dash = '';
      if (s >= 2 && newPath.has(key)) { col='#fbbf24'; sw=3; mark='url(#ch-yellow)'; }
      else if (s >= 2 && oldPath.has(key)) { col='rgba(100,100,120,0.3)'; sw=1; mark='url(#ch-grey)'; }
      else if (s >= 4 && affected.has(e.s) && affected.has(e.t)) { col='#60a5fa'; sw=2.5; mark='url(#ch-blue)'; }
      svg.append('line')
        .attr('x1',px(e.s,W)).attr('y1',py(e.s,H))
        .attr('x2',px(e.t,W)).attr('y2',py(e.t,H))
        .attr('stroke',col).attr('stroke-width',sw).attr('marker-end',mark);
      // weight label
      const mx=(px(e.s,W)+px(e.t,W))/2, my=(py(e.s,H)+py(e.t,H))/2;
      svg.append('text').attr('x',mx).attr('y',my-7).attr('text-anchor','middle')
        .attr('fill','rgba(148,163,184,0.8)').attr('font-size','10px').text(e.w);
    });

    // inserted edge
    if (s >= 1) {
      const col = s>=3 ? '#4ade80' : '#f472b6';
      const mark = s>=3 ? 'url(#ch-green)' : 'url(#ch-pink)';
      svg.append('line')
        .attr('x1',px(insertedEdge.s,W)).attr('y1',py(insertedEdge.s,H))
        .attr('x2',px(insertedEdge.t,W)).attr('y2',py(insertedEdge.t,H))
        .attr('stroke',col).attr('stroke-width',2.5).attr('stroke-dasharray','6,3')
        .attr('marker-end',mark);
      const mx=(px(insertedEdge.s,W)+px(insertedEdge.t,W))/2;
      const my=(py(insertedEdge.s,H)+py(insertedEdge.t,H))/2;
      svg.append('text').attr('x',mx+12).attr('y',my).attr('text-anchor','middle')
        .attr('fill',col).attr('font-size','10px').text(insertedEdge.w);
    }

    // cycle closing edge G→B
    if (s >= 3) {
      svg.append('line')
        .attr('x1',px('G',W)+8).attr('y1',py('G',H)-5)
        .attr('x2',px('B',W)+8).attr('y2',py('B',H)+5)
        .attr('stroke','#4ade80').attr('stroke-width',2.5).attr('stroke-dasharray','5,3')
        .attr('marker-end','url(#ch-green)');
    }

    nodes.forEach(n => {
      const onCycle = s>=3 && ['B','C','G'].includes(n.id);
      const onPath  = s>=2 && ['A','B','G'].includes(n.id);
      const isAff   = s>=4 && affected.has(n.id);
      const col = onCycle?'#4ade80':onPath?'#fbbf24':isAff?'#60a5fa':'#818cf8';
      const fill = onCycle?'rgba(74,222,128,0.18)':onPath?'rgba(251,191,36,0.18)':isAff?'rgba(96,165,250,0.18)':'rgba(129,140,248,0.08)';
      const g = svg.append('g').attr('transform',`translate(${px(n.id,W)},${py(n.id,H)})`);
      g.append('circle').attr('r',16).attr('fill',fill).attr('stroke',col).attr('stroke-width',2);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em').attr('fill','#e2e8f0').attr('font-size','12px').attr('font-weight','700').text(n.id);
    });
  }

  document.getElementById('chain-play').addEventListener('click', () => {
    if (timer) { clearInterval(timer); timer=null; document.getElementById('chain-play').textContent='▶ Play Chain Reaction'; return; }
    step = -1;
    document.getElementById('chain-play').textContent = '⏸ Pause';
    timer = setInterval(() => {
      step++;
      if (step >= STEPS.length) { clearInterval(timer); timer=null; document.getElementById('chain-play').textContent='▶ Play Chain Reaction'; return; }
      render(step);
      if (annotation) annotation.textContent = STEPS[step].ann;
      if (stepLabel)  stepLabel.textContent  = STEPS[step].label;
    }, 1400);
  });

  document.getElementById('chain-reset').addEventListener('click', () => {
    clearInterval(timer); timer=null; step=-1;
    document.getElementById('chain-play').textContent='▶ Play Chain Reaction';
    render(0);
    if (annotation) annotation.textContent = 'Click "Play" to see how one edge creates a domino effect across the graph.';
    if (stepLabel)  stepLabel.textContent  = 'Ready';
  });

  render(0);
  window.addEventListener('resize', () => render(Math.max(0,step)));
})();

/* ═══════════════════════════════════════════════════════════
   WASTE GRAPH — wasted computation visualization (Section 03)
═══════════════════════════════════════════════════════════ */
(function initWasteGraph() {
  const svg = d3.select('#waste-graph').attr('height', 220);

  const nodes = [];
  for (let i = 0; i < 18; i++) {
    nodes.push({ id:i, x: 0.05 + (i%6)*0.18, y: 0.15 + Math.floor(i/6)*0.35 });
  }
  const edges = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i+1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
      if (Math.sqrt(dx*dx+dy*dy) < 0.22) edges.push([i,j]);
    }
  }
  const affected = new Set([0,1,2,6,7,8]); // ~8% of nodes
  const newEdge  = [0, 7];

  function getW() { return document.getElementById('waste-graph').getBoundingClientRect().width || 340; }

  function render(W) {
    const H = 210;
    svg.attr('width',W).selectAll('*').remove();

    // wasted overlay
    svg.append('rect').attr('x',0).attr('y',0).attr('width',W).attr('height',H)
      .attr('fill','rgba(248,113,113,0.06)').attr('rx',8);

    edges.forEach(([s,t]) => {
      const isAff = affected.has(s) && affected.has(t);
      svg.append('line')
        .attr('x1',nodes[s].x*W).attr('y1',nodes[s].y*H+5)
        .attr('x2',nodes[t].x*W).attr('y2',nodes[t].y*H+5)
        .attr('stroke', isAff ? 'rgba(244,114,182,0.6)' : 'rgba(248,113,113,0.2)')
        .attr('stroke-width', isAff ? 1.8 : 1);
    });

    // new edge
    svg.append('line')
      .attr('x1',nodes[newEdge[0]].x*W).attr('y1',nodes[newEdge[0]].y*H+5)
      .attr('x2',nodes[newEdge[1]].x*W).attr('y2',nodes[newEdge[1]].y*H+5)
      .attr('stroke','#f472b6').attr('stroke-width',3).attr('stroke-dasharray','5,3');

    nodes.forEach(n => {
      const isAff = affected.has(n.id);
      const col  = isAff ? '#f472b6' : '#f87171';
      const fill = isAff ? 'rgba(244,114,182,0.25)' : 'rgba(248,113,113,0.12)';
      const g = svg.append('g').attr('transform',`translate(${n.x*W},${n.y*H+5})`);
      g.append('circle').attr('r', isAff?11:9).attr('fill',fill).attr('stroke',col).attr('stroke-width',isAff?2:1);
    });

    // label
    svg.append('text').attr('x',W/2).attr('y',H-8).attr('text-anchor','middle')
      .attr('fill','rgba(248,113,113,0.6)').attr('font-size','10px')
      .text('Pink = actually affected  |  Red overlay = wasted work');
  }

  render(getW());
  window.addEventListener('resize', () => render(getW()));
})();

/* ═══════════════════════════════════════════════════════════
   APPROACH GRAPH — Naive vs Smart toggle
   Naive  = full graph flash red (recompute everything)
   Smart  = BFS ripple green from inserted edge (local update)
═══════════════════════════════════════════════════════════ */
(function initApproachGraph() {
  const svg  = d3.select('#approach-graph').attr('height', 230);
  const desc = document.getElementById('approach-desc');
  let mode   = 'naive';
  let timer  = null;

  // 8-node layout
  const nodes = [
    {id:0, x:0.12, y:0.22},
    {id:1, x:0.38, y:0.10},
    {id:2, x:0.65, y:0.10},
    {id:3, x:0.88, y:0.22},
    {id:4, x:0.12, y:0.72},
    {id:5, x:0.38, y:0.85},
    {id:6, x:0.65, y:0.85},
    {id:7, x:0.88, y:0.72}
  ];
  // base edges (adjacency list for BFS)
  const edges = [
    [0,1],[1,2],[2,3],[0,4],[4,5],[5,6],[6,7],[3,7],[1,5],[2,6]
  ];
  // adjacency map for BFS
  const adj = {};
  nodes.forEach(n => { adj[n.id] = []; });
  edges.forEach(([s,t]) => { adj[s].push(t); adj[t].push(s); });

  const newEdge = [4, 2]; // the newly inserted edge

  // BFS layers from source node of newEdge
  function bfsLayers(start, maxDepth) {
    const visited = new Set([start]);
    const layers  = [[start]];
    for (let d = 0; d < maxDepth; d++) {
      const next = [];
      layers[d].forEach(n => {
        adj[n].forEach(nb => {
          if (!visited.has(nb)) { visited.add(nb); next.push(nb); }
        });
      });
      if (!next.length) break;
      layers.push(next);
    }
    return layers;
  }

  function getW() {
    return document.getElementById('approach-graph').getBoundingClientRect().width || 340;
  }

  // nodeState: map id → 'idle' | 'active' | 'flash'
  // edgeState: map "s-t" → 'idle' | 'active'
  function render(nodeState, edgeState, label) {
    const W = getW(), H = 210;
    svg.attr('width', W).selectAll('*').remove();

    const defs = svg.append('defs');
    ['app-idle','app-red','app-green'].forEach(id => {
      defs.append('marker').attr('id', id)
        .attr('viewBox','0 -5 10 10').attr('refX',16).attr('refY',0)
        .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5')
        .attr('fill', id === 'app-red' ? 'rgba(248,113,113,0.7)'
                    : id === 'app-green' ? 'rgba(74,222,128,0.7)'
                    : 'rgba(129,140,248,0.35)');
    });

    const px = n => nodes[n].x * W;
    const py = n => nodes[n].y * H + 10;

    // draw base edges
    edges.forEach(([s,t]) => {
      const key  = `${s}-${t}`;
      const rkey = `${t}-${s}`;
      const st   = (edgeState[key] || edgeState[rkey] || 'idle');
      const col  = st === 'red'   ? '#f87171'
                 : st === 'green' ? '#4ade80'
                 : 'rgba(129,140,248,0.2)';
      const markId = st === 'red' ? 'app-red' : st === 'green' ? 'app-green' : 'app-idle';
      svg.append('line')
        .attr('x1', px(s)).attr('y1', py(s))
        .attr('x2', px(t)).attr('y2', py(t))
        .attr('stroke', col)
        .attr('stroke-width', st !== 'idle' ? 2.2 : 1)
        .attr('marker-end', `url(#${markId})`);
    });

    // draw new edge (always pink dashed)
    const [ns, nt] = newEdge;
    svg.append('line')
      .attr('x1', px(ns)).attr('y1', py(ns))
      .attr('x2', px(nt)).attr('y2', py(nt))
      .attr('stroke','#f472b6').attr('stroke-width', 2.5)
      .attr('stroke-dasharray','6,3')
      .attr('marker-end','url(#app-idle)');

    // draw nodes
    nodes.forEach(n => {
      const st  = nodeState[n.id] || 'idle';
      const col = st === 'red'   ? '#f87171'
                : st === 'green' ? '#4ade80'
                : '#818cf8';
      const fill = st === 'red'   ? 'rgba(248,113,113,0.18)'
                 : st === 'green' ? 'rgba(74,222,128,0.18)'
                 : 'rgba(129,140,248,0.07)';
      const g = svg.append('g').attr('transform', `translate(${px(n.id)},${py(n.id)})`);
      g.append('circle').attr('r', 13)
        .attr('fill', fill).attr('stroke', col).attr('stroke-width', st !== 'idle' ? 2 : 1.2);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','10px').attr('font-weight','700')
        .text(n.id);
    });

    // status label top-left
    if (label) {
      svg.append('text').attr('x', 8).attr('y', 14)
        .attr('fill', mode === 'naive' ? '#f87171' : '#4ade80')
        .attr('font-size','11px').attr('font-weight','700')
        .text(label);
    }
  }

  function idle() {
    render({}, {}, '');
  }

  // ── NAIVE: flash entire graph red, wave by wave ──────────────
  function runNaive() {
    clearTimeout(timer);
    idle();

    // step 0: show new edge arriving
    setTimeout(() => {
      render({}, {}, '+ new edge inserted');
    }, 300);

    // step 1: ALL nodes + edges go red simultaneously
    setTimeout(() => {
      const ns = {}, es = {};
      nodes.forEach(n => { ns[n.id] = 'red'; });
      edges.forEach(([s,t]) => { es[`${s}-${t}`] = 'red'; });
      render(ns, es, '⚠ Recomputing entire graph...');
      desc.innerHTML = `
        <strong>Naive:</strong> After each edge insertion, we recompute the entire graph from scratch.
        <span class="approach-counter approach-counter-bad">Work: all ${nodes.length} nodes processed</span>`;
    }, 700);

    // step 2: flash off, then repeat
    setTimeout(() => idle(), 1600);
    setTimeout(() => {
      const ns = {}, es = {};
      nodes.forEach(n => { ns[n.id] = 'red'; });
      edges.forEach(([s,t]) => { es[`${s}-${t}`] = 'red'; });
      render(ns, es, '⚠ Recomputing entire graph...');
    }, 2100);
    setTimeout(() => idle(), 3000);
    // loop
    timer = setTimeout(() => runNaive(), 3600);
  }

  // ── SMART: BFS ripple green from inserted node ───────────────
  function runSmart() {
    clearTimeout(timer);
    idle();

    const layers = bfsLayers(newEdge[0], 3); // ripple from source of new edge
    const visited = new Set();
    const activeEdges = {};

    // step 0: show new edge arriving
    setTimeout(() => {
      render({}, {}, '+ new edge inserted');
    }, 300);

    // ripple each BFS layer
    layers.forEach((layer, depth) => {
      setTimeout(() => {
        layer.forEach(n => visited.add(n));
        // activate edges between visited nodes
        edges.forEach(([s,t]) => {
          if (visited.has(s) && visited.has(t)) activeEdges[`${s}-${t}`] = 'green';
        });
        const ns = {};
        visited.forEach(n => { ns[n] = 'green'; });
        const affected = visited.size;
        render(ns, activeEdges, `✓ Updating structure locally...`);
        desc.innerHTML = `
          <strong>Smart:</strong> We maintain a structure that encodes answers. When a new edge arrives, we update only the affected parts.
          <span class="approach-counter approach-counter-good">Work: only ${affected} affected node${affected > 1 ? 's' : ''} processed</span>`;
      }, 700 + depth * 500);
    });

    // reset and loop
    const loopDelay = 700 + layers.length * 500 + 1200;
    setTimeout(() => idle(), loopDelay);
    timer = setTimeout(() => runSmart(), loopDelay + 600);
  }

  window.setApproach = function(m) {
    mode = m;
    document.getElementById('toggle-naive').classList.toggle('active', m === 'naive');
    document.getElementById('toggle-smart').classList.toggle('active', m === 'smart');
    if (m === 'naive') runNaive();
    else runSmart();
  };

  idle();
  window.addEventListener('resize', () => idle());
  setTimeout(() => runNaive(), 600);
})();

/* ═══════════════════════════════════════════════════════════
   FLOW GRAPH — Section 3
═══════════════════════════════════════════════════════════ */
(function initFlowGraph() {
  const svg = d3.select('#flow-graph').attr('height', 240);
  let animating = false;
  let raf = null;
  let particles = [];
  let t = 0;

  const nodeData = [
    {id:'S', x:0.08, y:0.5, type:'source'},
    {id:'A', x:0.3,  y:0.15},
    {id:'B', x:0.3,  y:0.85},
    {id:'C', x:0.55, y:0.15},
    {id:'D', x:0.55, y:0.85},
    {id:'E', x:0.55, y:0.5},
    {id:'T', x:0.92, y:0.5, type:'sink'}
  ];

  const edgeData = [
    {s:'S',t:'A', cap:4, cost:2},
    {s:'S',t:'B', cap:3, cost:1},
    {s:'A',t:'C', cap:3, cost:3},
    {s:'A',t:'E', cap:2, cost:1},
    {s:'B',t:'D', cap:3, cost:2},
    {s:'B',t:'E', cap:2, cost:4},
    {s:'C',t:'T', cap:3, cost:2},
    {s:'D',t:'T', cap:3, cost:1},
    {s:'E',t:'T', cap:4, cost:3}
  ];

  const flowPath = ['S','A','E','T'];
  const flowPath2 = ['S','B','D','T'];

  function getW() { return document.getElementById('flow-graph').getBoundingClientRect().width || 340; }

  function nodePos(id, W) {
    const n = nodeData.find(d => d.id === id);
    return { x: n.x * W, y: n.y * 220 + 10 };
  }

  function renderStatic(W, activeEdges) {
    svg.attr('width', W).selectAll('*').remove();
    const defs = svg.append('defs');
    defs.append('marker').attr('id','arr-flow').attr('viewBox','0 -5 10 10')
      .attr('refX',18).attr('refY',0).attr('markerWidth',5).attr('markerHeight',5)
      .attr('orient','auto')
      .append('path').attr('d','M0,-5L10,0L0,5').attr('fill','rgba(96,165,250,0.6)');

    edgeData.forEach(e => {
      const s = nodePos(e.s, W), t2 = nodePos(e.t, W);
      const isActive = activeEdges && activeEdges.some(([a,b]) => a === e.s && b === e.t);
      svg.append('line')
        .attr('x1',s.x).attr('y1',s.y).attr('x2',t2.x).attr('y2',t2.y)
        .attr('stroke', isActive ? '#60a5fa' : 'rgba(129,140,248,0.3)')
        .attr('stroke-width', isActive ? 2.5 : 1.5)
        .attr('marker-end','url(#arr-flow)');

      const mx = (s.x + t2.x) / 2, my = (s.y + t2.y) / 2;
      svg.append('text').attr('x',mx).attr('y',my - 4)
        .attr('text-anchor','middle').attr('fill','rgba(148,163,184,0.7)')
        .attr('font-size','9px').text(`c:${e.cost}`);
    });

    nodeData.forEach(n => {
      const p = nodePos(n.id, W);
      const g = svg.append('g').attr('transform',`translate(${p.x},${p.y})`);
      const col = n.type === 'source' ? '#4ade80' : n.type === 'sink' ? '#f87171' : '#818cf8';
      g.append('circle').attr('r',14)
        .attr('fill', `${col}22`).attr('stroke',col).attr('stroke-width',2);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','11px').attr('font-weight','700').text(n.id);
    });
  }

  function animateFlow() {
    const W = getW();
    const paths = [flowPath, flowPath2];
    let step = 0;
    const activeEdges = [];

    function nextStep() {
      if (step >= flowPath.length - 1 + flowPath2.length - 1) {
        renderStatic(W, activeEdges);
        animating = false;
        document.getElementById('flow-play').textContent = '▶ Animate Flow';
        return;
      }
      if (step < flowPath.length - 1) {
        activeEdges.push([flowPath[step], flowPath[step+1]]);
      } else {
        const i = step - (flowPath.length - 1);
        activeEdges.push([flowPath2[i], flowPath2[i+1]]);
      }
      renderStatic(W, activeEdges);
      step++;
      setTimeout(nextStep, 500);
    }
    nextStep();
  }

  document.getElementById('flow-play').addEventListener('click', () => {
    if (animating) return;
    animating = true;
    document.getElementById('flow-play').textContent = '⏳ Animating...';
    animateFlow();
  });

  document.getElementById('flow-reset').addEventListener('click', () => {
    animating = false;
    document.getElementById('flow-play').textContent = '▶ Animate Flow';
    renderStatic(getW(), []);
  });

  renderStatic(getW(), []);
  window.addEventListener('resize', () => renderStatic(getW(), []));
})();

/* ═══════════════════════════════════════════════════════════
   BRIDGE — Flow → Cycles (5-step animation)
   Reuses the same S/A/B/C/D/E/T graph from the flow section.
   Sits between Breakthrough and Min-Ratio Cycle.
═══════════════════════════════════════════════════════════ */
(function initBridgeGraph() {

  const svg = d3.select('#bridge-graph');
  const H   = 260;

  /* same graph as flow section */
  const NODES = [
    {id:'S', x:0.07, y:0.50, type:'source'},
    {id:'A', x:0.30, y:0.14},
    {id:'B', x:0.30, y:0.86},
    {id:'C', x:0.57, y:0.14},
    {id:'D', x:0.57, y:0.86},
    {id:'E', x:0.57, y:0.50},
    {id:'T', x:0.93, y:0.50, type:'sink'}
  ];
  const EDGES = [
    {s:'S',t:'A',cost:2}, {s:'S',t:'B',cost:1},
    {s:'A',t:'C',cost:3}, {s:'A',t:'E',cost:1},
    {s:'B',t:'D',cost:2}, {s:'B',t:'E',cost:4},
    {s:'C',t:'T',cost:2}, {s:'D',t:'T',cost:1},
    {s:'E',t:'T',cost:3}
  ];

  /* the single edge we push flow on in step 0 */
  const PUSH_EDGE   = {s:'S', t:'A'};
  /* edges the routing system spreads flow across */
  const SPREAD_EDGES = ['S-A','A-E','E-T','S-B','B-D','D-T'];
  /* intended edge vs actual spread — mismatch */
  const INTENDED    = ['S-A','A-C','C-T'];
  const ACTUAL      = ['S-A','A-E','E-T'];
  /* cycle formed by mismatch */
  const CYCLE_EDGES = ['A-C','C-T','T-E','E-A'];   // residual cycle
  const CYCLE_NODES = new Set(['A','C','T','E']);

  /* ── step definitions ─────────────────────────────────── */
  const STEPS = [
    {
      title: 'Step 1 — Push Flow',
      body:  'We push <strong>1 unit of flow</strong> on edge S → A.',
      formula: null
    },
    {
      title: 'Step 2 — Flow Spreads',
      body:  'The flow does not stay on one edge — it <strong>spreads across the graph</strong> along multiple paths.',
      formula: null
    },
    {
      title: 'Step 3 — Mismatch',
      body:  '<span style="color:#60a5fa">What we wanted</span> (dashed blue) ≠ <span style="color:#fbbf24">what actually happened</span> (yellow). This gap is the mismatch.',
      formula: 'Mismatch = 1ₑ − A·bₑ'
    },
    {
      title: 'Step 4 — Cycle Formation',
      body:  'The mismatch traces out a <strong style="color:#f472b6">cycle</strong> in the graph. Non-cycle edges fade away.',
      formula: null
    },
    {
      title: 'Step 5 — Which Cycle?',
      body:  'Which cycle gives the <strong>best improvement per unit of flow</strong>? That is the min-ratio cycle.',
      formula: 'min  (Σ cost) / (Σ length)'
    }
  ];

  /* ── state ────────────────────────────────────────────── */
  let step = 0;

  /* ── DOM ──────────────────────────────────────────────── */
  const titleEl   = document.getElementById('bridge-step-title');
  const bodyEl    = document.getElementById('bridge-step-body');
  const formulaEl = document.getElementById('bridge-formula');
  const statusEl  = document.getElementById('bridge-status');
  const counterEl = document.getElementById('bridge-counter');
  const prevBtn   = document.getElementById('bridge-prev');
  const nextBtn   = document.getElementById('bridge-next');

  function getW() {
    const el = document.getElementById('bridge-graph');
    return el ? el.getBoundingClientRect().width || 420 : 420;
  }

  function px(id, W) { return NODES.find(n => n.id === id).x * W; }
  function py(id)    { return NODES.find(n => n.id === id).y * H; }

  /* ── render ───────────────────────────────────────────── */
  function render(s) {
    const W = getW();
    svg.attr('width', W).attr('height', H).selectAll('*').remove();

    /* markers */
    const defs = svg.append('defs');
    const markers = {
      blue:   'rgba(96,165,250,0.55)',
      yellow: '#fbbf24',
      pink:   '#f472b6',
      dashed: 'rgba(96,165,250,0.4)'
    };
    Object.entries(markers).forEach(([k, col]) => {
      defs.append('marker').attr('id', `br-arr-${k}`)
        .attr('viewBox','0 -5 10 10').attr('refX',16).attr('refY',0)
        .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill', col);
    });

    /* build edge state map */
    const edgeState = {}; // key → 'blue'|'yellow'|'pink'|'dashed'|'dim'
    EDGES.forEach(e => { edgeState[`${e.s}-${e.t}`] = 'blue'; });

    if (s === 0) {
      edgeState[`${PUSH_EDGE.s}-${PUSH_EDGE.t}`] = 'yellow';
    }
    if (s === 1) {
      SPREAD_EDGES.forEach(k => { edgeState[k] = 'yellow'; });
    }
    if (s === 2) {
      // dim everything, show intended as dashed blue, actual as yellow
      EDGES.forEach(e => { edgeState[`${e.s}-${e.t}`] = 'dim'; });
      INTENDED.forEach(k => { edgeState[k] = 'dashed'; });
      ACTUAL.forEach(k   => { edgeState[k] = 'yellow'; });
    }
    if (s === 3) {
      EDGES.forEach(e => { edgeState[`${e.s}-${e.t}`] = 'dim'; });
      CYCLE_EDGES.forEach(k => { edgeState[k] = 'pink'; });
    }
    if (s === 4) {
      // fade everything except cycle
      EDGES.forEach(e => { edgeState[`${e.s}-${e.t}`] = 'dim'; });
      CYCLE_EDGES.forEach(k => { edgeState[k] = 'pink'; });
    }

    /* draw edges */
    EDGES.forEach(e => {
      const key = `${e.s}-${e.t}`;
      const st  = edgeState[key] || 'blue';
      const col = st === 'yellow' ? '#fbbf24'
                : st === 'pink'   ? '#f472b6'
                : st === 'dashed' ? '#60a5fa'
                : st === 'dim'    ? 'rgba(129,140,248,0.18)'
                : 'rgba(96,165,250,0.35)';
      const sw  = st === 'yellow' || st === 'pink' ? 2.8
                : st === 'dashed' ? 2
                : st === 'dim'    ? 1
                : 1.4;
      const mark = st === 'dim' ? '' : `url(#br-arr-${st === 'dashed' ? 'dashed' : st === 'yellow' ? 'yellow' : st === 'pink' ? 'pink' : 'blue'})`;

      const x1 = px(e.s, W), y1 = py(e.s);
      const x2 = px(e.t, W), y2 = py(e.t);

      const line = svg.append('line')
        .attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2)
        .attr('stroke', col).attr('stroke-width', sw);
      if (st === 'dashed') line.attr('stroke-dasharray', '6,3');
      if (mark) line.attr('marker-end', mark);

      /* cost label — larger, brighter, with pill background */
      if (st !== 'dim') {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        // small offset perpendicular to edge so label doesn't sit on line
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.sqrt(dx*dx + dy*dy) || 1;
        const ox = -dy / len * 10, oy = dx / len * 10;
        const lx = mx + ox, ly = my + oy;
        const labelCol = st === 'yellow' ? '#fbbf24'
                       : st === 'pink'   ? '#f472b6'
                       : '#e2e8f0';
        // pill background
        svg.append('rect')
          .attr('x', lx - 14).attr('y', ly - 9)
          .attr('width', 28).attr('height', 16).attr('rx', 4)
          .attr('fill','rgba(10,10,20,0.72)');
        svg.append('text')
          .attr('x', lx).attr('y', ly + 1)
          .attr('text-anchor','middle').attr('dominant-baseline','middle')
          .attr('fill', labelCol)
          .attr('font-size','11px').attr('font-weight','600')
          .text(`c:${e.cost}`);
      }
    });

    /* draw residual cycle edges (T→E, E→A don't exist in base graph) */
    if (s >= 3) {
      const residual = [['T','E'],['E','A']];
      residual.forEach(([from, to]) => {
        const x1 = px(from, W), y1 = py(from);
        const x2 = px(to,   W), y2 = py(to);
        svg.append('line')
          .attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2)
          .attr('stroke','#f472b6').attr('stroke-width', 2.8)
          .attr('stroke-dasharray', '5,3')
          .attr('marker-end','url(#br-arr-pink)');
      });
    }

    /* draw nodes */
    NODES.forEach(n => {
      const onCycle = s >= 3 && CYCLE_NODES.has(n.id);
      const isFlow  = s === 0 && (n.id === 'S' || n.id === 'A');
      const dimNode = (s === 2 || s === 3 || s === 4) && !onCycle && n.id !== 'S' && n.id !== 'T';

      const baseCol = n.type === 'source' ? '#4ade80'
                    : n.type === 'sink'   ? '#f87171'
                    : '#818cf8';
      const col  = onCycle ? '#f472b6' : isFlow ? '#fbbf24' : baseCol;
      const fill = onCycle ? 'rgba(244,114,182,0.18)'
                 : isFlow  ? 'rgba(251,191,36,0.18)'
                 : `${baseCol}18`;
      const op   = dimNode ? 0.25 : 1;

      const g = svg.append('g')
        .attr('transform', `translate(${px(n.id, W)},${py(n.id)})`)
        .attr('opacity', op);
      g.append('circle').attr('r', 15)
        .attr('fill', fill).attr('stroke', col).attr('stroke-width', onCycle ? 2.5 : 1.8);
      /* pulse ring on cycle nodes in step 4 */
      if (s === 4 && onCycle) {
        g.append('circle').attr('r', 20)
          .attr('fill','none').attr('stroke','#f472b6')
          .attr('stroke-width',1).attr('stroke-dasharray','3,3').attr('opacity',0.5);
      }
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','11px').attr('font-weight','700').text(n.id);
    });

    /* step 0: highlight the pushed edge with a flow label below graph (not on SVG) */
  }

  /* ── sidebar update ───────────────────────────────────── */
  function update(s) {
    const st = STEPS[s];
    titleEl.textContent   = st.title;
    bodyEl.innerHTML      = st.body;
    counterEl.textContent = `${s + 1} / ${STEPS.length}`;
    prevBtn.disabled = s === 0;
    nextBtn.disabled = s === STEPS.length - 1;

    /* caption below graph */
    const captions = [
      'Pushing 1 unit of flow on edge S → A',
      'Flow spreads — multiple edges carry it',
      'Intended path (dashed blue) ≠ actual path (yellow)',
      'Mismatch traces a cycle: A → C → T → E → A',
      'Which cycle gives the best improvement per unit flow?'
    ];
    if (statusEl) statusEl.textContent = captions[s];

    if (st.formula) {
      formulaEl.style.display = 'block';
      formulaEl.textContent   = st.formula;
    } else {
      formulaEl.style.display = 'none';
    }

    /* chips */
    document.querySelectorAll('.bridge-chip').forEach((c, i) => {
      c.classList.toggle('active', i === s);
      c.classList.toggle('done',   i < s);
    });

    render(s);
  }

  /* ── nav ──────────────────────────────────────────────── */
  prevBtn.addEventListener('click', () => { if (step > 0) update(--step); });
  nextBtn.addEventListener('click', () => { if (step < STEPS.length - 1) update(++step); });

  document.querySelectorAll('.bridge-chip').forEach(chip => {
    chip.addEventListener('click', () => { step = +chip.dataset.bstep; update(step); });
  });

  window.addEventListener('resize', () => render(step));

  update(0);
})();

/* ═══════════════════════════════════════════════════════════
   IPM STEPPER — Min-Ratio Cycle interactive walkthrough
   Graph: S,A,B,C,D,T  with costs on every edge
   6 steps that build the story progressively
═══════════════════════════════════════════════════════════ */
(function initIPMStepper() {

  /* ── graph data ─────────────────────────────────────────── */
  const NODES = {
    S: {x:0.08, y:0.50, label:'S', type:'source'},
    A: {x:0.32, y:0.18, label:'A'},
    B: {x:0.32, y:0.82, label:'B'},
    C: {x:0.68, y:0.18, label:'C'},
    D: {x:0.68, y:0.82, label:'D'},
    T: {x:0.92, y:0.50, label:'T', type:'sink'}
  };
  const NODE_IDS = ['S','A','B','C','D','T'];

  // base edges: [from, to, cost]
  const BASE_EDGES = [
    ['S','A', 2], ['S','B', 1],
    ['A','C', 2], ['B','D', 2],
    ['C','T', 3], ['D','T', 1],
    ['A','B',-3], ['C','D', 1]
  ];

  // flow on each edge per step (keyed "from-to")
  const FLOW = {
    'S-A':1,'S-B':1,'A-C':1,'B-D':1,'C-T':1,'D-T':1,'A-B':0,'C-D':0
  };

  // Cycle 1: A→B→D→C→A  (the negative-cost cycle)
  const CYCLE1 = ['A','B','D','C','A'];
  // Cycle 2: S→A→C→T→... we use a simpler second cycle for comparison
  // C1 cost = -3+2+1+2 = 2... let's compute properly:
  // A→B: -3, B→D: 2, D→C: we need reverse C→D cost=1 so D→C=-1 (residual), C→A: reverse A→C cost=2 so C→A=-2
  // Cycle1 edges in residual: A→B(-3), B→D(2), D→C(-1), C→A(-2) → total = -4, length=4, ratio=-1.0
  // Cycle 2: S→B→D→T and back via T→C→A→S (residual)
  // We'll define two explicit cycles with pre-computed values for clarity
  const CYCLES = [
    {
      id: 'C1',
      label: 'Cycle 1',
      path: ['A','B','D','C','A'],
      cost: -4,
      length: 4,
      color: '#f472b6'
    },
    {
      id: 'C2',
      label: 'Cycle 2',
      path: ['S','A','C','T','B','S'],  // longer cycle for contrast
      cost: -2,
      length: 5,
      color: '#fbbf24'
    }
  ];

  /* ── step definitions ───────────────────────────────────── */
  const STEPS = [
    {
      title: 'Step 1 — Initial Flow',
      body:  'We have a valid flow through the network, but it may not be optimal. Flow travels along two paths: <strong>S→A→C→T</strong> and <strong>S→B→D→T</strong>.',
      highlight: {edges: ['S-A','A-C','C-T','S-B','B-D','D-T'], color:'blue'},
      showCycle: null, showBadge: false, showTable: false, showFlow: true
    },
    {
      title: 'Step 2 — Reveal a Cycle',
      body:  'Instead of recomputing paths, IPM adjusts flow using <strong>cycles</strong>. A cycle lets us shift flow without changing how much enters or leaves any node.',
      highlight: {edges: ['A-B','B-D','D-C','C-A'], color:'pink'},
      showCycle: 0, showBadge: false, showTable: false, showFlow: true,
      animateCycle: true
    },
    {
      title: 'Step 3 — Cycle Cost',
      body:  'The edge <strong>A→B has cost −3</strong> (negative!). Pushing flow around this cycle <em>reduces</em> total cost. This is a <strong>negative-cost cycle</strong>.',
      highlight: {edges: ['A-B'], color:'red'},
      showCycle: 0, showBadge: true, showTable: false, showFlow: true
    },
    {
      title: 'Step 4 — Apply the Update',
      body:  'We push flow along the cycle. Only the affected edges change — the rest of the graph is untouched. Cost drops without a full recomputation.',
      highlight: {edges: ['A-B','B-D','D-C','C-A'], color:'green'},
      showCycle: 0, showBadge: false, showTable: false, showFlow: true,
      animateFlow: true
    },
    {
      title: 'Step 5 — Compare Cycles',
      body:  'There are many possible cycles. Each has a different total cost and length. We need to pick the <em>best</em> one.',
      highlight: null,
      showCycle: 'both', showBadge: false, showTable: true, showFlow: false
    },
    {
      title: 'Step 6 — Min-Ratio Selection',
      body:  'We choose the cycle with the <strong>lowest cost/length ratio</strong> — the most cost reduction per unit of flow pushed. This is the <strong>min-ratio cycle</strong>.',
      highlight: {edges: ['A-B','B-D','D-C','C-A'], color:'green'},
      showCycle: 0, showBadge: false, showTable: true, showFlow: false,
      winner: 'C1'
    }
  ];

  /* ── state ──────────────────────────────────────────────── */
  let currentStep = 0;
  let animTimer   = null;
  let animPhase   = 0;   // for cycle pulse animation

  /* ── DOM refs ───────────────────────────────────────────── */
  const svgEl    = document.getElementById('ipm-graph');
  const svg      = d3.select('#ipm-graph');
  const badge    = document.getElementById('ipm-cycle-badge');
  const titleEl  = document.getElementById('ipm-step-title');
  const bodyEl   = document.getElementById('ipm-step-body');
  const tableEl  = document.getElementById('ipm-ratio-table');
  const row1El   = document.getElementById('ipm-row-c1');
  const row2El   = document.getElementById('ipm-row-c2');
  const prevBtn  = document.getElementById('ipm-prev');
  const nextBtn  = document.getElementById('ipm-next');
  const counterEl= document.getElementById('ipm-step-counter');

  /* ── helpers ────────────────────────────────────────────── */
  function getW() { return svgEl.getBoundingClientRect().width || 420; }
  function px(id, W, H) { return NODES[id].x * W; }
  function py(id, W, H) { return NODES[id].y * H; }

  function edgeColor(step, edgeKey) {
    const s = STEPS[step];
    if (!s.highlight) return null;
    if (s.highlight.edges.includes(edgeKey)) return s.highlight.color;
    return null;
  }

  const COLOR_MAP = {
    blue:  {stroke:'#60a5fa', fill:'rgba(96,165,250,0.15)',  marker:'#60a5fa'},
    red:   {stroke:'#f87171', fill:'rgba(248,113,113,0.15)', marker:'#f87171'},
    green: {stroke:'#4ade80', fill:'rgba(74,222,128,0.15)',  marker:'#4ade80'},
    pink:  {stroke:'#f472b6', fill:'rgba(244,114,182,0.15)', marker:'#f472b6'},
  };

  /* ── render ─────────────────────────────────────────────── */
  function render(step, pulse) {
    const W = getW(), H = 280;
    svg.attr('width', W).attr('height', H).selectAll('*').remove();

    const s = STEPS[step];

    // defs / markers
    const defs = svg.append('defs');
    ['def','blue','red','green','pink'].forEach(k => {
      const col = k === 'def' ? 'rgba(129,140,248,0.45)' : COLOR_MAP[k].marker;
      defs.append('marker').attr('id',`ipm-arr-${k}`)
        .attr('viewBox','0 -5 10 10').attr('refX',15).attr('refY',0)
        .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',col);
    });

    // build active edge set
    const activeEdges = {};
    if (s.highlight) {
      s.highlight.edges.forEach(k => { activeEdges[k] = s.highlight.color; });
    }
    // cycle overlays
    if (s.showCycle === 'both') {
      CYCLES.forEach(c => {
        for (let i = 0; i < c.path.length - 1; i++) {
          activeEdges[`${c.path[i]}-${c.path[i+1]}`] = c.id === 'C1' ? 'pink' : 'yellow';
        }
      });
    }

    // draw edges
    BASE_EDGES.forEach(([from, to, cost]) => {
      const key  = `${from}-${to}`;
      const col  = activeEdges[key];
      const cm   = col && COLOR_MAP[col] ? COLOR_MAP[col] : null;
      const stroke = cm ? cm.stroke : 'rgba(129,140,248,0.22)';
      const markId = cm ? `ipm-arr-${col}` : 'ipm-arr-def';
      const sw   = cm ? 2.5 : 1.2;

      // pulse effect on animated cycle edges
      const isPulse = pulse && s.animateCycle && activeEdges[key];
      const opacity = isPulse ? (0.5 + 0.5 * Math.sin(animPhase * 0.3)) : 1;

      // flow thickness bonus
      const flowW = s.showFlow && FLOW[key] ? FLOW[key] * 2 : 0;

      // curved edges for A-B and C-D to avoid overlap
      const isCurved = (from === 'A' && to === 'B') || (from === 'C' && to === 'D');

      const x1 = px(from, W, H), y1 = py(from, W, H);
      const x2 = px(to,   W, H), y2 = py(to,   W, H);

      if (isCurved) {
        const mx = (x1 + x2) / 2 + (from === 'A' ? -30 : 30);
        const my = (y1 + y2) / 2;
        svg.append('path')
          .attr('d', `M${x1},${y1} Q${mx},${my} ${x2},${y2}`)
          .attr('fill','none')
          .attr('stroke', stroke).attr('stroke-width', sw + flowW)
          .attr('opacity', opacity)
          .attr('marker-end', `url(#${markId})`);
      } else {
        svg.append('line')
          .attr('x1',x1).attr('y1',y1).attr('x2',x2).attr('y2',y2)
          .attr('stroke', stroke).attr('stroke-width', sw + flowW)
          .attr('opacity', opacity)
          .attr('marker-end', `url(#${markId})`);
      }

      // cost label
      const mx = (x1 + x2) / 2, my2 = (y1 + y2) / 2;
      const isNeg = cost < 0;
      svg.append('text')
        .attr('x', mx + (isCurved ? (from === 'A' ? -22 : 22) : 0))
        .attr('y', my2 - 5)
        .attr('text-anchor','middle')
        .attr('fill', isNeg ? '#f87171' : 'rgba(148,163,184,0.75)')
        .attr('font-size','10px').attr('font-weight', isNeg ? '700' : '400')
        .text(cost > 0 ? `+${cost}` : `${cost}`);
    });

    // draw nodes
    NODE_IDS.forEach(id => {
      const n  = NODES[id];
      const x  = px(id, W, H), y = py(id, W, H);
      const col = n.type === 'source' ? '#4ade80'
                : n.type === 'sink'   ? '#f87171'
                : '#818cf8';
      const g = svg.append('g').attr('transform',`translate(${x},${y})`);
      g.append('circle').attr('r', 16)
        .attr('fill', `${col}18`).attr('stroke', col).attr('stroke-width', 2);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','11px').attr('font-weight','700')
        .text(id);
    });

    // cycle 2 overlay (step 4-5 only)
    if (s.showCycle === 'both') {
      CYCLES.forEach((c, ci) => {
        const cx = c.path.slice(0,-1).reduce((s,id) => s + px(id,W,H), 0) / (c.path.length-1);
        const cy2 = c.path.slice(0,-1).reduce((s,id) => s + py(id,W,H), 0) / (c.path.length-1);
        svg.append('text').attr('x', cx).attr('y', cy2)
          .attr('text-anchor','middle').attr('dy','0.35em')
          .attr('fill', c.color).attr('font-size','10px').attr('font-weight','700')
          .text(c.label);
      });
    }
  }

  /* ── sidebar content ────────────────────────────────────── */
  function updateSidebar(step) {
    const s = STEPS[step];
    titleEl.textContent = s.title;
    bodyEl.innerHTML    = s.body;
    counterEl.textContent = `${step + 1} / ${STEPS.length}`;
    prevBtn.disabled = step === 0;
    nextBtn.disabled = step === STEPS.length - 1;

    // step nav pills
    document.querySelectorAll('.ipm-step-btn').forEach((btn, i) => {
      btn.classList.toggle('active', i === step);
    });

    // badge
    if (s.showBadge) {
      badge.style.display = 'block';
      badge.innerHTML = `
        <div class="ipm-badge-row"><span class="ipm-badge-label">Cycle cost</span><span class="ipm-badge-val red">−4</span></div>
        <div class="ipm-badge-row"><span class="ipm-badge-label">Length</span><span class="ipm-badge-val">4</span></div>
        <div class="ipm-badge-row"><span class="ipm-badge-label">Ratio</span><span class="ipm-badge-val green">−1.0</span></div>`;
    } else {
      badge.style.display = 'none';
    }

    // ratio table
    if (s.showTable) {
      tableEl.style.display = 'block';
      const winner = s.winner;
      CYCLES.forEach((c, i) => {
        const ratio = (c.cost / c.length).toFixed(2);
        const isWinner = winner && c.id === winner;
        const el = i === 0 ? row1El : row2El;
        el.innerHTML = `
          <span style="color:${c.color};font-weight:700">${c.label}</span>
          <span style="color:#f87171">${c.cost}</span>
          <span>${c.length}</span>
          <span style="color:${isWinner ? '#4ade80' : '#e2e8f0'};font-weight:${isWinner?'700':'400'}">
            ${ratio}${isWinner ? ' ✓' : ''}
          </span>`;
        el.classList.toggle('ipm-ratio-winner', !!isWinner);
      });
    } else {
      tableEl.style.display = 'none';
    }
  }

  /* ── animation loop ─────────────────────────────────────── */
  function startAnim(step) {
    clearInterval(animTimer);
    const s = STEPS[step];
    if (s.animateCycle || s.animateFlow) {
      animPhase = 0;
      animTimer = setInterval(() => {
        animPhase++;
        render(step, true);
      }, 80);
      // stop after 3s
      setTimeout(() => clearInterval(animTimer), 3000);
    }
  }

  /* ── navigation ─────────────────────────────────────────── */
  function goTo(step) {
    clearInterval(animTimer);
    currentStep = step;
    render(step, false);
    updateSidebar(step);
    startAnim(step);
  }

  nextBtn.addEventListener('click', () => { if (currentStep < STEPS.length - 1) goTo(currentStep + 1); });
  prevBtn.addEventListener('click', () => { if (currentStep > 0) goTo(currentStep - 1); });

  document.querySelectorAll('.ipm-step-btn').forEach(btn => {
    btn.addEventListener('click', () => goTo(+btn.dataset.step));
  });

  window.addEventListener('resize', () => render(currentStep, false));

  // boot
  goTo(0);
})();

/* ═══════════════════════════════════════════════════════════
/* ═══════════════════════════════════════════════════════════
   ROUTING GRAPH — 3-step oblivious routing explainer
   Step 0: Normal graph, many paths (motivation)
   Step 1: Fixed routes highlighted (oblivious idea)
   Step 2: Tree embedding + interactive LCA picker
═══════════════════════════════════════════════════════════ */
(function initRoutingGraph() {

  /* graph nodes/edges for steps 0 & 1 */
  const GNODES = [
    {id:'A', x:0.12, y:0.50},
    {id:'B', x:0.35, y:0.18},
    {id:'C', x:0.65, y:0.18},
    {id:'D', x:0.88, y:0.50},
    {id:'E', x:0.35, y:0.82},
    {id:'F', x:0.65, y:0.82}
  ];
  const GEDGES = [
    ['A','B'],['A','E'],['B','C'],['B','E'],
    ['C','D'],['C','F'],['E','F'],['F','D']
  ];
  const ALL_PATHS = [
    ['A','B','C','D'],
    ['A','E','F','D'],
    ['A','B','E','F','D'],
    ['A','E','B','C','D']
  ];
  const FIXED_PATH = ['A','B','C','D'];

  /* tree nodes/edges for step 2 */
  const TNODES = [
    {id:'hub',  x:0.50, y:0.10, label:'Global Hub', type:'root'},
    {id:'regA', x:0.25, y:0.38, label:'Region A',   type:'inner'},
    {id:'regB', x:0.75, y:0.38, label:'Region B',   type:'inner'},
    {id:'1',    x:0.10, y:0.72, label:'1', type:'leaf'},
    {id:'2',    x:0.28, y:0.72, label:'2', type:'leaf'},
    {id:'3',    x:0.44, y:0.72, label:'3', type:'leaf'},
    {id:'4',    x:0.60, y:0.72, label:'4', type:'leaf'},
    {id:'5',    x:0.78, y:0.72, label:'5', type:'leaf'},
    {id:'6',    x:0.94, y:0.72, label:'6', type:'leaf'}
  ];
  const TEDGES = [
    ['hub','regA'],['hub','regB'],
    ['regA','1'],['regA','2'],['regA','3'],
    ['regB','4'],['regB','5'],['regB','6']
  ];
  const TPARENT = {
    '1':'regA','2':'regA','3':'regA',
    '4':'regB','5':'regB','6':'regB',
    'regA':'hub','regB':'hub','hub':null
  };

  function ancestors(n) {
    const a=[n]; let cur=n;
    while(TPARENT[cur]){cur=TPARENT[cur];a.push(cur);}
    return a;
  }
  function lca(a,b){
    const aa=new Set(ancestors(a)); let cur=b;
    while(cur&&!aa.has(cur))cur=TPARENT[cur];
    return cur;
  }
  function pathToLCA(from,to){
    const l=lca(from,to),up=[];
    let cur=from;
    while(cur!==l){up.push(cur);cur=TPARENT[cur];}
    up.push(l);
    const down=[]; cur=to;
    while(cur!==l){down.unshift(cur);cur=TPARENT[cur];}
    return [...up,...down];
  }

  /* state */
  let currentTab=0, pathAnim=null, pathIdx=0;
  let fromNode=null, toNode=null;
  let lcaTimer=null;

  /* DOM */
  const svgEl    = document.getElementById('routing-graph');
  const svg      = d3.select('#routing-graph');
  const pathLabel= document.getElementById('routing-path-label');
  const titleEl  = document.getElementById('routing-step-title');
  const bodyEl   = document.getElementById('routing-step-body');
  const pickerEl = document.getElementById('routing-picker');
  const lcaInfo  = document.getElementById('routing-lca-info');
  const lcaText  = document.getElementById('routing-lca-text');
  const prevBtn  = document.getElementById('routing-prev');
  const nextBtn  = document.getElementById('routing-next');

  function getW(){ return svgEl.getBoundingClientRect().width||420; }
  const GH = 270;

  const STEPS = [
    {
      title:'The Problem — too many choices',
      body:'Between any two nodes there are <strong>many possible paths</strong>. Deciding which one to use dynamically — after seeing each new edge — is expensive. Every update could change the best route.'
    },
    {
      title:'The Idea — fix routes in advance',
      body:'What if we <strong>commit to one route per pair before knowing the traffic</strong>? This is called <em>oblivious routing</em>. It trades perfect optimality for speed — we never need to recompute.'
    },
    {
      title:'The Structure — a routing tree',
      body:'We embed the graph into a <strong>tree</strong>. Every route goes <em>up</em> to a common meeting point (LCA), then <em>down</em> to the target. One rule covers all pairs — no decisions needed.'
    }
  ];

  /* render graph (steps 0 & 1) */
  function renderGraph(activeEdges, activeNodes, dimOthers){
    const W=getW();
    svg.attr('width',W).attr('height',GH).selectAll('*').remove();
    const defs=svg.append('defs');
    ['def','yellow'].forEach(k=>{
      const col=k==='yellow'?'#fbbf24':'rgba(129,140,248,0.4)';
      defs.append('marker').attr('id','rt-arr-'+k)
        .attr('viewBox','0 -5 10 10').attr('refX',16).attr('refY',0)
        .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',col);
    });
    const px=id=>GNODES.find(n=>n.id===id).x*W;
    const py=id=>GNODES.find(n=>n.id===id).y*GH;
    GEDGES.forEach(([s,t])=>{
      const key=s+'-'+t, rev=t+'-'+s;
      const isAct=activeEdges.has(key)||activeEdges.has(rev);
      svg.append('line')
        .attr('x1',px(s)).attr('y1',py(s)).attr('x2',px(t)).attr('y2',py(t))
        .attr('stroke',isAct?'#fbbf24':'rgba(129,140,248,0.2)')
        .attr('stroke-width',isAct?2.5:1.2)
        .attr('opacity',dimOthers&&!isAct?0.2:1)
        .attr('marker-end',isAct?'url(#rt-arr-yellow)':'url(#rt-arr-def)');
    });
    GNODES.forEach(n=>{
      const isAct=activeNodes.has(n.id);
      const isAD=n.id==='A'||n.id==='D';
      const col=isAD?'#4ade80':isAct?'#fbbf24':'#818cf8';
      const fill=isAD?'rgba(74,222,128,0.18)':isAct?'rgba(251,191,36,0.15)':'rgba(129,140,248,0.08)';
      const g=svg.append('g').attr('transform','translate('+px(n.id)+','+py(n.id)+')');
      g.append('circle').attr('r',16)
        .attr('fill',fill).attr('stroke',col).attr('stroke-width',isAct||isAD?2:1.2)
        .attr('opacity',dimOthers&&!isAct&&!isAD?0.25:1);
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','12px').attr('font-weight','700').text(n.id);
    });
  }

  /* render tree (step 2) */
  function renderTree(activeEdgeSet, activeNodeSet, lcaNode){
    const W=getW();
    svg.attr('width',W).attr('height',GH).selectAll('*').remove();
    const defs=svg.append('defs');
    ['tree','yellow'].forEach(k=>{
      const col=k==='yellow'?'#fbbf24':'#a78bfa';
      defs.append('marker').attr('id','rt-t-'+k)
        .attr('viewBox','0 -5 10 10').attr('refX',14).attr('refY',0)
        .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',col);
    });
    const px=id=>TNODES.find(n=>n.id===id).x*W;
    const py=id=>TNODES.find(n=>n.id===id).y*GH;
    TEDGES.forEach(([s,t])=>{
      const key=s+'-'+t, rev=t+'-'+s;
      const isAct=activeEdgeSet.has(key)||activeEdgeSet.has(rev);
      svg.append('line')
        .attr('x1',px(s)).attr('y1',py(s)).attr('x2',px(t)).attr('y2',py(t))
        .attr('stroke',isAct?'#fbbf24':'rgba(167,139,250,0.35)')
        .attr('stroke-width',isAct?3:1.5)
        .attr('marker-end',isAct?'url(#rt-t-yellow)':'url(#rt-t-tree)');
    });
    TNODES.forEach(n=>{
      const isAct=activeNodeSet.has(n.id);
      const isLCA=n.id===lcaNode;
      const isLeaf=n.type==='leaf';
      const isFrom=n.id===fromNode, isTo=n.id===toNode;
      const col=isLCA?'#fbbf24':isFrom?'#4ade80':isTo?'#f87171':isAct?'#fbbf24':n.type==='root'?'#818cf8':n.type==='inner'?'#a78bfa':'rgba(167,139,250,0.7)';
      const fill=isLCA?'rgba(251,191,36,0.2)':isFrom?'rgba(74,222,128,0.18)':isTo?'rgba(248,113,113,0.18)':isAct?'rgba(251,191,36,0.12)':'rgba(167,139,250,0.07)';
      const r=isLeaf?13:n.type==='root'?18:15;
      const g=svg.append('g')
        .attr('transform','translate('+px(n.id)+','+py(n.id)+')')
        .style('cursor',isLeaf?'pointer':'default');
      if(isLeaf) g.on('click',()=>onLeafClick(n.id));
      g.append('circle').attr('r',r).attr('fill',fill).attr('stroke',col)
        .attr('stroke-width',isAct||isLCA||isFrom||isTo?2.2:1.2);
      if(isLCA){
        g.append('circle').attr('r',r+5).attr('fill','none').attr('stroke','#fbbf24')
          .attr('stroke-width',1.5).attr('stroke-dasharray','4,3').attr('opacity',0.6);
      }
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size',isLeaf?'11px':'9px')
        .attr('font-weight','700').text(n.label);
    });
  }

  /* step 0: cycle through paths */
  function runStep0(){
    clearInterval(pathAnim); pathIdx=0;
    function showPath(){
      const path=ALL_PATHS[pathIdx%ALL_PATHS.length];
      const eSet=new Set(), nSet=new Set(path);
      for(let i=0;i<path.length-1;i++) eSet.add(path[i]+'-'+path[i+1]);
      renderGraph(eSet,nSet,true);
      pathLabel.style.display='block';
      pathLabel.textContent='Path: '+path.join(' \u2192 ');
      pathIdx++;
    }
    showPath();
    pathAnim=setInterval(showPath,1400);
  }

  /* step 1: fixed route */
  function runStep1(){
    clearInterval(pathAnim); clearInterval(lcaTimer);
    const eSet=new Set(), nSet=new Set(FIXED_PATH);
    for(let i=0;i<FIXED_PATH.length-1;i++) eSet.add(FIXED_PATH[i]+'-'+FIXED_PATH[i+1]);
    renderGraph(eSet,nSet,true);
    pathLabel.style.display='block';
    pathLabel.textContent='Fixed route: '+FIXED_PATH.join(' \u2192 ');
  }

  /* step 2: tree + picker */
  function runStep2(){
    clearInterval(pathAnim); clearInterval(lcaTimer);
    fromNode=null; toNode=null;
    renderTree(new Set(),new Set(),null);
    pathLabel.style.display='none';
    lcaInfo.style.display='none';
    buildPicker();
  }

  function buildPicker(){
    const leaves=TNODES.filter(n=>n.type==='leaf').map(n=>n.id);
    const fromDiv=document.getElementById('routing-from-btns');
    const toDiv=document.getElementById('routing-to-btns');
    fromDiv.innerHTML=''; toDiv.innerHTML='';
    leaves.forEach(id=>{
      const bf=document.createElement('button');
      bf.className='routing-node-btn'; bf.textContent=id; bf.dataset.node=id;
      bf.addEventListener('click',()=>{
        fromNode=id;
        fromDiv.querySelectorAll('.routing-node-btn').forEach(b=>b.classList.remove('active'));
        bf.classList.add('active');
        if(fromNode&&toNode&&fromNode!==toNode) animateLCA();
      });
      fromDiv.appendChild(bf);
      const bt=document.createElement('button');
      bt.className='routing-node-btn'; bt.textContent=id; bt.dataset.node=id;
      bt.addEventListener('click',()=>{
        toNode=id;
        toDiv.querySelectorAll('.routing-node-btn').forEach(b=>b.classList.remove('active'));
        bt.classList.add('active');
        if(fromNode&&toNode&&fromNode!==toNode) animateLCA();
      });
      toDiv.appendChild(bt);
    });
  }

  function animateLCA(){
    clearInterval(lcaTimer);
    const path=pathToLCA(fromNode,toNode);
    const l=lca(fromNode,toNode);
    const lcaLabel=TNODES.find(n=>n.id===l).label;
    let step=0;
    lcaInfo.style.display='block';
    lcaText.innerHTML='Routing rule: <strong>'+fromNode+'</strong> \u2192 up to <strong style="color:#fbbf24">'+lcaLabel+'</strong> \u2192 down to <strong>'+toNode+'</strong>';
    lcaTimer=setInterval(()=>{
      step++;
      const aN=new Set(path.slice(0,step+1));
      const aE=new Set();
      for(let i=0;i<Math.min(step,path.length-1);i++){
        aE.add(path[i]+'-'+path[i+1]);
        aE.add(path[i+1]+'-'+path[i]);
      }
      renderTree(aE,aN,l);
      if(step>=path.length-1) clearInterval(lcaTimer);
    },450);
  }

  function onLeafClick(id){
    if(!fromNode){
      fromNode=id;
      document.querySelectorAll('#routing-from-btns .routing-node-btn').forEach(b=>{
        b.classList.toggle('active',b.dataset.node===id);
      });
    } else if(!toNode&&id!==fromNode){
      toNode=id;
      document.querySelectorAll('#routing-to-btns .routing-node-btn').forEach(b=>{
        b.classList.toggle('active',b.dataset.node===id);
      });
      // show selected label immediately
      updateSelectionLabel();
    } else {
      resetSelection();
    }
  }

  function updateSelectionLabel(){
    if(!fromNode||!toNode) return;
    const l=lca(fromNode,toNode);
    const lcaLabel=TNODES.find(n=>n.id===l).label;
    lcaInfo.style.display='block';
    lcaText.innerHTML='Selected: <strong style="color:#4ade80">'+fromNode+'</strong> → <strong style="color:#f87171">'+toNode+'</strong>';
    // update rule example in right panel
    const exEl=document.getElementById('routing-rule-example');
    if(exEl){
      exEl.style.display='block';
      const path=pathToLCA(fromNode,toNode);
      const pathStr=path.map((id,i)=>{
        const n=TNODES.find(n=>n.id===id);
        const lbl=n?n.label:id;
        const isL=id===l;
        const isFrom=id===fromNode, isTo=id===toNode;
        const col=isL?'#fbbf24':isFrom?'#4ade80':isTo?'#f87171':'#94a3b8';
        return '<span style="color:'+col+';font-weight:'+(isL||isFrom||isTo?'700':'400')+'">'+lbl+'</span>';
      }).join(' <span style="color:#475569">→</span> ');
      exEl.innerHTML='Example ('+fromNode+' → '+toNode+'):<br/>'+pathStr+'<br/><span style="color:#94a3b8;font-size:0.78rem">(LCA is <span style="color:#fbbf24">'+lcaLabel+'</span>)</span>';
    }
  }

  function resetSelection(){
    fromNode=null; toNode=null;
    clearInterval(lcaTimer);
    document.querySelectorAll('.routing-node-btn').forEach(b=>b.classList.remove('active'));
    if(lcaInfo) lcaInfo.style.display='none';
    const exEl=document.getElementById('routing-rule-example');
    if(exEl) exEl.style.display='none';
    renderTree(new Set(),new Set(),null);
  }

  /* ── wire up new buttons ──────────────────────────────── */
  const animBtn  = document.getElementById('routing-animate-btn');
  const pathBtn  = document.getElementById('routing-show-path-btn');
  const resetBtn = document.getElementById('routing-reset-btn');

  if(animBtn) animBtn.addEventListener('click',()=>{
    if(fromNode&&toNode&&fromNode!==toNode) animateLCA();
  });

  if(pathBtn) pathBtn.addEventListener('click',()=>{
    if(!fromNode||!toNode||fromNode===toNode) return;
    clearInterval(lcaTimer);
    const path=pathToLCA(fromNode,toNode);
    const l=lca(fromNode,toNode);
    const aE=new Set(), aN=new Set(path);
    for(let i=0;i<path.length-1;i++){
      aE.add(path[i]+'-'+path[i+1]);
      aE.add(path[i+1]+'-'+path[i]);
    }
    renderTree(aE,aN,l);
  });

  if(resetBtn) resetBtn.addEventListener('click',()=>resetSelection());

  // build picker and boot into tree view
  buildPicker();
  renderTree(new Set(),new Set(),null);

  window.addEventListener('resize',()=>renderTree(new Set(),new Set(),null));
})();

/* ═══════════════════════════════════════════════════════════
   HRG — Section 7 (Hierarchical Routing Graph)
   3 layers: dense → clustered → sparse backbone
   Each layer visually reduces edges to show sparsification
═══════════════════════════════════════════════════════════ */
(function initHRG() {
  const svg  = d3.select('#hrg-graph').attr('height', 250);
  const desc = document.getElementById('hrg-desc');
  let currentLayer = 0;

  const layers = [
    {
      tabLabel: 'Layer 0 — Full graph',
      caption:  'Layer 0 — Dense graph: every node and edge present. Expensive to update.',
      captionColor: '#f87171',
      nodes: [
        {id:0,x:0.08,y:0.20},{id:1,x:0.28,y:0.10},{id:2,x:0.50,y:0.18},
        {id:3,x:0.72,y:0.10},{id:4,x:0.92,y:0.20},
        {id:5,x:0.08,y:0.55},{id:6,x:0.28,y:0.65},{id:7,x:0.50,y:0.55},
        {id:8,x:0.72,y:0.65},{id:9,x:0.92,y:0.55},
        {id:10,x:0.18,y:0.90},{id:11,x:0.50,y:0.90},{id:12,x:0.82,y:0.90}
      ],
      edges: [
        [0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,9],
        [10,11],[11,12],[0,5],[1,6],[2,7],[3,8],[4,9],
        [5,10],[7,11],[9,12],[1,7],[3,7],[6,11],[2,8]
      ],
      color: '#818cf8',
      nodeR: 9
    },
    {
      tabLabel: 'Layer 1 — Clustered',
      caption:  'Layer 1 — Clusters reduce connections. Only inter-cluster edges remain.',
      captionColor: '#fbbf24',
      nodes: [
        {id:0,x:0.15,y:0.22},{id:1,x:0.50,y:0.14},{id:2,x:0.85,y:0.22},
        {id:3,x:0.15,y:0.72},{id:4,x:0.50,y:0.78},{id:5,x:0.85,y:0.72}
      ],
      edges: [[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]],
      color: '#34d399',
      nodeR: 14,
      // cluster halos: groups of original nodes each super-node represents
      clusters: [
        {cx:0.15,cy:0.22,r:0.13},
        {cx:0.50,cy:0.14,r:0.13},
        {cx:0.85,cy:0.22,r:0.13},
        {cx:0.15,cy:0.72,r:0.13},
        {cx:0.50,cy:0.78,r:0.13},
        {cx:0.85,cy:0.72,r:0.13}
      ]
    },
    {
      tabLabel: 'Layer 2 — Backbone',
      caption:  'Layer 2 — Sparse backbone: just a few super-nodes. Ultra-fast global updates.',
      captionColor: '#4ade80',
      nodes: [
        {id:0,x:0.28,y:0.30},{id:1,x:0.72,y:0.30},
        {id:2,x:0.28,y:0.72},{id:3,x:0.72,y:0.72}
      ],
      edges: [[0,1],[2,3],[0,2],[1,3]],
      color: '#f472b6',
      nodeR: 20,
      clusters: [
        {cx:0.28,cy:0.30,r:0.20},
        {cx:0.72,cy:0.30,r:0.20},
        {cx:0.28,cy:0.72,r:0.20},
        {cx:0.72,cy:0.72,r:0.20}
      ]
    }
  ];

  function getW() {
    return document.getElementById('hrg-graph').getBoundingClientRect().width || 340;
  }

  function render(W, idx) {
    const layer = layers[idx];
    const H = 230;
    svg.attr('width', W).attr('height', H).selectAll('*').remove();

    const defs = svg.append('defs');
    // marker
    defs.append('marker').attr('id','arr-hrg')
      .attr('viewBox','0 -5 10 10').attr('refX',16).attr('refY',0)
      .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
      .append('path').attr('d','M0,-5L10,0L0,5').attr('fill', layer.color + 'aa');

    // cluster halos (layers 1 & 2)
    if (layer.clusters) {
      layer.clusters.forEach(c => {
        svg.append('ellipse')
          .attr('cx', c.cx * W).attr('cy', c.cy * H)
          .attr('rx', c.r * W * 0.85).attr('ry', c.r * H * 0.75)
          .attr('fill', layer.color + '0d')
          .attr('stroke', layer.color + '33')
          .attr('stroke-width', 1.5)
          .attr('stroke-dasharray', '5,3');
      });
    }

    // edges — stroke width scales with sparsity
    const edgeSW = idx === 0 ? 1.2 : idx === 1 ? 1.8 : 2.5;
    layer.edges.forEach(([s, t]) => {
      const sn = layer.nodes[s], tn = layer.nodes[t];
      svg.append('line')
        .attr('x1', sn.x * W).attr('y1', sn.y * H)
        .attr('x2', tn.x * W).attr('y2', tn.y * H)
        .attr('stroke', layer.color + (idx === 0 ? '55' : '88'))
        .attr('stroke-width', edgeSW)
        .attr('marker-end', 'url(#arr-hrg)');
    });

    // nodes
    layer.nodes.forEach((n, i) => {
      const x = n.x * W, y = n.y * H;
      const g = svg.append('g').attr('transform', `translate(${x},${y})`);
      g.append('circle').attr('r', layer.nodeR)
        .attr('fill', layer.color + '22')
        .attr('stroke', layer.color)
        .attr('stroke-width', idx === 0 ? 1.5 : 2);
      const label = idx === 2 ? `R${i}` : idx === 1 ? `C${i}` : `${i}`;
      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0')
        .attr('font-size', idx === 0 ? '9px' : idx === 1 ? '10px' : '11px')
        .attr('font-weight','700').text(label);
    });

    // stats badge top-right
    const badge = `${layer.nodes.length} nodes · ${layer.edges.length} edges`;
    const bw = badge.length * 6.2 + 16;
    svg.append('rect')
      .attr('x', W - bw - 6).attr('y', 6)
      .attr('width', bw).attr('height', 20).attr('rx', 6)
      .attr('fill','rgba(0,0,0,0.55)');
    svg.append('text')
      .attr('x', W - bw / 2 - 6).attr('y', 19)
      .attr('text-anchor','middle')
      .attr('fill', layer.color).attr('font-size','10px').attr('font-weight','700')
      .text(badge);

    // caption below
    if (desc) {
      desc.style.borderColor = layer.captionColor + '55';
      desc.innerHTML = `<span style="color:${layer.captionColor};font-weight:700">${layer.caption}</span>`;
    }
  }

  window.showLayer = function(idx) {
    currentLayer = idx;
    document.querySelectorAll('.layer-tab').forEach((t, i) => t.classList.toggle('active', i === idx));
    render(getW(), idx);
  };

  render(getW(), 0);
  window.addEventListener('resize', () => render(getW(), currentLayer));
})();


/* ═══════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════════════
   PIPELINE — 9-step evolving graph simulation
   One graph, S/A/B/C/D/E/F/G/H/T, 10 nodes
   Each step mutates the same visual state
═══════════════════════════════════════════════════════════ */
(function initPipeline() {

  const svg       = d3.select('#pipeline-graph');
  const stepNumEl = document.getElementById('pipe-step-num');
  const stepTitleEl = document.getElementById('pipe-step-title');
  const stepBodyEl  = document.getElementById('pipe-step-body');
  const stepWhyEl   = document.getElementById('pipe-step-why');
  const stepChangeEl= document.getElementById('pipe-step-change');
  const stepLabelEl = document.getElementById('pipe-step-label');
  const prevBtn   = document.getElementById('pipe-prev');
  const nextBtn   = document.getElementById('pipe-next');
  const playBtn   = document.getElementById('pipe-play');

  let currentStep = 0, playing = false, playTimer = null;
  const TOTAL = 9;

  /* ── graph layout ─────────────────────────────────────── */
  const NODES = {
    S: {x:0.05, y:0.50, type:'source'},
    A: {x:0.22, y:0.22},
    B: {x:0.22, y:0.78},
    C: {x:0.42, y:0.50},
    D: {x:0.58, y:0.22},
    E: {x:0.58, y:0.50},
    F: {x:0.58, y:0.78},
    G: {x:0.75, y:0.30},
    H: {x:0.75, y:0.70},
    T: {x:0.95, y:0.50, type:'sink'}
  };
  const NODE_IDS = ['S','A','B','C','D','E','F','G','H','T'];

  /* base edges [from, to, cost] — F→C is the special inserted edge */
  const BASE_EDGES = [
    ['S','A', 2], ['S','B', 3],
    ['A','C', 2], ['B','C', 1],
    ['C','D', 2], ['D','T', 3],
    ['C','E', 1], ['E','F', 2],
    ['E','G', 2], ['G','T', 2],
    ['F','H', 1], ['H','T', 4]
  ];
  /* the inserted edge */
  const INSERT_EDGE = ['F','C',-4];

  /* shortest path S→T: S→A→C→E→G→T, cost = 2+2+1+2+2 = 9 */
  const SP_PATH = ['S','A','C','E','G','T'];

  /* flow edges (same as SP path) */
  const FLOW_EDGES = new Set(['S-A','A-C','C-E','E-G','G-T']);

  /* residual: reverse of flow edges */
  const RESIDUAL_EDGES = [['A','S'],['C','A'],['E','C'],['G','E'],['T','G']];

  /* negative cycle C→E→F→C */
  const CYCLE_EDGES = new Set(['C-E','E-F','F-C']);
  const CYCLE_NODES = new Set(['C','E','F']);

  /* SCC containing cycle */
  const SCC_NODES = new Set(['C','D','E','F','G','H']);

  /* candidate cycles for min-ratio comparison */
  const CAND1 = new Set(['C-E','E-F','F-C']);          // cost=-1, len=3, ratio=-0.33
  const CAND2 = new Set(['C-D','D-T','T-G','G-E','E-C']); // cost=4, len=5, ratio=0.8

  /* ── step definitions ─────────────────────────────────── */
  const STEPS = [
    {
      title: 'Insert Edge',
      body:  'Edge F → C (cost −4) is inserted into the graph. Only the local region around F and C needs updating.',
      why:   'The HRG structure means we touch O(log n) clusters, not the whole graph.',
      change: 'Local update: only affected clusters recomputed',
      changeColor: '#818cf8',
      color: '#818cf8'
    },
    {
      title: 'Find Shortest Path S → T',
      body:  'We find the shortest path from S to T: S → A → C → E → G → T with total cost 9.',
      why:   'This gives us the initial flow route. The potential function guides us to the cheapest path.',
      change: 'Path cost: 2 + 2 + 1 + 2 + 2 = 9',
      changeColor: '#60a5fa',
      color: '#60a5fa'
    },
    {
      title: 'Push 1 Unit of Flow',
      body:  'We push 1 unit of flow along the shortest path. Each edge on the path carries flow.',
      why:   'Pushing flow reduces the problem. We now need to find if we can do better.',
      change: 'Flow: S→A→C→E→G→T (1 unit)',
      changeColor: '#fbbf24',
      color: '#fbbf24'
    },
    {
      title: 'Build Residual Graph',
      body:  'Reverse edges appear for every edge carrying flow. These represent the option to "undo" flow.',
      why:   'The residual graph captures all remaining improvement opportunities.',
      change: 'Residual edges: A→S, C→A, E→C, G→E, T→G',
      changeColor: '#a78bfa',
      color: '#a78bfa'
    },
    {
      title: 'Detect Negative-Cost Cycle',
      body:  'The inserted edge F→C (cost −4) creates a negative-cost cycle: C → E → F → C (total cost −1).',
      why:   'A negative cycle means we can reduce total cost by circulating flow around it.',
      change: 'Cycle cost: 1 + 2 + (−4) = −1',
      changeColor: '#f472b6',
      color: '#f472b6'
    },
    {
      title: 'Identify SCC',
      body:  'The cycle lies inside a Strongly Connected Component containing C, D, E, F, G, H.',
      why:   'SCCs bound where cycles can exist. We only search for cycles within SCCs.',
      change: 'SCC: {C, D, E, F, G, H}',
      changeColor: '#34d399',
      color: '#34d399'
    },
    {
      title: 'Compare Cycles — Pick Min-Ratio',
      body:  'Cycle 1 (C→E→F→C): ratio = −1/3 ≈ −0.33. Cycle 2 (C→D→T→…): ratio = +0.8. Cycle 1 wins.',
      why:   'The min-ratio cycle gives the most cost reduction per unit of flow pushed.',
      change: 'Min-ratio: C→E→F→C  (ratio −0.33)',
      changeColor: '#4ade80',
      color: '#4ade80'
    },
    {
      title: 'Push Flow Along Min-Ratio Cycle',
      body:  'We circulate flow around C → E → F → C. Edge costs update via the potential function.',
      why:   'Each iteration makes measurable progress toward the optimal flow.',
      change: 'Cost reduced by 1 unit. Repeat until no negative cycle.',
      changeColor: '#60a5fa',
      color: '#60a5fa'
    },
    {
      title: 'Convergence',
      body:  'After enough iterations, no negative-cost cycle remains. The flow is now optimal.',
      why:   'Total work across all iterations is Õ(m) — almost-linear in the graph size.',
      change: 'Done: optimal flow achieved in Õ(m) total time',
      changeColor: '#4ade80',
      color: '#4ade80'
    }
  ];

  const STEP_COLORS = STEPS.map(s => s.color);

  /* ── helpers ──────────────────────────────────────────── */
  function getW() {
    const el = document.getElementById('pipeline-graph');
    return el ? el.getBoundingClientRect().width || 700 : 700;
  }
  function px(id, W) { return NODES[id].x * W; }
  function py(id, H) { return NODES[id].y * H; }

  /* ── render ───────────────────────────────────────────── */
  function render(s) {
    const W = getW(), H = 360;
    svg.attr('width', W).attr('height', H).selectAll('*').remove();

    const defs = svg.append('defs');
    const markerColors = {
      def:      'rgba(129,140,248,0.4)',
      blue:     '#60a5fa',
      yellow:   '#fbbf24',
      pink:     '#f472b6',
      green:    '#4ade80',
      purple:   '#a78bfa',
      teal:     '#34d399',
      inserted: '#f472b6'
    };
    Object.entries(markerColors).forEach(([k,col]) => {
      defs.append('marker').attr('id','pp-'+k)
        .attr('viewBox','0 -5 10 10').attr('refX',18).attr('refY',0)
        .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
        .append('path').attr('d','M0,-5L10,0L0,5').attr('fill',col);
    });

    /* ── decide what to show per step ─────────────────── */
    const showInserted  = s >= 0;
    const showSP        = s === 1;
    const showFlow      = s >= 2 && s <= 3;
    const showResidual  = s === 3;
    const showCycle     = s >= 4 && s <= 5;
    const showSCC       = s === 5;
    const showCand      = s === 6;
    const showMinRatio  = s >= 6;
    const showOptFlow   = s === 7;
    const showConverge  = s === 8;

    /* ── draw base edges ──────────────────────────────── */
    BASE_EDGES.forEach(([from, to, cost]) => {
      const key = from+'-'+to;
      let col = 'rgba(129,140,248,0.22)', sw = 1.4, mark = 'url(#pp-def)', dash = '';

      if (showFlow && FLOW_EDGES.has(key))        { col='#fbbf24'; sw=3;   mark='url(#pp-yellow)'; }
      else if (showSP && SP_PATH.includes(from) && SP_PATH.includes(to) &&
               SP_PATH.indexOf(to) === SP_PATH.indexOf(from)+1)
                                                   { col='#60a5fa'; sw=3;   mark='url(#pp-blue)'; }
      else if (showCycle && CYCLE_EDGES.has(key))  { col='#f472b6'; sw=3.5; mark='url(#pp-pink)'; }
      else if (showMinRatio && CYCLE_EDGES.has(key) && s>=6) { col='#4ade80'; sw=3.5; mark='url(#pp-green)'; }
      else if (showCand && CAND2.has(key))         { col='#fbbf24'; sw=2;   mark='url(#pp-yellow)'; dash='4,2'; }
      else if (showSCC && SCC_NODES.has(from) && SCC_NODES.has(to)) { col='rgba(52,211,153,0.4)'; sw=1.8; }
      else if (showConverge)                       { col='rgba(74,222,128,0.3)'; sw=1.4; }

      const line = svg.append('line')
        .attr('x1',px(from,W)).attr('y1',py(from,H))
        .attr('x2',px(to,W)).attr('y2',py(to,H))
        .attr('stroke',col).attr('stroke-width',sw)
        .attr('marker-end',mark);
      if (dash) line.attr('stroke-dasharray',dash);

      /* cost label */
      const mx = (px(from,W)+px(to,W))/2;
      const my = (py(from,H)+py(to,H))/2;
      const dx = px(to,W)-px(from,W), dy = py(to,H)-py(from,H);
      const len = Math.sqrt(dx*dx+dy*dy)||1;
      const ox = -dy/len*11, oy = dx/len*11;
      const isNeg = cost < 0;
      const labelCol = isNeg ? '#f87171'
                     : (showFlow && FLOW_EDGES.has(key)) ? '#fbbf24'
                     : (showCycle && CYCLE_EDGES.has(key)) ? '#f472b6'
                     : '#94a3b8';
      svg.append('rect')
        .attr('x',mx+ox-13).attr('y',my+oy-8)
        .attr('width',26).attr('height',16).attr('rx',4)
        .attr('fill','rgba(10,10,20,0.75)');
      svg.append('text')
        .attr('x',mx+ox).attr('y',my+oy+1)
        .attr('text-anchor','middle').attr('dominant-baseline','middle')
        .attr('fill',labelCol).attr('font-size','11px').attr('font-weight',isNeg?'700':'500')
        .text(cost>0?'+'+cost:cost);
    });

    /* ── inserted edge F→C ────────────────────────────── */
    if (showInserted) {
      const [from,to,cost] = INSERT_EDGE;
      const col = (showCycle||showMinRatio) ? '#4ade80' : '#f472b6';
      const mark = (showCycle||showMinRatio) ? 'url(#pp-green)' : 'url(#pp-inserted)';
      svg.append('line')
        .attr('x1',px(from,W)).attr('y1',py(from,H))
        .attr('x2',px(to,W)).attr('y2',py(to,H))
        .attr('stroke',col).attr('stroke-width',3)
        .attr('stroke-dasharray', s===0?'7,3':'')
        .attr('marker-end',mark);
      const mx=(px(from,W)+px(to,W))/2, my=(py(from,H)+py(to,H))/2;
      svg.append('rect').attr('x',mx-14).attr('y',my-8).attr('width',28).attr('height',16).attr('rx',4).attr('fill','rgba(10,10,20,0.8)');
      svg.append('text').attr('x',mx).attr('y',my+1).attr('text-anchor','middle').attr('dominant-baseline','middle')
        .attr('fill','#f87171').attr('font-size','11px').attr('font-weight','700').text(cost);
    }

    /* ── residual edges ───────────────────────────────── */
    if (showResidual) {
      RESIDUAL_EDGES.forEach(([from,to]) => {
        const x1=px(from,W)+6, y1=py(from,H)+6, x2=px(to,W)+6, y2=py(to,H)+6;
        svg.append('line')
          .attr('x1',x1).attr('y1',y1).attr('x2',x2).attr('y2',y2)
          .attr('stroke','#a78bfa').attr('stroke-width',1.8)
          .attr('stroke-dasharray','5,3').attr('marker-end','url(#pp-purple)');
      });
    }

    /* ── SCC halo ─────────────────────────────────────── */
    if (showSCC) {
      const sccXs = [...SCC_NODES].map(id=>px(id,W));
      const sccYs = [...SCC_NODES].map(id=>py(id,H));
      const cx = sccXs.reduce((a,b)=>a+b,0)/sccXs.length;
      const cy = sccYs.reduce((a,b)=>a+b,0)/sccYs.length;
      const rx = (Math.max(...sccXs)-Math.min(...sccXs))/2 + 30;
      const ry = (Math.max(...sccYs)-Math.min(...sccYs))/2 + 30;
      svg.append('ellipse').attr('cx',cx).attr('cy',cy).attr('rx',rx).attr('ry',ry)
        .attr('fill','rgba(52,211,153,0.06)').attr('stroke','#34d399')
        .attr('stroke-width',1.5).attr('stroke-dasharray','6,3');
      svg.append('text').attr('x',cx).attr('y',cy-ry-6)
        .attr('text-anchor','middle').attr('fill','#34d399').attr('font-size','10px').attr('font-weight','700')
        .text('SCC');
    }

    /* ── nodes ────────────────────────────────────────── */
    NODE_IDS.forEach(id => {
      const n = NODES[id];
      const onCycle  = CYCLE_NODES.has(id) && (showCycle||showMinRatio);
      const onSP     = showSP && SP_PATH.includes(id);
      const onFlow   = showFlow && SP_PATH.includes(id);
      const onSCC    = showSCC && SCC_NODES.has(id);
      const onConv   = showConverge;

      const baseCol = n.type==='source'?'#4ade80':n.type==='sink'?'#f87171':'#818cf8';
      const col  = onCycle ? '#f472b6'
                 : (showMinRatio && CYCLE_NODES.has(id)) ? '#4ade80'
                 : onFlow  ? '#fbbf24'
                 : onSP    ? '#60a5fa'
                 : onSCC   ? '#34d399'
                 : onConv  ? '#4ade80'
                 : baseCol;
      const fill = col+'22';
      const r    = (onCycle||(showMinRatio&&CYCLE_NODES.has(id))) ? 18 : onFlow||onSP ? 17 : 15;
      const sw   = (onCycle||onFlow||onSP||(showMinRatio&&CYCLE_NODES.has(id))) ? 2.5 : 1.5;

      const g = svg.append('g').attr('transform',`translate(${px(id,W)},${py(id,H)})`);
      g.append('circle').attr('r',r).attr('fill',fill).attr('stroke',col).attr('stroke-width',sw);

      /* pulse ring on cycle nodes */
      if (onCycle || (showMinRatio && CYCLE_NODES.has(id))) {
        g.append('circle').attr('r',r+6).attr('fill','none')
          .attr('stroke', showMinRatio&&s>=6 ? '#4ade80' : '#f472b6')
          .attr('stroke-width',1).attr('stroke-dasharray','3,3').attr('opacity',0.5);
      }

      g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
        .attr('fill','#e2e8f0').attr('font-size','12px').attr('font-weight','700').text(id);
    });

    /* ── step 0 annotation: "new edge" badge ──────────── */
    if (s === 0) {
      const fx=px('F',W), fy=py('F',H), cx2=px('C',W), cy2=py('C',H);
      const mx=(fx+cx2)/2, my=(fy+cy2)/2;
      svg.append('rect').attr('x',mx-28).attr('y',my-22).attr('width',56).attr('height',18).attr('rx',9)
        .attr('fill','rgba(244,114,182,0.2)').attr('stroke','#f472b6').attr('stroke-width',1);
      svg.append('text').attr('x',mx).attr('y',my-11).attr('text-anchor','middle')
        .attr('fill','#f472b6').attr('font-size','9px').attr('font-weight','700').text('NEW EDGE');
    }

    /* ── step 8: "optimal" badge ──────────────────────── */
    if (s === 8) {
      svg.append('rect').attr('x',W/2-50).attr('y',8).attr('width',100).attr('height',22).attr('rx',11)
        .attr('fill','rgba(74,222,128,0.15)').attr('stroke','#4ade80').attr('stroke-width',1.5);
      svg.append('text').attr('x',W/2).attr('y',22).attr('text-anchor','middle')
        .attr('fill','#4ade80').attr('font-size','11px').attr('font-weight','700').text('✓ Optimal Flow');
    }
  }

  /* ── update sidebar ───────────────────────────────────── */
  function setStep(s) {
    currentStep = Math.max(0, Math.min(TOTAL-1, s));
    const sd = STEPS[currentStep];

    document.querySelectorAll('.pipe-progress-step').forEach((el,i) => {
      el.classList.toggle('active', i === currentStep);
      el.classList.toggle('done',   i < currentStep);
    });

    stepNumEl.textContent    = 'Step '+(currentStep+1)+' / '+TOTAL;
    stepNumEl.style.color    = sd.color;
    stepTitleEl.textContent  = sd.title;
    stepBodyEl.innerHTML     = sd.body;
    if (stepWhyEl) stepWhyEl.innerHTML = sd.why;
    stepChangeEl.textContent = sd.change;
    stepChangeEl.style.borderLeftColor = sd.changeColor;
    stepChangeEl.style.color           = sd.changeColor;
    stepLabelEl.textContent  = (currentStep+1)+' / '+TOTAL;
    prevBtn.disabled = currentStep === 0;
    nextBtn.disabled = currentStep === TOTAL-1;

    render(currentStep);
  }

  prevBtn.addEventListener('click', () => setStep(currentStep-1));
  nextBtn.addEventListener('click', () => setStep(currentStep+1));
  playBtn.addEventListener('click', () => {
    if (playing) {
      clearInterval(playTimer); playing = false;
      playBtn.textContent = '▶ Auto-play';
    } else {
      playing = true; playBtn.textContent = '⏸ Pause';
      if (currentStep >= TOTAL-1) setStep(0);
      playTimer = setInterval(() => {
        if (currentStep >= TOTAL-1) {
          clearInterval(playTimer); playing = false;
          playBtn.textContent = '▶ Auto-play';
        } else { setStep(currentStep+1); }
      }, 2400);
    }
  });

  document.querySelectorAll('.pipe-progress-step').forEach(el => {
    el.addEventListener('click', () => setStep(+el.dataset.pstep));
  });

  window.addEventListener('resize', () => render(currentStep));
  setStep(0);
})();


/* ═══════════════════════════════════════════════════════════
   APPLICATION CARDS — mini animated SVGs
═══════════════════════════════════════════════════════════ */
(function initAppCards() {

  /* shared arrow marker helper */
  function addMarker(svgSel, id, col) {
    let defs = svgSel.select('defs');
    if (defs.empty()) defs = svgSel.append('defs');
    defs.append('marker')
      .attr('id', id).attr('viewBox','0 -5 10 10')
      .attr('refX',14).attr('refY',0)
      .attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto')
      .append('path').attr('d','M0,-5L10,0L0,5').attr('fill', col);
  }

  /* ── 1. Cycle Detection ─────────────────────────────── */
  (function() {
    const el = document.getElementById('app-cycle-svg');
    if (!el) return;
    const svg = d3.select('#app-cycle-svg');
    const nodes = [{x:0.20,y:0.28},{x:0.50,y:0.10},{x:0.80,y:0.28},{x:0.65,y:0.75},{x:0.35,y:0.75}];
    const edges = [[0,1],[1,2],[2,3],[3,4],[4,0],[1,3]];
    const cycleSet = new Set(['0-1','1-2','2-3','3-4','4-0']);
    let on = false;

    function getW() { return el.getBoundingClientRect().width || 200; }

    function draw(W, highlight) {
      const H = 120;
      svg.attr('width', W).attr('height', H).selectAll('*').remove();
      addMarker(svg, 'acd-arr', highlight ? '#f472b6' : 'rgba(129,140,248,0.5)');
      edges.forEach(([s,t]) => {
        const isC = highlight && cycleSet.has(s+'-'+t);
        svg.append('line')
          .attr('x1',nodes[s].x*W).attr('y1',nodes[s].y*H)
          .attr('x2',nodes[t].x*W).attr('y2',nodes[t].y*H)
          .attr('stroke', isC ? '#f472b6' : 'rgba(129,140,248,0.3)')
          .attr('stroke-width', isC ? 2.5 : 1.2)
          .attr('marker-end','url(#acd-arr)');
      });
      nodes.forEach((n,i) => {
        const g = svg.append('g').attr('transform',`translate(${n.x*W},${n.y*H})`);
        g.append('circle').attr('r',10)
          .attr('fill', highlight ? 'rgba(244,114,182,0.12)' : 'rgba(129,140,248,0.08)')
          .attr('stroke', highlight ? '#f472b6' : '#818cf8').attr('stroke-width',1.5);
        g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
          .attr('fill','#e2e8f0').attr('font-size','9px').attr('font-weight','700').text(i);
      });
    }

    draw(getW(), false);
    setInterval(() => { on = !on; draw(getW(), on); }, 1200);
    window.addEventListener('resize', () => draw(getW(), on));
  })();

  /* ── 2. SCC ─────────────────────────────────────────── */
  (function() {
    const el = document.getElementById('app-scc-svg');
    if (!el) return;
    const svg = d3.select('#app-scc-svg');
    const nodes = [
      {x:0.12,y:0.50},{x:0.35,y:0.18},{x:0.35,y:0.82},
      {x:0.65,y:0.18},{x:0.65,y:0.82},{x:0.88,y:0.50}
    ];
    const edges = [[0,1],[0,2],[1,3],[2,4],[3,5],[4,5],[1,2],[3,4]];
    const scc1 = new Set([1,2]), scc2 = new Set([3,4]);
    let ph = 0;

    function getW() { return el.getBoundingClientRect().width || 200; }

    function draw(W, phase) {
      const H = 120;
      svg.attr('width', W).attr('height', H).selectAll('*').remove();
      addMarker(svg, 'scc-arr', 'rgba(52,211,153,0.6)');
      edges.forEach(([s,t]) => {
        svg.append('line')
          .attr('x1',nodes[s].x*W).attr('y1',nodes[s].y*H)
          .attr('x2',nodes[t].x*W).attr('y2',nodes[t].y*H)
          .attr('stroke','rgba(129,140,248,0.3)').attr('stroke-width',1.2)
          .attr('marker-end','url(#scc-arr)');
      });
      nodes.forEach((n,i) => {
        const inS1 = phase > 0 && scc1.has(i);
        const inS2 = phase > 0 && scc2.has(i);
        const col = inS1 ? '#34d399' : inS2 ? '#818cf8' : '#94a3b8';
        const g = svg.append('g').attr('transform',`translate(${n.x*W},${n.y*H})`);
        g.append('circle').attr('r',10)
          .attr('fill',(inS1||inS2)?col+'22':'rgba(129,140,248,0.07)')
          .attr('stroke',(inS1||inS2)?col:'rgba(129,140,248,0.4)').attr('stroke-width',(inS1||inS2)?2:1.2);
        g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
          .attr('fill','#e2e8f0').attr('font-size','9px').attr('font-weight','700').text(i);
      });
    }

    draw(getW(), 0);
    setInterval(() => { ph = (ph+1)%2; draw(getW(), ph); }, 1400);
    window.addEventListener('resize', () => draw(getW(), ph));
  })();

  /* ── 3. s-t Shortest Path ───────────────────────────── */
  (function() {
    const el = document.getElementById('app-sp-svg');
    if (!el) return;
    const svg = d3.select('#app-sp-svg');
    const nodes = [
      {x:0.08,y:0.50},{x:0.30,y:0.15},{x:0.30,y:0.85},
      {x:0.60,y:0.15},{x:0.60,y:0.85},{x:0.92,y:0.50}
    ];
    const edges = [[0,1],[0,2],[1,3],[2,4],[3,5],[4,5],[1,4],[2,3]];
    const pathSet = new Set(['0-1','1-3','3-5']);
    let on = false;

    function getW() { return el.getBoundingClientRect().width || 200; }

    function draw(W, highlight) {
      const H = 120;
      svg.attr('width', W).attr('height', H).selectAll('*').remove();
      addMarker(svg, 'sp-arr', highlight ? '#60a5fa' : 'rgba(129,140,248,0.4)');
      edges.forEach(([s,t]) => {
        const isP = highlight && pathSet.has(s+'-'+t);
        svg.append('line')
          .attr('x1',nodes[s].x*W).attr('y1',nodes[s].y*H)
          .attr('x2',nodes[t].x*W).attr('y2',nodes[t].y*H)
          .attr('stroke', isP ? '#60a5fa' : 'rgba(129,140,248,0.25)')
          .attr('stroke-width', isP ? 2.5 : 1.2)
          .attr('marker-end','url(#sp-arr)');
      });
      nodes.forEach((n,i) => {
        const isP = highlight && [0,1,3,5].includes(i);
        const col = i===0?'#4ade80':i===5?'#f87171':'#818cf8';
        const g = svg.append('g').attr('transform',`translate(${n.x*W},${n.y*H})`);
        g.append('circle').attr('r',10)
          .attr('fill', isP ? col+'22' : 'rgba(129,140,248,0.07)')
          .attr('stroke', isP ? col : 'rgba(129,140,248,0.4)').attr('stroke-width', isP?2:1.2);
        g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
          .attr('fill','#e2e8f0').attr('font-size','9px').attr('font-weight','700')
          .text(i===0?'S':i===5?'T':i);
      });
    }

    draw(getW(), false);
    setInterval(() => { on = !on; draw(getW(), on); }, 1300);
    window.addEventListener('resize', () => draw(getW(), on));
  })();

  /* ── 4. Min-Cost Flow ───────────────────────────────── */
  (function() {
    const el = document.getElementById('app-mcf-svg');
    if (!el) return;
    const svg = d3.select('#app-mcf-svg');
    const nodes = [
      {x:0.08,y:0.50,t:'source'},{x:0.35,y:0.20},{x:0.35,y:0.80},
      {x:0.65,y:0.20},{x:0.65,y:0.80},{x:0.92,y:0.50,t:'sink'}
    ];
    const edges = [[0,1],[0,2],[1,3],[2,4],[3,5],[4,5]];
    const f1 = new Set(['0-1','1-3','3-5']);
    const f2 = new Set(['0-2','2-4','4-5']);
    let ph = 0;

    function getW() { return el.getBoundingClientRect().width || 200; }

    function draw(W, phase) {
      const H = 120;
      svg.attr('width', W).attr('height', H).selectAll('*').remove();
      addMarker(svg, 'mcf-arr', '#4ade80');
      edges.forEach(([s,t]) => {
        const key = s+'-'+t;
        const isF = (phase===1&&f1.has(key))||(phase===2&&f2.has(key));
        svg.append('line')
          .attr('x1',nodes[s].x*W).attr('y1',nodes[s].y*H)
          .attr('x2',nodes[t].x*W).attr('y2',nodes[t].y*H)
          .attr('stroke', isF ? '#4ade80' : 'rgba(129,140,248,0.25)')
          .attr('stroke-width', isF ? 2.5 : 1.2)
          .attr('marker-end','url(#mcf-arr)');
      });
      nodes.forEach((n,i) => {
        const col = n.t==='source'?'#4ade80':n.t==='sink'?'#f87171':'#818cf8';
        const g = svg.append('g').attr('transform',`translate(${n.x*W},${n.y*H})`);
        g.append('circle').attr('r',10).attr('fill',col+'22').attr('stroke',col).attr('stroke-width',1.8);
        g.append('text').attr('text-anchor','middle').attr('dy','0.35em')
          .attr('fill','#e2e8f0').attr('font-size','9px').attr('font-weight','700')
          .text(n.t==='source'?'S':n.t==='sink'?'T':i);
      });
    }

    draw(getW(), 0);
    setInterval(() => { ph = (ph+1)%3; draw(getW(), ph); }, 1000);
    window.addEventListener('resize', () => draw(getW(), ph));
  })();

})();

/* ═══════════════════════════════════════════════════════════
   PERFORMANCE CHART — Mathematically Correct Complexity Comparison
═══════════════════════════════════════════════════════════ */
(function initPerfChart() {
  const canvas = document.getElementById('perf-chart');
  const slider = document.getElementById('perf-slider');
  const valEl  = document.getElementById('perf-val');
  if (!canvas || !slider) return;

  const ctx = canvas.getContext('2d');
  
  // Fixed parameters for mathematical correctness
  const FIXED_N = 1000; // Fixed n for O(m√n) calculation
  let showNormalized = false; // Toggle between actual and normalized view

  function computeComplexities(m) {
    // O(m√n) where n is fixed at 1000
    const naive = m * Math.sqrt(FIXED_N);
    
    // Õ(m) ≈ m * log²(m) for practical approximation
    const smart = m * Math.pow(Math.log2(Math.max(m, 2)), 2);
    
    return { naive, smart };
  }

  function draw(mMax) {
    const W = Math.max(canvas.offsetWidth || 400, 300);
    const H = 280; // Increased height for better spacing
    canvas.width = W;
    canvas.height = H;
    ctx.clearRect(0, 0, W, H);

    // Responsive padding based on screen size
    const isSmallScreen = W < 500;
    const pad = isSmallScreen 
      ? { t: 50, r: 60, b: 70, l: 80 }  // Smaller padding for mobile
      : { t: 60, r: 80, b: 80, l: 100 }; // Full padding for desktop
    
    const cW = W - pad.l - pad.r;
    const cH = H - pad.t - pad.b;

    // Generate data points
    const steps = 100;
    const dataPoints = [];
    let maxNaive = 0, maxSmart = 0;
    
    for (let i = 1; i <= steps; i++) {
      const m = Math.floor((mMax / steps) * i);
      const { naive, smart } = computeComplexities(m);
      dataPoints.push({ m, naive, smart });
      maxNaive = Math.max(maxNaive, naive);
      maxSmart = Math.max(maxSmart, smart);
    }

    // Determine scaling
    let scaleMax, yLabel;
    if (showNormalized) {
      scaleMax = 1;
      yLabel = isSmallScreen ? 'Normalized' : 'Normalized Runtime';
    } else {
      scaleMax = Math.max(maxNaive, maxSmart);
      yLabel = isSmallScreen ? 'Ops (×10⁶)' : 'Operations (×10⁶)';
    }

    const scaleX = m => pad.l + (m / mMax) * cW;

    // Chart background
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(pad.l, pad.t, cW, cH);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    
    // Horizontal grid lines
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + (i / 5) * cH;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + cW, y);
      ctx.stroke();
    }
    
    // Vertical grid lines
    for (let i = 0; i <= 5; i++) {
      const x = pad.l + (i / 5) * cW;
      ctx.beginPath();
      ctx.moveTo(x, pad.t);
      ctx.lineTo(x, pad.t + cH);
      ctx.stroke();
    }

    // Draw curves with reduced thickness for cleaner appearance
    function drawCurve(isNaive, color, lineWidth = 2.5) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      dataPoints.forEach((point, i) => {
        const x = scaleX(point.m);
        let y;
        
        if (showNormalized) {
          const val = isNaive ? point.naive : point.smart;
          const maxVal = isNaive ? maxNaive : maxSmart;
          const normalizedVal = val / maxVal;
          y = pad.t + cH - normalizedVal * cH;
        } else {
          const val = isNaive ? point.naive : point.smart;
          y = pad.t + cH - (val / scaleMax) * cH;
        }
        
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      
      ctx.stroke();
    }

    // Draw curves
    drawCurve(true, '#f87171', 2.5);   // O(m√n) - red
    drawCurve(false, '#4ade80', 2.5);  // Õ(m) - green

    // LEGEND - Responsive positioning
    const legendWidth = isSmallScreen ? 140 : 170;
    const legendX = Math.min(pad.l + cW - legendWidth + 10, W - legendWidth - 10);
    const legendY = isSmallScreen ? 15 : 20;
    
    // Legend background
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(legendX - 10, legendY - 5, legendWidth, 45);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(legendX - 10, legendY - 5, legendWidth, 45);
    
    // Legend items with responsive text
    const legendFontSize = isSmallScreen ? '10px' : '11px';
    ctx.font = `bold ${legendFontSize} Segoe UI, sans-serif`;
    ctx.textAlign = 'left';
    
    // Add text shadow for better readability
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    
    // O(m√n) legend
    ctx.fillStyle = '#f87171';
    ctx.fillRect(legendX, legendY, 18, 3);
    const legend1Text = isSmallScreen ? `O(m√n)` : `O(m√n) [n=${FIXED_N}]`;
    ctx.fillText(legend1Text, legendX + 23, legendY + 2);
    
    // Õ(m) legend  
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(legendX, legendY + 18, 18, 3);
    const legend2Text = isSmallScreen ? 'Õ(m)' : 'Õ(m) ≈ m·log²(m)';
    ctx.fillText(legend2Text, legendX + 23, legendY + 20);
    
    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // AXES LABELS - Properly positioned with adequate spacing
    ctx.fillStyle = '#e2e8f0';
    const axisLabelSize = isSmallScreen ? '12px' : '13px';
    ctx.font = `bold ${axisLabelSize} Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    
    // X-axis label - positioned below with proper spacing
    ctx.fillText('Graph Size (m)', pad.l + cW / 2, H - 20);
    
    // Y-axis label - rotated and positioned with proper spacing
    ctx.save();
    ctx.translate(isSmallScreen ? 20 : 25, pad.t + cH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    // AXIS TICK LABELS - With proper spacing and contrast
    const tickFontSize = isSmallScreen ? '9px' : '10px';
    ctx.font = `${tickFontSize} Segoe UI, sans-serif`;
    ctx.fillStyle = 'rgba(226,232,240,0.9)';
    
    // X-axis ticks
    const xTickCount = isSmallScreen ? 4 : 5;
    for (let i = 0; i <= xTickCount; i++) {
      const m = (mMax / xTickCount) * i;
      const x = pad.l + (i / xTickCount) * cW;
      ctx.textAlign = 'center';
      const tickText = isSmallScreen && m >= 1000 ? `${(m/1000).toFixed(0)}k` : m.toLocaleString();
      ctx.fillText(tickText, x, pad.t + cH + 25);
    }
    
    // Y-axis ticks
    for (let i = 0; i <= 5; i++) {
      const val = (scaleMax / 5) * i;
      const y = pad.t + cH - (i / 5) * cH;
      ctx.textAlign = 'right';
      
      if (showNormalized) {
        ctx.fillText((i / 5).toFixed(1), pad.l - 15, y + 4);
      } else {
        const displayVal = val / 1000000;
        ctx.fillText(displayVal.toFixed(1), pad.l - 15, y + 4);
      }
    }

    // PERFORMANCE GAP ANNOTATION - Positioned to avoid overlap
    if (!showNormalized && mMax > 1000 && !isSmallScreen) {
      const currentPoint = dataPoints[Math.floor(steps * 0.8)];
      const gapRatio = (currentPoint.naive / currentPoint.smart).toFixed(1);
      
      // Position annotation in bottom-left area to avoid curves
      const annotationX = pad.l + 80;
      const annotationY = pad.t + cH - 40;
      
      // Background box with better contrast
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(annotationX - 50, annotationY - 20, 100, 35);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.strokeRect(annotationX - 50, annotationY - 20, 100, 35);
      
      // Annotation text
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${gapRatio}× faster`, annotationX, annotationY - 5);
      ctx.font = '9px Segoe UI, sans-serif';
      ctx.fillText('improvement', annotationX, annotationY + 8);
    }

    // STATUS INDICATORS - Bottom area, non-overlapping
    const statusFontSize = isSmallScreen ? '10px' : '11px';
    ctx.fillStyle = 'rgba(129,140,248,0.8)';
    ctx.font = `bold ${statusFontSize} Segoe UI, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`m = ${mMax.toLocaleString()}`, pad.l, H - 45);

    // View mode indicator
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.font = `${statusFontSize} Segoe UI, sans-serif`;
    ctx.fillText(showNormalized ? 'Normalized View' : 'Actual Growth', pad.l, H - 30);

    // Interactive hint
    ctx.fillStyle = 'rgba(148,163,184,0.6)';
    ctx.font = `${isSmallScreen ? '8px' : '9px'} Segoe UI, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(isSmallScreen ? 'Tap to toggle' : 'Click to toggle view', pad.l + cW, H - 15);
  }

  function update() {
    const m = parseInt(slider.value);
    if (valEl) valEl.textContent = m.toLocaleString();
    draw(m);
  }

  // Toggle between actual and normalized view
  canvas.addEventListener('click', () => {
    showNormalized = !showNormalized;
    update();
  });

  slider.addEventListener('input', update);
  window.addEventListener('resize', update);
  
  // Initial draw
  setTimeout(update, 100);
})();
