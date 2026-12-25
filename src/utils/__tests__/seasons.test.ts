import { describe, expect, it } from "vitest";
import { defaults, festivalAt, normalizeSeasonal, seasonAt, seasonPreview } from "../seasons";
import { brushDepth, remainingDepth, snowCount, snowHeight } from "@/components/season/winter";
import { normalizeThemeSettings } from "../themeSettings";
import { rainCount } from "@/components/season/spring";

describe("seasonal settings", () => {
  it("keeps sea ripples independent of snow and other pointer effects", () => {
    expect(normalizeSeasonal({season:"summer", interactive:false}).summerInteractive).toBe(true);
    expect(normalizeThemeSettings({seasonal:{season:"summer", summerInteractive:false}}).seasonal)
      .toMatchObject({season:"summer",summerInteractive:false,winterInteractive:true});
  });
  it("defaults to automatic without overriding a saved choice", () => {
    expect(normalizeSeasonal({enabled:true}).season).toBe("auto");
    expect(normalizeSeasonal({season:"winter"}).season).toBe("winter");
  });
  it("changes at local midnight including leap years and the Christmas week", () => {
    for (const year of [2026,2028]) {
      for (const [month,from,to] of [[2,"winter","spring"],[5,"spring","summer"],[8,"summer","autumn"],[11,"autumn","winter"]] as const) {
        const midnight=new Date(year,month,1);
        expect(seasonAt("auto",new Date(+midnight-1))).toBe(from);
        expect(seasonAt("auto",midnight)).toBe(to);
      }
      for(let day=1;day<=31;day++){
        expect(festivalAt(new Date(year,11,day))==="\u5723\u8bde\u8282").toBe(day>=20 && day<=26);
      }
    }
  });
  it("limits spring rain on mobile and reduces work on slow frames", () => {
    expect(rainCount(true, 100, false)).toBe(12);
    expect(rainCount(true, 100, true)).toBe(6);
    expect(rainCount(false, 100, false)).toBe(30);
    expect(rainCount(false, 0, false)).toBe(0);
  });
  it("softens a 30px brush and holds the mark before regrowing", () => {
    expect([0, 7.5, 15, 16].map(brushDepth)).toEqual([1, .5, 0, 0]);
    const mark = { at: 90, depth: .8 };
    expect(remainingDepth(mark, 93)).toBe(.8);
    expect(remainingDepth(mark, 99)).toBeCloseTo(.4);
    expect(remainingDepth(mark, 105)).toBe(0);
  });
  it("keeps fresh installs off and respects an explicit opt-out after migration", () => {
    expect(normalizeThemeSettings({}).seasonal).toEqual(defaults);
    expect(normalizeThemeSettings({enableSeasonalSnow:true}).seasonal.enabled).toBe(true);
    expect(normalizeThemeSettings({enableSeasonalSnow:true, seasonal:{enabled:false}}).seasonal.enabled).toBe(false);
  });
  it("clamps imported controls and discards invalid values", () => {
    expect(normalizeSeasonal({density:-1, speed:Infinity, opacity:111, season:"unknown" as never}))
      .toEqual({...defaults,density:0,opacity:100});
  });
  it("switches in March, June, September and December and honors manual selection", () => {
    expect(Array.from({length:12},(_,i)=>seasonAt("auto", new Date(2026,i,1))))
      .toEqual(["winter","winter","spring","spring","spring","summer","summer","summer","autumn","autumn","autumn","winter"]);
    expect(seasonAt("summer",new Date(2026,11,25))).toBe("summer");
  });
  it("identifies lunar and solar festivals by local date", () => {
    expect(festivalAt(new Date(2026,1,17))).toBe("春节");
    expect(festivalAt(new Date(2026,8,25))).toBe("中秋节");
    expect(festivalAt(new Date(2026,11,19))).toBe("");
    expect(festivalAt(new Date(2026,11,20))).toBe("圣诞节");
    expect(festivalAt(new Date(2026,11,26))).toBe("圣诞节");
    expect(festivalAt(new Date(2026,11,27))).toBe("");
  });
  it("accepts preview parameters in the page URL and hash router without accepting arbitrary values", () => {
    for (const id of ["spring", "summer", "autumn", "winter", "christmas"]) {
      expect(seasonPreview("", "?season=" + id)).toBe(id);
      expect(seasonPreview("?season=" + id, "?season=invalid")).toBe(id);
    }
    expect(seasonPreview("?season=invalid", "")).toBeNull();
  });
  it("limits snow and halves the budget when frames drop", () => {
    expect(snowCount(true,100,false)).toBe(14);
    expect(snowCount(false,100,false)).toBe(30);
    expect(snowCount(true,100,true)).toBe(7);
    expect(snowCount(false,100,true)).toBe(15);
    expect(snowCount(false,0,false)).toBe(0);
  });
  it("grows the winter snow ridge to full height over 45 seconds without exceeding 6px", () => {
    expect(snowHeight(22.5,0)).toBe(3);
    expect(snowHeight(45,0)).toBe(6);
    expect(snowHeight(45,45)).toBe(0);
    expect(snowHeight(67.5,45)).toBe(3);
    expect(snowHeight(999,45)).toBe(6);
  });
});
