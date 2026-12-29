/**
 * Land/ocean lookup shared by the desktop Globe and the mobile WorldMap.
 *
 * Downloads a world-atlas TopoJSON land file, rasterises it into an
 * equirectangular bitmap and returns a (lat, lon) → isLand test. The canvas
 * fill rule resolves winding, holes and shared borders exactly, so there is
 * no ray-casting parity to get wrong.
 */

export const LAND_50M  = "https://cdn.jsdelivr.net/npm/world-atlas@2/land-50m.json";
export const LAND_110M = "https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json";

export type LandTest = (lat: number, lon: number) => boolean;

// One download per file per page load, shared by every caller
const topoCache = new Map<string, Promise<unknown>>();

function fetchTopo(url: string): Promise<unknown> {
  let p = topoCache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`land data ${r.status}`);
      return r.json();
    });
    p.catch(() => topoCache.delete(url)); // allow a retry after a failure
    topoCache.set(url, p);
  }
  return p;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildLandTest(topo: any, MW: number, MH: number): LandTest | null {
  const tf = topo.transform || { scale: [1, 1], translate: [0, 0] };
  const [scx, scy] = tf.scale;
  const [tx, ty] = tf.translate;
  const arcs = topo.arcs;

  const arcPts = (i: number): [number, number][] => {
    const rev = i < 0;
    const a = arcs[rev ? ~i : i];
    let x = 0, y = 0;
    const out: [number, number][] = [];
    for (let k = 0; k < a.length; k++) {
      x += a[k][0];
      y += a[k][1];
      out.push([x * scx + tx, y * scy + ty]);
    }
    return rev ? out.reverse() : out;
  };

  const ring = (arr: number[]): [number, number][] => {
    const result: [number, number][] = [];
    for (let k = 0; k < arr.length; k++) {
      const p = arcPts(arr[k]);
      for (const pt of k > 0 ? p.slice(1) : p) result.push(pt);
    }
    return result;
  };

  // Keep each polygon's rings grouped so holes stay bound to their outer ring;
  // flattening them lets lakes and shared borders be misread as land.
  const polygons: [number, number][][][] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const walk = (geom: any) => {
    if (!geom) return;
    if (geom.type === "Polygon") {
      polygons.push(geom.arcs.map((r: number[]) => ring(r)));
    } else if (geom.type === "MultiPolygon") {
      geom.arcs.forEach((poly: number[][]) => polygons.push(poly.map((r) => ring(r))));
    } else if (geom.type === "GeometryCollection") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      geom.geometries.forEach((g: any) => walk(g));
    }
  };
  walk(topo.objects.land);

  const mask = document.createElement("canvas");
  mask.width = MW;
  mask.height = MH;
  const mc = mask.getContext("2d", { willReadFrequently: true });
  if (!mc) return null;
  mc.fillStyle = "#000";
  mc.fillRect(0, 0, MW, MH);
  mc.fillStyle = "#fff";

  for (const rings of polygons) {
    // Draw at −360°/0°/+360° so shapes meeting the anti-meridian wrap cleanly
    // instead of smearing a band across the map.
    for (const shift of [-360, 0, 360]) {
      mc.beginPath();
      for (const r of rings) {
        for (let k = 0; k < r.length; k++) {
          const px = ((r[k][0] + shift + 180) / 360) * MW;
          const py = ((90 - r[k][1]) / 180) * MH;
          if (k === 0) mc.moveTo(px, py);
          else mc.lineTo(px, py);
        }
        mc.closePath();
      }
      mc.fill("evenodd");
    }
  }

  const data = mc.getImageData(0, 0, MW, MH).data;
  return (lat, lon) => {
    let px = Math.floor(((lon + 180) / 360) * MW);
    let py = Math.floor(((90 - lat) / 180) * MH);
    if (px < 0) px = 0; else if (px >= MW) px = MW - 1;
    if (py < 0) py = 0; else if (py >= MH) py = MH - 1;
    return data[(py * MW + px) * 4] > 127;
  };
}

/** Resolves to a land test, or null if the data couldn't be loaded. */
export async function loadLandTest(url = LAND_50M, width = 2048): Promise<LandTest | null> {
  try {
    return buildLandTest(await fetchTopo(url), width, width / 2);
  } catch {
    return null;
  }
}

/** Evenly spread points on a unit sphere (Fibonacci lattice) as [x, y, z]. */
export function fibonacciSphere(n: number): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = ga * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  return pts;
}
