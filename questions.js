const BG_COLOR = "#04060f";

function bg(ctx, w, h) {
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, w, h);
}

function apertureBase(ctx, w, h) {
  bg(ctx, w, h);
  const r = 0.42 * w;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  ctx.fillStyle = "#0a0a0a";
  ctx.fill();
}

function glow(ctx, x, y, radius, core = "rgba(255,255,255,1)", mid = "rgba(190,210,255,0.5)") {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, core);
  g.addColorStop(0.4, mid);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function spike(ctx, cx, cy, angle, length, width, alpha = 0.9) {
  const ex = cx + Math.cos(angle) * length;
  const ey = cy + Math.sin(angle) * length;
  const g = ctx.createLinearGradient(cx, cy, ex, ey);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
}

function ring(ctx, cx, cy, r, alpha, lw) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(235,240,255,${alpha})`;
  ctx.lineWidth = lw;
  ctx.stroke();
}

export const QUESTIONS = [
  {
    id: 0,
    title: "The Classic",
    psfImage: "assets/psf_1.png",
    solutionImage: "assets/pupil_1.png",
    explanation:
      "A perfect circular aperture produces the classic Airy pattern: a bright central core surrounded by concentric diffraction rings. Its Fourier transform is simply a filled circle.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.09 * w);
      ring(ctx, cx, cy, 0.14 * w, 0.55, 0.012 * w);
      ring(ctx, cx, cy, 0.2 * w, 0.32, 0.01 * w);
      ring(ctx, cx, cy, 0.26 * w, 0.2, 0.008 * w);
      ring(ctx, cx, cy, 0.32 * w, 0.12, 0.007 * w);
    },
    drawFallbackSolution(ctx, w, h) {
      bg(ctx, w, h);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 0.42 * w, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
  },
  {
    id: 1,
    title: "Clop, clop, clop",
    psfImage: "assets/psf_2.png",
    solutionImage: "assets/pupil_2.png",
    explanation:
      "A Cassegrain-style secondary mirror blocks the center, held by three struts. Each strut adds a pair of diffraction spikes, and the obstruction moves light from the core into a brighter first ring.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.07 * w);
      ring(ctx, cx, cy, 0.1 * w, 0.9, 0.02 * w);
      ring(ctx, cx, cy, 0.17 * w, 0.35, 0.012 * w);
      ring(ctx, cx, cy, 0.24 * w, 0.18, 0.008 * w);
      for (let k = 0; k < 6; k++) {
        spike(ctx, cx, cy, (k * Math.PI) / 3, 0.44 * w, 0.014 * w, 0.7);
      }
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = 0.42 * w;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, 0.36 * r, 0, Math.PI * 2);
      ctx.fillStyle = "#0a0a0a";
      ctx.fill();
      ctx.strokeStyle = "#0a0a0a";
      ctx.lineWidth = 0.05 * r;
      for (let k = 0; k < 3; k++) {
        const ang = Math.PI / 2 + (k * 2 * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + r * Math.cos(ang), cy + r * Math.sin(ang));
        ctx.stroke();
      }
    }
  },
  {
    id: 2,
    title: "Lonely James",
    psfImage: "assets/psf_3.png",
    solutionImage: "assets/pupil_3.png",
    explanation:
      "A hexagonal aperture (as in segmented primary mirrors) produces a six-pointed starburst: light diffracts outward perpendicular to each edge of the hexagon.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.08 * w);
      for (let k = 0; k < 6; k++) {
        spike(ctx, cx, cy, (k * Math.PI) / 3, 0.4 * w, 0.016 * w, 0.85);
      }
      ring(ctx, cx, cy, 0.16 * w, 0.25, 0.01 * w);
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = 0.42 * w;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k * Math.PI) / 3;
        const x = cx + r * Math.cos(ang);
        const y = cy + r * Math.sin(ang);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
  },
  {
    id: 3,
    title: "Seeing Double",
    psfImage: "assets/psf_4.png",
    solutionImage: "assets/pupil_4.png",
    explanation:
      "Two separated openings act like Young's double slit: the PSF shows interference fringes whose spacing encodes the separation, under an envelope that encodes each opening's size.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 0.13 * w, 0.16 * w, 0, 0, Math.PI * 2);
      ctx.clip();
      for (let i = -8; i <= 8; i++) {
        const y = cy + i * 0.022 * w;
        const a = 0.15 + 0.5 * Math.max(0, Math.cos(i * 1.1));
        ctx.strokeStyle = `rgba(235,240,255,${a})`;
        ctx.lineWidth = 0.014 * w;
        ctx.beginPath();
        ctx.moveTo(cx - 0.13 * w, y);
        ctx.lineTo(cx + 0.13 * w, y);
        ctx.stroke();
      }
      ctx.restore();
      glow(ctx, cx, cy, 0.07 * w);
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      for (const dx of [-0.16, 0.16]) {
        ctx.beginPath();
        ctx.arc(cx + dx * w, cy, 0.11 * w, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      }
    }
  },
  {
    id: 4,
    title: "Locked Up",
    psfImage: "assets/psf_5.png",
    solutionImage: "assets/pupil_5.png",
    explanation:
      "A periodic bar grating diffracts light into discrete diffraction orders: the PSF becomes a row of equally spaced spots along the direction perpendicular to the bars.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const amps = [0.18, 0, 0.6, 1, 0.6, 0, 0.18];
      for (let m = -3; m <= 3; m++) {
        const a = amps[m + 3];
        if (!a) continue;
        const g = ctx.createRadialGradient(cx + m * 0.12 * w, cy, 0, cx + m * 0.12 * w, cy, 0.04 * w);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.4, `rgba(220,230,255,${0.5 * a})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + m * 0.12 * w, cy, 0.04 * w, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = 0.42 * w;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      const period = 0.07 * w;
      for (let x = cx - r; x < cx + r; x += period) {
        ctx.fillRect(x, cy - r, period / 2, 2 * r);
      }
      ctx.restore();
    }
  },
  {
    id: 5,
    title: "Crystallized ",
    psfImage: "assets/psf_6.png",
    solutionImage: "assets/pupil_6.png",
    explanation:
      "The snowflake acts as an amplitude mask: its six-fold crystalline symmetry imprints a six-armed speckle rosette onto the PSF. Merry diffraction!",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.05 * w);
      const arms = [
        [0.11, 0.6, 0.022],
        [0.19, 0.45, 0.02],
        [0.27, 0.32, 0.018],
        [0.34, 0.2, 0.016]
      ];
      for (let k = 0; k < 6; k++) {
        const ang = (k * Math.PI) / 3;
        for (const [d, a, r] of arms) {
          glow(ctx, cx + d * w * Math.cos(ang), cy + d * w * Math.sin(ang), r * w, `rgba(255,255,255,${a})`);
        }
      }
      glow(ctx, cx, cy, 0.12 * w, "rgba(255,255,255,0.25)", "rgba(200,215,255,0.1)");
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const arm = 0.3 * w;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.045 * w;
      ctx.lineCap = "round";
      for (let k = 0; k < 6; k++) {
        const ang = (k * Math.PI) / 3;
        const ex = cx + arm * Math.cos(ang);
        const ey = cy + arm * Math.sin(ang);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        for (const f of [0.55, 0.8]) {
          const bx = cx + f * arm * Math.cos(ang);
          const by = cy + f * arm * Math.sin(ang);
          const bl = 0.3 * arm;
          for (const s of [-1, 1]) {
            const bang = ang + s * (Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + bl * Math.cos(bang), by + bl * Math.sin(bang));
            ctx.stroke();
          }
        }
      }
    }
  },
  {
    id: 6,
    title: "O faithful branches",
    psfImage: "assets/psf_7.png",
    solutionImage: "assets/pupil_7.png",
    explanation:
      "The tree mask spreads light into a speckle pattern whose horizontal streaks come from the tree's tall, narrow shape. Truly the Fourier transform of Christmas.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(2.6, 0.9);
      glow(ctx, 0, 0, 0.06 * w);
      ctx.restore();
      glow(ctx, cx, cy, 0.04 * w);
      const dots = [
        [-0.12, 0.04, 0.02, 0.4],
        [0.1, -0.05, 0.018, 0.35],
        [0.05, 0.1, 0.016, 0.3],
        [-0.06, -0.12, 0.014, 0.25]
      ];
      for (const [dx, dy, r, a] of dots) {
        glow(ctx, cx + dx * w, cy + dy * w, r * w, `rgba(255,255,255,${a})`);
      }
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = "#ffffff";
      const tiers = [
        [0.34, 0.12],
        [0.26, 0.1],
        [0.18, 0.08]
      ];
      let top = cy - 0.3 * w;
      for (const [hw, hh] of tiers) {
        ctx.beginPath();
        ctx.moveTo(cx, top);
        ctx.lineTo(cx + hw * w, top + hh * w);
        ctx.lineTo(cx - hw * w, top + hh * w);
        ctx.closePath();
        ctx.fill();
        top += 0.075 * w;
      }
      ctx.fillRect(cx - 0.03 * w, cy + 0.17 * w, 0.06 * w, 0.09 * w);
      ctx.beginPath();
      ctx.arc(cx, cy - 0.36 * w, 0.03 * w, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  {
    id: 7,
    title: "The Hallmark",
    psfImage: "assets/psf_8.png",
    solutionImage: "assets/pupil_8.png",
    explanation:
      "The logo itself is the aperture: its far-field diffraction forms speckles whose envelope mirrors the logo's curved blades and edges.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.05 * w);
      const dots = [
        [0.1, 0.03, 0.02, 0.5],
        [0.16, -0.04, 0.018, 0.4],
        [0.05, 0.12, 0.02, 0.45],
        [-0.08, 0.1, 0.018, 0.4],
        [-0.13, -0.02, 0.016, 0.35],
        [0.02, -0.13, 0.018, 0.35],
        [0.12, 0.12, 0.014, 0.3],
        [-0.1, -0.1, 0.014, 0.3]
      ];
      for (const [dx, dy, r, a] of dots) {
        glow(ctx, cx + dx * w, cy + dy * w, r * w, `rgba(255,255,255,${a})`);
      }
      glow(ctx, cx, cy, 0.1 * w, "rgba(255,255,255,0.2)", "rgba(200,215,255,0.08)");
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(cx - 0.3 * w, cy - 0.02 * w);
      ctx.quadraticCurveTo(cx - 0.34 * w, cy + 0.22 * w, cx - 0.1 * w, cy + 0.3 * w);
      ctx.quadraticCurveTo(cx - 0.22 * w, cy + 0.1 * w, cx - 0.16 * w, cy - 0.06 * w);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 0.12 * w, cy + 0.32 * w);
      ctx.quadraticCurveTo(cx + 0.18 * w, cy + 0.3 * w, cx + 0.32 * w, cy + 0.1 * w);
      ctx.quadraticCurveTo(cx + 0.2 * w, cy + 0.18 * w, cx + 0.02 * w, cy + 0.22 * w);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 0.06 * w, cy - 0.3 * w);
      ctx.lineTo(cx + 0.18 * w, cy - 0.3 * w);
      ctx.lineTo(cx + 0.24 * w, cy - 0.1 * w);
      ctx.lineTo(cx + 0.16 * w, cy - 0.1 * w);
      ctx.lineTo(cx + 0.12 * w, cy - 0.22 * w);
      ctx.lineTo(cx - 0.02 * w, cy - 0.22 * w);
      ctx.closePath();
      ctx.fill();
    }
  }
];

const canvasCache = new Map();

export const QUESTIONS_TEST = [
  {
    id: 100,
    title: "Right Angles Only",
    psfImage: "assets/test/psf_1.png",
    solutionImage: "assets/test/pupil_1.png",
    explanation:
      "A square aperture diffracts light into a sinc-shaped cross decorated with a grid of faint sidelobes.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.06 * w);
      for (const ang of [0, Math.PI / 2]) {
        for (const s of [1, -1]) {
          spike(ctx, cx, cy, ang + (s < 0 ? Math.PI : 0), 0.46 * w, 0.03 * w, 0.75);
        }
      }
      for (let k = 1; k <= 4; k++) {
        const d = k * 0.09 * w;
        for (const [dx, dy] of [
          [d, 0],
          [-d, 0],
          [0, d],
          [0, -d]
        ]) {
          glow(ctx, cx + dx, cy + dy, 0.015 * w, "rgba(255,255,255,0.5)");
        }
      }
    },
    drawFallbackSolution(ctx, w, h) {
      bg(ctx, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(w / 2 - 0.3 * w, h / 2 - 0.3 * w, 0.6 * w, 0.6 * w);
    }
  },
  {
    id: 101,
    title: "One Wide Slit",
    psfImage: "assets/test/psf_2.png",
    solutionImage: "assets/test/pupil_2.png",
    explanation:
      "A single wide slit diffracts only along its narrow axis: the PSF is a bright line with sinc sidelobes.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.35, 2.4);
      glow(ctx, 0, 0, 0.09 * w);
      ctx.restore();
      for (const d of [-0.12, 0.12]) {
        glow(ctx, cx + d * w, cy, 0.02 * w, "rgba(255,255,255,0.45)");
      }
    },
    drawFallbackSolution(ctx, w, h) {
      bg(ctx, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(w / 2 - 0.3 * w, h / 2 - 0.06 * w, 0.6 * w, 0.12 * w);
    }
  },
  {
    id: 102,
    title: "Smooth Operator",
    psfImage: "assets/test/psf_3.png",
    solutionImage: "assets/test/pupil_3.png",
    explanation:
      "A Gaussian aperture has no hard edges, so the PSF is a smooth blob without any diffraction rings.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      glow(ctx, w / 2, h / 2, 0.05 * w, "rgba(255,255,255,1)", "rgba(190,210,255,0.35)");
    },
    drawFallbackSolution(ctx, w, h) {
      bg(ctx, w, h);
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 0.42 * w);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.5, "#9a9a9a");
      g.addColorStop(1, "#0a0a0a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 0.42 * w, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  {
    id: 103,
    title: "Name That Letter",
    psfImage: "assets/test/psf_4.png",
    solutionImage: "assets/test/pupil_4.png",
    explanation:
      "The letter F used as an aperture: its Fourier transform is a speckle pattern dominated by the long vertical bar.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(2.6, 0.55);
      glow(ctx, 0, 0, 0.07 * w);
      ctx.restore();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.5, 1.8);
      glow(ctx, 0, 0, 0.06 * w, "rgba(255,255,255,0.7)");
      ctx.restore();
      glow(ctx, cx, cy, 0.04 * w);
    },
    drawFallbackSolution(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 0.16 * w, cy - 0.28 * w, 0.1 * w, 0.56 * w);
      ctx.fillRect(cx - 0.16 * w, cy - 0.28 * w, 0.32 * w, 0.1 * w);
      ctx.fillRect(cx - 0.16 * w, cy - 0.04 * w, 0.26 * w, 0.09 * w);
    }
  },
  {
    id: 104,
    title: "Honeycomb Neighborhood",
    psfImage: "assets/test/psf_5.png",
    solutionImage: "assets/test/pupil_5.png",
    explanation:
      "Seven hexagonal segments form a mini segmented mirror: the PSF combines the hexagon starburst with segment-to-segment interference dots.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.06 * w);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        spike(ctx, cx, cy, a, 0.34 * w, 0.014 * w, 0.7);
        for (const d of [0.14, 0.24]) {
          glow(ctx, cx + d * w * Math.cos(a), cy + d * w * Math.sin(a), 0.016 * w, "rgba(255,255,255,0.5)");
        }
      }
      ring(ctx, cx, cy, 0.2 * w, 0.25, 0.01 * w);
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const hexagon = (x, y, r) => {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = x + r * Math.cos(a);
          const py = y + r * Math.sin(a);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };
      ctx.fillStyle = "#ffffff";
      hexagon(cx, cy, 0.15 * w);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        hexagon(cx + 0.26 * w * Math.cos(a), cy + 0.26 * w * Math.sin(a), 0.15 * w);
      }
    }
  },
  {
    id: 105,
    title: "Five Sides of the Story",
    psfImage: "assets/test/psf_6.png",
    solutionImage: "assets/test/pupil_6.png",
    explanation:
      "A pentagonal aperture produces a five-fold starburst together with its harmonics.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.07 * w);
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5;
        spike(ctx, cx, cy, a, 0.4 * w, 0.016 * w, 0.85);
        spike(ctx, cx, cy, a + Math.PI, 0.4 * w, 0.016 * w, 0.85);
      }
      ring(ctx, cx, cy, 0.17 * w, 0.25, 0.01 * w);
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = 0.42 * w;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
  },
  {
    id: 106,
    title: "Slice the Pie",
    psfImage: "assets/test/psf_7.png",
    solutionImage: "assets/test/pupil_7.png",
    explanation:
      "Two annular keystone rings with four radial gaps: the ring gaps create bright diffraction rings, the radial gaps add the cross spikes.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.07 * w);
      ring(ctx, cx, cy, 0.11 * w, 0.7, 0.018 * w);
      ring(ctx, cx, cy, 0.19 * w, 0.4, 0.012 * w);
      for (const ang of [0, Math.PI / 2]) {
        for (const s of [1, -1]) {
          spike(ctx, cx, cy, ang + (s < 0 ? Math.PI : 0), 0.44 * w, 0.012 * w, 0.6);
        }
      }
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = 0.42 * w;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#0a0a0a";
      ctx.lineWidth = 0.025 * w;
      ctx.beginPath();
      ctx.arc(cx, cy, 0.21 * w, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.018 * w;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();
    }
  },
  {
    id: 107,
    title: "Four Legs Good",
    psfImage: "assets/test/psf_8.png",
    solutionImage: "assets/test/pupil_8.png",
    explanation:
      "A central obstruction on four struts: brighter first ring plus eight diffraction spikes, two perpendicular to each strut.",
    drawFallbackPSF(ctx, w, h) {
      bg(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      glow(ctx, cx, cy, 0.06 * w);
      ring(ctx, cx, cy, 0.1 * w, 0.85, 0.02 * w);
      ring(ctx, cx, cy, 0.18 * w, 0.3, 0.011 * w);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        spike(ctx, cx, cy, a, 0.42 * w, 0.013 * w, 0.75);
        spike(ctx, cx, cy, a + Math.PI, 0.42 * w, 0.013 * w, 0.75);
      }
    },
    drawFallbackSolution(ctx, w, h) {
      apertureBase(ctx, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = 0.42 * w;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, 0.42 * r, 0, Math.PI * 2);
      ctx.fillStyle = "#0a0a0a";
      ctx.fill();
      ctx.strokeStyle = "#0a0a0a";
      ctx.lineWidth = 0.06 * r;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();
    }
  }
];

export function getQuestionCanvas(question, kind, size) {
  const key = `${question.id}:${kind}:${size}`;
  if (canvasCache.has(key)) return canvasCache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const draw = kind === "psf" ? question.drawFallbackPSF : question.drawFallbackSolution;
  draw(ctx, size, size);
  const path = kind === "psf" ? question.psfImage : question.solutionImage;
  if (path) {
    const img = new Image();
    canvas.ready = new Promise((resolve) => {
      img.onload = () => {
        canvas.loaded = true;
        ctx.clearRect(0, 0, size, size);
        try {
          ctx.drawImage(img, 0, 0, size, size);
        } catch (e) {
          draw(ctx, size, size);
        }
        resolve();
      };
      img.onerror = () => {
        console.warn(`Could not load ${path} - using procedural fallback drawing. Make sure the assets/ folder is served next to index.html.`);
        resolve();
      };
      img.src = path;
    });
  } else {
    canvas.ready = Promise.resolve();
  }
  canvasCache.set(key, canvas);
  return canvas;
}
