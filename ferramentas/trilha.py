"""Gera uma trilha house original (sintetizada, sem licença de terceiros) do tamanho do vídeo.

Uso:
  python ferramentas/trilha.py --duracao 29 [--bpm 124] [--tom la] [--saida estilo/trilhas/house.wav] [--semente 3]

Estrutura: 1 compasso de entrada (bumbo abafado + chimbal), corpo completo
(bumbo 4/4, palma no 2 e 4, chimbal aberto no contratempo, baixo sincopado, acordes deep house
com "pump" de sidechain), saída com fade de ~1,2 s. Mixada para ficar ATRÁS da voz:
o finalizar.py aplica ducking (abaixa a trilha quando há fala).
Progressão (lá menor): Am7 – Fmaj7 – Cmaj7 – G6, um acorde por compasso.
"""
from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np

SR = 48000
RAIZ = Path(__file__).resolve().parent.parent


def filtro(x, baixo=None, alto=None):
    """Passa-faixa por FFT (estático): corta abaixo de `alto` Hz e acima de `baixo` Hz."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(f)
    if baixo:  # passa-baixa suave
        g *= 1 / np.sqrt(1 + (f / baixo) ** 4)
    if alto:   # passa-alta suave
        g *= 1 / np.sqrt(1 + (alto / np.maximum(f, 1e-3)) ** 4)
    return np.fft.irfft(X * g, len(x))


def nota(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--duracao", type=float, required=True)
    ap.add_argument("--bpm", type=float, default=124)
    ap.add_argument("--saida", default=str(RAIZ / "estilo" / "trilhas" / "house.wav"))
    ap.add_argument("--semente", type=int, default=3)
    a = ap.parse_args()
    rng = np.random.default_rng(a.semente)
    beat = 60 / a.bpm
    n = int(SR * (a.duracao + 0.5))
    t = np.arange(n) / SR
    mix = np.zeros((n, 2))

    def coloca(sinal, inicio, ganho=1.0, pan=0.0):
        i = int(inicio * SR)
        if i >= n:
            return
        s = sinal[: n - i] * ganho
        mix[i:i + len(s), 0] += s * (1 - max(pan, 0))
        mix[i:i + len(s), 1] += s * (1 + min(pan, 0))

    # --- sons base ---
    tk = np.arange(int(0.42 * SR)) / SR
    kick = np.sin(2 * np.pi * np.cumsum(48 + 95 * np.exp(-tk * 38)) / SR) * np.exp(-tk * 7.5)
    kick[: int(0.004 * SR)] += rng.standard_normal(int(0.004 * SR)) * 0.25
    kick = np.tanh(kick * 1.6)

    tc = np.arange(int(0.35 * SR)) / SR
    clap = filtro(rng.standard_normal(len(tc)), baixo=2500, alto=900)
    env_c = np.exp(-tc * 28) + 0.6 * np.exp(-((tc - 0.011) ** 2) / 2e-6) + 0.5 * np.exp(-((tc - 0.022) ** 2) / 2e-6)
    clap = clap * env_c / np.max(np.abs(clap))

    th = np.arange(int(0.16 * SR)) / SR
    hat_o = filtro(rng.standard_normal(len(th)), baixo=12000, alto=6500) * np.exp(-th * 18)
    hat_o /= np.max(np.abs(hat_o))
    hat_c = hat_o[: int(0.04 * SR)] * np.exp(-np.arange(int(0.04 * SR)) / SR * 90)

    acordes = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]]  # Am7 Fmaj7 Cmaj7 G6
    raizes = [33, 29, 36, 31]

    def stab(notas, dur=0.32):
        ts = np.arange(int(dur * SR)) / SR
        s = np.zeros(len(ts))
        for m in notas:
            f = nota(m + 12)
            for det in (-0.08, 0.08):
                ff_ = f * 2 ** (det / 12)
                s += np.sin(2 * np.pi * ff_ * ts) + 0.35 * np.sin(4 * np.pi * ff_ * ts) + 0.12 * np.sin(6 * np.pi * ff_ * ts)
        s *= np.exp(-ts * 7) * np.minimum(ts / 0.005, 1)
        return filtro(s / np.max(np.abs(s)), baixo=2600)

    def baixo(m, dur):
        ts = np.arange(int(dur * SR)) / SR
        f = nota(m)
        s = np.sign(np.sin(2 * np.pi * f * ts)) * 0.5 + np.sin(2 * np.pi * f * ts)
        s *= np.minimum(ts / 0.004, 1) * np.exp(-ts * 4)
        return filtro(s, baixo=420)

    def pad(notas, dur):
        ts = np.arange(int(dur * SR)) / SR
        s = sum(np.sin(2 * np.pi * nota(m) * ts + k) + np.sin(2 * np.pi * nota(m) * 1.003 * ts) for k, m in enumerate(notas))
        s *= np.minimum(ts / 0.4, 1) * np.minimum((dur - ts) / 0.4, 1)
        return filtro(s / np.max(np.abs(s)), baixo=1200)

    # --- arranjo ---
    compasso = 4 * beat
    n_comp = int(np.ceil(a.duracao / compasso)) + 1
    mus = np.zeros((n, 2))  # parte "tonal" que recebe o pump
    for c in range(n_comp):
        t0 = c * compasso
        intro = c == 0
        acorde, raiz = acordes[c % 4], raizes[c % 4]
        for b in range(4):
            tb = t0 + b * beat
            coloca(kick if not intro else filtro(kick, baixo=300), tb, 0.95)
            coloca(hat_o, tb + beat / 2, 0.14, pan=0.15)
            for s16 in (0.25, 0.75):
                coloca(hat_c, tb + beat * s16, 0.06 + 0.03 * rng.random(), pan=-0.2)
            if b in (1, 3) and not intro:
                coloca(clap, tb, 0.42)
        if intro:
            continue
        # baixo sincopado no contratempo
        for pos in (0.5, 1.5, 2.5, 2.75, 3.5):
            i = int((t0 + pos * beat) * SR)
            s = baixo(raiz + (12 if pos == 2.75 else 0), beat * 0.45)
            mus[i:i + len(s)] += s[: max(0, n - i)][:, None] * 0.55
        # acordes (stabs) deep house
        for pos in (0.5, 1.75, 2.5, 3.75):
            i = int((t0 + pos * beat) * SR)
            s = stab(acorde)
            seg = s[: max(0, n - i)]
            mus[i:i + len(seg), 0] += seg * 0.30
            mus[i:i + len(seg), 1] += seg * 0.26
        i = int(t0 * SR)
        s = pad(acorde, compasso)[: max(0, n - i)]
        mus[i:i + len(s)] += s[:, None] * 0.10

    # sidechain "pump": abaixa a parte tonal a cada bumbo
    fase = (t % beat) / beat
    pump = 0.35 + 0.65 * np.minimum(fase / 0.45, 1) ** 1.5
    mix += mus * pump[:, None]

    # saída: corta no tamanho, fade-out 1,2 s, normaliza
    mix = mix[: int(SR * a.duracao)]
    fo = int(1.2 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    mix[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))[:, None]
    mix = np.tanh(mix / np.max(np.abs(mix)) * 1.2) * 0.85
    out = Path(a.saida)
    out.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    print(f"Trilha: {out}  ({a.duracao:.2f}s, {a.bpm:g} BPM)")


if __name__ == "__main__":
    main()
