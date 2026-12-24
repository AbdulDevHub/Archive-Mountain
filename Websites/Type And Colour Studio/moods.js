/**
 * Twelve moods on a map. x runs from calm to loud, y from classic to modern.
 * Colours are OKLCH: [lightness, colourfulness, hue].
 * Each font pair is [headline font, headline weight, text font].
 */
export const MOODS = [
  { name: "Calm", x: 0.12, y: 0.6, page: [0.955, 0.018, 200], ink: [0.3, 0.04, 220], main: [0.48, 0.075, 205], second: [0.8, 0.07, 160], fonts: [["Quicksand", 700, "Nunito Sans"], ["Lora", 500, "Karla"], ["Mulish", 700, "Mulish"]] },
  { name: "Cosy", x: 0.24, y: 0.3, page: [0.89, 0.052, 62], ink: [0.28, 0.06, 40], main: [0.5, 0.13, 38], second: [0.75, 0.12, 85], fonts: [["Young Serif", 400, "Nunito"], ["Fraunces", 600, "Work Sans"], ["Zilla Slab", 600, "Cabin"]] },
  { name: "Elegant", x: 0.42, y: 0.08, page: [0.968, 0.008, 320], ink: [0.22, 0.03, 320], main: [0.38, 0.09, 350], second: [0.78, 0.06, 80], fonts: [["Playfair Display", 500, "Jost"], ["Cormorant Garamond", 600, "Montserrat"], ["Bodoni Moda", 500, "Hanken Grotesk"]] },
  { name: "Bookish", x: 0.14, y: 0.1, page: [0.925, 0.022, 125], ink: [0.27, 0.04, 155], main: [0.4, 0.08, 158], second: [0.62, 0.12, 35], fonts: [["Libre Caslon Text", 400, "Libre Franklin"], ["EB Garamond", 600, "Alegreya Sans"], ["Spectral", 600, "Public Sans"]] },
  { name: "Precise", x: 0.24, y: 0.85, page: [0.982, 0.004, 250], ink: [0.2, 0.02, 260], main: [0.51, 0.21, 262], second: [0.77, 0.14, 170], fonts: [["Sora", 600, "Inter"], ["IBM Plex Sans", 600, "IBM Plex Sans"], ["Manrope", 700, "Manrope"]] },
  { name: "Fresh", x: 0.4, y: 0.7, page: [0.955, 0.055, 135], ink: [0.28, 0.07, 155], main: [0.49, 0.14, 150], second: [0.86, 0.17, 108], fonts: [["Urbanist", 800, "Urbanist"], ["Bricolage Grotesque", 700, "Figtree"], ["Gabarito", 700, "Rubik"]] },
  { name: "Earthy", x: 0.48, y: 0.44, page: [0.86, 0.045, 100], ink: [0.27, 0.04, 75], main: [0.42, 0.09, 128], second: [0.6, 0.13, 48], fonts: [["Bitter", 700, "Source Sans 3"], ["Arvo", 700, "Cabin"], ["Vollkorn", 700, "Commissioner"]] },
  { name: "Playful", x: 0.74, y: 0.6, page: [0.9, 0.07, 345], ink: [0.3, 0.13, 300], main: [0.52, 0.24, 350], second: [0.87, 0.16, 92], fonts: [["Fredoka", 600, "Nunito"], ["Baloo 2", 700, "Quicksand"], ["Chewy", 400, "Nunito Sans"]] },
  { name: "Retro", x: 0.66, y: 0.24, page: [0.88, 0.085, 82], ink: [0.3, 0.07, 30], main: [0.55, 0.18, 36], second: [0.62, 0.09, 195], fonts: [["Shrikhand", 400, "Poppins"], ["Righteous", 400, "Josefin Sans"], ["Chango", 400, "Space Grotesk"]] },
  { name: "Loud", x: 0.9, y: 0.78, page: [0.89, 0.185, 98], ink: [0.17, 0.02, 280], main: [0.52, 0.23, 28], second: [0.55, 0.2, 262], fonts: [["Archivo Black", 400, "Archivo"], ["Anton", 400, "Barlow"], ["Dela Gothic One", 400, "DM Sans"]] },
  { name: "Festive", x: 0.87, y: 0.12, page: [0.36, 0.135, 20], ink: [0.96, 0.03, 85], main: [0.83, 0.15, 85], second: [0.68, 0.13, 160], fonts: [["Abril Fatface", 400, "Lato"], ["Limelight", 400, "Raleway"], ["Berkshire Swash", 400, "Open Sans"]] },
  { name: "Night", x: 0.6, y: 0.85, page: [0.2, 0.05, 280], ink: [0.95, 0.02, 290], main: [0.76, 0.15, 300], second: [0.82, 0.13, 200], fonts: [["Space Grotesk", 700, "Space Grotesk"], ["Unbounded", 600, "Onest"], ["Syne", 800, "Instrument Sans"]] },
]

/** Google Fonts address for a list of [family, weights] */
export const fontUrl = (list) => {
  const wanted = new Map()
  for (const [family, weights] of list) wanted.set(family, new Set([...(wanted.get(family) ?? []), ...weights]))
  return `https://fonts.googleapis.com/css2?${[...wanted].map(([family, weights]) => `family=${family.replaceAll(" ", "+")}:wght@${[...weights].sort((a, b) => a - b).join(";")}`).join("&")}&display=swap`
}

export const pairUrl = ([head, weight, text]) => fontUrl([[head, [weight]], [text, [400, 700]]])

/** The mood nearest to a point on the map */
export const nearest = (x, y) => MOODS.reduce((best, mood) => (Math.hypot(mood.x - x, mood.y - y) < Math.hypot(best.x - x, best.y - y) ? mood : best))
