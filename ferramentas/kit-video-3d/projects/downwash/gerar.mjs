// Gera storyboard.json das cenas 3D do vídeo "vantagem injusta / downwash" (narração ElevenLabs).
// Linha do tempo COMPACTA (só os trechos 3D); a montagem na HyperFrames desloca cada bloco:
//   bloco A 0–9.40 → 14.40 · bloco B 9.40–19.14 → 25.98 · bloco C 19.14–22.37 → 39.92 · bloco D 22.37–29.60 → 47.37
// Uso: node projects/downwash/gerar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = path.dirname(fileURLToPath(import.meta.url));
const OFF = { A: 14.40, B: 25.98 - 9.40, C: 39.92 - 19.14, D: 47.37 - 22.37 };
const T = (tFinal, bloco) => +(tFinal - OFF[bloco]).toFixed(2); // tempo do vídeo final → tempo 3D

// ---------- peças ----------
const forma = (id, pos, tipo, tamanho, cor, extra = {}) => ({ id, asset: 'forma', pos, params: { tipo, tamanho, cor, apoiada: false, ...(extra.params || {}) }, ...extra.obj });

// drone agrícola montado com formas. (anim.pos está quebrado no motor: chavesVec não existe)
// Por isso: posição fixa + "movimentos" sempre para +Z (rumo 0, mantém hélices na horizontal) + "oscila" para pairar.
// voo = [{ de, ate, dz }] deslocamentos ao longo de +Z.
function drone(pref, [x, y, z], { voo = [], escala = 1, cor = '#f3f4f1', amp = 0.06 } = {}) {
  const s = escala;
  const parts = [];
  const movs = (px, pz) => { let zz = z + pz * s; return voo.map((v) => { zz += v.dz; return { de: v.de, ate: v.ate, para: [+(x + px * s).toFixed(3), +zz.toFixed(3)] }; }); };
  const osc = { eixo: 'y', amp, freq: 0.4 };
  const add = (id, dx, dy, dz, tipo, tam, c, extra = {}) => {
    const o = forma(`${pref}_${id}`, [+(x + dx * s).toFixed(3), +(y + dy * s).toFixed(3), +(z + dz * s).toFixed(3)], tipo, tam.map((v) => v * s), c, { params: extra.params });
    o.anim = { oscila: osc, ...(extra.anim || {}) };
    if (voo.length) o.movimentos = movs(dx, dz);
    parts.push(o);
  };
  add('corpo', 0, 0, 0, 'capsula', [0.75, 0.42, 1.15], cor, { params: { brilho: true } });
  add('tanque', 0, -0.36, 0, 'cilindro', [0.62, 0.42, 0.62], '#2f8f4e');
  add('braco1', 0, 0.05, 0, 'caixa', [3.1, 0.09, 0.11], '#26292c', { anim: { giro: [[0, 45]] } });
  add('braco2', 0, 0.05, 0, 'caixa', [3.1, 0.09, 0.11], '#26292c', { anim: { giro: [[0, -45]] } });
  add('perna1', -0.32, -0.55, 0, 'caixa', [0.07, 0.55, 0.07], '#26292c');
  add('perna2', 0.32, -0.55, 0, 'caixa', [0.07, 0.55, 0.07], '#26292c');
  add('esqui1', -0.32, -0.82, 0, 'caixa', [0.08, 0.08, 1.1], '#26292c');
  add('esqui2', 0.32, -0.82, 0, 'caixa', [0.08, 0.08, 1.1], '#26292c');
  const d = 1.1;
  [[d, d], [-d, d], [d, -d], [-d, -d]].forEach(([px, pz], i) => {
    add(`motor${i}`, px, 0.14, pz, 'cilindro', [0.2, 0.22, 0.2], '#3a3f44');
    add(`bico${i}`, px, -0.12, pz, 'esfera', [0.1, 0.1, 0.1], '#e6452f');
    const h = { id: `${pref}_rotor${i}`, asset: 'helice', pos: [+(x + px * s).toFixed(3), +(y + 0.28 * s).toFixed(3), +(z + pz * s).toFixed(3)],
      params: { raio: 0.62 * s, pas: 2, cor: '#1b1d20', velocidade: (i % 3 === 0 ? 1 : -1) * 1500 },
      anim: { oscila: osc, eixo: 'x', giro: [[0, 90]] } };
    if (voo.length) h.movimentos = movs(px, pz);
    parts.push(h);
  });
  return parts;
}

// fileiras de plantas (soja) com arbustos pequenos
function lavoura(pref, { x0 = -7, x1 = 7, z0 = -9, z1 = 5, passoX = 1.0, passoZ = 1.4, esc = 0.42, semente = 1 } = {}) {
  const arr = [];
  let k = 0;
  for (let z = z0; z <= z1 + 1e-6; z += passoZ) for (let x = x0; x <= x1 + 1e-6; x += passoX) {
    k++;
    arr.push({ id: `${pref}${k}`, asset: 'arbusto', pos: [+x.toFixed(2), 0, +z.toFixed(2)], escala: esc, params: { leaf: k % 3 ? '#4f9d4a' : '#5aab50', seed: (k * 7 + semente) % 13 } });
  }
  return arr;
}

// planta grande "por dentro": caule + folhas em espiral (semitransparentes)
function planta(pref, [cx, cz], { altura = 2.2, opac = 0.55, abre = null } = {}) {
  const arr = [forma(`${pref}_caule`, [cx, altura / 2, cz], 'cilindro', [0.07, altura, 0.07], '#5e8a2e')];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const y = 0.35 + (altura - 0.45) * (i / (n - 1));
    const a = i * 137.5 * Math.PI / 180;
    const r = 0.38 - 0.12 * (i / n);
    const o = forma(`${pref}_folha${i}`, [+(cx + Math.cos(a) * r).toFixed(3), +y.toFixed(3), +(cz + Math.sin(a) * r).toFixed(3)], 'esfera', [0.9, 0.08, 0.45], i % 2 ? '#4f9d4a' : '#63b357');
    o.giro = -(a * 180 / Math.PI);
    o.opacidade = opac;
    if (abre) o.anim = { escala: [[abre[0], 0.6], [abre[1], 1]] };
    arr.push(o);
  }
  return arr;
}

// espiral (vórtex) do topo à base em volta de (cx, cz)
function espiral([cx, cz], { yTop = 3.2, yBase = 0.25, voltas = 3.2, r0 = 0.9, r1 = 0.35, n = 40 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = u * voltas * 2 * Math.PI, r = r0 + (r1 - r0) * u;
    pts.push([+(cx + Math.cos(a) * r).toFixed(3), +(yTop + (yBase - yTop) * u).toFixed(3), +(cz + Math.sin(a) * r).toFixed(3)]);
  }
  return pts;
}

const pairando = (t0, t1, [x, y, z], amp = 0.06) => {
  const k = [];
  for (let t = t0; t <= t1 + 1e-6; t += 0.5) k.push([+t.toFixed(2), [x, +(y + Math.sin(t * 2.4) * amp).toFixed(3), z]]);
  return k;
};
const agricultor = (id, pos, extra = {}) => ({ id, preset: 'homem', pos, overrides: { hat: { type: 'cap', color: '#2f6f3e' }, top: { color: '#d8d2c0' } }, ...extra });

const ARV = [
  { id: 'arv1', asset: 'arvore_redonda', pos: [-26, 0, -24], variante: 'grande' },
  { id: 'arv2', asset: 'arvore_redonda', pos: [12, 0, -18], variante: 'escura' },
  { id: 'arv3', asset: 'arvore_pinheiro', pos: [7, 0, -22] },
];

// ---------- cenas ----------
const cenas = [];

// S1 — "Mas uma vantagem que poucas pessoas falam é o efeito downwash provocado pelos motores do drone." (final 14.40–19.82)
{
  const [a, b] = [0, 5.42];
  const D = drone('d', [0, 3.0, 0]);
  const ar = [0, 1, 2, 3].map((i) => ({ material: 'ar', origem: { ancora: `d_rotor${i}`, desloca: [0, -0.15, 0] }, destino: { ancora: `d_rotor${i}`, desloca: [0, -2.4, 0] }, taxa: 45, tamanho: 0.07, dispersao: 0.35, espalha: 0.6, de: T(17.10, 'A'), ate: b }));
  cenas.push({ inicio: a, fim: b, objetos: [...lavoura('p'), ...ARV, ...D],
    personagens: [agricultor('agr', [3.2, 0, 3.4], { viraPara: [{ em: 0, alvo: 'd_corpo' }], acoes: [{ clip: 'look_around', de: 0, ate: 2.4 }, { clip: 'point', de: 2.4, ate: b, params: { dir: 'forward' } }] })],
    fluxos: ar,
    elementos: [{ tipo: 'seta', direcao: 'baixo', ancora: 'd_motor0', alturaRel: 0.0, y: -0.6, tamanho: 0.1, de: T(18.40, 'A'), ate: b }],
    camera: { tipo: 'travelling', de: { pos: [5.5, 1.2, 7.5], olha: [0, 2.8, 0] }, para: { pos: [-2.6, 2.4, 5.8], olha: [0, 2.6, 0] } } });
}

// S2 — "Essa forte corrente de vento que o drone joga para baixo para se sustentar," (19.82–23.80)
{
  const [a, b] = [5.42, 9.40];
  const D = drone('d', [0, 2.6, 0], { amp: 0.04 });
  const ar = [0, 1, 2, 3].map((i) => ({ material: 'ar', origem: { ancora: `d_rotor${i}`, desloca: [0, -0.15, 0] }, destino: { ancora: `d_rotor${i}`, desloca: [0, -2.2, 0] }, taxa: 70, tamanho: 0.07, dispersao: 0.4, espalha: 0.9, de: a, ate: b }));
  const poeira = [{ material: 'poeira', origem: [0, 0.6, 0], taxa: 10, dispersao: 1.6, de: a + 0.6, ate: b }];
  cenas.push({ inicio: a, fim: b, objetos: [...lavoura('p'), ...ARV, ...D], fluxos: ar,
    elementos: [{ tipo: 'seta', direcao: 'baixo', pos: [0.5, 0.52], tamanho: 0.13, pulsa: true, de: T(22.30, 'A'), ate: b }],
    camera: { tipo: 'travelling', de: { pos: [0, 1.0, 6.2], olha: [0, 1.8, 0] }, para: { pos: [0.4, 1.4, 4.6], olha: [0, 1.4, 0] } } });
}

// S3 — "Além disso, o vórtex gerado pelas hélices faz o ar girar violentamente por dentro do dossel," (25.98–31.50)
{
  const [a, b] = [9.40, 14.92];
  const D = drone('d', [0, 3.9, 0], { amp: 0.04 });
  const esp = espiral([0, 0]);
  const fl = [
    { material: 'ar', caminho: esp, taxa: 150, tamanho: 0.022, velocidade: 3.2, de: T(27.00, 'B'), ate: b },
    { material: 'ar', caminho: espiral([0, 0], { voltas: 2.6, r0: 1.1, r1: 0.5 }), taxa: 110, tamanho: 0.022, velocidade: 3.8, de: T(28.90, 'B'), ate: b },
  ];
  cenas.push({ inicio: a, fim: b, transicao: 'corte', objetos: [...lavoura('p', { x0: -6, x1: 6, z0: -8, z1: 3 }).filter((o) => Math.hypot(o.pos[0], o.pos[2]) > 1.3), ...planta('pl', [0, 0], { opac: 0.8 }), ...D],
    fluxos: fl,
    efeitos: [{ tipo: 'tremor', de: T(29.32, 'B'), ate: T(30.05, 'B'), intensidade: 0.35 }],
    camera: { tipo: 'travelling', de: { pos: [1.9, 2.9, 3.0], olha: [0, 2.0, 0] }, para: { pos: [1.2, 1.6, 2.3], olha: [0, 1.2, 0] } } });
}

// S4 — "carregando as microgotas por toda a extensão da planta, do topo ao baixeiro," (31.50–35.72)
{
  const [a, b] = [14.92, 19.14];
  const esp = espiral([0, 0], { yTop: 2.5, yBase: 0.2, voltas: 3.6, r0: 0.7, r1: 0.42 });
  const fl = [
    { material: 'agua', caminho: esp, taxa: 160, velocidade: 2.4, tamanho: 0.018, de: a, ate: b },
    { material: 'ar', caminho: esp, taxa: 60, tamanho: 0.02, velocidade: 3, de: a, ate: b },
  ];
  cenas.push({ inicio: a, fim: b, objetos: [...lavoura('p', { x0: -6, x1: 6, z0: -8, z1: 2 }).filter((o) => Math.hypot(o.pos[0], o.pos[2]) > 1.3), ...planta('pl', [0, 0], { opac: 0.6 })],
    fluxos: fl,
    camera: { tipo: 'travelling', de: { pos: [0.9, 2.5, 2.3], olha: [0, 2.0, 0] }, para: { pos: [0.8, 0.6, 2.1], olha: [0, 0.4, 0] } } });
}

// S5 — "uma enorme quantidade de água para empurrar as gotas para baixo." (39.92–43.15)
{
  const [a, b] = [19.14, 22.37];
  cenas.push({ inicio: a, fim: b, objetos: [
      { id: 'tq', asset: 'tanque', variante: 'agua', pos: [0, 0, 0], escala: 2.2, etapa: [[a, 0.12], [b, 0.95]] },
      { id: 'cano', asset: 'tubo', pos: [0, 0, 0], params: { pontos: [[-5, 0, 2], [-5, 8.2, 2], [0, 8.2, 0]], raio: 0.22, cor: '#3d8ee0' } },
      ...lavoura('p', { x0: -9, x1: 9, z0: 4, z1: 8, passoX: 1.2 }), ...ARV],
    personagens: [agricultor('agr', [3.8, 0, 5], { viraPara: [{ em: a, alvo: 'tq' }], acoes: [{ clip: 'surprised', de: a + 0.4, ate: b, expressao: 'surprised' }] })],
    fluxos: [{ material: 'agua', origem: [0, 8.0, 0], destino: { ancora: 'tq', desloca: [0, 2, 0] }, taxa: 90, tamanho: 0.12, dispersao: 0.15, de: a, ate: b }],
    camera: { tipo: 'travelling', de: { pos: [10, 2.5, 16], olha: [0, 3.3, 0] }, para: { pos: [8.5, 2.2, 13.5], olha: [0, 3.6, 0] } } });
}

// S6 — "conseguindo pulverizar até mesmo logo após as chuvas," (47.37–50.24)
{
  const [a, b] = [22.37, 25.24];
  const D = drone('d', [0, 2.7, -6], { voo: [{ de: a, ate: b, dz: 9 }] });
  const spray = [0, 1, 2, 3].map((i) => ({ material: 'agua', origem: { ancora: `d_bico${i}`, desloca: [0, -0.05, 0] }, destino: { ancora: `d_bico${i}`, desloca: [0, -2.0, 0] }, taxa: 60, dispersao: 0.15, espalha: 0.8, tamanho: 0.05, de: a + 1.1, ate: b }));
  cenas.push({ inicio: a, fim: b, ambiente: { clima: 'chuva', horario: 'nublado', chao: 'terra' }, objetos: [...lavoura('p'), ...ARV, ...D],
    personagens: [agricultor('pil', [3.5, 0, 4.5], { overrides: { hat: { type: 'cap', color: '#2f6f3e' }, top: { color: '#f2c94c' } }, viraPara: [{ em: a, alvo: 'd_corpo' }], acoes: [{ clip: 'point', de: a + 0.3, ate: b }] })],
    fluxos: spray,
    camera: { tipo: 'travelling', de: { pos: [8.5, 1.6, 4], olha: [0, 2.2, -3] }, para: { pos: [7.5, 2.0, 2.5], olha: [0, 2.4, 1.5] } } });
}

// S7 — "o que reduz a proliferação de doenças / sem que você precise ficar esperando o solo secar." (50.24–54.60)
{
  const [a, b] = [25.24, 29.60];
  const corte = T(52.10, 'D'); // "sem que você precise..."
  const D = drone('d', [0, 3.3, -8], { voo: [{ de: a, ate: b, dz: 12 }] });
  const spray = [0, 1, 2, 3].map((i) => ({ material: 'agua', origem: { ancora: `d_bico${i}`, desloca: [0, -0.05, 0] }, destino: { ancora: `d_bico${i}`, desloca: [0, -2.4, 0] }, taxa: 60, dispersao: 0.15, espalha: 0.8, tamanho: 0.05, de: a, ate: b }));
  // trator montado com formas, atolado no barro
  const tx = 0, tz = 3.2;
  const trator = [
    forma('tr_corpo', [tx, 1.15, tz], 'caixa', [1.2, 0.9, 2.6], '#c8322b', { params: { brilho: true } }),
    forma('tr_capo', [tx, 1.0, tz + 1.3], 'caixa', [0.9, 0.7, 1.0], '#c8322b'),
    forma('tr_cabine', [tx, 2.15, tz - 0.55], 'caixa', [1.25, 1.1, 1.2], '#9fc6d8', { obj: { opacidade: 0.55 } }),
    forma('tr_teto', [tx, 2.75, tz - 0.55], 'caixa', [1.45, 0.1, 1.4], '#2a2a2a'),
    forma('tr_escap', [tx + 0.35, 2.3, tz + 1.4], 'cilindro', [0.1, 1.2, 0.1], '#2a2a2a'),
  ];
  const roda = (id, x, z, d, w) => { const o = forma(id, [x, d / 2 - 0.25, z], 'cilindro', [d, w, d], '#1e1e1e'); o.anim = { eixo: 'z', giro: [[0, 90]] }; return o; };
  trator.push(roda('tr_r1', tx - 0.85, tz - 0.7, 1.7, 0.5), roda('tr_r2', tx + 0.85, tz - 0.7, 1.7, 0.5), roda('tr_r3', tx - 0.7, tz + 1.3, 1.0, 0.35), roda('tr_r4', tx + 0.7, tz + 1.3, 1.0, 0.35));
  trator.push(forma('lama', [tx, 0.05, tz], 'esfera', [4.2, 0.2, 5.5], '#5b3a22'));
  const barro = [{ material: 'terra', origem: [tx - 0.9, 0.3, tz - 1.4], destino: [tx - 1.6, 0.1, tz - 3.2], taxa: 30, de: corte, ate: b }, { material: 'terra', origem: [tx + 0.9, 0.3, tz - 1.4], destino: [tx + 1.6, 0.1, tz - 3.2], taxa: 30, de: corte, ate: b }];
  cenas.push({ inicio: a, fim: b, ambiente: { horario: 'nublado', chao: 'terra' }, objetos: [...lavoura('p', { z0: -9, z1: -1 }), ...ARV, ...D, ...trator],
    fluxos: [...spray, ...barro],
    efeitos: [{ tipo: 'pretoebranco', de: corte, ate: b, zoom: 1.04 }],
    elementos: [{ tipo: 'icone', icone: 'x', pos: [0.5, 0.6], tamanho: 0.2, de: corte + 0.4, ate: b }],
    camera: { tipo: 'travelling', de: { pos: [13, 2.4, 9], olha: [0, 2.3, 2.6] }, para: { pos: [12, 2.2, 8.5], olha: [0, 2.2, 3.0] } } });
}

const sb = {
  versao: 1, titulo: 'downwash', duracao: 29.6,
  formato: { largura: 1080, altura: 1920, fps: 30 },
  qualidade: 'alta',
  legendas: { ativo: false },
  ambiente: { fundo: 'campo', horario: 'dia', chao: 'grama', nuvens: true },
  cenas,
};
fs.writeFileSync(path.join(pasta, 'storyboard.json'), JSON.stringify(sb, null, 1));
console.log(`storyboard.json: ${cenas.length} cenas, ${cenas.reduce((n, c) => n + c.objetos.length, 0)} objetos`);
