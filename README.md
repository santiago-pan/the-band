# The Band

A paper jazz quartet that plays in your browser. There are no recordings: the piano, bass, drums, sax and even the applause are generated with code.

**[Listen at theband.pancarneiro.com](https://theband.pancarneiro.com)**

[![The band playing Kite Weather: grand piano, upright bass, drums and tenor sax, with a poster for each song above them](docs/band.gif)](https://theband.pancarneiro.com/kite-weather)

On the site, the musicians really play what you hear. The notes that make the sound also move them, so when a key goes down, a cymbal swings or a finger lands on the sax, that is the note you hear.

## The songs

All original, written for this quartet. Click a picture to hear the song.

| | Song | Style |
| :---: | --- | --- |
| [<img src="share/ink-after-midnight.jpg" width="220" alt="Poster for Ink After Midnight">](https://theband.pancarneiro.com/ink-after-midnight) | **Ink After Midnight** | Blues in F |
| [<img src="share/scissors-and-glue.jpg" width="220" alt="Poster for Scissors and Glue">](https://theband.pancarneiro.com/scissors-and-glue) | **Scissors and Glue** | Minor swing in A minor |
| [<img src="share/unsent-letter.jpg" width="220" alt="Poster for Unsent Letter">](https://theband.pancarneiro.com/unsent-letter) | **Unsent Letter** | Ballad in E flat |
| [<img src="share/paper-boats.jpg" width="220" alt="Poster for Paper Boats">](https://theband.pancarneiro.com/paper-boats) | **Paper Boats** | Bossa nova in D |
| [<img src="share/kite-weather.jpg" width="220" alt="Poster for Kite Weather">](https://theband.pancarneiro.com/kite-weather) | **Kite Weather** | Jazz waltz in G |
| [<img src="share/rock-paper-scissors.jpg" width="220" alt="Poster for Rock Paper Scissors">](https://theband.pancarneiro.com/rock-paper-scissors) | **Rock Paper Scissors** | Rock in E minor |
| [<img src="share/torn-in-two.jpg" width="220" alt="Poster for Torn in Two">](https://theband.pancarneiro.com/torn-in-two) | **Torn in Two** | Soul in C minor |

## Things to try

- Click a poster to change the song. Each song has its own address, so you can share it.
- Jump to a solo with the section buttons. **Intro** skips the welcome and goes straight to the music.
- Click a musician's name to mute them and hear what the others are doing.
- Send the audience home with **Crowd**.
- Keep a song with **Save audio**, which downloads it as a WAV file.
- Press Space to play or pause.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer. There is nothing to install and nothing to build.

```bash
git clone https://github.com/santiago-pan/the-band.git
cd the-band
npm start
```

Then open http://localhost:4180.

Run the tests with `npm test`. They check the music as well as the code: that every bar adds up, that each part stays within its instrument's range, that the sax player gets to breathe, and that the piano keeps out of the way of the tune.

## How it works

A song is a small file of chords, playing styles and a melody. The band arranges it into one timeline of notes, and that timeline drives both the sound and the drawing.

```mermaid
flowchart TB
  song["Song<br>chords, styles, melody"] --> arrange["Arrange<br>who plays what"]
  arrange --> perform["Perform<br>timing, accents, breath"]
  perform --> timeline(["Timeline"])
  timeline --> sound["Sound<br>Web Audio"]
  timeline --> stage["Stage<br>SVG"]
```

- **The instruments.** Piano, bass and drums are small physical models: a note goes in, a sound wave comes out. The sax is made one whole breath at a time, so each note grows out of the last.
- **The players.** They choose their own bass lines, fills and piano chords within a style. Their choices depend only on the bar they are in, so a song always sounds the same, and changing one bar leaves the others alone.
- **The feel.** Nobody plays exactly on the beat. The bass pushes a little, the sax lies back, and no two cymbal strokes in a row are quite the same.
- **The room.** The band plays in a small simulated jazz club, with echoes off the walls and people at the tables who welcome the band, clap after the solos and clap again at the end.

It is all plain JavaScript modules, Web Audio and SVG, with no dependencies.

<details>
<summary><b>What each file does</b></summary>

| File | What it does |
| --- | --- |
| `songs/` | The songs, as plain data |
| `src/song.js` | Turns a song into a timeline of notes, in beats |
| `src/opening.js` | What happens before the first bar: the welcome, the band settling and the count |
| `src/chords.js` | Chord names to notes, and the pianist's voicings |
| `src/styles.js` | How each musician can play a bar: swing, brushes, walk, comp and so on |
| `src/perform.js` | Makes the score sound played by people: timing, accents, phrasing and breathing |
| `src/sounds.js` | The piano, bass and drums |
| `src/sax.js` | The tenor sax |
| `src/crowd.js` | The audience: applause, low talk and the odd glass |
| `src/room.js` | The microphones, the club and the final mix |
| `src/soundworker.js` | Renders the sounds on background threads |
| `src/engine.js` | Schedules the notes with Web Audio |
| `src/stage.js`, `src/motion.js` | Turn note times into movement |
| `src/main.js`, `index.html`, `style.css` | The page and its controls |
| `src/shelf.js`, `src/posters.js` | The list of songs, and a cut-paper poster for each |
| `src/core.js` | Shared building blocks: pitch, oscillators, filter, WAV |
| `pages.js`, `share.js` | A page and a link picture for each song |
| `server.js` | The local server |

</details>

## Write a song

1. Write it in `songs/`. [`ink-after-midnight.js`](songs/ink-after-midnight.js) explains the format.
2. Add it to `src/shelf.js`. The name you give it there becomes its public address, so don't change it later.
3. Give it a poster in `src/posters.js`, in the same order.
4. Run `node share.js` to draw its link picture (this needs macOS and Chrome).

One section of a song looks like this:

```js
head: {
  name: 'Head',
  chords: 'Dm7 | G7 | Cmaj7 | Am7 D7',        // one or two chords per bar
  crash: true, fill: true,                    // cymbal at the start, drum fill at the end
  parts: { drums: 'swing', bass: 'walk', sax: 'rest', keys: 'comp' },
  melody: { by: 'sax', notes: 'A4/.5 F4/1 D4/.5 E4/2 | ...' },   // note/beats, - is a rest, ~ holds the last note
}
```

- Add `applause: true` to a solo and the audience claps as it ends.
- `count: { by: 'sticks', beats: 'x - x - x x x x' }` counts the band in, with the drummer's sticks or the pianist's `'snap'`. Without it, the first player simply begins.
- Songs count in four; `beats: 3` makes a waltz.
- A part can change bar by bar, as in `'brushes brushes swing'`. The last style repeats.

A bar with too few beats or an unknown chord stops with a message saying what is wrong.

## Publish it

The site is a set of static files. `./deploy.sh` runs the tests, uploads the files to an S3 bucket and clears the CloudFront cache. It needs the AWS CLI signed in, and a local `.deploy.env` file, which is not in this repository:

```bash
BUCKET=your-private-bucket
REGION=your-region
DIST_ID=your-distribution-id
```

The site's own address is set in `index.html` and `pages.js`.
