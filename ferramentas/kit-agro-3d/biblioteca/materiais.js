// Materiais e texturas procedurais compartilhados.
import * as THREE from 'three';

export function canvasTex(w, h, draw, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// aleatório determinístico
export function rng(seed = 1) {
  let s = (seed * 9301 + 49297) % 2147483647 || 7;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// trama de fibra de carbono (sarja 2x2)
function carbono(repeat) {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#16181b'; g.fillRect(0, 0, 128, 128);
    const n = 8, q = 128 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const horiz = ((x + y) % 4) < 2;
      const gr = horiz ? g.createLinearGradient(0, y * q, 0, (y + 1) * q) : g.createLinearGradient(x * q, 0, (x + 1) * q, 0);
      gr.addColorStop(0, '#0e1012'); gr.addColorStop(0.5, '#3a3f45'); gr.addColorStop(1, '#0e1012');
      g.fillStyle = gr; g.fillRect(x * q + 0.5, y * q + 0.5, q - 1, q - 1);
    }
  }, { repeat });
}

const fis = (o) => new THREE.MeshPhysicalMaterial(o);

export function criarMateriais() {
  return {
    casco: fis({ color: '#e9ecee', roughness: 0.34, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.22 }),
    casco2: fis({ color: '#b9c0c6', roughness: 0.42, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    grafite: fis({ color: '#2a2e33', roughness: 0.45, metalness: 0.35, clearcoat: 0.35 }),
    preto: fis({ color: '#141619', roughness: 0.55, metalness: 0.2 }),
    borracha: fis({ color: '#101113', roughness: 0.9, metalness: 0 }),
    carbono: fis({ color: '#ffffff', map: carbono([14, 2]), roughness: 0.38, metalness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.18 }),
    helice: fis({ color: '#1b1e22', roughness: 0.3, metalness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide }),
    metal: fis({ color: '#c6ccd2', roughness: 0.26, metalness: 0.95 }),
    metalEsc: fis({ color: '#555c64', roughness: 0.32, metalness: 0.9 }),
    laranja: fis({ color: '#ff7a1a', roughness: 0.35, metalness: 0.1, clearcoat: 0.7 }),
    verde: fis({ color: '#22c55e', roughness: 0.35, metalness: 0.1, clearcoat: 0.7 }),
    lente: fis({ color: '#07101e', roughness: 0.04, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8 }),
    lenteAzul: fis({ color: '#1f7fd6', emissive: '#0b3d73', emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.4, clearcoat: 1 }),
    ledBranco: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf6ff', emissiveIntensity: 2.4 }),
    ledLaranja: new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff6a00', emissiveIntensity: 2.6 }),
    ledVerde: new THREE.MeshStandardMaterial({ color: '#46ff8a', emissive: '#19e060', emissiveIntensity: 2.2 }),
    tanque: fis({ color: '#eef6f8', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false, side: THREE.FrontSide, envMapIntensity: 1.3 }),
    liquido: fis({ color: '#2fb4d8', emissive: '#0a4a5c', emissiveIntensity: 0.35, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.82, clearcoat: 1 }),
    mangueira: fis({ color: '#8fd4ee', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.85, clearcoat: 1 }),
  };
}
