#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

function pointLineDistSq(pt, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (dx === 0 && dy === 0) {
    return (pt[0] - a[0]) ** 2 + (pt[1] - a[1]) ** 2;
  }
  let t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / (dx * dx + dy * dy);
  t = Math.max(0, Math.min(1, t));
  const px = a[0] + t * dx;
  const py = a[1] + t * dy;
  return (pt[0] - px) ** 2 + (pt[1] - py) ** 2;
}

/**
 * Ramer-Douglas-Peucker simplification to keep Three.js ExtrudeGeometry lightweight.
 */
function simplifyRing(points, tolerance) {
  if (!tolerance || tolerance <= 0 || points.length <= 4) return points;
  const tolSq = tolerance * tolerance;

  function rdp(pts) {
    let maxDistSq = 0;
    let maxIdx = 0;
    const end = pts.length - 1;
    for (let i = 1; i < end; i++) {
      const d = pointLineDistSq(pts[i], pts[0], pts[end]);
      if (d > maxDistSq) {
        maxDistSq = d;
        maxIdx = i;
      }
    }
    if (maxDistSq > tolSq) {
      const left = rdp(pts.slice(0, maxIdx + 1));
      const right = rdp(pts.slice(maxIdx));
      return left.slice(0, -1).concat(right);
    }
    return [pts[0], pts[end]];
  }

  const simplified = rdp(points);
  const first = simplified[0];
  const last = simplified[simplified.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    simplified.push([first[0], first[1]]);
  }
  return simplified;
}

function ringAreaDegSq(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(sum) * 0.5;
}

function roundCoord(pt) {
  return [Number(pt[0].toFixed(4)), Number(pt[1].toFixed(4))];
}

function extractFeatures(geojson) {
  if (!geojson) return [];
  if (geojson.type === "FeatureCollection") return geojson.features || [];
  if (geojson.type === "Feature") return [geojson];
  if (geojson.type === "Polygon" || geojson.type === "MultiPolygon") {
    return [{ type: "Feature", properties: {}, geometry: geojson }];
  }
  return [];
}

function normalizeRegions(geojson, { simplify = 0.02, minArea = 0.002 } = {}) {
  const rawFeatures = extractFeatures(geojson);
  const regions = [];
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  rawFeatures.forEach((feat, idx) => {
    const geom = feat?.geometry;
    if (!geom) return;

    const rawPolys =
      geom.type === "Polygon"
        ? [geom.coordinates]
        : geom.type === "MultiPolygon"
          ? geom.coordinates
          : [];

    const polygons = [];
    for (const poly of rawPolys) {
      if (!Array.isArray(poly) || !poly.length) continue;
      const outer = simplifyRing(poly[0], simplify).map(roundCoord);
      if (outer.length < 4 || ringAreaDegSq(outer) < minArea) continue;

      const holes = [];
      for (let h = 1; h < poly.length; h++) {
        const hole = simplifyRing(poly[h], simplify).map(roundCoord);
        if (hole.length >= 4 && ringAreaDegSq(hole) >= minArea) {
          holes.push(hole);
        }
      }

      for (const [lon, lat] of outer) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }

      polygons.push({ outer, holes });
    }

    if (polygons.length > 0) {
      const props = feat.properties || {};
      regions.push({
        id: String(props.id || props.code || props.name || `region-${idx + 1}`)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),
        name:
          props.name || props.NAME || props.display_name || `Region ${idx + 1}`,
        color: props.color || null,
        polygons,
      });
    }
  });

  if (!Number.isFinite(minLon)) {
    throw new Error(
      "No valid Polygon/MultiPolygon rings remained after simplification. Try lowering --simplify or --min-area.",
    );
  }

  return {
    regions,
    bounds: {
      minLon: Number(minLon.toFixed(4)),
      maxLon: Number(maxLon.toFixed(4)),
      minLat: Number(minLat.toFixed(4)),
      maxLat: Number(maxLat.toFixed(4)),
    },
  };
}

async function fetchNominatimGeoJSON(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=geojson&polygon_geojson=1&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "dolly3d-fetch-map/0.3.2 (https://github.com/habilrafah/dolly3d)",
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(
      `Nominatim request failed (${res.status}): ${await res.text()}`,
    );
  }
  const data = await res.json();
  if (!data.features || data.features.length === 0) {
    throw new Error(`No Nominatim match found for query: "${query}"`);
  }
  return data;
}

/**
 * Fetches an NxN elevation grid (meters) via Open-Meteo Elevation API at build time.
 * Batched in chunks of 100 coordinates to respect API limits without requiring keys.
 */
async function fetchElevationGrid(bounds, gridSize = 10) {
  const cols = Math.max(4, Math.min(20, gridSize));
  const rows = cols;
  const coords = [];

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const lat = bounds.maxLat - v * (bounds.maxLat - bounds.minLat); // north -> south
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const lon = bounds.minLon + u * (bounds.maxLon - bounds.minLon); // west -> east
      coords.push([Number(lon.toFixed(4)), Number(lat.toFixed(4))]);
    }
  }

  const values = [];
  const batchSize = 90;
  for (let i = 0; i < coords.length; i += batchSize) {
    const slice = coords.slice(i, i + batchSize);
    const lats = slice.map((p) => p[1]).join(",");
    const lons = slice.map((p) => p[0]).join(",");
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lons}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Open-Meteo Elevation API failed (${res.status})`);
    }
    const json = await res.json();
    const elevations = Array.isArray(json.elevation) ? json.elevation : [];
    for (const val of elevations) {
      values.push(Math.round(Number(val) || 0));
    }
  }

  const minElev = Math.min(...values);
  const maxElev = Math.max(...values);
  return { cols, rows, minElev, maxElev, values };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const outPath = args.out;
  if (!outPath || (!args.input && !args.query)) {
    console.log(
      [
        "Usage:",
        "  node scripts/fetch-map.mjs --input <local.geojson> --out <map-data.json> [--simplify 0.02] [--min-area 0.002] [--dem-grid 10]",
        '  node scripts/fetch-map.mjs --query "Java, Indonesia" --out <map-data.json> [--simplify 0.02] [--min-area 0.002] [--dem-grid 10]',
      ].join("\n"),
    );
    process.exit(1);
  }

  const simplify = args.simplify !== undefined ? Number(args.simplify) : 0.02;
  const minArea =
    args["min-area"] !== undefined ? Number(args["min-area"]) : 0.002;
  const demGrid = args["dem-grid"] !== undefined ? Number(args["dem-grid"]) : 0;

  let rawGeo;
  let sourceLabel;

  if (args.input) {
    const text = await fs.readFile(path.resolve(args.input), "utf8");
    rawGeo = JSON.parse(text);
    sourceLabel = `local:${path.basename(args.input)}`;
  } else {
    console.log(
      `[dolly3d:fetch-map] Querying OpenStreetMap Nominatim for "${args.query}"...`,
    );
    rawGeo = await fetchNominatimGeoJSON(args.query);
    sourceLabel = `nominatim:${args.query}`;
  }

  const { regions, bounds } = normalizeRegions(rawGeo, { simplify, minArea });

  let dem = null;
  if (demGrid >= 4) {
    console.log(
      `[dolly3d:fetch-map] Sampling ${demGrid}x${demGrid} DEM elevation grid via Open-Meteo...`,
    );
    dem = await fetchElevationGrid(bounds, demGrid);
  }

  const payload = {
    version: "1.0",
    title: args.title || args.query || regions[0]?.name || "Custom Geo Map",
    source: sourceLabel,
    generatedAt: new Date().toISOString(),
    bounds,
    regions,
    dem,
    markers: [],
    routes: [],
  };

  const resolvedOut = path.resolve(outPath);
  await fs.mkdir(path.dirname(resolvedOut), { recursive: true });
  await fs.writeFile(
    resolvedOut,
    JSON.stringify(payload, null, 2) + "\n",
    "utf8",
  );

  const polyCount = regions.reduce((acc, r) => acc + r.polygons.length, 0);
  const ptCount = regions.reduce(
    (acc, r) => acc + r.polygons.reduce((s, p) => s + p.outer.length, 0),
    0,
  );
  console.log(
    `[dolly3d:fetch-map] Wrote ${resolvedOut} (${regions.length} regions, ${polyCount} polygons, ${ptCount} vertices${dem ? `, DEM ${dem.cols}x${dem.rows}` : ""})`,
  );
}

main().catch((err) => {
  console.error(`[dolly3d:fetch-map] Error: ${err.message}`);
  process.exit(1);
});
