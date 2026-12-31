# Worked Example — Nature / Landscape Timelapse

> Original worked example by jnMetaCode (MIT). Applies the 5-stage
> structure to a **landscape timelapse** — where the subject is *light and
> time*, not a character. Reinforces the "lock one grade, mark time by
> light" discipline (shared with the emotional templates) and the rare
> case where the breath-float is deliberately minimal (a timelapse rides a
> locked tripod / motion-control rig, not a handheld).
>
> Concept: a mountain valley from pre-dawn to night, clouds streaming,
> shadows sweeping. Swap the location, keep the time-compression rules.
>
> *Further reading (inspiration, not copied — all rewritten in our
> structure): nature/landscape scenes in
> [hr98w/awesome-sora-prompts](https://github.com/hr98w/awesome-sora-prompts)
> (CC0) and the camera/grade notes in
> [khanof89/awesome-video-prompts](https://github.com/khanof89/awesome-video-prompts)
> (MIT).*
>
> **[中文版 →](./nature-timelapse.zh.md)**

---

## Variables you need to define first

| Variable | This example | Swap for… |
|---|---|---|
| `{{place}}` | a high alpine valley | a coastal cliff / a desert mesa / a city skyline |
| `{{time_arc}}` | pre-dawn → midday → dusk → night | blue hour → sunrise / storm rolling in |
| `{{motion}}` | clouds streaming, shadows sweeping | tide rising / fog pouring over a ridge |
| `{{grade}}` | cool dawn blue warming to gold | desaturated steel / warm amber |
| `{{foreground}}` | a lone wind-bent pine | a still lake / a winding road |

---

## The complete prompt (copy-paste ready)

### 1 · Core theme
`landscape timelapse | natural light cycle | one locked grade across time | grand stillness | photoreal, no HDR oversharpening, no oversaturated postcard look`

### 2 · Character & scene

**Location and time:** {{place}}. Compress this progression into 12 seconds: {{time_arc}}. Keep {{foreground}} in the lower frame, its outline and position unchanged. The main movement is {{motion}}.

**Imperfections:** a thin haze softens distant edges. A few dust specks sit at the edge of the lens. Let changes at different depths travel at different speeds.

### 3 · Atmosphere & quality
ARRI ALEXA with a Panavision C-series 35mm lens. Hold one grade ({{grade}}) throughout. Use the direction and intensity of the available light and the shifting shadows to show time passing. Gentle grain, soft highlight roll-off, smooth exposure changes.

### 4 · Camera rules
Lock framing, focus and focal length on a tripod. Let light move within the fixed wide shot.
- *Sound:* Location ambience only, at natural speed, tapering off at the end.

### 5 · Storyboard (4 beats, ~12s)

```
0–3s · Opening
Begin in the first lighting state of the specified progression. Hold {{foreground}} in clear silhouette as distant details begin to change.

3–6s · Acceleration
The motion picks up: {{motion}}. Light and shadow move past the foreground edge while stationary objects hold their shape.

6–9s · Turning point
The light changes most visibly here. A brightness shift passes from the foreground into the distance. Hold {{grade}}.

9–12s · Closing
Reach the last specified lighting state. Let movement slow. Hold the opening composition for the last second.
```

### Negative prompt (Seedance / Kling — paste into the dedicated field)
```
blurry, low resolution, watermark, text overlay, subtitles, logo, oversaturated colors, HDR halos, crunchy oversharpening, postcard look, fake painted sky, plastic CG terrain, video-game look, 3D render, grade shifting between shots, flickering exposure (timelapse flicker), warping geometry, melting clouds, jarring hard cuts, shaky handheld camera
```

---

## Why it's built this way

- **Lock one grade, mark time by light (shared core discipline).** Same
  rule that holds emotional multi-shot edits together: don't switch
  filters to show time passing — let the sun angle, shadow length and sky
  colour do it. The grade is the constant the eye trusts.
- **Tripod, not handheld (deliberate breath-float exception).** A
  timelapse is shot locked-off on a rig. The breath-float that anchors
  most templates here is dialled almost to zero — match the camera anchor
  to how the genre is *actually* shot.
- **Imperfections keep it real (Rule 5).** Dust at the edge of the lens and haze in the distance. The postcard-perfect version reads as a stock render; the
  small flaws read as a real lens pointed at a real place.
- **Restrained close (Rule 6).** Hold the last light for a second so the viewer can compare it with the opening.

**Usage:** start with the third beat, where the light shifts most — if the light
transition stays on one grade and doesn't flicker, the full arc will hold.
Watch for "timelapse flicker" (exposure jumping frame to frame) — negate it
explicitly. Keep the camera locked.

**Model:** Veo 3 and Sora 2 give the best photoreal skies and light
transitions; Kling and Seedance handle the motion well but watch for
flicker on long light changes. This genre wants real dynamic range — avoid
the HDR/oversaturation default.
