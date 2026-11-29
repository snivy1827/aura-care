# AURA Care — competition demo

**[Watch on YouTube](https://youtu.be/7vqS6H3uCAo)** · [Try the public app](https://aura-care-judges.pages.dev/) · [Judge's quick start](JUDGES-QUICKSTART.md)

[![AURA Care — Signals to Support](media/demo-thumbnail.png)](https://youtu.be/7vqS6H3uCAo)

Published unlisted on 2026-11-29. The master is **1920×1080, 4:59.04**, H.264/AAC, with English narration and on-screen English captions. YouTube may round the displayed runtime to 5:00. Signed-out Chrome playback was verified with audio playing. Studio readback confirmed **Unlisted** and reported no copyright issue at that check.

## Chapters

| Time | Demonstration |
| --- | --- |
| 00:00 | Care for the people who care |
| 00:27 | Independent demo accounts |
| 00:59 | More than a questionnaire |
| 01:45 | Patterns with context |
| 02:22 | Find this hospital's support |
| 02:58 | A hospital-owned doorway |
| 03:35 | Keep, clear and restore |
| 04:12 | Evidence and next steps |

## What the footage shows

Actual operation of the public synthetic-only app: account setup/sign-in, four synthetic measurement summary types, personal insufficient-data state, separate synthetic scatterplots and paired data, a sleep-support query and simulated booking, configurable hospital directories, independent aggregates with small-group suppression, check-in saving, deletion preview/undo and encrypted backup download/restoration. The restore footage reads a genuinely downloaded encrypted JSON file, previews merge/replace, applies replacement and reloads server data. It does not show real staff measurements, real appointments, a live hospital connector or a clinical study.

The complete source/local-data environment includes actual experimental measurement tools; camera capture and real-device upload are disabled in the public account environment shown. Sign-out/re-login and account isolation are supported by the separately documented API/browser checks. The video's final restoration step is a **server-data reload**, not a filmed re-login.

## Captions and production

- [English SRT](media/demo.en.srt) — also uploaded as the English subtitle track in YouTube Studio; on-screen captions are baked into the picture.
- [Narration script](media/demo-narration.en.txt).
- [Thumbnail artwork](media/demo-thumbnail.png). YouTube required channel phone verification for a custom thumbnail, so the watch page currently uses a video-generated thumbnail; the supplied artwork is used in this repository.
- All app footage came from OBS Studio's isolated browser source. Desktop content, microphone audio and camera video were not recorded. Credential-display moments and idle periods were omitted. Cuts and brief freeze frames fit the footage to narration.
- Stock AI narration: Libby in Descript, with no voice cloning. Descript/Agent Underlord assisted narration and editing. Final picture/caption assembly used FFmpeg and actual app recordings. Audio loudness was normalized for the uploaded master. No music, stock hospital footage or invented app screens were used.
- Local checks verified duration, 1080p picture and audio streams, and sampled account, chart, booking, restoration and closing frames. These checks establish video/software behavior, not clinical accuracy or staff impact.

The video and repository are prepared for submission. This page does **not** assert that the Devpost entry has been formally submitted. [Devpost field-by-field copy](DEVPOST-FIELDS.md).
