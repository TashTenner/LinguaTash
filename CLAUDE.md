# LinguaTash — Claude Code notes

## Before every commit

Always run Prettier before staging and committing:

```bash
npx prettier --write <changed files>
```

Or to check without writing:

```bash
npx prettier --check .
```

The CI build (`yarn build`) enforces Prettier via ESLint and will fail if formatting is off.

---

## Starting the dev server locally

Always run this first in PowerShell, then start the dev server:

```powershell
$env:PWD = $(Get-Location).Path
yarn dev
```

**Never run `yarn build` while the dev server is running.** Both write to
`.next`. The build wins the race, the dev server is left with a corrupted
`.next`, and from then on _every_ route returns 500, including pages that were
never touched. The first symptom is
`EPERM: operation not permitted, open '.next	race'` during the build; by the
time it appears the damage is done.

To recover: kill the whole `yarn dev` / `next dev` process tree,
`Remove-Item -Recurse -Force .next`, then start the dev server again.

When debugging site-wide 500s, check a route you did not touch (`/` or
`/lajuntada`) before suspecting the code you just wrote. That single request
separates "my page is broken" from "the dev server is broken".

**If a build fails with `PageNotFoundError: Cannot find module for page:
/_document`**, it is almost never `/_document`. There is no `pages/` directory
here. That error is Next failing to render its own error page, which hides
whatever actually went wrong, and in practice it has meant stale generated
state rather than broken code. Clearing `.next` alone is not enough:

```powershell
Remove-Item -Recurse -Force .next, .contentlayer
Remove-Item -Force tsconfig.tsbuildinfo
```

Seen on 2026-10-07, when the code compiled, typechecked, linted and rendered
correctly in dev, and the build still failed until those three were cleared.

### A next/font build failure is Google Fonts, not stale state

On 2026-11-23 the build died with

```
An error occurred in `next/font`.
TypeError: Cannot read properties of null (reading '1')
```

on a commit whose only change was one string in a data file. Clearing `.next`
fixed it, and this file briefly said it was stale state. **That was wrong**,
and the correct reading matters because the two have different cures.

`next/font/google` downloads every font file **at build time**. The throw is
`loader.js:122` in Next's own compiled code:

```js
const ext = /\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1]
```

`googleFontFileUrl` is parsed out of the CSS Google returns. When that response
is not what Next expects, the match is `null` and indexing `[1]` throws. It is
Google answering oddly, not our state. Clearing `.next` only helped because the
next attempt downloaded cleanly.

So: **just build again.** It is not deterministic and there is nothing in this
repo to fix. The guard is in Next's compiled output and is not ours to patch.

This has never failed a Vercel build (checked 2026-11-23: zero deployments in
`ERROR` state, ever). It is a local annoyance, not a deployment risk.

A cold build fetches **10 font files** from Google, so it has ten chances to
meet a bad response. Keep that number small: it was 16 until two dead families
came out on 2026-11-23. `.next/static/media` holds about thirty woff2 files,
but twenty of them are KaTeX's, shipped with the package and never fetched, so
count only the hashed `<hex>-s.woff2` ones when judging this.

**The fonts in use are Noto Sans (`--font-sans`, latin and latin-ext) and
Caveat (`--font-accent`).** Noto Sans Hebrew and Inter were removed: the Hebrew
variable was set on `<html>` and no rule ever read it, and Inter was only in
`components/LayoutWrapper.tsx`, a starter-template file nothing imported. The
cyrillic subsets went with them; there is not one cyrillic character in the
content. Adding a family or a subset costs build-time fetches, so it needs a
reason beyond liking the look of it.

---

## Email addresses on linguatash.com

**There are no mailboxes.** The domain's MX records point to **ImprovMX**, which is a
forwarder: every `algo@linguatash.com` catches mail and forwards it into
`tashfonetikas@gmail.com`. Nothing is stored at ImprovMX. Sending _as_ one of these
addresses is a separate mechanism, Gmail's **Send mail as**, and the two halves are
configured in different places. MailerSend also appears in the SPF record, but that is
the site's transactional mail (Nordkreis invoices and similar) and is unrelated.

```
v=spf1 include:spf.improvmx.com include:_spf.mailersend.net ~all
```

Current addresses: `info@`, `fonetikas@`, `nordkreis@`, `alemanydu@`, `resuena@`,
`1p2l@`, `lajuntada@`.

### Adding a new address

**Step 1, receiving.** ImprovMX dashboard, select linguatash.com, add the alias
forwarding to `tashfonetikas@gmail.com`. Live in seconds, no DNS change. Send a test
mail to it from a phone and confirm it lands.

This step is the one that matters. An address that receives is a working address; if a
link on the site points at it, that link now resolves. Everything below is only about
what recipients see in the From line.

**Step 2, sending.** Gmail, Settings, Accounts and Import, Send mail as, Add another
email address. Name is what recipients see (`La Juntada`), address is the full alias,
leave "Treat as an alias" ticked. Gmail then mails a confirmation code **to that
address**, which arrives through the forward from Step 1. Paste it in.

Use Gmail's own SMTP on that screen:

| Field       | Value                                              |
| ----------- | -------------------------------------------------- |
| SMTP Server | `smtp.gmail.com`                                   |
| Port        | 587, TLS                                           |
| Username    | `tashfonetikas@gmail.com`                          |
| Password    | a Google **App Password**, not the normal password |

App Passwords are generated at <https://myaccount.google.com/apppasswords>, need
2-Step Verification enabled, and are shown once.

### Why not ImprovMX's SMTP, and the three errors it produces

ImprovMX does offer outbound SMTP, and it looks like the obvious choice because the
domain already lives there. It is the slower road, and it failed three ways while
setting up `lajuntada@` on 2026-09-26:

1. **`421`, "unable to complete the message transaction"** while Gmail reports
   "Authentication error". The server was `mx1.improvmx.com`, which is the **inbound**
   MX host and does not accept authenticated submission. The outbound relay is
   `smtp.improvmx.com`, a different host with different IPs. Gmail's error headline is
   a guess and points at the wrong thing; read the quoted server response instead.
2. **Username as the local part.** ImprovMX wants the full `alias@linguatash.com`.
3. **`535 5.7.8 Authentication credentials invalid`.** This is the real rejection, and
   it means host and username were finally right. The password is neither the ImprovMX
   login nor the Gmail password: it is a separate SMTP credential in the ImprovMX
   dashboard, **shared by every alias on the domain**, and outbound SMTP is a paid
   feature there.

That shared credential is the reason to prefer Gmail's SMTP. Regenerating the ImprovMX
SMTP password silently breaks sending for every other address already configured in
Gmail, and each one then has to be re-entered. Gmail's App Password route touches
nothing else.

Also check the alias exists in ImprovMX before debugging credentials at all. Attempting
to authenticate as an alias that has not been created fails as an auth error, which
sends you looking in the wrong place.

### After setting one up

Send a test to a non-Gmail address, Outlook or Yahoo, and confirm it is not filtered as
spam. The SPF record ends in `~all`, a softfail, so this should pass, but sending as a
domain through Gmail's servers is the configuration most likely to look odd to a strict
receiver. Better to learn that now than from the first parent who writes in.

---

## Instagram Keyword Automation (ManyChat alternative)

**Status as of 2026-09-28: PAUSED by choice, no longer blocked.**

The autónoma registration is done, so the thing that held this up since June is
gone. What remains is Meta's paperwork: Business Verification, then App Review
for `instagram_manage_messages`. Both are Meta's queue, not ours, and nothing in
this repo needs to change to start them.

This is a self-hosted ManyChat-style automation. When someone comments a keyword
(e.g. HAFEN) on a LinguaTash Instagram post, they automatically receive a DM with
a follow-gate and a freebie link.

### What is fully built and working

- Webhook endpoint: `app/api/webhooks/meta/route.ts`
  - Receives Instagram comment and DM events from Meta
  - HMAC signature verification (X-Hub-Signature-256)
  - Deduplication via MongoDB (never triggers twice per user/keyword)
  - ManyChat-style flow: no public comment reply, DM only
- MongoDB Atlas M0 (free tier, EU region): `lib/mongodb.ts`
  - `MetaInteraction` collection — logs every trigger, status (awaiting_follow / fulfilled)
  - `Follower` collection — follower cache for the follow-gate check
- Keyword config: `lib/metatrigger/keywords.ts`
  - HAFEN → freebie at `/resuena/hafen`
  - AUDIO → placeholder (update freebieUrl when Bloque 1 is live)
- Instagram API functions: `lib/metatrigger/instagram.ts`
  - `sendDmWithFollowButton` — sends follow-gate DM with "✅ Ya te sigo" button
  - `sendDmFreebie` — sends the freebie link
  - `sendDmFollowFirst` — repeats the follow prompt (loop until really following)
  - `streamFollowers` — paginates follower list (for sync endpoint)
- Follower sync endpoint: `app/api/metatrigger/sync-followers/route.ts`
  - POST, protected by `Authorization: Bearer ${CRON_SECRET}`
- Privacy policy updated: `app/politica-de-privacidad/page.tsx` Section 8

### The exact flow that is coded

1. User comments keyword (e.g. HAFEN) on any LinguaTash post
2. Webhook fires → no public reply → check Follower cache in MongoDB
   - Already following → send freebie DM immediately, mark fulfilled
   - Not in cache → send: "¡Hola! Para recibir tu regalo, sígueme primero en Instagram y luego pulsa el botón ⬇️" + button [✅ Ya te sigo]
3. User follows LinguaTash on Instagram, comes back, taps the button
4. Postback fires → check Follower cache again
   - In cache → send freebie DM, mark fulfilled
   - Not in cache → send: "¡Aún no te veo como seguidor/a! Sígueme primero en Instagram y luego pulsa el botón 🙏" + button (loop repeats)

Freebie DM for HAFEN:

> ¡Hola! Aquí tienes tu regalo de LinguaTash — Die Beziehung ist die Methode:
> https://linguatash.com/resuena/hafen
> ¡Espero que te sea útil! 🌊

### What is NOT working yet (and why)

**`instagram_manage_messages` permission is blocked.**

The DM sending fails with:

```
(#200) App does not have Advanced Access to instagram_manage_messages permission
and recipient user does not have role on app.
```

This means: until the App Review is approved, DMs can only be sent to accounts
that are added as Testers on the Meta app. Real users cannot receive DMs yet.

**The Follower cache is empty.**

`streamFollowers()` requires `instagram_manage_followers` permission which also
needs App Review. The cache has never been seeded, so everyone goes through the
follow-gate even if they already follow. This is acceptable — the gate still works,
it just always asks first.

### Key IDs and values (look these up in Vercel env / Meta dashboard)

| What                        | Where to find it                                                                       |
| --------------------------- | -------------------------------------------------------------------------------------- |
| `META_APP_ID`               | Meta App Dashboard → App Settings → Basic → App ID                                     |
| `META_APP_SECRET`           | Meta App Dashboard → App Settings → Basic → App Secret (reset after Jun 2026 exposure) |
| `META_PAGE_ACCESS_TOKEN`    | Vercel env — permanent Page token (obtained Jun 15 2026)                               |
| `META_VERIFY_TOKEN`         | Vercel env — any string, used only for webhook verification                            |
| `META_INSTAGRAM_ACCOUNT_ID` | `17841404322043409` (LinguaTash IG Business Account ID)                                |
| Facebook Page ID            | `1189096167613513`                                                                     |
| MongoDB URI                 | Vercel env — Atlas M0 cluster, EU region                                               |
| `CRON_SECRET`               | Vercel env — protects sync-followers endpoint                                          |

### Page Access Token — how to renew when it expires

The current Page token was obtained on 2026-06-15. Tokens from a long-lived User
Token are permanent, but if it ever stops working, re-generate with these steps:

**Step 1** — Graph API Explorer → Get User Access Token with these permissions:
`pages_show_list`, `pages_manage_metadata`, `pages_messaging`,
`instagram_manage_comments`, `instagram_manage_messages`

**Step 2** — Exchange for long-lived User Token (PowerShell):

```powershell
$APP_ID = "YOUR_APP_ID"
$APP_SECRET = "YOUR_APP_SECRET"
$SHORT = "SHORT_LIVED_USER_TOKEN"

$r = Invoke-WebRequest -UseBasicParsing -Method GET `
  "https://graph.facebook.com/v25.0/oauth/access_token?grant_type=fb_exchange_token&client_id=$APP_ID&client_secret=$APP_SECRET&fb_exchange_token=$SHORT"
$r.Content
# Copy the access_token from the response
```

**Step 3** — Get permanent Page Token by querying the Page ID directly:

```powershell
$LONG = "LONG_LIVED_USER_TOKEN"
$r = Invoke-WebRequest -UseBasicParsing -Method GET `
  "https://graph.facebook.com/v25.0/1189096167613513?fields=name,access_token&access_token=$LONG"
$r.Content
# Copy the access_token from the response → this is the permanent Page Token
```

Note: `/me/accounts` returns empty because the Page is under a Business Portfolio.
Always use the direct Page ID query (Step 3) instead.

**Step 4** — Update `META_PAGE_ACCESS_TOKEN` in Vercel → redeploy.

### Webhook subscriptions (already active)

The Facebook Page (`1189096167613513`) is subscribed to:
`feed`, `messages`, `messaging_postbacks`

If subscriptions are ever lost, re-run (PowerShell):

```powershell
$PAGE_TOKEN = "YOUR_PAGE_ACCESS_TOKEN"
$r = Invoke-WebRequest -UseBasicParsing -Method POST `
  "https://graph.facebook.com/v25.0/1189096167613513/subscribed_apps?subscribed_fields=feed,messages,messaging_postbacks&access_token=$PAGE_TOKEN"
$r.Content
# Should return {"success":true}
```

### Next steps when returning (in order)

**Step 1 — Register as autónoma in Spain — DONE**
The "Certificado de Alta en el RETA" from Social Security is what Meta asks for
in Business Verification. Have it to hand for Step 2.

**Step 2 — Complete Meta Business Verification**
Meta App Dashboard → App Review → Business Verification → upload RETA certificate.
Business name: LinguaTash. Address: Carrer de la Providència, 47, Entlo. 2, 08024 Barcelona.

**Step 3 — Submit App Review for `instagram_manage_messages`**
Meta App Dashboard → App Review → Permissions and Features → `instagram_manage_messages`
→ Edit App Review request.

Fill in:

- Access level: Standard Access (no business verification needed for this level,
  but try it — if Meta rejects and requires Advanced Access, then Step 2 is needed first)
- Platform: Instagram
- Use case: "Automated DM flow triggered by Instagram comments. When a user comments
  a keyword on a post, the app sends them a private DM with a follow-gate and delivers
  a freebie link once they follow the account. No unsolicited messages — all
  conversations are user-initiated via the comment."
- Screen recording: show a LinguaTash post → comment HAFEN → Vercel logs showing
  webhook fires → show the mock DM conversation (Scenario B: follow-gate flow)

Mock DM conversation for the screen recording:

> LinguaTash → User: "¡Hola! Para recibir tu regalo, sígueme primero en Instagram
> y luego pulsa el botón ⬇️" [✅ Ya te sigo]
>
> [User follows, taps button]
>
> LinguaTash → User: "¡Hola! Aquí tienes tu regalo de LinguaTash —
> Die Beziehung ist die Methode: https://linguatash.com/resuena/hafen
> ¡Espero que te sea útil! 🌊"

**Step 4 — Seed the Follower cache (after `instagram_manage_followers` is approved)**
Call the sync endpoint once:

```powershell
$CRON = "YOUR_CRON_SECRET"
Invoke-WebRequest -UseBasicParsing -Method POST `
  -Headers @{ Authorization = "Bearer $CRON" } `
  "https://linguatash.com/api/metatrigger/sync-followers"
```

Then add to `vercel.json` as a cron job (hourly) to keep it current.

**Step 5 — Test end-to-end with a real (non-tester) account**
After App Review approves: delete any old MetaInteraction test records from MongoDB
Atlas → comment HAFEN from a fresh account → confirm DM arrives.

### Phases still to build

- **Phase 3**: WhatsApp Cloud API and Facebook Messenger modules
- **Phase 4**: Kit (ConvertKit) integration — tag users after freebie delivered
- **Phase 5**: Admin dashboard (mirror Nordkreis pattern) — view all MetaInteractions,
  filter by keyword/status, see follower sync status

---

## Alemán·y·Du — familias and audios pages

**Status as of 2026-11-10: live. Classes 1 to 8 published, plus the Sankt
Martin songs. The Monday group is on class 8, the Wednesday group on class 5.**

Unlisted pages for the families, **one page per group**. All are `noindex`,
absent from the header nav and `sitemap.ts`, and not linked from `/alemanydu`.
Parents reach them by a QR card handed out in class and by WhatsApp.

| Group               | page                          | old familias URL, now a 307 to it |
| ------------------- | ----------------------------- | --------------------------------- |
| Primaria, lunes     | `/alemanydu/audios`           | `/alemanydu/familias`             |
| Primaria, miércoles | `/alemanydu/miercoles/audios` | `/alemanydu/miercoles/familias`   |

The Monday group keeps the bare URLs because its QR cards are already printed.
A new group gets a slug and one five line route file; everything else is
shared.

**There used to be a separate familias page, and it was merged into the audios
page on 18 November 2026** because no parent opened it: the audios page is the
one families use. `PaginaAudios.tsx` now carries, in this order: a short
header with how to listen (what helps at home folded into it), Reproducir
todo, the **two** latest classes open and older ones under «Clases
anteriores», then «Para las familias» as `<details>` folds (why only German,
what is normal, the year and the level, the test phrase, the calendar), the
boletín and contact. Inside the year fold the current phase is marked «ahora»,
derived from the group's classes held (`components/alemanydu/fases.ts`). A
visible «Ahora estamos en» block above the folds was tried and removed on
Tash's call. The page uses `max-w-5xl` like the rest of the site. Keep the
folds closed by default: the point is that this week's audio is on the first
screen of a phone. The old familias routes redirect with `redirect` (307), not
`permanentRedirect`, so a 308 is not cached in parents' browsers forever.

**One audio per class, and that is the whole model.** There is no cumulative
track. A song taught in a class lives inside that class's own audio and is not
named anywhere on the page.

The one exception is a **suelto**, an audio that belongs to no class. The first
is the Sankt Martin songs, published 9 November 2026. It is repertoire, not
route: both groups sing it, it returns the following November, and a number
would tie it to one group's class 8 of one year. A suelto carries no level and
no track number, and it stays out of «Reproducir todo», which walks the course
in order.

**It plays inside the card of the class in which that group sang it**, not in a
box of its own. A box at the foot of the page is a box nobody scrolls to. Which
class is a property of the group, like the date: Sankt Martin is the Monday
group's class 8 and the Wednesday group's class 5. That is also why a suelto
needs no date of its own. The card that carries it does not exist until that
class has ended, so no family can meet the songs before singing them.

To add one: publish with `--suelta <nombre> --titulo "<what shows on the lock
screen>"`, add it to `sueltos` in `alemanydu-audios.ts` with an `etiqueta` for
the line above the controls, give each group a `{ id, clase }` in
`alemanydu-grupos.ts`, and add the name to `NOMBRE_VALIDO` and `ESCRITO_UNA_VEZ`.

**The object name is what lands in a parent's phone when they download it**,
and that download is the only route by which a German word reaches a family
from this page. It went up as `ayd_san_martin.mp3` for that reason and was
renamed to `ayd_sankt_martin.mp3` the same evening, on Tash's call: the
festival has a name and the file may as well carry it. Raise the point once
for a new suelto, then do as asked. The old object is still in the bucket,
orphaned and out of the allowlist.

**No German on the audios page.** Not in a title, not in a summary, not as a
song name. A parent who reads a German word says it with Spanish vowels, and
that is the interference this whole course is built to avoid. Titles are
`Clase N`, summaries describe the class in Spanish.

### Groups: the recording belongs to the class, the date belongs to the group

`data/alemanydu-grupos.ts` holds each group's schedule; `alemanydu-audios.ts`
holds the recordings. **There is no `fecha` on a class.** Two groups hear the
same class 1 recording on different days, so the date cannot live with the
audio. Putting it there was right with one group and became a bug with two.

**A group only sees the classes it has already had**, derived from its own
dates rather than a per group switch. A counter would have to be bumped every
week per group, and the week it is forgotten it is wrong in the dangerous
direction: showing a family a class they have not had yet.

That is why **both audios routes are `force-dynamic`**. Visibility depends on
today's date, and deploys only happen on Mondays when the audio is published.
Generated at build time, a Wednesday class would not appear until the following
Monday. Do not "optimise" these back to static.

A group may have more class dates than there are recordings, and a class with
no recording shows as `Todavía no disponible` rather than vanishing. Keep that
path: the counts move. Both groups are on 32 dates and the library holds 33
entries, because on 28 October 2026 primaria went away on colonias and the
Wednesday group lost a class. **Never add a date to make the numbers line up.**
A group's dates are the days it actually meets; entry 33 simply goes unused,
which is why `PaginaAudios` walks the group's class numbers and not the
library.

### A day that falls out of the calendar

It happened on 28 October 2026: the school took primaria away on colonias and
the Wednesday group had no class. The fix is one edit in
`data/alemanydu-grupos.ts`, moving the date out of `fechas` and into
`sinClase`.

Everything follows from that one move. Class 4 shifts to the next Wednesday
and the rest of the course with it, and the audios page stops offering a class
that never happened, because what a group sees is derived from its dates.
**Do it before the hour the class would have ended**, or the page announces a
Clase 4 that afternoon.

A banner saying "hoy no hay clase" was built and then taken out again,
deliberately: the calendar row already says it. A note that says "hoy" needs
a window to expire in, or it is still there on Thursday with nobody deploying to
remove it. That is the price if one is ever actually wanted.

### Still written as if there were one of it: the level

Three bugs in two days had the same shape, and all three came from a value
that meant two things at once while there was only one group:

- `fecha` lived on the class. It was both "when class 4 was" and "when the
  Monday group did class 4". Two groups share the recording but not the day.
- The publish script accepted `--clase 1` to `32`. That was both "how many
  classes" and "how many the Monday course has"; Wednesday had 33 at the time.
  It takes 33 now, and a cancelled Wednesday has since put that group back on
  32, which is the point: the limit is headroom, not a count of anything.
- A class appeared on its date. That was both "the day of the class" and "once
  the class has happened". It never mattered while the audio was published
  after the class; it did as soon as a second group reused an existing one.

**The level is the same trap, not yet sprung.** `pre-A1` is written by hand in
the 33 filenames, the MediaSession album in `AudioStats.tsx`, the title prefix
in `PaginaAudios.tsx`, the whole level fold in `PaginaAudios.tsx`,
the ID3 tags in `publicar-clase.mjs`, and `NOMBRE_VALIDO`. Right now `clases`
is both "the audio library" and "the pre-A1 audio library".

A1.1 will have its own class 1, a different recording from pre-A1's class 1.
When that course exists, the level has to move onto the group the way the date
did, and the library has to be keyed by level as well as class number. Do not
build it before then: the shape of that course is a guess until it runs.

### How the audio is served, and what must not be "simplified"

Audio lives in a **private** R2 bucket, `linguatash-alemanydu-audio`, and is
streamed through our own route handlers. There is deliberately **no public
bucket and no custom domain**.

The reason is that every audio URL is then same origin, so `media-src 'self'`
covers it and there is no CSP entry that can drift out of sync. Audio that
plays in local development and fails silently on the deployed site is a failure
this project has already hit once; this design removes the possibility rather
than documenting it.

Three changes that look like cleanups and will break playback:

1. **Do not add `export const runtime = 'edge'`** to
   `app/api/alemanydu/audio/route.ts`. The AWS SDK streaming and the Range
   passthrough need the Node runtime. iOS breaks first and loudest.
2. **Do not remove the Range forwarding.** Safari and iOS refuse to play media
   unless a range request is answered with `206`. Without it, a parent on an
   iPhone gets a player that does nothing when pressed, and no error appears
   anywhere.
3. **Do not widen the allowlist regex** in `lib/alemanydu/audioStorage.ts`. It
   is the only thing stopping these handlers from becoming a generic fetch
   proxy or an open redirect.

`jsx-a11y/media-has-caption` is disabled on the `<audio>` elements in
`components/alemanydu/AudioPlayer.tsx` and `ReproducirTodo.tsx` on purpose.
There is no public transcript, and German text beside the audio is exactly the
interference the course exists to prevent. The audios page says so in its
footer note and offers a written version on request.

`ReproducirTodo.tsx` is the only client component here. It receives a narrowed
`{clase, titulo, src}` list built in the page, never whole track objects,
because anything a client component receives is serialised into the page
payload. Keep it that way if internal fields are ever added back.

### Caching

Set per file in `cacheControlPara`, not globally:

| File                   | Cache             | Why                                                                            |
| ---------------------- | ----------------- | ------------------------------------------------------------------------------ |
| `ayd_pre_a1_cNN.mp3`   | 1 year, immutable | written once, never replaced; a parent replaying it all week downloads it once |
| `ayd_frase_prueba.mp3` | 1 day             | the only file that gets re-recorded under the same name                        |

If class audios ever do get replaced in place, this is wrong and the name needs
a version suffix instead.

### Environment

| Variable                               | Value                        |
| -------------------------------------- | ---------------------------- |
| `CLOUDFLARE_R2_ALEMANYDU_AUDIO_BUCKET` | `linguatash-alemanydu-audio` |

Reuses the existing `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`
and `CLOUDFLARE_R2_SECRET_ACCESS_KEY`. The R2 API token must list the bucket in
its scope, otherwise every request returns `AccessDenied`.

### Publishing a week

**Use the script.** It does the whole job and, more to the point, it checks its
own work:

```bash
node scripts/publicar-clase.mjs --clase 10 --wav "C:/Users/34665/Documents/Sound Recordings/Recording (63).wav" --copia "G:/My Drive/LinguaTash/Aleman y Du/Audios pre-A1"
```

`--copia` is the Google Drive folder, directly. There is no local archive
folder any more: the old `Sound Recordings\Aleman y Du pre-A1` was emptied on
22 November 2026 after its 26 files were checked byte for byte against Drive.

Add `--dry-run` to do everything except the upload.

It refuses to overwrite an `ayd_pre_a1_cNN.mp3` that already exists, locally or in the
bucket, so repeating the command cannot cost a master. It measures the WAV,
encodes with those measured values, attaches the cover without re-encoding,
then **measures the finished MP3 and refuses to publish if it is out of range**:
loudness off target by more than 1 LU, true peak above -1 dBTP, not mono, not
44.1 kHz, no cover, or a duration that does not match the source. Nothing is
copied and nothing is uploaded when a check fails.

That last part is the reason the script exists. A mistyped flag that leaves one
Monday's track 15 dB quieter than the rest is invisible until a parent quietly
stops listening. This turns that into a loud failure at publish time.

Then paste the printed snippet into `data/alemanydu-audios.ts`, write the
`resumen`, commit and push. **No other code changes, ever.**

#### Check the class recording the same day

Not the audio guide, the recording of the class itself, the one that gets
transcribed:

```bash
node scripts/revisar-grabacion.mjs --archivo "…/Recording (13).m4a" --esperado 55
```

It looks for the two ways a class gets lost, which are not the same thing. The
recording **stopped** (laptop slept, app closed, battery died), in which case
there is no silence to find and the file is simply short, so `--esperado` is
what catches it. Or the recording **continued with no sound** (microphone
covered or unplugged), which shows up as a silent stretch. It exits non zero if
either happens.

Same day matters more than it sounds. On Monday 28 September 2026 twenty
minutes were lost to the first case, and noticing that day is what allowed
reconstructing from memory what the audio no longer had. A Tuesday notice does
not work as well.

#### The two checks the script cannot do

The script verifies the container, not the contents. It knows the file is mono,
44.1 kHz, correctly loud and the right length. It has no idea whether the class
is any good, and it has no idea whether the page works. Both of these are part
of publishing a week and neither has an owner unless it is written here.

1. **Listen to, or transcribe, the finished MP3 before pushing.** This is how
   classes 1 and 2 were checked: transcribe and read it back to confirm every
   block is there and in order. A track can be perfectly normalised and still
   be missing half the lesson, or have a blank where a song should be.
2. **Open the page and press play on the new class after deploying.** Thirty
   seconds. The script uploads and prints a snippet; nothing between that and a
   family's phone is verified by anything. If a route, a header or an env var
   breaks, the first person to find out should not be a parent.

#### Before changing the loudness numbers

`TP_OBJETIVO`, `TOLERANCIA_LUFS` and `TP_MAXIMO` are one system. The script has
a mode that measures them against a real recording:

```bash
node scripts/publicar-clase.mjs --calibrar --wav "…/ayd_pre_a1_c01.wav"
```

It prints what each ceiling produces and which ones pass, so the numbers can be
re-derived rather than argued about. **Use a real master, never a test tone.**
The one time these thresholds were wrong, it was because they had been checked
against a synthetic tone that landed nowhere near the limit, so the check
passed while real speech would have been rejected.

#### The format, and why

Mono, 44.1 kHz, MP3 at 96 kbps, loudness normalised to -16 LUFS in two passes,
true peak at **-5 dBTP** with an 80 Hz high pass.

- **`TP=-5`, and the number is measured, not guessed.** The MP3 encoder
  overshoots the true peak of the PCM it came from: measured across classes 1
  and 2, `TP=-3` lands at -0.28 dBTP, `-4` at -1.25, `-5` at -2.2, `-6` at
  -3.15, an overshoot of about 2.75 dB. At `-3` the finished file sits against
  zero, which is why the ceiling is lower than it looks like it should be. Do
  not raise it back without re-measuring.
- **The overshoot is not as consistent as those two classes suggested.** This
  file used to say "very consistently" on the strength of classes 1 and 2.
  Eleven classes in, it runs 2.7 to 3.4 dB, and the two widest are the two most
  recent: class 10 published at -1.70 dBTP and class 11 at -1.61, against -2.0
  to -2.3 for the first nine. It does not track input level, which on those two
  takes was the lowest of the course. It depends on the material.
- **So the real margin against the -1 dBTP check is 0.6 dB, not 1.3.** If a
  class ever lands above -1, the script refuses to publish and uploads nothing.
  Nothing is wrong with the recording. Lower the encode ceiling to `TP=-6`,
  re-derive both numbers against that same take with `--calibrar`, and publish.
  Budget half an hour on a Monday evening for it.
- **Do not lower it past -5 pre-emptively.** The limiter also drags integrated
  loudness down: at `TP=-6` class 2 lands at -16.86 LUFS, so the margin gained
  on peak is lost on loudness. That is the trade to make when a track is
  actually rejected, not before.
- **Two passes, not one.** The first measures, the second applies the measured
  values. Single pass loudnorm is a rough live estimate and drifts between
  tracks, which is exactly the inconsistency being avoided.
- The publish script checks the finished file against these numbers: loudness
  within 1.5 LU of target, true peak at or below -1 dBTP. Those thresholds and
  the encode ceiling are one system. **Change one and you must re-measure the
  other**, or the script will start rejecting good tracks, which is how it was
  briefly broken.
- **Never downsample to 22 kHz** to save space. It caps the audio near 11 kHz
  and dulls the sibilants, the ich-Laut and the ach-Laut, which are precisely
  what the course teaches. This is the one setting where the whole point of the
  course is at stake.
- **And check what comes in, not only what goes out.** On 14 December 2026 the
  handoff for class 12 pointed at `pista12.wav`, which was **16 kHz mono**: a
  downsample of `Recording (24).wav`, 48 kHz stereo, same duration to the
  millisecond. 16 kHz caps the audio at 8 kHz, worse than the 22 kHz above, and
  no amount of re-encoding brings it back.

  The script would have published it. Every check it makes is on the finished
  MP3, which was a correct 44.1 kHz mono file; nothing looked at the source. It
  only failed because the resampling also cost 3 LU of measured loudness
  (-33.21 LUFS against the original's -30.20) and that pushed it out of the
  tolerance at every encode ceiling. **That was luck, not a check.**

  There is now a guard: the script refuses a `--wav` under 44100 Hz before it
  encodes anything. Keep it. The failure it prevents is silent, permanent and
  aimed at the one thing the course exists to teach.

  Two things followed from this and both were dead ends worth not repeating. A
  single 20 ms transient at 1:23, 3.6 dB above anything else in the take, was
  limited away and changed the result by nothing at all. The take was then
  raised 4 dB, to the input level of class 10, and changed the result by
  nothing at all either. Output loudness here was independent of both input
  peak and input level, which is what pointed at the source format.

- ID3 tags show on CarPlay, Android Auto and the lock screen of a **downloaded**
  file. Streaming from the page uses the MediaSession metadata the page sets
  instead, so both paths need to stay right.
- Record and archive masters in WAV, publish MP3. The route rejects anything
  that is not `.mp3`.

Object names, at the **bucket root, never in a folder** (the allowlist contains
no slashes):

```
ayd_pre_a1_cNN.mp3     the audio for class NN of pre-A1, two digits
ayd_frase_prueba.mp3   the test phrase, in «Una cosa para probar»
```

**The level is in the name on purpose.** A1.1 will have its own class 1, and it
could run at the same time as pre-A1 rather than after it, so separating by
level is what keeps two different recordings from fighting over one key. A new
level means a new segment (`ayd_a1_1_cNN.mp3`) and one more branch in
`NOMBRE_VALIDO`. The phrase file has no level: it belongs to the families
section, which is deliberately general across years and groups.

The level also goes in the ID3 title (`pre-A1 · Clase 3`) and album
(`Alemán y Du · pre-A1`), because a downloaded file shows up in a flat list
where `Clase 3` alone says nothing. A handoff may offer a descriptive title
instead; class 9 arrived with «Los números hasta el veinte» on 16 November 2026
and it was declined. Nine descriptive names in a downloads folder no longer
sort into a course, and the page's own MediaSession would still say
`pre-A1 · Clase 9`, naming one track two ways depending on how it is played. A
suelto is the opposite case: with no number and no position, the descriptive
title is the only thing identifying it. It stays **out** of the card titles on the
page: the whole page is one course, and the level fold already explains what
pre-A1 means.

### Copy rules for these pages

- **No German written anywhere on the page**, families section included. The
  phases have no German names here (the old familias page had «Ohren auf» and
  the like). The one exception is **Sankt Martin**, kept in German on Tash's
  call (18 November 2026): the festival has that name, as its file does.

- Register is **tú** for the singular, throughout. No vos, no vosotros, no
  ustedes. Every reader is one parent on a phone, and `tu hijo o hija` is the
  warmest thing on the page.
- **No hyphens, en dashes or em dashes** anywhere in copy. The single exception
  is the level name `pre-A1`. Ranges use "a" or "hasta".
- **No emoji** in body text.
- The page never asks a parent to say German aloud. The phrase box
  plays the recording instead, so the child hears it in Tash's voice rather
  than read with Spanish vowels.

### The recordings cannot be remade

`linguatash-alemanydu-audio` holds the only copy of something irreplaceable:
each class happened once, with those children, on that Monday. R2 has no object
versioning enabled here, so an overwrite or a delete has no undo.

Keep the WAV masters somewhere independent of Cloudflare, and take a copy of
the bucket from time to time. Everything else in this repo can be rebuilt from
git. These cannot.

**The WAV masters exist in one place only:**
`G:\My Drive\LinguaTash\Aleman y Du\Audios pre-A1` (WAV and MP3 of every class,
Sankt Martin and the test phrase). The bucket holds only the MP3s, and the
laptop no longer holds anything. Never clear that Drive folder to free space.
The raw class recordings in `Sound Recordings` are a different thing: they only
exist to be transcribed and can be deleted once they are.

### R2 buckets, and a preview trap

`CLOUDFLARE_R2_BUCKET_NAME` (the salten downloads) is **`linguatash-resuena` in
Production** and **`test-downloads` in Preview**. That split is intentional, so
that preview does not serve a gigabyte of real game files.

The preview fixtures are small stand-ins, and `salten/salten-es-ES.zip` there is
a **228 byte stub**. Testing a Spanish purchase in Preview will therefore appear
to succeed and hand over a near empty zip. It is not a bug in the checkout.

---

## Nordkreis — family audio page

**Status as of 2026-10-21: live with audios 1 to 3.**

`/nordkreis/audios`, German, for the parents of the Saturday school. One card
per Saturday already held, newest first; upcoming Saturdays folded below. Not
linked from the public site, not in the sitemap, `noindex`. Parents get the
link and the password by email. The content (titles, Wort der Woche, scripts)
is written in a separate planning chat and arrives as `NK_Audio_*.md` files.
Since 18 November 2026 only the **two** latest Saturdays are open; older ones
fold under «Frühere Samstage», as on Alemán·y·Du, and the page uses the site's
`max-w-5xl` width.

Unlike Alemán·y·Du, **German text on the page is wanted**: the parents are
native speakers. Same copy rules otherwise: Ihr, Euch, Euer, Du, Dir, Dein
capitalised, no hyphens or dashes, no emoji. The middle dot `·` is the
separator everywhere, including file and download names.

### Access: one family password, and it guards the files too

`middleware.ts` gates `/nordkreis/audios` (redirect to `/nordkreis/audios/anmelden`)
**and** `/api/nordkreis/audio` and `/api/nordkreis/download` (401). The file
names are guessable (`nk_ent_a03.mp3`), so a password on the page alone would
protect nothing. Do not take the API routes out of the matcher.

The cookie `nordkreis_eltern_token` holds a hash of `NORDKREIS_ELTERN_PASSWORD`
and lasts a year. Changing the variable for a new school year logs every
family out at once, with nothing to revoke. The login accepts the password
case insensitively and trimmed, because parents type it on a phone. It is
separate from `NORDKREIS_ADMIN_PASSWORD`, and must stay different: the family
one is sent to every parent.

### Content number is not the Saturday number

This is the Nordkreis version of "the date belongs to the group", and it is
the thing most likely to be got wrong.

- A recording belongs to **group, cycle and content number**
  (`nk_<gruppe>_<zyklus><NN>.mp3`). A child passes through a group at most
  three times, so content runs in cycles A, B, C, and cycle A of 2026/27 plays
  again in 2029/30. A recording therefore carries nothing that is only true
  this year: no date, no Saturday number, not in the tags and not spoken.
- A school year (`Jahrgang` in `data/nordkreis-audios.ts`) holds the 20
  Saturdays: date, which content plays, and **«Zwischen den Samstagen»**, the
  parents' idea for the fortnight, which may talk about that particular
  Saturday and so cannot travel with the recording.
- **Contents always play in the order 1 to 20** (decided 2026-10-21), because
  they build on each other: the song rotation, the Löwenjagd that grows a
  station per audio, every «weißt Du noch». Reordering them for a late Easter
  would break all of that. Instead, **in July the dates are chosen to fit**:
  content 8 is the only December date, 14 lies before Easter and 15 after it,
  11 as close to Fasching as the rest allows. The 1 / 3 / 3 / 1 then twice a
  month distribution is the normal case, not a law; spring shifts when Easter
  is late (2029/30, Easter 21 April: March 1, April 2, May 3, June 2). So every
  row is identity, but `inhalt` stays explicit and must never be derived from
  the position.
- Parents only ever see Saturday numbers. The content number picks the file
  and is never shown, not even in a download: the download route names the
  file `Nordkreis · Entdeckerkreis · Samstag 2 · Der Markt.mp3` from the data,
  never from the request or the object key.

2026/27 is cycle A of the Entdeckerkreis. Kompasskreis children are in it this
year and everything goes under `ent`; a Kompasskreis of its own later starts
fresh at `nk_kom_a01`, never reusing `ent` files. Group codes are
`spi ent kom nor pol den wei abs`, matching the public Nordkreis page.

### What a card shows, and what must match the audio

| Field                  | Lives on  | Word for word in the audio?           |
| ---------------------- | --------- | ------------------------------------- |
| Titel                  | recording | yes, also ID3 title and download name |
| Wort der Woche         | recording | yes                                   |
| the three sentences    | recording | yes, the Wort der Woche block         |
| Buch                   | recording | yes                                   |
| Zwischen den Samstagen | Saturday  | no, it is not in the audio            |

If a script changes one of the first four, the page must follow the audio,
not the other way round. The sentences sit directly under the word with no
heading, on purpose. A book shows as one quiet line on the card and once in
«Die Bücher, die wir lesen» at the foot, deduplicated (a book runs over
several audios), only from Saturdays already held. The year shown is the
**first edition**, never a printing: printings differ or carry no year.

A card without audio looks the same as one with audio and says «Noch nicht
verfügbar». That is the normal state for days after every Saturday, not an
error. Cards appear at `endeUhrzeit` (11:30, when the session ends), which is
why the route is `force-dynamic`, as on Alemán·y·Du.

### Serving, same design as Alemán·y·Du

Private R2 bucket `linguatash-nordkreis-audio`
(`CLOUDFLARE_R2_NORDKREIS_AUDIO_BUCKET`), streamed through our own routes,
Range forwarded, Node runtime. Everything in the Alemán·y·Du section about not
"simplifying" those applies unchanged. `lib/nordkreis/audioStorage.ts` is a
deliberate copy rather than a shared module, so a refactor here cannot break
live Alemán·y·Du playback.

Cache is `private, max-age=31536000, immutable`: `private` because the files
sit behind a password. The consequence: **a published file is never replaced
under the same name.** Parents' phones keep it for a year and most would never
get the new version. If a recording really must be redone after families have
loaded it, it needs a new object name and a code change, not a re-upload.

### Publishing an audio

```bash
node scripts/publicar-nordkreis.mjs --audio 4 --wav "C:/Users/34665/Documents/Sound Recordings/Recording (33).wav" --copia "G:/My Drive/LinguaTash/Nordkreis/Audios"
```

`--audio` is the **content number**. It takes the ID3 title from
`data/nordkreis-audios.ts` (so fill `titel` first), refuses to overwrite
anything locally or in the bucket, and uses the same two pass loudness system
and checks as `publicar-clase.mjs` (-16 LUFS, `TP=-5`, mono 44.1 kHz 96 kbps;
read the Alemán·y·Du section before touching any of those numbers). Tags:
title only, track = content number, album `Nordkreis Entdeckerkreis · Zyklus A`,
artist `Tash Tenner`, no year. `--dry-run` copies nothing and uploads nothing.

Backup goes to Google Drive, `G:\My Drive\LinguaTash\Nordkreis\Audios`, WAV
master and MP3. Then set `dauer` and `verfuegbar: true` on that recording,
commit, push to both branches.

Before publishing, run `scripts/revisar-grabacion.mjs` on each WAV and listen
to it, or at least to the Wort der Woche block, which is printed on the page.
Audios run four to thirteen minutes; the intro says so and tells parents they
never have to listen to the end. If they grow past thirteen, change that line.

### Deploys: production is `main`

Pushing to `private-prod` only builds a Vercel **preview**. linguatash.com
builds from `main`. Every change goes to both, `private-prod` first, then
`main` brought level with it. A page that "is pushed" but only on
`private-prod` is not live, which is easy to miss when telling parents a link
works.

---

## Piep und Brumm — public audio page

**Status as of 2026-11-22: live, three audios.** Made for the Vorlesefest at
the Goethe-Institut Barcelona on 21 November 2026. `/piepundbrumm` is
**printed as a QR code** on the cards handed out there, so the address never
changes. Linked from `/nordkreis` (a permanent block after the pedagogical
section), and it links back to `/nordkreis` and `/nordkreis/newsletter`.

Unlike every other audio page here it is **public and indexable**: no
password, no `noindex`, listed in `sitemap.ts`. That is deliberate.

- The MP3s live in the **Nordkreis bucket**, folder `piepundbrumm/`, and are
  served by `app/api/piepundbrumm/audio/[datei]/route.ts`. That route is
  **public on purpose and must stay out of the middleware matcher**. Its
  allowlist, `^piepundbrumm-0[1-3]\.mp3$`, is the only thing keeping it from
  being a public door into the password protected Nordkreis recordings in
  the same bucket. Do not widen it. Node runtime and Range forwarding, as on
  the other audio routes.
- Cache is `public, max-age=31536000, immutable`, so a published file is
  never replaced under the same name. A re-recording needs a new name.
- Content and durations live in `data/piepundbrumm.ts`. `AUDIOS_READY` was
  the placeholder switch before the audios existed; it stays `true`.
- Published with `scripts/publicar-piepundbrumm.mjs` (`--audio 1` to `3`):
  trims only edge silence, leaving 0.5 s, because the pauses inside are where
  the children answer; then the Nordkreis loudness system at **128 kbps**, as
  the brief asked. Masters and MP3s are on Drive in
  `G:\My Drive\LinguaTash\Nordkreis\Audios` as `piepundbrumm-0N.wav/.mp3`,
  the only copy of the WAVs.
- There were four planned; «Laut und leise» was dropped before recording, so
  «Ab ins Wasser!» is number 3.
- Umami events: `pub-audio-play`, `pub-audio-ende` (property `datei`),
  `pub-link-nordkreis`, `pub-link-newsletter`.

Copy: German, Ihr/Euch/Euer/Du capitalised, no dashes, no emoji, as Nordkreis.

---

## Newsletters: one Kit account, one form and one tag per project

**Status as of 2026-11-18: seven newsletters live**, one per project plus the
general LinguaTash boletín. The Nordkreis signup at `/nordkreis/newsletter` is
a printed QR code target.

### Before sending any newsletter in Kit

1. **Recipients: always a tag, never "subscribers of a form".** The
   LinguaTash form also holds people who ticked only projects on the homepage
   (say Nordkreis and Resuena), so sending the general boletín to that form
   reaches people who never asked for it. Tags: `linguatash`, `nordkreis`,
   `lajuntada`, `alemanydu`, `fonetikas`, `resuena`, `1p2l`.
2. **Sender: the project's own address**, never `tashfonetikas@gmail.com`.
   Nordkreis from `nordkreis@`, La Juntada from `lajuntada@`, and so on; the
   general boletín from `info@`.
3. **Language and register of that list**: German with Du/Ihr capitalised for
   Nordkreis, vos for La Juntada, tú and no German for Alemán·y·Du, English
   for 1P2L, tú for the rest. No hyphens, dashes or emoji, as on the site.

When helping Tash write or send a newsletter, go through these three with her.

Each project newsletter is its own Kit **form** (own double opt-in email, own
language) plus a **tag** to send broadcasts to. One subscriber list underneath,
so a family interested in two projects is one contact with two tags. Kit's
unsubscribe link removes someone from everything, not just one project.

`lib/newsletter/kit.ts` holds `LISTAS` and `suscribirAKit`, used by
`app/api/newsletter/route.ts` (the site forms, `lista` in the body) and by the
Stripe webhook. A request without `lista` is the LinguaTash boletín. A new
newsletter is one more entry in `LISTAS`, two env vars and a Slack webhook, a
Kit form and tag, its texts in `components/BoletinForm.tsx`, and a
`BoletinTexto` for the project. Nordkreis has its own bilingual form in
`components/nordkreis/`.

**The homepage box** (`components/WaitlistForm.tsx`, also on `/boletin`)
offers all seven boletines as chips, "LinguaTash general" among them. None is
ticked in advance and at least one is required. **One** ticked goes through
that project's own form, so its confirmation comes in its own language and
from its own sender. **Several** go through the LinguaTash form (the old
"LinguaTash Waitlist", renamed, hence `CONVERTKIT_FORM_ID`) with one
confirmation for all, tagged with exactly what was ticked, which need not
include `linguatash`.

So **always send a broadcast to a tag, never to "subscribers of a form"**: the
LinguaTash form holds people who only chose, say, Nordkreis and Resuena. The
Salten checkout's "novedades de LinguaTash" box tags `linguatash` only.

| Lista        | Kit form | Kit tag  | Signup                                                | Kit redirects to                   | Register                               |
| ------------ | -------- | -------- | ----------------------------------------------------- | ---------------------------------- | -------------------------------------- |
| `nordkreis`  | 10207429 | 26104535 | `/nordkreis/newsletter`, `/nordkreis`                 | `/nordkreis/newsletter/bestaetigt` | German, Du                             |
| `lajuntada`  | 10208510 | 26128720 | `/lajuntada/boletin`, `/lajuntada`, Stripe            | `/lajuntada/boletin/confirmado`    | Spanish, **vos**                       |
| `alemanydu`  | 10209941 | 26135363 | `/alemanydu/boletin`, `/alemanydu`, every audios page | `/alemanydu/boletin/confirmado`    | Spanish, tú, no German                 |
| `fonetikas`  | 10210126 | 26136360 | `/fonetikas/boletin`, `/fonetikas`                    | `/fonetikas/boletin/confirmado`    | Spanish, tú                            |
| `resuena`    | 10210245 | 26136454 | `/resuena/boletin`, `/resuena`                        | `/resuena/boletin/confirmado`      | Spanish, tú                            |
| `1p2l`       | 10210291 | 26136479 | `/1p2l/newsletter`, `/1p2l`                           | `/1p2l/newsletter/confirmed`       | English emails, page English · Spanish |
| `linguatash` | 9385501  | 26136488 | `/`, `/boletin` (with several chips), Salten checkout | `/boletin/confirmado`              | Spanish, tú                            |

La Juntada also asks while booking: the payment link's `boletin` dropdown,
and a "Sí" makes the webhook subscribe the family (Kit still sends the
confirmation email). The answer shows in Slack and in the admin panel.

Every signup posts one line to Slack ("📬 … Falta que confirme") in the
project's channel: `#logs-nordkreis`, `#logs-lajuntada`, `#logs-alemanydu`, `#logs-fonetikas`,
`#logs-resuena`, `#logs-1p2l`, `#logs-linguatash`
(`slackEnv` in `LISTAS`, falling back to `SLACK_WEBHOOK_URL`, which is itself
the `#logs-nordkreis` webhook). It is
sent at signup, not at confirmation. A family that says "Sí" again on a later
booking produces another line and nothing changes in Kit. A "No" on a later
booking does **not** unsubscribe: leaving is only through the link in each
email, so a habitual "No" never silently drops someone who wanted it.

In Kit: each form sends from its project's address (`nordkreis@`, `lajuntada@`,
`alemanydu@`, `fonetikas@`, `resuena@`, `1p2l@`, `info@` for LinguaTash),
double opt-in on, and
**Auto-confirm must stay off**: the confirmation is the proof of consent. The
sending domain linguatash.com is verified in Kit (records `ckespa`,
`cka._domainkey`, `cka2._domainkey` and `_dmarc` with `p=none` in Vercel DNS).
Keep DMARC at `p=none`: Gmail "Send mail as" aliases do not align and would be
rejected under a stricter policy. The English "confirm your subscription" page
between the email and the redirect is Kit's own and cannot be translated.

Never import families from WhatsApp, Stripe or class lists. Only people who
signed up through a form.

---

## Invoices: recorded in Declarando, not issued by the website

**Decided 2026-09-27.** Tash is autónoma since 09/09/2026 and uses
Declarando (plan with tax filing) for invoices, the quarterly 303 and 130,
and the renta. The website charges through Stripe but **does not issue
invoices** for Nordkreis:

- On `invoice.payment_succeeded`, `app/api/webhooks/nordkreis/route.ts` posts
  a Slack message, "Zahlung in Declarando eintragen", with client, a Spanish
  concepto ready to paste, amount and payment date. Tash records it in
  Declarando as **ingreso sin factura**. That Slack post is the only prompt,
  so if it fails the webhook answers 500 and Stripe retries.
- The family gets a **payment confirmation**, which offers an invoice on
  request. A family that asks gets a **complete** invoice from Declarando,
  which needs their DNI/NIE.

Why "sin factura": the fees are teaching, VAT-exempt under art. 20.Uno LIVA,
and exempt operations of that kind carry no obligation to issue an invoice
(art. 3.1.a RD 1619/2012). Declarando reflects this: the teaching epígrafe
offers only "sin factura" or a complete invoice, never a simplified one.
**Confirmed by Declarando's human agent on 2026-09-28**: Nordkreis fees are
recorded as "ingreso sin factura". La Salle, a company, always gets a
complete invoice with its CIF.

Why: Spanish invoices must be numbered **correlativos y sin saltos** within
each series, and from **1 July 2027** VeriFactu requires them to come from
certified software. Registering website invoices in Declarando afterwards
does not satisfy that. Declarando has no public API or Stripe integration
(checked Sept 2026), so issuing there is by hand. About four invoices a month.

The website invoicing code is **parked, not deleted**, on the branch
`archive/website-invoicing`: consecutive numbering in MongoDB, one number per
Stripe payment reused on retry, cancelling rectificativas in the PDF
template. Revisit it only together with a VeriFactu-certified API provider,
or when choosing a Stripe-connected invoicing tool (Quaderno, Holded) in
spring 2027, before the Declarando year ends in September 2027.

The four enrollment documents the website sent on 24/09/2026
(`NORDKREIS-2026-999589`, `-217925`, `-400163`, `-866431`) are not invoices
in Declarando and need no rectificativas: those payments are recorded there
as ingreso sin factura dated 24/09, like every other Nordkreis fee.

Still open:

- **Salten** (`app/api/webhooks/stripe/route.ts`) still issues its own
  `RESUENA-YYYY-XXXXXX` invoices with random numbers and calls the
  Verifactu sandbox. No sales yet; decide before the first one.

---

## Stripe payment links: how the webhook routes them

Any service can be sold with a payment link made in the Stripe Dashboard,
without touching code. `app/api/webhooks/stripe/route.ts` sorts each sale and
refund by the link's **metadata**:

| Link metadata                   | Where it goes                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `evento: la-juntada-YYYY-MM-DD` | La Juntada channel, with booking details and the Declarando data (see below)                           |
| anything else, or no metadata   | `SLACK_WEBHOOK_URL_PAGOS` (falls back to the general channel): "💶 Pago por payment link sin proyecto" |

So **no payment passes silently**: an untagged link still posts what was
sold, to whom and for how much, with a reminder to record it in Declarando.
When a service deserves its own channel or its own Declarando wording, give
its links a tag and add a branch next to `esReservaJuntada`. Only La Juntada
links may carry the `la-juntada-` tag.

Salten does not use payment links; its sessions are created in
`app/api/checkout/salten/route.ts` and recognised by their `languages`
metadata. Nordkreis subscriptions go to their own endpoint.

## La Juntada: opening the next date

Bookings are Stripe **payment links**, one per date. The website reads them;
it never creates them at runtime. **Open a date with the script**:

```bash
node scripts/abrir-juntada.mjs --fecha 2027-01-17 --dry-run   # look first
node scripts/abrir-juntada.mjs --fecha 2027-01-17             # then open
```

The date must already be in `fechas.ts` with its theme. The room defaults to
`I4` (`--aula` otherwise) and listed dates count as confirmed, both on Tash's
word of 16 November 2026. The script refuses a past, cancelled or already
linked date, and refuses if Stripe already has an active link with that
`evento`. It counts the places taken by bookings moved in, copies the form
from the latest Juntada link, builds the confirmation message (the Sant
Salvador gate, the room, refunds until five days before, checked against
Stripe's 500 character cap) and writes the URL into `fechas.ts`. Then commit
and push. It is a command and not a cron on purpose: opening is when money
starts to come in, and it needs the room confirmed. Closing is the cron.

The flyer comes from the `flyer-la-juntada` skill in Tash's account, not
from this repo; its 4:5 version with the QR goes in the date's `flyer`.

What the script does, and what to check by hand if it ever has to be done in
the Dashboard instead:

1. **Payment link** with the €30 price, one line item and nothing else.
   Since December 2026 a family pays 30 whether one parent comes or both;
   links up to 15 November had a +€5 "otro progenitor" add-on, which is why
   older bookings show 35. Nothing reads the amount to count adults any more.
   Payment methods: instant only (card and the like), **never SEPA**, or
   "Nueva reserva" would reach Slack before the money does.
2. **Metadata `evento` = `la-juntada-YYYY-MM-DD`.** This tag is how the
   webhook tells a Juntada booking or refund from any other payment link
   (`esReservaJuntada` in `app/api/webhooks/stripe/route.ts`). A link without
   it is ignored, and a non-Juntada link must never carry it.
3. **Limit the number of payments to 15**, with an inactive message pointing
   to WhatsApp for the waiting list. A refund does not give the place back in
   Stripe's count: after a cancellation, raise the limit by one and reactivate.
4. **Confirmation page message** with date, time, place and the cancellation
   rule. Stripe's receipt and this page are the family's only confirmation.
5. **Three custom fields, Stripe's maximum:** `edades` (text, one age per
   child, "4, 7, 10": the admin counts children from it), `origen` (text,
   optional) and `boletin` (dropdown, `si` / `no`). A "Sí" subscribes the
   family to the boletín in Kit from the webhook. Links up to 13 December
   2026 asked `chicos` as a number instead; the admin still reads it there.
6. Put the link's URL in `content/lajuntada/fechas.ts`. The counter, the
   "Completo" state and the admin panel find the link by that URL, so **never
   replace a link that already has bookings**: edit it instead.

### A date that is cancelled and its bookings move

It happened on 18 October 2026 (rain alert); the families moved to 15
November. A Stripe session cannot be moved to another payment link, so the
move lives in `fechas.ts`: the cancelled date gets `estado: 'cancelada'` and
`traspasadaA: '<iso of the new date>'`, and keeps its `stripeUrl`. From then
on every non refunded booking of that link counts for the new date, in the
admin panel (marked "Traspasada") and in the public counter. A family that
prefers the money back is simply refunded in Stripe and stops counting.

A single family can also move on its own: add its Checkout Session id to
`reservasMovidas` in `fechas.ts`, with the date it paid for and the date it now
counts for. Ana's booking went that way, 18 October (via 15 November) to 13
December 2026. The admin panel marks it with the date it was paid for.

Stripe's 15 payment limit is per link and knows nothing of this: set the new
date's link to **15 minus the bookings moved in**, or it will sell more places
than there are.

### After a date: what happens on its own

Two things used to be a to-do after every juntada and are now automatic:

- **The Stripe link is switched off** the night of the juntada by
  `app/api/lajuntada/cerrar-links` (Vercel cron, 21:00 UTC, `CRON_SECRET`).
  A payment link has no expiry date, so without this anyone with the link in
  an old WhatsApp could pay for a date that is over. It sets an inactive
  message pointing to the next date, posts one line per closed link to the La
  Juntada Slack channel, and a ⚠️ if one could not be closed. `?probar=1`
  says what it would close without closing anything.
- **The flyer turns "pasada"** on the page: faded, with a navy "PASADA" band
  over the booking footer, drawn by `FlyerAmpliable`. No new image is needed.
  A flyer that already says how its date ended (a cancelled one, or a pasada
  made by hand because something had to be hidden, as with ARGENFOLK) carries
  `final: true` and gets no band.

The hero text needs nothing either: it names the next date from `fechas.ts`.
What still needs a person each month is the next link and its flyer.

The admin panel has one tab per date with bookings, past ones included, and
opens on the next date. Its two copy buttons give the emails of the next date
and of every family that ever booked, refunded bookings left out, comma
separated for Gmail's BCC.

Each booking posts to the La Juntada Slack channel with the Declarando data:
**con factura simplificada**, activity _Otros servicios culturales NCOP_,
21 % VAT included in the price (30 € = 24,79 € + 5,21 €). A refund posts the
matching rectificativa.

**Adaptive Pricing** is on, deliberately (decided 2026-09-27): for payment
links Stripe offers no switch, and for Checkout it helps salten's buyers
outside the eurozone. A visitor with a foreign card may see and pay in their
own currency, paying the conversion fee themselves. Harmless for us: the
session, the payout and every amount the website reads stay in euros, so
Slack, Declarando and the adults count are unaffected.
