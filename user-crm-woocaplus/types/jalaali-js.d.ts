// src/jalaali-js.d.ts

declare module "jalaali-js" {
  interface JalaaliDate {
    jy: number;
    jm: number;
    jd: number;
  }

  interface GregorianDate {
    gy: number;
    gm: number;
    gd: number;
  }

  interface Jalaali {
    toJalaali(gy: number, gm: number, gd: number): JalaaliDate;
    toJalaali(date: Date): JalaaliDate;
    toGregorian(jy: number, jm: number, jd: number): GregorianDate;
    isValidJalaaliDate(jy: number, jm: number, jd: number): boolean;
    isLeapJalaaliYear(jy: number): boolean;
    jalaaliMonthLength(jy: number, jm: number): number;
  }

  const jalaali: Jalaali;
  export default jalaali;
  export {
    toJalaali,
    toGregorian,
    isValidJalaaliDate,
    isLeapJalaaliYear,
    jalaaliMonthLength,
  } from "jalaali-js";
}
