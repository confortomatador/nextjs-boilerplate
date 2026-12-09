"use client";
/**
 * Single registration point for GSAP. Import gsap / SplitText / useGSAP
 * from here (or from "@/components/motion") — never register plugins elsewhere.
 */
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

/** House easing and durations (DESIGN.md §1.10): 0.6–1.0s, expo.out. Nothing bounces. */
export const EASE = "expo.out";
export const DUR = { fast: 0.6, base: 0.9, slow: 1.0 } as const;

let registered = false;
if (typeof window !== "undefined" && !registered) {
  registered = true;
  gsap.registerPlugin(SplitText, useGSAP);
  gsap.defaults({ ease: EASE, duration: DUR.base });
}

export { gsap, SplitText, useGSAP };
