// node prepare.mjs tv|pengurus|admin  -> tulis capacitor.config.json (aplikasi memuatkan laman hidup, jadi kemas kini web sampai serta-merta)
import fs from "node:fs";
const A = { tv: ["Solat Digital (TV)", "/"], pengurus: ["Solat Digital (Pengurus Masjid)", "/pengurus/"], admin: ["Solat Digital (Admin Owner)", "/super/"] };
const id = process.argv[2]; if (!A[id]) throw new Error("tv|pengurus|admin");
const cfg = { appId: `my.solatdigital.${id}`, appName: A[id][0], webDir: "www", server: { url: "https://solat-digital-my.web.app" + A[id][1], cleartext: false, androidScheme: "https" }, android: { allowMixedContent: false, backgroundColor: "#0f172a" } };
fs.writeFileSync("capacitor.config.json", JSON.stringify(cfg, null, 2));
console.log(cfg);
