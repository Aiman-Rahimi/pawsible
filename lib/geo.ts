import rows from "./world-dots.json";

/** A dot grid of the world's land, precomputed from Natural Earth data (scripts/world-dots.mjs). */
export const MAP = { cols: rows[0].length, rows: rows.length, north: 78, south: -56 };

export function landDots() {
  const dots: [number, number][] = [];
  rows.forEach((row: string, y: number) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "1") dots.push([x, y]);
  });
  return dots;
}

/** Equirectangular projection onto the same grid, in grid units. */
export function project(lat: number, lng: number) {
  return {
    x: ((lng + 180) / 360) * MAP.cols,
    y: ((MAP.north - lat) / (MAP.north - MAP.south)) * MAP.rows,
  };
}
