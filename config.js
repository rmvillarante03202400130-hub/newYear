/* ============================================================
   config.js — everything you customize lives in this file
   ------------------------------------------------------------
   • herName / yourName   → your two names
   • year                 → the new year shown at midnight
   • introTitle/introText → the words on the start screen
   • bgm                  → the ONE background song (loops the whole time)
   • gifts                → 12 gifts, JANUARY (smallest) to DECEMBER (biggest).
                            Each has a month, a subtitle, a message and a photo.
   • finale               → the closing message at midnight

   Use {her}, {you} and {year} inside any text.
   Photos go in assets/photos/ and the song goes in assets/music/.
   ============================================================ */

const MUSIC  = 'assets/music/';
const PHOTOS = 'assets/photos/';

const CONFIG = {
  herName: "Babi",
  yourName: "Bebu",
  year: 2027,

  introTitle: "Twelve Months, Twelve Little Stories",
  introText: "Every month brought me a little closer to you, until you became someone I never wanted to lose.",

  // Photos are shown in a retro pixel-art style. Set to false to show them normally.
  pixelPhotos: false,

  // The one background song. It starts automatically after she taps START and loops.
  // (If the file can't be found, a built-in chiptune "Auld Lang Syne" plays instead.)
  bgm: MUSIC + 'Stuck_with_U.mp3',

  // JANUARY = smallest gift ... DECEMBER = biggest gift.
  gifts: [
    { month: "January", subtitle: "A Cadette and an Officer", img: PHOTOS + 'january.jpeg',
      text: "We started as two people with different roles,\nYou followed the lessons, I guided your steps.\nLittle did I know, in those ordinary days,\nI'd someday wish to walk beside you in different ways." },
    { month: "February", subtitle: "Just Another Lesson", img: PHOTOS + 'february.jpeg',
      text: "I taught you what I knew, you listened and learned,\nWe shared simple moments, nothing much to discern.\nBack then, you were someone I was meant to guide,\nNever knowing you'd someday become my favorite side." },
    { month: "March", subtitle: "Before Everything Changed", img: PHOTOS + 'march.jpeg',
      text: "We were still an officer and a cadette,\nWith no promises, no feelings to confess yet.\nBut looking back, there's something sweet to see,\nHow an ordinary beginning led you to me." },
    { month: "April", subtitle: "When We Started Talking", img: PHOTOS + 'april.jpeg',
      text: "Then April came, and our conversations grew,\nFrom simple little talks to wanting more of you.\nSomewhere between the laughter and the things we'd share,\nI found myself looking forward to you being there." },
    { month: "May", subtitle: "The Beginning of Us", img: PHOTOS + 'may.jpeg',
      text: "May gave me something I never want to forget,\nThe day you said yes, a moment I still treasure yet.\nYou became my girlfriend, my answered prayer,\nAnd I became grateful to have you here." },
    { month: "June", subtitle: "Learning to Love", img: PHOTOS + 'june.jpeg',
      text: "We started discovering what love could mean,\nThrough little misunderstandings and moments serene.\nI learned that love is more than words we say,\nIt's choosing each other in our own little way." },
    { month: "July", subtitle: "Growing Together", img: PHOTOS + 'july.jpeg',
      text: "We weren't perfect, and we never had to be,\nWe learned to understand what the other couldn't see.\nWith every challenge and every smile,\nI found more reasons to stay for a while." },
    { month: "August", subtitle: "My Favorite Person", img: PHOTOS + 'august.jpeg',
      text: "You became my comfort on ordinary days,\nMy favorite thought in so many ways.\nAnd even when words were difficult to find,\nI hoped you'd always feel the love I held inside." },
    { month: "September", subtitle: "Through Every Season", img: PHOTOS + 'September.jpeg',
      text: "Some days were sunny, some brought rain,\nBut even through the difficult moments and pain,\nI wanted to learn, to listen, and understand,\nAnd keep choosing you while holding your hand." },
    { month: "October", subtitle: "My Butterfly", img: PHOTOS + 'October.jpeg',
      text: "I never want to keep your wings from the sky,\nFor loving you means letting you fly.\nAnd if you need somewhere to rest along the way,\nMy little garden will welcome you every day." },
    { month: "November", subtitle: "Still Choosing You", img: PHOTOS + 'november.jpeg',
      text: "By now, I've learned that love is not always easy,\nSome days are heavy, some moments uneasy.\nBut I don't just love the happiness you bring,\nI love the person you are through everything." },
    { month: "December", subtitle: "My Greatest Gift", img: PHOTOS + 'December.jpeg',
      text: "Another year is ending, but my wish remains true:\nMore mornings, more laughter, more memories with you.\nFrom strangers in uniform to lovers today,\nI'm thankful that life brought you my way." },
  ],

  // Shown at midnight, after the December gift.
  finale: {
    title: "HAPPY NEW YEAR, babiii!",
    text: "And if someone asks me which month I loved the most, I wouldn't know what to say. December 2025 gave me a chance to meet you, April 2026 gave me a reason to know you, May gave me the privilege to love you, and every month after gave me another reason to keep choosing you.\n\nI don't know everything our next months will bring, but I hope I get to write every chapter with you.",
  },
};