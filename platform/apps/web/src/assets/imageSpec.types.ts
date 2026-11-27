/**
 * ============================================================================
 *  IMAGE SPECIFICATION TYPES
 * ============================================================================
 *  Every image the UI needs (avatars, banners, illustrations, product photos…)
 *  is declared ONCE as an `ImageSpec` inside its module's `images.ts`.
 *  The <ImageSlot id="..."/> component reads the spec to render either:
 *    • your uploaded file  (when `src` is set / the file exists), or
 *    • a branded placeholder showing purpose + exact size (when missing).
 *
 *  `npm run docs:images` turns all specs into docs/IMAGE_SPECIFICATIONS.md, a
 *  checklist you can hand to a designer or an image generator.
 * ----------------------------------------------------------------------------
 */

export type ImageKind =
  | 'avatar' //        round user photo / 3D character
  | 'banner' //        wide hero / cover / promo strip
  | 'illustration' //  3D or flat scene (welcome cards, empty states, auth art)
  | 'product' //       product photo (e-commerce, tables)
  | 'thumbnail' //     small media tile (gallery, blog cards)
  | 'logo' //          brand or partner logo
  | 'flag' //          language flag
  | 'icon-image' //    raster/SVG icon that is not a Tabler icon
  | 'background'; //   decorative background shape or pattern

export interface ImageSpec {
  /** Stable id, namespaced by module: `dashboards.welcome.character`. */
  id: string;
  kind: ImageKind;
  /** Human description of WHAT the image shows. */
  description: string;
  /** WHY it exists / where it appears on screen. */
  purpose: string;
  /** Page(s) or component(s) that render this slot. */
  usedIn: string[];
  /** Reference screenshot numbers (e.g. ['002', '003']). */
  screenshots: string[];
  /** Rendered size on screen in CSS px at the 1920px reference width. */
  displaySize: { width: number | 'fluid'; height: number | 'fluid' };
  /** Recommended export size (≥2× display for retina). */
  recommendedSize: { width: number; height: number };
  /** e.g. '1:1', '16:9', '3:1'. */
  aspectRatio: string;
  /** Preferred formats in order. */
  formats: ('webp' | 'png' | 'svg' | 'jpg' | 'avif')[];
  /** Needs a transparent background? (characters, cut-outs, logos). */
  transparent: boolean;
  /** Shape / crop / safe-zone guidance. */
  notes?: string;
  /** Where to put your file. Leave `src` empty until you upload it. */
  suggestedPath: string;
  /** Final public URL (e.g. '/images/dashboards/welcome.png'). */
  src?: string;
  /** Alt text for accessibility. */
  alt: string;
}
