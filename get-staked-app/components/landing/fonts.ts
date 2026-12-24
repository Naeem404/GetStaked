import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google"

const sofia = Sofia_Sans({ subsets: ["latin"], variable: "--font-sofia" })
const sofiaCondensed = Sofia_Sans_Extra_Condensed({
  subsets: ["latin"],
  weight: "800",
  variable: "--font-sofia-condensed",
})

export const landingFonts = `${sofia.variable} ${sofiaCondensed.variable}`
