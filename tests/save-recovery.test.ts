import { describe, expect, it } from "vitest";
import { recoverSaveCandidate } from "../src/game/saveRecovery";
describe("save candidate recovery", () => {
 const accept=(value:unknown):value is {wallet:number}=>!!value&&typeof value==="object"&&typeof (value as any).wallet==="number"&&Number.isFinite((value as any).wallet)&&(value as any).wallet>=0;
 it("prefers the first valid primary source",()=>expect(recoverSaveCandidate(['{"wallet":100}','{"wallet":50}'],accept)).toEqual({wallet:100}));
 it("skips corrupt and invalid sources and recovers later backup",()=>expect(recoverSaveCandidate(["not json",'{"wallet":-1}','{"wallet":25}'],accept)).toEqual({wallet:25}));
 it("returns null when all sources are unavailable or invalid",()=>expect(recoverSaveCandidate([null,"","broken",'{"wallet":"bad"}'],accept)).toBeNull());
 it("rejects non-object and non-finite payloads",()=>expect(recoverSaveCandidate(["null",'{"wallet":null}','{"wallet":1e999}'],accept)).toBeNull());
 it("skips oversized source strings before parsing and continues to backups",()=>expect(recoverSaveCandidate(['{"wallet":'+ "9".repeat(1_000_001) +'}','{"wallet":25}'],accept)).toEqual({wallet:25}));
 it("returns null when every source exceeds the safe size limit",()=>expect(recoverSaveCandidate(['{"wallet":'+ "9".repeat(1_000_001) +'}'],accept)).toBeNull());
});
