import type React from "react";
import paper from "./01-paper";
import bigbang from "./02-bigbang";
import plotter from "./03-plotter";
import inked from "./04-inked";
import press from "./05-press";

export type Design = {
  slug: string;
  number: string;
  name: string;
  /** One line for the gallery. */
  pitch: string;
  /** Intro video used as the preview. */
  preview: string;
  title: string;
  description: string;
  dark: boolean;
  /** Google Fonts css2 query, without &display. */
  fonts?: string;
  bodyClass?: string;
  /** Client script entry, bundled next to the page. */
  script?: string;
  Page: React.FC;
};

export const designs: Design[] = [paper, bigbang, plotter, inked, press];
