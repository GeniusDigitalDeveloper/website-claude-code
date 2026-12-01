import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gabung } from "../scripts/gabung-rules.mjs";

const AK = readFileSync(new URL("../firestore.akademik.rules", import.meta.url), "utf8");
const LIVE = `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    // apps lain: "{tanda}" dalam komen
    function isAdmin() { return request.auth.token.admin == true; }
    match /users/{uid} {
      allow read: if request.auth.uid == uid && resource.data.note != '}';
    }
    match /orders/{id} { allow read, write: if isAdmin(); }
  }
}
`;

describe("gabung-rules", () => {
  const g = gabung(LIVE, AK);
  it("rules lama kekal utuh", () => {
    expect(g).toContain("match /users/{uid}");
    expect(g).toContain("match /orders/{id} { allow read, write: if isAdmin(); }");
    expect(g).toContain("function isAdmin() { return request.auth.token.admin == true; }");
  });
  it("blok akademik disisip di dalam documents & ikut nama pembolehubah db", () => {
    expect(g).toContain("match /akademik_markah/{id}");
    expect(g).toContain("/databases/$(db)/documents/akademik_pengguna");
    expect(g).not.toContain("$(database)");
    expect(g.indexOf("AKADEMIK MULA")).toBeGreaterThan(g.indexOf("match /orders"));
    expect(g.trimEnd().endsWith("}\n}")).toBe(true);
  });
  it("gabung semula tidak menduplikasi blok", () => {
    const g2 = gabung(g, AK);
    expect(g2.split("AKADEMIK MULA").length).toBe(2);
    expect(g2).toBe(g);
  });
});
