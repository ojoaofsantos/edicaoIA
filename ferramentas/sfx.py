"""Gera a biblioteca de efeitos sonoros do estilo (sintetizados, sem licença de terceiros).

Uso:  python ferramentas/sfx.py        → grava estilo/sfx/*.wav (48 kHz, mono)

Efeitos e quando usar (ver estilo/ESTILO.md, seção Som):
  whoosh   slide/entrada lateral de cartão ou painel        (0,45 s)
  swoosh   zoom/punch-in, troca rápida de cena               (0,25 s)
  pop      ícone, número ou palavra que "salta" na tela      (0,12 s)
  tick     item de lista / check / cursor clicando           (0,05 s)
  impact   palavra-chave pesada, virada de contraste         (0,6 s)
  riser    tensão antes de uma revelação                     (1,2 s)
  shutter  flash / troca de cena tipo foto                   (0,18 s)
  camera_motion  transição "push" (empurrar câmera)          (0,7 s)
  paper_bag      transição "comic book"                      (0,45 s)
Pares de João: slide left+whoosh · zoom in+swoosh · flash+shutter · push+camera_motion · comic book+paper_bag.
Som SÓ em transições e em "blur com elemento gráfico" — nunca em cada animação de texto.
Sons reais licenciados podem substituir estes arquivos mantendo o mesmo nome.
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

SR = 48000
DESTINO = Path(__file__).resolve().parent.parent / "estilo" / "sfx"
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(SR * d)) / SR


def lowpass_var(x, corte_hz):
    """Passa-baixa de 1 polo com corte variando por amostra (varredura)."""
    y = np.empty_like(x)
    acc = 0.0
    a = 1 - np.exp(-2 * np.pi * np.asarray(corte_hz) / SR)
    a = np.broadcast_to(a, x.shape)
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def env(n, ataque, queda):
    """Envelope ataque/queda em frações do comprimento."""
    k = np.linspace(0, 1, n)
    e = np.where(k < ataque, k / ataque, np.exp(-(k - ataque) / max(queda, 1e-3)))
    return e


def norm(x, pico=0.7):
    x = x - np.mean(x)
    return x / (np.max(np.abs(x)) + 1e-9) * pico


def whoosh(d=0.45, f0=300, f1=4500, f2=600):
    n = len(t(d))
    ruido = rng.standard_normal(n)
    k = np.linspace(0, 1, n)
    corte = np.where(k < 0.55, f0 + (f1 - f0) * (k / 0.55) ** 1.6, f1 + (f2 - f1) * ((k - 0.55) / 0.45))
    x = lowpass_var(ruido, corte) - lowpass_var(ruido, corte * 0.25)
    return norm(x * np.sin(np.pi * k) ** 1.4, 0.6)


def pop(d=0.12):
    tt = t(d)
    f = 900 * np.exp(-tt * 30) + 250
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 38)
    return norm(x, 0.65)


def tick(d=0.05):
    tt = t(d)
    x = (rng.standard_normal(len(tt)) * 0.4 + np.sin(2 * np.pi * 3200 * tt)) * np.exp(-tt * 140)
    return norm(x, 0.5)


def impact(d=0.6):
    tt = t(d)
    f = 120 * np.exp(-tt * 6) + 42
    corpo = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 6)
    ataque = lowpass_var(rng.standard_normal(len(tt)), 2500) * np.exp(-tt * 45)
    return norm(corpo + 0.6 * ataque, 0.8)


def riser(d=1.2):
    n = len(t(d))
    k = np.linspace(0, 1, n)
    ruido = lowpass_var(rng.standard_normal(n), 200 + 7000 * k ** 2)
    tom = np.sin(2 * np.pi * np.cumsum(220 + 660 * k ** 2) / SR) * 0.25
    return norm((ruido + tom) * k ** 2.2 * (1 - np.clip((k - 0.97) / 0.03, 0, 1)), 0.55)


def shutter(d=0.18):
    tt = t(d)
    um = tick(0.05)
    x = np.zeros(len(tt))
    x[: len(um)] += um
    off = int(0.07 * SR)
    x[off: off + len(um)] += um * 0.8
    x += lowpass_var(rng.standard_normal(len(tt)), 5000) * np.exp(-tt * 25) * 0.25
    return norm(x, 0.55)


def camera_motion(d=0.7):
    """Push de câmera: rumor grave que cresce e passa (whoosh lento e encorpado)."""
    n = len(t(d))
    k = np.linspace(0, 1, n)
    ruido = rng.standard_normal(n)
    grave = lowpass_var(ruido, 120 + 900 * np.sin(np.pi * k) ** 2)
    corpo = np.sin(2 * np.pi * np.cumsum(55 + 40 * k) / SR) * 0.4
    return norm((grave + corpo) * np.sin(np.pi * k) ** 1.2, 0.65)


def paper_bag(d=0.45):
    """Comic book: amassado de papel — rajadas curtas de ruído filtrado."""
    tt = t(d)
    x = np.zeros(len(tt))
    for i in range(14):
        pos = int(rng.uniform(0, d * 0.8) * SR)
        dur = int(rng.uniform(0.008, 0.04) * SR)
        burst = lowpass_var(rng.standard_normal(dur), rng.uniform(2500, 7000)) * np.exp(-np.linspace(0, 6, dur))
        x[pos:pos + dur] += burst[: len(x) - pos] * rng.uniform(0.4, 1.0)
    return norm(x * np.exp(-tt * 2), 0.6)


def gravar(nome, x):
    DESTINO.mkdir(parents=True, exist_ok=True)
    fade = int(0.004 * SR)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(str(DESTINO / f"{nome}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def main():
    efeitos = {"whoosh": whoosh(), "swoosh": whoosh(0.25, 800, 7000, 1500), "pop": pop(),
               "tick": tick(), "impact": impact(), "riser": riser(), "shutter": shutter(),
               "camera_motion": camera_motion(), "paper_bag": paper_bag()}
    for nome, x in efeitos.items():
        gravar(nome, x)
        print(f"{nome}.wav  {len(x) / SR:.2f}s")
    print("→", DESTINO)


if __name__ == "__main__":
    main()
