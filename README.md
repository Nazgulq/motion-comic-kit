# Motion Comic Kit

Turn a shot list and a handful of still images into a vertical short-form
episode — with a camera that moves, a sound bed that builds itself, and
captions that know the difference between speech and sound.

Built for people making serialised fiction for Reels, Shorts and TikTok
without animating anything frame by frame.

*Türkçe anlatım için [README.tr.md](README.tr.md)*

---

## The idea

AI image tools give you beautiful stills that do not move. Video models move,
but lose your character's face between shots.

This kit takes the third road, the one animatics and motion comics have used
for decades: keep the stills, and move the **camera**. A slow push into a
face, a pan across a treeline, fog drifting at two different speeds — that is
enough to carry thirty seconds of story, and your character looks the same in
every shot because it is the same picture.

Everything is code, so an episode is a text file you can diff, re-time and
re-render.

## What is in here

| | |
|---|---|
| **Camera** | push, pull, pan, dive, with two handheld shake profiles |
| **Atmosphere** | two-layer parallax fog, film grain, 8 mm gate weave and light leaks |
| **Overlays** | animate one object inside a still — a compass needle, in the example |
| **Sound** | a whole sound bed synthesised from a timeline. No samples to download |
| **Ducking** | the bed drops under narration automatically, read from the caption timings |
| **Captions** | speech, sound and closing line, each styled differently |
| **Contact sheets** | find the grid lines in an image-tool sheet and cut it into frames |
| **Narration** | trim, level and fade voice clips without a second ffmpeg install |

## Quick start

```bash
git clone https://github.com/Nazgulq/motion-comic-kit.git
cd motion-comic-kit
npm install
npm run sound     # synthesise the sound bed
npm run render    # render the example episode
```

The result lands in `out/episode01.mp4` — 1080×1920, 24 seconds.

**You need no images to start.** Every shot renders a numbered placeholder
card with its description, so you can cut and time a whole episode before any
art exists. Drop a file named `02.png` into `media/episode01/` and shot 02
starts using it. Nothing else to configure.

```bash
npm run studio    # preview and scrub in the browser
npm run draft     # render without film grain - several times faster
```

## Writing an episode

`src/episode.js` is the only file you normally touch. A shot looks like this:

```js
{
  id: '04', start: s(8), length: s(3.5), image: '04.png',
  move: 'push',
  effect: {
    handheld: 'breath',
    compass: { x: 0.515, y: 0.437, length: 0.255, tilt: 34 },
  },
  note: 'A still photo of a dial, with a needle animated on top of it.',
}
```

and a caption like this:

```js
{ start: s(14.8), end: s(17.2), kind: 'sound', text: 'The forest went quiet.' }
```

Captions run on their own timeline rather than on shot boundaries, so a line
can carry across a cut — which is usually what you want.

### Three kinds of caption

`voice` is spoken narration. `close` is the final line under the title card.

`sound` is the one worth explaining. Half of short-form video is watched with
the sound off. If a beat in your story lives in the audio — a noise stopping,
a door, a voice from off-screen — a muted viewer simply misses it. So sounds
get their own caption style, visibly different from speech. It costs nothing
and it keeps the story intact for most of your audience.

### Narration

Name your voice clips `voice-1.wav`, `voice-2.wav` … in the order the `voice`
captions appear, drop them in `media/audio/`, then:

```bash
npm run narration
```

This trims the silence, brings every clip to the same level and fades the
edges. It prints each clip's real length — **compare those against your
caption windows.** A clip that outlives its caption is the quickest way to
make an episode feel broken.

They then wire themselves up: the *n*th `voice` caption plays `voice-n.wav` at
exactly its start frame. No timing entered twice.

> The audio work is hand-written rather than handed to ffmpeg, because the
> ffmpeg bundled inside Remotion is built without filters — no `silenceremove`,
> no `loudnorm`. Doing it in Node means one `npm install` and nothing else.

## Sound without samples

`npm run sound` synthesises the whole bed from the `SOUND` block in
`src/episode.js`. No library, no downloads, no licensing.

The example is built on an 18.7 Hz carrier — below the range of human hearing,
so what reaches a phone speaker is its harmonics and a pressure you feel more
than hear. On top of that: wind and leaves from filtered noise, metallic hits
on the memory flashes, a watch ticking, a low thud under the title.

The piece worth stealing is the ducking. Instead of compressing the bed
against the narration afterwards, the generator reads the same caption
timings the renderer uses and writes the bed **already quiet** in those
windows. One source of truth, no mixing pass, and it stays correct when you
re-time a line.

## Working from contact sheets

Image tools often return a grid of variations in one file.

```bash
node scripts/find-grid.js sheet.png      # finds the separator lines
node scripts/split-sheet.js sheet.png    # cuts it apart
```

`find-grid.js` reads the dark bands between panels and prints a ready-made
rectangle list. It handles rows with different column counts, which contact
sheets often have.

**One caution.** A panel inside a 1024-wide sheet is about 340 px across.
Scaling it to 1080 will not invent detail that was never there. Use a sheet to
choose, then re-generate the ones you kept at full size.

### Measuring a position

```bash
node scripts/find-grid.js photo.png --ruler
```

Writes `photo.ruler.png` with a percentage grid over it. Read off the position
you need as fractions — that is how the compass pivot above was found.

## Animating one thing inside a still

A still of a compass is a still. A compass whose needle spins, stops dead and
then drifts slowly backwards is a story beat.

```js
compass: { x: 0.515, y: 0.437, length: 0.255, tilt: 34 }
```

Two details make it believable:

**The tilt.** A dial in a photograph is almost never seen face-on; it reads as
an ellipse. The needle is rotated inside a plane tilted by the same angle, so
it tracks the dial instead of tracing a circle across it. Measure the dial's
width and height in pixels and the angle falls out of the ratio.

**The motion blur.** Blur is derived from how far the needle moved since the
previous frame. Without it, a fast needle looks like it is teleporting. With
it, the stop at the end lands.

If the photo already has a needle, soften it first:

```bash
node scripts/clean-dial.js media/episode01/04.png
```

The same approach works for anything with a pivot: a clock hand, a dial, a
gauge, a swinging light.

## Project layout

```
src/episode.js        the episode: shots, captions, sound timeline
src/Renderer.jsx      the renderer
src/effects.jsx       camera shake, fog, grain, 8 mm, the needle
scripts/              media and audio tooling
media/episode01/      your images (02.png, 03.png, ...)
media/audio/          drone.wav and voice-N.wav
out/                  rendered video
```

## Notes

Shot ids in `episode.js` match image filenames, so `id: '04'` looks for
`04.png`. Non-sequential ids are fine — gaps are normal once you cut shots.

`src/available-media.js` is generated before every render and is not in git.

Film grain is the most expensive effect by a wide margin. `npm run draft`
turns it off; use it for everything except the final pass.

The example episode is a feature tour, not a story. Replace it.

## Built with

[Remotion](https://remotion.dev) for rendering, [sharp](https://sharp.pixelplumbing.com)
for images. Node 20 or newer.

## Licence

MIT. See [LICENSE](LICENSE).
