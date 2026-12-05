/**
 * Arma el archivo para subir a Hostinger (Node.js web app → Upload your files)
 * solo con lo que hace falta para buildear y correr la app.
 *
 *   npm run empaquetar        →  toqia-deploy.zip en la raíz del proyecto
 *
 * Hostinger hace él mismo `npm install` y `npm run build` con estos archivos:
 * no hace falta (ni conviene) subir node_modules, .next, .git, ni el .env.
 * Las variables de entorno se cargan en el panel de Hostinger.
 */

import { execFileSync } from "node:child_process";
import { existsSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const RAIZ = process.cwd();
const SALIDA = "toqia-deploy.zip";

// Lo único que se sube. Todo lo demás (tests, scripts, docs, zips viejos,
// Claude outputs, _to_delete, .env…) queda afuera.
const INCLUIR = [
  "package.json",
  "package-lock.json",
  "next.config.ts",
  "next-env.d.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "tailwind.config.ts",
  "src",
  "public",
  "messages",
];

if (!existsSync(join(RAIZ, "package.json"))) {
  console.error("Corré esto desde la carpeta del proyecto (donde está package.json).");
  process.exit(1);
}

const faltan = INCLUIR.filter((p) => !existsSync(join(RAIZ, p)));
const entradas = INCLUIR.filter((p) => existsSync(join(RAIZ, p)));
if (faltan.length) console.warn(`Aviso: no existen y se omiten: ${faltan.join(", ")}`);

rmSync(join(RAIZ, SALIDA), { force: true });

if (process.platform === "win32") {
  // El tar que trae Windows (bsdtar) crea .zip con rutas "/", que es lo que
  // espera el servidor Linux de Hostinger. Se llama por ruta completa para no
  // agarrar el tar de Git Bash, que no sabe hacer zip.
  const tar = join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe");
  execFileSync(tar, ["-a", "-c", "-f", SALIDA, "--exclude", "Thumbs.db", "--exclude", ".DS_Store", ...entradas], {
    cwd: RAIZ,
    stdio: "inherit",
  });
} else {
  execFileSync("zip", ["-r", "-q", SALIDA, ...entradas, "-x", "*.DS_Store", "*Thumbs.db"], { cwd: RAIZ, stdio: "inherit" });
}

const mb = (statSync(join(RAIZ, SALIDA)).size / 1024 / 1024).toFixed(1);
console.log(`\n✔ ${SALIDA} listo (${mb} MB) con: ${entradas.join(", ")}`);
console.log("  Subilo en Hostinger → tu Node.js web app → Redeploy → Upload new files.");
