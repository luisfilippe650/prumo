import { build } from "esbuild";

const comum = { bundle: true, platform: "node", format: "cjs", target: "node22", external: ["electron"], logLevel: "info" };

await build({ ...comum, entryPoints: ["src/main.ts"], outfile: "dist/main.cjs" });
await build({ ...comum, entryPoints: ["src/manutencao.ts"], outfile: "dist/manutencao.cjs" });
await build({ ...comum, entryPoints: ["src/preload.ts"], outfile: "dist/preload.cjs" });
