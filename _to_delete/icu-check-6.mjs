import { IntlMessageFormat } from "intl-messageformat";
import fs from "node:fs";
const base = process.argv[2];
let errores = 0;
for (const l of ["es","en","it","fr","de","nl","ru"]) {
  const d = JSON.parse(fs.readFileSync(`${base}/messages/${l}.json`, "utf8"));
  const walk = (o, p) => { for (const [k, v] of Object.entries(o)) { const q = p ? `${p}.${k}` : k; if (typeof v === "object") walk(v, q); else { try { new IntlMessageFormat(v, l); } catch (e) { errores++; console.log(l, q, e.message); } } } };
  walk(d, "");
}
// claves iguales en todos los idiomas
const claves = (o, p = "") => Object.entries(o).flatMap(([k, v]) => typeof v === "object" ? claves(v, p + k + ".") : [p + k]);
const es = new Set(claves(JSON.parse(fs.readFileSync(`${base}/messages/es.json`, "utf8"))));
for (const l of ["en","it","fr","de","nl","ru"]) {
  const c = new Set(claves(JSON.parse(fs.readFileSync(`${base}/messages/${l}.json`, "utf8"))));
  for (const k of es) if (!c.has(k)) console.log("falta", l, k);
}
console.log("errores", errores);
