// Runs beside the game on another processor core: works out the shapes of the parks you have not opened yet, so changing park is quick.
import { loadPark, buildPark } from './park.js';
import { cells, decals, WALL } from './art.js';
const pack = g => ({ index: g.index.array, attrs: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, [a.array, a.itemSize, a.normalized]])) });
onmessage = e => { cells(e.data.cells); WALL.done = !!e.data.wall; for (const id of e.data.parks) { loadPark(id); const out = { id, park: pack(buildPark().build()), murals: pack(decals()) }, all = [out.park, out.murals].flatMap(g => [g.index.buffer, ...Object.values(g.attrs).map(a => a[0].buffer)]); postMessage(out, [...new Set(all)]); } close(); };
