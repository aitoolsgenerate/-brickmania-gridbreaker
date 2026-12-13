import type { BrickColorKey, BrickType, LevelDefinition } from '../types/game';
import {
  BRICK_SIZE,
  GRID_COLS,
  GRID_ROWS,
  GRID_TOP,
  PLAYFIELD_MARGIN,
} from './constants';

type RawBrick = Omit<LevelDefinition['bricks'][number], 'id' | 'hitFlash' | 'alive'>;

interface CellSpec {
  type: BrickType;
  color: BrickColorKey;
  hp: number;
  points: number;
}

type GridBuilder = (row: number, col: number) => CellSpec | null;

function normal(color: BrickColorKey, points = 10): CellSpec {
  return { type: 'normal', color, hp: 1, points };
}

function strong(hp = 2, color: BrickColorKey = 'brown'): CellSpec {
  return { type: 'strong', color, hp, points: hp * 20 };
}

function golden(points = 60): CellSpec {
  return { type: 'golden', color: 'gold', hp: 1, points };
}

function explosive(): CellSpec {
  return { type: 'explosive', color: 'amber', hp: 1, points: 35 };
}

function mystery(): CellSpec {
  return { type: 'mystery', color: 'cyan', hp: 1, points: 25 };
}

function bossBrick(hp = 6): CellSpec {
  return { type: 'boss', color: 'crimson', hp, points: 100 };
}

// Deterministic pseudo-random helper so every level is reproducible and fair
function hashCell(seed: number, r: number, c: number): number {
  let h = (seed * 374761393 + r * 668265263 + c * 2147483647) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function buildGrid(
  levelNumber: number,
  name: string,
  subtitle: string,
  ballSpeedMultiplier: number,
  fn: GridBuilder,
  options?: { isBoss?: boolean; isProcedural?: boolean }
): LevelDefinition {
  const bricks: RawBrick[] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const spec = fn(r, c);
      if (!spec) continue;
      bricks.push({
        row: r,
        col: c,
        x: PLAYFIELD_MARGIN + c * BRICK_SIZE,
        y: GRID_TOP + r * BRICK_SIZE,
        w: BRICK_SIZE,
        h: BRICK_SIZE,
        type: spec.type,
        color: spec.color,
        hp: spec.hp,
        maxHp: spec.hp,
        points: spec.points,
      });
    }
  }
  return {
    levelNumber,
    name,
    subtitle,
    ballSpeedMultiplier,
    isBoss: options?.isBoss,
    isProcedural: options?.isProcedural,
    bricks,
  };
}

export function getLevelDefinition(levelNumber: number): LevelDefinition {
  const idx = Math.max(1, Math.floor(levelNumber));

  switch (idx) {
    // 1. Full red brick grid
    case 1:
      return buildGrid(1, 'Crimson Wall', 'Full red brick grid', 1.0, (r, c) => {
        if (r < 2 || r > 16 || c < 1 || c > 22) return null;
        if ((r === 8 || r === 13) && (c === 5 || c === 18)) return mystery();
        if (r === 10 && (c === 11 || c === 12)) return golden(50);
        const shade: BrickColorKey = r % 5 === 0 ? 'crimson' : 'red';
        return normal(shade, 10);
      });

    // 2. Orange brick wall with a narrow tunnel
    case 2:
      return buildGrid(2, 'The Tunnel', 'Orange wall with central shaft', 1.03, (r, c) => {
        if (r < 1 || r > 17 || c < 1 || c > 22) return null;
        // Narrow 2-brick tunnel up the center (cols 11,12) into an upper chamber
        const inTunnel = (c === 11 || c === 12) && r >= 6;
        const inChamber = r >= 4 && r <= 7 && c >= 7 && c <= 16;
        if (inTunnel) return null;
        if (inChamber) {
          if (r === 5 && (c === 9 || c === 14)) return explosive();
          if (r === 5 && (c === 11 || c === 12)) return golden(60);
          return null;
        }
        if (r === 17 && (c === 10 || c === 13)) return mystery();
        if (r === 2 && (c === 4 || c === 19)) return mystery();
        return normal(r % 2 === 0 ? 'orange' : 'amber', 12);
      });

    // 3. Arrow-shaped brick formation
    case 3:
      return buildGrid(3, 'Solar Arrow', 'Upward arrow formation', 1.05, (r, c) => {
        const cx = 11.5;
        const dist = Math.abs(c - cx);
        // Arrowhead rows 1..10
        if (r >= 1 && r <= 10) {
          if (dist <= r + 0.5) {
            if (r <= 2) return golden(60);
            if (r === 7 && (c === 9 || c === 14)) return mystery();
            if (r === 8 && (c === 11 || c === 12)) return explosive();
            const color: BrickColorKey =
              r < 5 ? 'yellow' : r < 8 ? 'orange' : 'red';
            return normal(color, 14);
          }
          return null;
        }
        // Arrow shaft rows 11..18
        if (r >= 11 && r <= 18 && dist <= 3.5) {
          if (dist >= 2.5) return strong(2, 'brown');
          if (r === 14 && (c === 11 || c === 12)) return mystery();
          return normal('orange', 14);
        }
        return null;
      });

    // 4. Maze-shaped brick formation
    case 4:
      return buildGrid(4, 'Labyrinth', 'Maze corridors & vaults', 1.07, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        // Outer maze walls
        const isBorder = r === 1 || r === 18 || c === 1 || c === 22;
        if (isBorder) {
          if (r === 18 && (c === 11 || c === 12)) return null; // bottom entry
          return strong(2, 'brown');
        }
        // Horizontal baffles with staggered openings
        if (r === 5 && c !== 4 && c !== 5 && c !== 18 && c !== 19)
          return normal('orange', 15);
        if (r === 9 && c !== 11 && c !== 12) return normal('red', 15);
        if (r === 13 && c !== 4 && c !== 5 && c !== 18 && c !== 19)
          return normal('orange', 15);
        // Vertical maze ribs
        if ((c === 7 || c === 16) && r >= 2 && r <= 16 && r !== 7 && r !== 11 && r !== 15) {
          return normal('brown', 15);
        }
        // Treasures inside maze rooms
        if (r === 3 && (c === 11 || c === 12)) return golden(75);
        if (r === 7 && (c === 4 || c === 19)) return explosive();
        if (r === 11 && (c === 4 || c === 19)) return mystery();
        if (r === 15 && (c === 11 || c === 12)) return golden(60);
        // Inner filler bricks
        if (r % 2 === 1 && c >= 9 && c <= 14 && r !== 9) {
          return normal('yellow', 12);
        }
        return null;
      });

    // 5. Golden brick wall
    case 5:
      return buildGrid(5, 'Golden Vault', 'Gilded brick wall', 1.09, (r, c) => {
        if (r < 2 || r > 16 || c < 2 || c > 21) return null;
        if (r === 2 || r === 16 || c === 2 || c === 21) return strong(2, 'brown');
        if (r === 9 && (c === 6 || c === 17)) return explosive();
        if (r === 5 && (c === 11 || c === 12)) return mystery();
        if (r === 13 && (c === 11 || c === 12)) return mystery();
        if ((r + c) % 3 === 0) return golden(50);
        return normal('yellow', 18);
      });

    // 6. Multiple narrow pathways
    case 6:
      return buildGrid(6, 'Twin Chutes', 'Multiple narrow pathways', 1.11, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        // 3 vertical 2-brick pathways at cols (4,5), (11,12), (18,19)
        const isPath =
          ((c === 4 || c === 5) ||
            (c === 11 || c === 12) ||
            (c === 18 || c === 19)) &&
          r >= 6;
        if (isPath) return null;
        if (r === 3 && (c === 4 || c === 11 || c === 18)) return golden(75);
        if (r === 2 && (c === 5 || c === 12 || c === 19)) return explosive();
        if (r === 10 && (c === 8 || c === 15)) return mystery();
        if (c === 8 || c === 15) return strong(2, 'brown');
        const palette: BrickColorKey[] = ['red', 'orange', 'yellow', 'red'];
        return normal(palette[Math.floor(r / 4) % palette.length], 15);
      });

    // 7. Diamond-shaped brick formation
    case 7:
      return buildGrid(7, 'Prism Diamond', 'Concentric diamond core', 1.13, (r, c) => {
        const cr = 9.5;
        const cc = 11.5;
        const manhattan = Math.abs(r - cr) + Math.abs(c - cc);
        if (manhattan > 9.5) return null;
        if (manhattan <= 1.5) return explosive();
        if (manhattan <= 3.5) return golden(70);
        if (manhattan <= 5.5) {
          if (r === 9 && (c === 7 || c === 16)) return mystery();
          return normal('yellow', 16);
        }
        if (manhattan <= 7.5) return normal('orange', 14);
        if (manhattan > 8.5) return strong(2, 'brown');
        return normal('red', 14);
      });

    // 8. Complex obstacle patterns
    case 8:
      return buildGrid(8, 'Baffle Matrix', 'Complex diagonal shields', 1.15, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        // Diagonal armored stripes with open pockets
        const diag1 = (r + c) % 5 === 0;
        const diag2 = (r - c + 24) % 7 === 0;
        if (diag1 && r > 12) return strong(2, 'steel');
        if (diag2 && r <= 12) return strong(2, 'brown');
        if (r === 4 && (c === 6 || c === 17)) return explosive();
        if (r === 10 && (c === 11 || c === 12)) return mystery();
        if (r === 15 && (c === 4 || c === 19)) return mystery();
        if ((r + c) % 6 === 2) return golden(50);
        if ((r + c) % 2 === 0) {
          return normal(r < 7 ? 'red' : r < 13 ? 'orange' : 'yellow', 16);
        }
        return null;
      });

    // 9. Multiple brick layers
    case 9:
      return buildGrid(9, 'Strata Cascade', 'Multi-layered defense', 1.17, (r, c) => {
        if (r < 1 || r > 17 || c < 1 || c > 22) return null;
        if (r === 3 || r === 7 || r === 11 || r === 15) return null; // air gaps between strata
        if (r <= 2) return golden(65);
        if (r >= 4 && r <= 6) {
          if (r === 5 && (c === 5 || c === 18)) return explosive();
          return normal('yellow', 18);
        }
        if (r >= 8 && r <= 10) {
          if (r === 9 && (c === 11 || c === 12)) return mystery();
          return normal('orange', 16);
        }
        if (r >= 12 && r <= 14) {
          if (r === 13 && (c === 6 || c === 17)) return mystery();
          return normal('red', 15);
        }
        // Bottom armor layer
        if (c === 11 || c === 12) return null;
        return strong(2, 'brown');
      });

    // 10. Special boss brick formation
    case 10:
      return buildGrid(
        10,
        'The Citadel',
        'Boss Fortress · Destroy the Core',
        1.2,
        (r, c) => {
          if (r < 1 || r > 18 || c < 1 || c > 22) return null;
          // Boss core in center (rows 5..8, cols 9..14)
          if (r >= 5 && r <= 8 && c >= 9 && c <= 14) {
            if ((r === 5 || r === 8) && (c === 9 || c === 14)) return explosive();
            return bossBrick(5);
          }
          // Citadel outer wall
          if (r === 1 || r === 17 || c === 1 || c === 22) {
            if (r === 17 && (c === 11 || c === 12)) return null; // breach gate
            if (r === 17 && (c === 4 || c === 19)) return null;
            return strong(3, 'steel');
          }
          // Inner bastions
          if ((r === 12 || r === 13) && c >= 5 && c <= 18) {
            if (c === 11 || c === 12) return mystery();
            if (c === 7 || c === 16) return explosive();
            return strong(2, 'brown');
          }
          if (r === 3 && (c === 11 || c === 12)) return golden(90);
          if (c >= 3 && c <= 20 && r >= 3 && r <= 10) {
            if (c === 7 || c === 16) return null;
            return normal(r % 2 === 0 ? 'red' : 'orange', 20);
          }
          return null;
        },
        { isBoss: true }
      );

    // 11. Twin Spires
    case 11:
      return buildGrid(11, 'Twin Spires', 'Dual towers & skybridge', 1.22, (r, c) => {
        if (r < 1 || r > 18) return null;
        const leftTower = c >= 2 && c <= 8 && r >= 2;
        const rightTower = c >= 15 && c <= 21 && r >= 2;
        const bridge = r >= 3 && r <= 5 && c >= 9 && c <= 14;
        if (!leftTower && !rightTower && !bridge) return null;
        if (bridge) {
          if (r === 4 && (c === 11 || c === 12)) return explosive();
          return golden(60);
        }
        if (r === 18) return strong(2, 'brown');
        if (r === 10 && (c === 5 || c === 18)) return mystery();
        if (r === 6 && (c === 5 || c === 18)) return explosive();
        return normal(c < 12 ? 'red' : 'orange', 18);
      });

    // 12. Crosshatch Grid
    case 12:
      return buildGrid(12, 'Iron Crosshatch', 'Interlocking lattice', 1.24, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        const isBarH = r % 4 === 1;
        const isBarV = c % 4 === 1;
        if (isBarH && isBarV) return strong(3, 'steel');
        if (isBarH || isBarV) return strong(2, 'brown');
        if (r === 7 && (c === 7 || c === 15)) return mystery();
        if (r === 11 && (c === 11 || c === 12)) return explosive();
        return normal((r + c) % 2 === 0 ? 'yellow' : 'orange', 18);
      });

    // 13. Ember Wave
    case 13:
      return buildGrid(13, 'Ember Wave', 'Rippling thermal bands', 1.26, (r, c) => {
        const wave = Math.round(Math.sin(c * 0.45) * 2.5);
        const wr = r - wave;
        if (wr < 3 || wr > 15) return null;
        if (wr === 4 || wr === 14) return golden(55);
        if (r === 9 && (c === 5 || c === 18)) return explosive();
        if (r === 11 && (c === 11 || c === 12)) return mystery();
        if (wr <= 6) return normal('yellow', 18);
        if (wr <= 10) return normal('orange', 18);
        if (wr === 15) return strong(2, 'brown');
        return normal('red', 18);
      });

    // 14. Hourglass Funnel
    case 14:
      return buildGrid(14, 'Hourglass', 'Narrow waist funnel', 1.28, (r, c) => {
        if (r < 1 || r > 18) return null;
        const distFromMidRow = Math.abs(r - 9.5);
        const halfWidth = 1.5 + distFromMidRow * 1.1;
        const distFromCenter = Math.abs(c - 11.5);
        if (distFromCenter > halfWidth) return null;
        if (Math.abs(distFromCenter - halfWidth) < 1.1) return strong(2, 'brown');
        if (r === 9 && (c === 11 || c === 12)) return null; // narrow pass-through
        if (r === 4 && (c === 11 || c === 12)) return golden(80);
        if (r === 14 && (c === 11 || c === 12)) return mystery();
        if (r === 6 && (c === 9 || c === 14)) return explosive();
        return normal(r < 9 ? 'orange' : 'red', 18);
      });

    // 15. Honeycomb Pixel Matrix
    case 15:
      return buildGrid(15, 'Amber Hive', 'Honeycomb cells', 1.3, (r, c) => {
        if (r < 1 || r > 17 || c < 1 || c > 22) return null;
        const shift = Math.floor(r / 3) % 2 === 0 ? 0 : 2;
        if ((c + shift) % 4 === 0 && r % 3 !== 0) return null;
        if (r % 3 === 0 && (c + shift) % 4 === 2) return null;
        if (r === 5 && (c === 7 || c === 16)) return mystery();
        if (r === 11 && (c === 11 || c === 12)) return explosive();
        if (r <= 4) return golden(60);
        return normal((r + c) % 3 === 0 ? 'amber' : 'yellow', 20);
      });

    // 16. Concentric Bullseye
    case 16:
      return buildGrid(16, 'Solar Target', 'Concentric defense rings', 1.32, (r, c) => {
        const ring = Math.max(Math.abs(r - 9.5), Math.abs(c - 11.5));
        if (ring > 9.5) return null;
        const band = Math.floor(ring);
        if (band <= 1) return golden(90);
        if (band === 2) return explosive();
        if (band === 3) return null;
        if (band === 4 || band === 5) return normal('yellow', 20);
        if (band === 6) return null;
        if (band === 7) return normal('orange', 18);
        if (band === 8) return normal('red', 18);
        if (r === 18 && (c === 11 || c === 12)) return mystery();
        return strong(2, 'brown');
      });

    // 17. Retro Arcade Emblem
    case 17:
      return buildGrid(17, 'Pixel Invader', 'Retro arcade emblem', 1.34, (r, c) => {
        const symC = c < 12 ? c : 23 - c;
        if (r < 2 || r > 17 || symC < 2) return null;
        // Classic symmetrical alien silhouette on half-width 2..11
        const pattern = [
          '....XX....',
          '...XXXX...',
          '..XXXXXX..',
          '.XX.XX.XX.',
          '.XXXXXXXX.',
          '.XXXXXXXX.',
          '..X.XX.X..',
          '.X......X.',
          'X.X....X.X',
          '..XX..XX..',
        ];
        const pr = Math.floor((r - 2) / 1.5);
        if (pr >= 0 && pr < pattern.length) {
          const pc = symC - 2;
          if (pc >= 0 && pc < 10 && pattern[pr][pc] === 'X') {
            if (pr === 3 && (pc === 3 || pc === 6)) return explosive();
            if (pr === 0) return golden(75);
            if (pr === 5 && pc === 5) return mystery();
            return normal(pr < 4 ? 'orange' : pr < 7 ? 'red' : 'yellow', 22);
          }
        }
        if (r === 17 && (c === 6 || c === 17)) return strong(2, 'steel');
        return null;
      });

    // 18. Blast Vaults
    case 18:
      return buildGrid(18, 'Blast Vaults', 'Chain-reaction chambers', 1.36, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        const chamberBorder =
          r === 1 || r === 9 || r === 18 || c === 1 || c === 11 || c === 12 || c === 22;
        if (chamberBorder) {
          if (r === 18 && (c === 6 || c === 17)) return null; // chamber doors
          if (r === 9 && (c === 6 || c === 17)) return mystery();
          return strong(2, 'steel');
        }
        if ((r === 5 || r === 14) && (c === 6 || c === 17)) return explosive();
        if ((r === 4 || r === 13) && (c === 5 || c === 18)) return golden(70);
        return normal(r < 9 ? 'red' : 'orange', 20);
      });

    // 19. Laser Gauntlet
    case 19:
      return buildGrid(19, 'Gauntlet Lanes', 'Armored vertical lanes', 1.38, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        if (c % 5 === 0) return strong(3, 'steel');
        if (c % 5 === 3 && r > 10) return null; // shooting lanes
        if (r === 2 && c % 5 === 2) return golden(85);
        if (r === 6 && c % 5 === 2) return explosive();
        if (r === 12 && (c === 7 || c === 17)) return mystery();
        return normal(r % 3 === 0 ? 'yellow' : r % 2 === 0 ? 'orange' : 'red', 22);
      });

    // 20. Overlord Matrix (Mid-Campaign Boss)
    case 20:
      return buildGrid(
        20,
        'Overlord Matrix',
        'Boss Fortress · Shatter the Overlord',
        1.42,
        (r, c) => {
          if (r < 1 || r > 19 || c < 1 || c > 22) return null;
          if (r >= 6 && r <= 9 && c >= 9 && c <= 14) {
            if ((r === 6 || r === 9) && (c === 11 || c === 12)) return explosive();
            return bossBrick(8);
          }
          if (r >= 4 && r <= 11 && c >= 7 && c <= 16) {
            if (r === 4 || r === 11 || c === 7 || c === 16) {
              if (r === 11 && (c === 11 || c === 12)) return mystery();
              return golden(90);
            }
          }
          if (r === 1 || r === 18 || c === 1 || c === 22) {
            if (r === 18 && (c === 11 || c === 12 || c === 5 || c === 18)) return null;
            return strong(3, 'steel');
          }
          if (r >= 13 && r <= 16) {
            if (c === 6 || c === 17) return explosive();
            if (c === 9 || c === 14) return mystery();
            return strong(2, 'brown');
          }
          return normal((r + c) % 2 === 0 ? 'crimson' : 'orange', 25);
        },
        { isBoss: true }
      );

    // 21. Twin Hearts
    case 21:
      return buildGrid(21, 'Twin Hearts', 'Symmetrical dual crests', 1.43, (r, c) => {
        const localC = c < 12 ? c - 5.5 : c - 17.5;
        const dr = r - 9;
        const inCrest =
          Math.abs(localC) <= 4.5 &&
          dr >= -5 &&
          dr <= 6 &&
          Math.abs(localC) + Math.max(0, dr) <= 6.2;
        if (!inCrest) return null;
        if (dr === -4 && Math.abs(localC) < 1) return null;
        if (dr === 0 && Math.abs(localC) < 0.8) return explosive();
        if (dr <= -2) return golden(70);
        if (dr >= 4) return strong(2, 'brown');
        if (r === 10 && (c === 5 || c === 18)) return mystery();
        return normal(c < 12 ? 'crimson' : 'red', 24);
      });

    // 22. Spiral Vortex
    case 22:
      return buildGrid(22, 'Spiral Vortex', 'Twisting corridor maze', 1.44, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        const top = r;
        const bottom = 19 - r;
        const left = c;
        const right = 23 - c;
        const ring = Math.min(top, bottom, left, right);
        if (ring % 2 === 0) {
          if (ring === 2 && r === 18 && (c === 11 || c === 12)) return null;
          if (ring === 4 && c === 4 && r === 9) return null;
          if (ring === 6 && r === 6 && c === 12) return null;
          if (r === 9 && (c === 11 || c === 12)) return golden(90);
          return strong(ring === 2 ? 2 : 3, ring % 4 === 0 ? 'steel' : 'brown');
        }
        if ((r + c) % 7 === 0) return mystery();
        if (r === 5 && (c === 5 || c === 18)) return explosive();
        return normal(ring < 4 ? 'orange' : 'yellow', 24);
      });

    // 23. Royal Crown
    case 23:
      return buildGrid(23, 'Royal Crown', 'Jeweled spire formation', 1.45, (r, c) => {
        if (r < 2 || r > 17 || c < 2 || c > 21) return null;
        if (r >= 13) {
          if (r === 17) return strong(3, 'steel');
          if (c === 11 || c === 12) return mystery();
          return golden(80);
        }
        // Three crown peaks at cols 4, 11.5, 19
        const d1 = Math.abs(c - 4.5);
        const d2 = Math.abs(c - 11.5);
        const d3 = Math.abs(c - 18.5);
        const minD = Math.min(d1, d2, d3);
        if (r - 2 < minD * 2.2) return null;
        if (r === 4 && (c === 4 || c === 11 || c === 19)) return golden(100);
        if (r === 9 && (c === 8 || c === 15)) return explosive();
        return normal(r < 8 ? 'yellow' : 'orange', 25);
      });

    // 24. Shield Fortress
    case 24:
      return buildGrid(24, 'Shield Bastion', 'Armored chevron wall', 1.46, (r, c) => {
        if (r < 2 || r > 18 || c < 1 || c > 22) return null;
        const vDist = Math.abs(c - 11.5);
        if (r > 13 + vDist * 0.45) return null;
        if (r <= 3 || r >= 12 + vDist * 0.4) return strong(3, 'steel');
        if (r === 7 && (c === 6 || c === 17)) return explosive();
        if (r === 10 && (c === 11 || c === 12)) return mystery();
        if (vDist <= 2) return golden(75);
        return normal((r + c) % 2 === 0 ? 'red' : 'amber', 25);
      });

    // 25. Boss Stage: Inferno Core
    case 25:
      return buildGrid(
        25,
        'Inferno Core',
        'Boss Stage · Breach the Reactor',
        1.48,
        (r, c) => {
          if (r < 1 || r > 18 || c < 1 || c > 22) return null;
          if (r >= 5 && r <= 9 && c >= 8 && c <= 15) {
            if (r === 7 && (c === 10 || c === 13)) return explosive();
            return bossBrick(9);
          }
          if (r === 15 && (c === 5 || c === 11 || c === 12 || c === 18)) return null;
          if (r === 15 || r === 2) return strong(3, 'steel');
          if ((r === 4 || r === 10) && (c === 6 || c === 17)) return mystery();
          if (r === 12 && (c === 8 || c === 15)) return explosive();
          return normal(r % 2 === 0 ? 'crimson' : 'orange', 26);
        },
        { isBoss: true }
      );

    // 26. Zigzag Canyon
    case 26:
      return buildGrid(26, 'Zigzag Canyon', 'Diagonal fracture chutes', 1.49, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        const shift = Math.abs(((r % 8) - 4));
        if (Math.abs(c - (6 + shift)) <= 0.8 || Math.abs(c - (17 - shift)) <= 0.8) {
          return null;
        }
        if (r === 3 && (c === 11 || c === 12)) return golden(90);
        if (r === 9 && (c === 3 || c === 20)) return explosive();
        if (r === 14 && (c === 11 || c === 12)) return mystery();
        if (r % 5 === 0) return strong(2, 'brown');
        return normal(r < 7 ? 'yellow' : r < 13 ? 'orange' : 'red', 26);
      });

    // 27. Starburst Matrix
    case 27:
      return buildGrid(27, 'Starburst', 'Radial solar flare grid', 1.5, (r, c) => {
        const dr = r - 9.5;
        const dc = c - 11.5;
        const dist = Math.hypot(dr, dc);
        if (dist > 10.2) return null;
        if (dist <= 2.2) return explosive();
        const angle = Math.atan2(dr, dc);
        const ray = Math.abs(Math.sin(angle * 4));
        if (ray < 0.28 && dist > 3.5) return null;
        if (dist <= 4.5) return golden(85);
        if (r === 9 && (c === 4 || c === 19)) return mystery();
        if (dist > 8.5) return strong(2, 'steel');
        return normal(dist < 6.5 ? 'yellow' : 'orange', 28);
      });

    // 28. Double Helix
    case 28:
      return buildGrid(28, 'Double Helix', 'Intertwined spiral strands', 1.52, (r, c) => {
        if (r < 1 || r > 18) return null;
        const strand1 = 11.5 + Math.sin(r * 0.55) * 7.5;
        const strand2 = 11.5 - Math.sin(r * 0.55) * 7.5;
        const on1 = Math.abs(c - strand1) <= 1.7;
        const on2 = Math.abs(c - strand2) <= 1.7;
        if (on1 || on2) {
          if (r % 6 === 3 && Math.abs(c - 11.5) < 2.5) return explosive();
          if (r === 4 && on1) return mystery();
          if (r === 14 && on2) return mystery();
          return strong(2, on1 ? 'brown' : 'steel');
        }
        if (r % 3 === 1 && c >= Math.min(strand1, strand2) && c <= Math.max(strand1, strand2)) {
          return golden(70);
        }
        return null;
      });

    // 29. Titanium Grid
    case 29:
      return buildGrid(29, 'Titanium Grid', 'Heavy armored fortress cells', 1.54, (r, c) => {
        if (r < 1 || r > 18 || c < 1 || c > 22) return null;
        if (r % 3 === 1 && c % 3 === 1) return explosive();
        if (r === 17 && (c === 6 || c === 17)) return mystery();
        if (r === 8 && (c === 11 || c === 12)) return mystery();
        if (r % 3 === 0 || c % 3 === 0) return strong(3, 'steel');
        return normal((r + c) % 2 === 0 ? 'crimson' : 'gold', 30);
      });

    // 30. Grand Final Boss: Titan Omega
    case 30:
      return buildGrid(
        30,
        'Titan Omega',
        'Grand Finale · Shatter the Titan Core',
        1.56,
        (r, c) => {
          if (r < 1 || r > 19 || c < 1 || c > 22) return null;
          // Massive central Titan Core
          if (r >= 5 && r <= 10 && c >= 8 && c <= 15) {
            if ((r === 5 || r === 10) && (c === 8 || c === 15)) return explosive();
            if (r === 7 && (c === 11 || c === 12)) return golden(150);
            return bossBrick(10);
          }
          // Twin side reactors
          if ((r >= 6 && r <= 9) && (c === 4 || c === 19)) {
            return explosive();
          }
          // Outer fortified perimeter with 4 breach gates
          if (r === 1 || r === 18 || c === 1 || c === 22) {
            if (r === 18 && (c === 4 || c === 11 || c === 12 || c === 19)) return null;
            return strong(4, 'steel');
          }
          // Inner mystery caches
          if (r === 13 && (c === 6 || c === 11 || c === 12 || c === 17)) {
            return mystery();
          }
          if (r === 3 && (c >= 7 && c <= 16)) return golden(100);
          if (r >= 14 && r <= 16) return strong(2, 'brown');
          return normal((r + c) % 2 === 0 ? 'crimson' : 'orange', 35);
        },
        { isBoss: true }
      );

    // 31+: Procedural Generator for endless replayability
    default: {
      const sector = idx - 30;
      const speedMult = Math.min(1.75, 1.56 + sector * 0.025);
      const patternMode = idx % 5;
      const isBoss = idx % 5 === 0;

      return buildGrid(
        idx,
        `Sector ${idx}`,
        isBoss ? 'Procedural Boss Fortress' : 'Procedural Grid Matrix',
        speedMult,
        (r, c) => {
          if (r < 1 || r > 18 || c < 1 || c > 22) return null;
          const symC = c < 12 ? c : 23 - c;

          if (isBoss && r >= 5 && r <= 8 && c >= 9 && c <= 14) {
            return bossBrick(8 + Math.min(6, Math.floor(sector / 2)));
          }

          const n = hashCell(idx * 97, r, symC);
          if (patternMode === 1 && (r + symC) % 3 === 0 && r > 6) return null;
          if (patternMode === 2 && symC % 4 === 0 && r > 5) return null;
          if (patternMode === 3 && Math.abs(r - 9) + Math.abs(symC - 11) > 12) return null;
          if (patternMode === 4 && r % 4 === 0 && symC % 2 === 0) return null;
          if (n < 0.16) return null;

          if (n > 0.95) return mystery();
          if (n > 0.9) return explosive();
          if (n > 0.82) return golden(80);
          if (n > 0.68) return strong(2 + (sector > 6 ? 1 : 0), n > 0.75 ? 'steel' : 'brown');

          const colors: BrickColorKey[] = ['red', 'orange', 'yellow', 'crimson', 'amber'];
          return normal(colors[(r + symC + idx) % colors.length], 26 + sector * 2);
        },
        { isBoss, isProcedural: true }
      );
    }
  }
}

export function getAllHandcraftedLevelSummaries(): Array<{
  levelNumber: number;
  name: string;
  subtitle: string;
  isBoss: boolean;
}> {
  const list: Array<{
    levelNumber: number;
    name: string;
    subtitle: string;
    isBoss: boolean;
  }> = [];
  for (let i = 1; i <= 30; i++) {
    const def = getLevelDefinition(i);
    list.push({
      levelNumber: def.levelNumber,
      name: def.name,
      subtitle: def.subtitle,
      isBoss: Boolean(def.isBoss),
    });
  }
  return list;
}
