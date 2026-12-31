# 🎆 Pixel New Year Gift

A tiny pixel-art New Year's Eve game: a girl in a party hat opens **12 gifts, January to December**,
from the smallest to the biggest. Each gift is a memory of that month. The wall clock moves from
11:00 toward **midnight** as she opens them, and when the last (biggest) gift is opened it strikes 12
with fireworks and a Happy New Year message. One song plays in the background the whole time.

## Project structure

```
├── assets
│   ├── music        ← the ONE background song (see assets/music/README.txt)
│   └── photos       ← photo1.jpg … photo12.jpg (see assets/photos/README.txt)
├── config.js        ← names, year, song, messages  (the file you edit)
├── game.js          ← the game itself
├── index.html       ← the page
├── README.md
└── styles.css       ← pixel look & feel
```

## How to run

1. Put your song in `assets/music/` and your photos in `assets/photos/`.
2. Open `index.html` (best with **VS Code → Live Server**, or any static host like GitHub Pages / Netlify).
3. Tap **START**. The song begins automatically (browsers only allow sound after a tap).

## What to edit (config.js)

| Setting | What it does |
|---|---|
| `herName`, `yourName`, `year` | Used on screen and in messages. `{her}`, `{you}`, `{year}` also work inside any text. |
| `bgm` | The one background song. Loops forever. Missing file → built-in 8-bit "Auld Lang Syne". |
| `pixelPhotos` | `true` = pixelated photos (tap one to see the original). `false` = normal photos. |
| `introTitle`, `introText` | The words on the start screen. |
| `gifts` | 12 entries: `month`, `subtitle`, `text`, `img`. January is the smallest gift, December the biggest. Line breaks (`\n`) in `text` are kept, so poems work. |
| `finale` | The message shown at midnight. |

The 12 monthly poems and the closing message are already in `config.js`.
You can use fewer or more than 12 gifts; the clock and calendar adapt.

## How it plays

- Gifts open in order, only the glowing one. After a gift is opened she can tap it again to re-read it.
- The wall **calendar** shows the next month, and the **clock** moves toward midnight with every gift.
- Her progress is saved in the browser. **↻ AGAIN** on the last screen starts over.
- ♪ (top right) mutes the music.

## Troubleshooting

- **No sound:** tap START first, check the volume, and make sure `bgm` matches the real file name exactly.
- **A photo shows a pixel heart:** the file is missing or the name/case doesn't match.
- **See the first-time experience again:** press **↻ AGAIN** or clear the site data.

## Credits

The fallback tune is "Auld Lang Syne" (public domain) played by a tiny chiptune synthesizer.
Please only use music you have the right to use.
