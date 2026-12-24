import { FriendsDrawing, MidnightHouseDrawing, PhonePhotoDrawing, SunriseShoeDrawing } from "./drawings/day-pictures"

/** The four moments of a day, shared by the scroll scene and its still version. */
export const DAY_STEPS = [
  {
    time: "7:00am",
    title: "Do the thing.",
    text: "Run, read, lift or draw. Your pick.",
    sky: "#FFDCC2",
    Picture: SunriseShoeDrawing,
  },
  {
    time: "7:40am",
    title: "Take the photo.",
    text: "AI checks it, and today’s square turns green.",
    sky: "#C6E4F7",
    Picture: PhonePhotoDrawing,
  },
  {
    time: "6:00pm",
    title: "Friends check in.",
    text: "They see your square. You see theirs.",
    sky: "#F2877F",
    Picture: FriendsDrawing,
  },
  {
    time: "Midnight",
    title: "Streak kept.",
    text: "Day 12 is done. Tomorrow starts blank.",
    sky: "#1B2140",
    Picture: MidnightHouseDrawing,
  },
]
