# G-video audit (src/features/video)

files_read: [src/features/video/Page.tsx, src/features/video/Editor.tsx, src/features/video/Sources.tsx, src/features/video/BrandKit.tsx, src/features/video/parts.tsx, src/features/video/Player.tsx, src/features/video/Timeline.tsx, src/features/video/agent.tsx, src/features/video/intents.tsx, src/features/video/video.css, src/ui/index.tsx, src/ui/Decisions.tsx, src/ui/More.tsx, src/ui/Feedback.tsx, src/ui/ObjectPanel.tsx, src/ui/Selection.tsx, src/ui/AgentPage.tsx, PROMPT.md §3/§5/§6.14/§10]
# not read in full (logic only, grepped): model.ts, slice.ts (notify/undo lines), script.ts, *.test.ts

surfaces:
- { id: V1-clips, route: /video, files: [Page.tsx, parts.tsx, Sources.tsx(SourceCard)], goal: "Decide the clips Juno left for Sam (send, release, recut, start a video), then follow what is being made, on trial, later, sent and published." }
- { id: V2-sources, route: /video/sources, files: [Sources.tsx], goal: "Add a video (link or file) and see every source video with its state." }
- { id: V3-source-detail, route: /video/sources/:id, files: [Sources.tsx SourceDetail], goal: "Read one video: its picked moments, ask Juno for more clips on a topic, clear people on screen." }
- { id: V4-settings, route: /video/settings (Sheet; /video/brand redirects, Page.tsx:33), files: [Page.tsx:50, BrandKit.tsx, Sources.tsx Watching], goal: "Set once what Juno watches and the brand kit every clip gets." }
- { id: V5-editor, route: /video/clips/:id, files: [Editor.tsx, Player.tsx, Timeline.tsx, BrandKit.tsx pickers, parts.tsx], goal: "Check and fix one clip, then send it to Atlas (or read its results once published)." }
- { id: V6-desk-preview, route: / (Desk card preview), files: [parts.tsx ClipPreview, agent.tsx previews], goal: "See which clip a Desk card is about and jump to the editor." }
- { id: V7-cmdk-chat, route: ⌘K / Chats, files: [agent.tsx clip intent, intents.tsx], goal: "Ask Juno about clips in words (why held, best, version, find, trial, recut, retention)." }

capabilities:
# V1 /video
- { surface: V1, capability: Open Video settings sheet, how: PageHead "Settings" ghost btn (Page.tsx:39) -> /video/settings }
- { surface: V1, capability: Go add a video, how: PageHead primary "Add a video" (Page.tsx:40) -> /video/sources#add }
- { surface: V1, capability: Read Juno's week sentence + jump to her first pick / video being cut, how: AgentBrief links (Page.tsx:157-159) }
- { surface: V1, capability: See named figures Clips ready (from N videos), Views this week + 7-day spark, Best this week (link), how: AgentBrief stats (Page.tsx:161-165) }
- { surface: V1, capability: Move through Needs you pile, how: Previous/Skip btns or K/J; A = first decision (AgentPage NeedsStack) }
- { surface: V1, capability: Send all of Juno's go-batch to Atlas, how: "Send N to Atlas" btn in Needs header when >1 (Page.tsx:188) }
- { surface: V1, capability: Send one ready clip to Atlas (or "Send now" for next-week clip), how: NeedClip primary (Page.tsx:220) }
- { surface: V1, capability: Mark release signed for held clip, how: NeedClip primary "Release signed" (Page.tsx:218) }
- { surface: V1, capability: Open editor to change length (held w/o person), how: NeedClip primary "Change the length" (Page.tsx:219) }
- { surface: V1, capability: Recut a below-usual published clip, how: NeedClip(flop) primary "Recut" (Page.tsx:217) }
- { surface: V1, capability: Review clip in editor, how: "Review" btn in tray alt / title link / frame link (Page.tsx:202,205,230) }
- { surface: V1, capability: Snooze clip to tomorrow 08:00, how: "Back tomorrow" btn (Page.tsx:224) }
- { surface: V1, capability: Dismiss clip with reason (4), how: "Dismiss ▾" menu (Page.tsx:225-227) }
- { surface: V1, capability: Read what's left to check (captions/framing/languages), how: InfoPop "N to check" (Page.tsx:210, 109) }
- { surface: V1, capability: Read why next week (weekly quota), how: Why popover (Page.tsx:214) }
- { surface: V1, capability: Read hold/flop reason, how: Pill + text in NeedCard why (Page.tsx:212-213) }
- { surface: V1, capability: Start clipping a new video / Retry failed / Upload instead / Open source, how: NeedSource tray (Page.tsx:251-254) }
- { surface: V1, capability: Switch Clips / Sources tab, how: Tabs (Page.tsx:44) }
- { surface: V1, capability: Filter clips by state with counts (Being made, On trial, Later, Sent to Atlas, Published), how: Filters (Page.tsx:316) }
- { surface: V1, capability: Filter clips by source video (URL ?source=), how: "All videos ▾" menu (Page.tsx:318-319) }
- { surface: V1, capability: Open a clip, how: click tile / hook link (Page.tsx:98,104) }
- { surface: V1, capability: See trial results time + Stop the trial, how: On trial tile foot (Page.tsx:290-293) }
- { surface: V1, capability: Review / Send to Atlas a snoozed clip, how: Later tile foot (Page.tsx:294-297) }
- { surface: V1, capability: See scheduled slot, open calendar, how: Sent tile link (Page.tsx:301) }
- { surface: V1, capability: See views · engagement · retention; open new cut, how: Published tile foot (Page.tsx:306-307) }
- { surface: V1, capability: Watch videos being made (phase + %), how: "Being made" filter -> SourceCard (Page.tsx:323) }
# V2 /video/sources
- { surface: V2, capability: Paste a link to clip (validation error inline), how: "Clip it" form (Sources.tsx:77-82) }
- { surface: V2, capability: Upload a file (session only), how: "Upload a file" ghost btn -> file picker (Sources.tsx:84-86) }
- { surface: V2, capability: Open a source, how: click SourceCard / title (Sources.tsx:30,36) }
- { surface: V2, capability: Retry failed source + read why it failed, how: SourceCard Retry + Why (Sources.tsx:44-45) }
- { surface: V2, capability: Make clips from waiting video, how: SourceCard "Make clips" (Sources.tsx:48) }
- { surface: V2, capability: See ready/in-all counts, See clips (filtered /video?source), how: SourceCard foot (Sources.tsx:50-51) }
# V3 /video/sources/:id
- { surface: V3, capability: Back to all videos, how: link (Sources.tsx:149) }
- { surface: V3, capability: Read kind · channel · date · length · n of 5 sent this week, how: meta line (Sources.tsx:152) }
- { surface: V3, capability: Make clips / Retry / Upload instead when not ready, how: state card (Sources.tsx:155-158) }
- { surface: V3, capability: Play the source video, how: native <video controls> (Sources.tsx:164) }
- { surface: V3, capability: Open a clip from this video (thumb strip with Virality), how: strip (Sources.tsx:169-176) }
- { surface: V3, capability: Find clips about a topic (length 3 opts, count 1/3/5), how: "Find clips about…" form (Sources.tsx:180-192) }
- { surface: V3, capability: Sign / remove a person's release, how: People on screen list btn (Sources.tsx:194-202) }
- { surface: V3, capability: Seek video by chapter / transcript line, how: chapter links, tr-line buttons (Sources.tsx:208,217) }
- { surface: V3, capability: See picked moments inline in transcript + open them, how: tr-clip link + ScoreBadge (Sources.tsx:216) }
# V4 settings sheet
- { surface: V4, capability: Preview kit on a real still, how: KitPreview (BrandKit.tsx:45) }
- { surface: V4, capability: Toggle Clip new uploads / Clip recorded lives, how: Switches (Sources.tsx:100-101) }
- { surface: V4, capability: Caption template (5, visual radios), highlight colour, words per line 1-4, emoji, how: BrandKit.tsx:71-74 }
- { surface: V4, capability: Logo, progress bar, hook card, end card, end card text, music, how: BrandKit.tsx:78-83 }
- { surface: V4, capability: Default language versions FR/DE/ES/IT, how: checkboxes (BrandKit.tsx:88-92) }
# V5 editor
- { surface: V5, capability: Back to clips (keeps source filter), how: icon link (Editor.tsx:88) }
- { surface: V5, capability: Rename clip inline, how: title input, Enter/blur (Editor.tsx:91) }
- { surface: V5, capability: Open source video, how: "From …" link (Editor.tsx:92) }
- { surface: V5, capability: See status / Held + why / Below usual + why, how: Pill + Why (Editor.tsx:94-96) }
- { surface: V5, capability: See Virality + views/engagement/retention, how: head (Editor.tsx:97-98) }
- { surface: V5, capability: Undo / Redo edits, how: icon btns or ⌘Z / ⇧⌘Z (Editor.tsx:68,101-102) }
- { surface: V5, capability: Not now (snooze / dismiss w/ reason), how: "Not now ▾" menu (Editor.tsx:106; Page.tsx:62-71) }
- { surface: V5, capability: Release signed / Recut / Send to Atlas / Open the calendar, how: head acts (Editor.tsx:107-110) }
- { surface: V5, capability: Switch Transcript / Edit pane (<1100px), how: Tabs (Editor.tsx:115) }
- { surface: V5, capability: Preview a network version (All · per network), how: Seg (Editor.tsx:122) }
- { surface: V5, capability: Play/pause, how: btn or Space (Editor.tsx:70,126) }
- { surface: V5, capability: Change aspect 9:16/4:5/1:1/16:9 (per version), how: Seg (Editor.tsx:129) }
- { surface: V5, capability: Show safe zones (per-app when a version is shown), how: Switch (Editor.tsx:130) }
- { surface: V5, capability: Version caption height + back to Juno's version, how: VersionBar (Editor.tsx:152-157) }
- { surface: V5, capability: Remove N fillers / remove pauses / keep the pauses, how: transcript tools (Editor.tsx:200-202) }
- { surface: V5, capability: Fix caption slips Juno flagged, how: ed-flag "Fix it/them" (Editor.tsx:205-209) }
- { surface: V5, capability: Select words (click, shift-click range), Delete/Restore (btn or Backspace/Delete), Clear (btn or Esc), how: Editor.tsx:182-186,71-72,212-218 }
- { surface: V5, capability: Fix spelling (caption only), how: sel toolbar -> form (Editor.tsx:215,221-229) }
- { surface: V5, capability: Change the words (locked, re-voice), how: sel toolbar -> form, primary Re-voice (Editor.tsx:216,223-226) }
- { surface: V5, capability: Start earlier / End later by a sentence, how: link-btns around words (Editor.tsx:232,251) }
- { surface: V5, capability: Start one sentence later / End one sentence sooner, how: ghost btns (Editor.tsx:253-254) }
- { surface: V5, capability: Seek by clicking a word; see fillers, pauses, fixed, flagged, re-voiced words, how: ed-w (Editor.tsx:242-246) }
- { surface: V5, capability: Results tab: retention curve, 6 named numbers, drop sentence, play from drop, recut from drop / open new cut, how: Inspector Results (Editor.tsx:264-298) }
- { surface: V5, capability: Captions tab: template, font, size, position, fine position, words/line, highlight, emoji, capitals, caption language, download .srt, how: Editor.tsx:353-364 }
- { surface: V5, capability: Layout tab: framing note keep/undo or apply, Auto-track/Fill/Fit/Split, set subject myself, subject position, shots tracked (seek), how: Editor.tsx:381-399,406-420 }
- { surface: V5, capability: Brand tab: logo, progress, hook card, end card, B-roll remove/add suggested, music, volume, ducking, how: Editor.tsx:432-446 }
- { surface: V5, capability: Audio tab: studio sound, hear original, play/listen/approve/make dubs per language, autonomy note, revert re-voiced words, how: Editor.tsx:465-498 }
- { surface: V5, capability: Post tab: held flag + sign release, Virality parts + Why (reasons, track record), Why this moment + evidence links + comparable clip, how: Editor.tsx:529-557 }
- { surface: V5, capability: Post tab: pick hook, write own hook, how: Editor.tsx:558-568 }
- { surface: V5, capability: Hook trial: start (Trial 2 hooks first), why these two, running (how it works, Stop), result + Use the winning hook, trial autonomy popover, how: TrialField (Editor.tsx:611-643) }
- { surface: V5, capability: Cover: Juno's suggestion, pick 1 of 3 frames, cover text, YouTube title, how: CoverField (Editor.tsx:648-675) }
- { surface: V5, capability: Where it goes (networks), length/version off-spec notes, how: Editor.tsx:571-575 }
- { surface: V5, capability: Caption per network + Playbook checks, how: textarea + ed-checks (Editor.tsx:576-586) }
- { surface: V5, capability: See label and Sage campaign, how: Editor.tsx:587-592 }
- { surface: V5, capability: See Atlas's best free slots, how: Editor.tsx:593-597 }
- { surface: V5, capability: Ask Juno (free text or 6 preset asks) with reply + word diff, how: AskJuno dock (Editor.tsx:682-718) }
- { surface: V5, capability: Timeline: scrub ruler (drag, ←/→), trim handles snapped to words (drag, ←/→ by word), move B-roll (drag), zoom, cut count, how: Timeline.tsx:83-115 }
# V6 / V7
- { surface: V6, capability: Open clip in editor from Desk card, how: thumb button or "Review in the editor" (parts.tsx:91,98) }
- { surface: V7, capability: clip (paste link / latest video), clipWhy, clipBest, clipVersion, clipFind, clipTrial, clipRecut, clipHold, how: ⌘K bar + Chat replies with CTAs (agent.tsx:38-66, intents.tsx:58-223) }

patterns:
# page header
- { family: page header, variant: PageHead agent + 2 btns, file: Page.tsx:38-41, primitive: PageHead }
- { family: page header, variant: editor toolbar header (back icon, Mark, inline-edit title, status, score, stats, undo/redo, acts), file: Editor.tsx:87-113 + video.css:201-206, primitive: local; back is <Link className="btn ghost sm icon"> hand-rolled }
- { family: page header, variant: source detail head (back link + h2 + 7-item "·" meta), file: Sources.tsx:149-153 + video.css:141, primitive: local }
# tabs/segmented
- { family: tabs/segmented, variant: module tabs Clips·Sources, file: Page.tsx:44, primitive: Tabs }
- { family: tabs/segmented, variant: inspector tabs (5-6), file: Editor.tsx:325, primitive: Tabs }
- { family: tabs/segmented, variant: mobile pane tabs wrapped in extra role=tablist div (nested tablist), file: Editor.tsx:114-116, primitive: Tabs }
- { family: tabs/segmented, variant: Seg as view switch (version All/per network), file: Editor.tsx:122, primitive: Seg }
- { family: tabs/segmented, variant: Seg as form value (aspect, font, position, per line, lang, music, find length/count), file: Editor.tsx:129,354,356,358,362,445; Sources.tsx:188-189; BrandKit.tsx:73,83, primitive: Seg }
# filters+counts
- { family: filters+counts, variant: state Filters + source Menu in local vq-bar, file: Page.tsx:315-320, primitive: Filters + Menu (bar local) }
- { family: filters+counts, variant: Filters look used for action chips (raw button.filter), file: Editor.tsx:717, primitive: local (misuse of .filter) }
# list/processing queue
- { family: list/processing queue, variant: Needs you pile, file: Page.tsx:187, primitive: NeedsStack }
- { family: list/processing queue, variant: vertical clip tile grid, file: Page.tsx:324 + video.css:88, primitive: local }
- { family: list/processing queue, variant: 16:9 source card grid, file: Sources.tsx:114, Page.tsx:323, primitive: local }
- { family: list/processing queue, variant: horizontal clip thumb strip, file: Sources.tsx:169, primitive: local }
- { family: list/processing queue, variant: transcript lines with in-clip band, file: Sources.tsx:210-225, primitive: local }
# object row
- { family: object row, variant: ed-list label|action rows (bordered top), file: Editor.tsx:398,438,441,470-487,496,589-590,595,626,631; Sources.tsx:196, primitive: local }
- { family: object row, variant: tr-line button row (mono time, speaker, text), file: Sources.tsx:217, primitive: local }
- { family: object row, variant: dead dq-row/vq-list (no TSX user anywhere), file: video.css:31-51, primitive: local dead CSS }
# object card
- { family: object card, variant: ClipCard vertical tile with decide.compact foot, file: Page.tsx:93-116, primitive: local + .decide }
- { family: object card, variant: SourceCard 16:9, file: Sources.tsx:20-56, primitive: local }
- { family: object card, variant: NeedClip / NeedSource, file: Page.tsx:192-258, primitive: NeedCard }
- { family: object card, variant: ClipPreview well, file: parts.tsx:84-102, primitive: local (.well) }
- { family: object card, variant: tool cards "card pad stack" (Add a video, Find clips about…, People on screen, state card), file: Sources.tsx:75,155,180,194, primitive: local }
- { family: object card, variant: src-transcript card with sticky card-head, file: Sources.tsx:205-206, primitive: local (.card-head) }
- { family: object card, variant: editor panels (transcript, stage, inspector, timeline) bordered, file: video.css:209, primitive: local }
# object sheet/panel
- { family: object sheet/panel, variant: settings Sheet (not an object sheet), file: Page.tsx:50-55, primitive: Sheet }
- { family: object sheet/panel, variant: full-page editor instead of object panel; no Ask/Props/Activity pieces, file: Editor.tsx:86-140, primitive: local }
# modal
- { family: modal, variant: none, file: -, primitive: - }
# popover/menu/dropdown
- { family: popover/menu/dropdown, variant: Not now ▾ (Back tomorrow + Dismiss: why? reasons), file: Page.tsx:62-71 (used Editor.tsx:106), primitive: Menu }
- { family: popover/menu/dropdown, variant: separate "Back tomorrow" btn + "Dismiss ▾" menu (same capability, other shape), file: Page.tsx:224-227, primitive: Btn + Menu }
- { family: popover/menu/dropdown, variant: source picker ▾, file: Page.tsx:318, primitive: Menu }
- { family: popover/menu/dropdown, variant: InfoPop "N to check" / "How it works" / "Hook trials: Draft", file: Page.tsx:109,210; Editor.tsx:625,641, primitive: InfoPop }
# buttons
- { family: buttons, variant: primary orange routine CTA "Add a video", file: Page.tsx:40, primitive: Btn primary (should be blue per rule) }
- { family: buttons, variant: primary in tray / head (Send to Atlas, Release signed, Recut, Retry, Make clips, Re-voice), file: Page.tsx:217-220,251-252; Editor.tsx:109,226, primitive: Btn primary }
- { family: buttons, variant: secondary sm/xs, file: Editor.tsx:200-201,208,214,413,441,471-484; Sources.tsx:45,48,199, primitive: Btn }
- { family: buttons, variant: ghost text, file: Page.tsx:39,292,296; Editor.tsx:202,215-217,253-254,289,364,414,467,627; Sources.tsx:85, primitive: Btn ghost }
- { family: buttons, variant: icon ghost (undo, redo, play), file: Editor.tsx:101-102,126, primitive: Btn icon }
- { family: buttons, variant: Btn with agent Mark inside ("Juno's version"), file: Editor.tsx:156, primitive: Btn + Mark }
- { family: buttons, variant: link-btn tertiary (Start earlier, shots, chapters, See clips, scheduled, evidence ↗, Review in editor), file: Editor.tsx:232,251,398,554-555; Sources.tsx:51,149,208,216; Page.tsx:301,307; parts.tsx:98, primitive: base .link-btn (raw <button>/<Link>) }
- { family: buttons, variant: raw custom buttons (ed-w word, tr-line, cover-pick, tl-handle, tl-broll, clip-preview-thumb), file: Editor.tsx:242,661; Sources.tsx:217; Timeline.tsx:100-101,109; parts.tsx:91, primitive: local (legit custom controls) }
# decision choice
- { family: decision choice, variant: choice-row radio cards (framing, hook), file: Editor.tsx:382-388,559-563 + video.css:267-271, primitive: local (duplicates base .choice/.options) }
- { family: decision choice, variant: tpl visual radio cards, file: BrandKit.tsx:17-25 + video.css:161-166, primitive: local }
- { family: decision choice, variant: cover-pick frame radios, file: Editor.tsx:659-665, primitive: local }
- { family: decision choice, variant: swatch radios, file: BrandKit.tsx:29-40, primitive: local }
- { family: decision choice, variant: "suggests-acts" div without Suggests head (Fix it, Recut from, Apply, Trial 2 hooks), file: Editor.tsx:208,291,417,637, primitive: local half of Suggests }
- { family: decision choice, variant: full Suggests (Use the winning hook), file: Editor.tsx:632, primitive: Suggests }
# pills/status
- { family: pills/status, variant: Pill caution Held / Below usual + text, file: Page.tsx:212-213; Editor.tsx:94-95, primitive: Pill }
- { family: pills/status, variant: Pill alert Failed + Why, file: Page.tsx:249; Sources.tsx:44, primitive: Pill }
- { family: pills/status, variant: Pill ok "Playing" as state in a list, file: Editor.tsx:471,481, primitive: Pill }
- { family: pills/status, variant: Pill neutral/ok status word, file: Editor.tsx:96; Page.tsx:306, primitive: Pill }
- { family: pills/status, variant: ScoreBadge "Virality NN" text, tinted only when high, file: parts.tsx:79-81 + video.css:27-29, primitive: local }
- { family: pills/status, variant: ScoreBadge on media (dark rounded overlay) — media exception, file: video.css:79-81,121-122, primitive: local }
- { family: pills/status, variant: ed-pause caution-wash pill in text, file: Editor.tsx:246 + video.css:228, primitive: local }
- { family: pills/status, variant: ✓/! glyph check list, file: Editor.tsx:583 + video.css:287-289, primitive: local }
- { family: pills/status, variant: plain-text tags "Edited", "FR DE", file: Page.tsx:107-108, primitive: local }
# KPI/named metric
- { family: KPI/named metric, variant: AgentBrief 3 stats, file: Page.tsx:161-165, primitive: AgentBrief }
- { family: KPI/named metric, variant: ed-results dl grid 6 numbers, file: Editor.tsx:276-283 + video.css:363-366, primitive: local (dup Metrics/.stat) }
- { family: KPI/named metric, variant: inline "Nk views · x% engagement · y% retention", file: Page.tsx:306; Editor.tsx:98, primitive: local }
- { family: KPI/named metric, variant: big proof number (t-xl), file: Page.tsx:173-175,233 + video.css:60-61, primitive: local }
- { family: KPI/named metric, variant: Virality total t-2xl + part bars, file: Editor.tsx:537-549 + video.css:275-284, primitive: local }
- { family: KPI/named metric, variant: "n of 5 clips sent this week" in meta, file: Sources.tsx:152, primitive: local }
# charts
- { family: charts, variant: Spark in brief, file: Page.tsx:163, primitive: charts Spark }
- { family: charts, variant: LineChart retention, file: Editor.tsx:274, primitive: charts LineChart }
- { family: charts, variant: local ed-bar progress bars, file: Editor.tsx:541 + video.css:283-284, primitive: local }
# empty state
- { family: empty state, variant: Empty scene, file: Page.tsx:325; Sources.tsx:113,135; Editor.tsx:35, primitive: Empty }
- { family: empty state, variant: muted sentence empties, file: Editor.tsx:363,443,497; Timeline.tsx:107, primitive: local }
- { family: empty state, variant: NeedsStack empty line, file: Page.tsx:187, primitive: NeedsStack }
- { family: empty state, variant: "upload again" dark box, file: Sources.tsx:165; Player.tsx:135, primitive: local (media) }
# loading
- { family: loading, variant: Thinking, file: Sources.tsx:156,191; Editor.tsx:479,706, primitive: Thinking }
- { family: loading, variant: phase + % + local .progress bar, file: Sources.tsx:40-42 + video.css:52-53, primitive: local }
# error
- { family: error, variant: .field-error with icon, file: Sources.tsx:82,158 + video.css:138-139, primitive: local }
- { family: error, variant: Pill + Why, file: Sources.tsx:44, primitive: Pill+Why }
- { family: error, variant: muted "Can't trial it now: …", file: Editor.tsx:637, primitive: local }
# undo/inline confirm
- { family: undo/inline confirm, variant: editor-local history undo/redo + ⌘Z, file: Editor.tsx:68,101-102; slice.ts:724-732, primitive: local }
- { family: undo/inline confirm, variant: dock notice Undo after send/not now/dismiss, file: slice.ts:204,746,755, primitive: ActionDock (via notify) }
- { family: undo/inline confirm, variant: inline reverse buttons (Keep the pauses, Undo framing, Remove the release, Revert, Stop the trial), file: Editor.tsx:202,414,496,627; Sources.tsx:199, primitive: local }
- { family: undo/inline confirm, variant: lock-confirm form for Change the words, file: Editor.tsx:220-229, primitive: local (not InlineConfirm) }
# toasts
- { family: toasts, variant: none local; notify() into the dock, file: slice.ts:172,204,602,746,755,767,791,808,825,833,840,847, primitive: ActionDock }
# bulk action bar
- { family: bulk action bar, variant: none; "Send N to Atlas" as NeedsStack header action instead of selection+BulkBar; dead selection CSS .vc-check/.vc-card.picked, file: Page.tsx:188; video.css:82-84,90, primitive: - }
- { family: bulk action bar, variant: word-selection toolbar ed-sel, file: Editor.tsx:211-219 + video.css:212, primitive: local }
# form/field
- { family: form/field, variant: Field (ed-field + ed-label 600 ink), file: Editor.tsx:316-318 + video.css:262-263, primitive: local (dup base .field) }
- { family: form/field, variant: base .field/.label, file: BrandKit.tsx:82, primitive: base }
- { family: form/field, variant: kit-row label left / control right, file: BrandKit.tsx:72-73,83 + video.css:160, primitive: local (name collides advocacy.css:25) }
- { family: form/field, variant: CommitRange slider (label/value/range), file: Editor.tsx:304-314 + video.css:264-266, primitive: local }
- { family: form/field, variant: add-link input+button row, file: Sources.tsx:77,182; Editor.tsx:224,564,713 + video.css:137, primitive: local }
- { family: form/field, variant: check-row checkbox, file: BrandKit.tsx:90; Editor.tsx:572 + video.css:140, primitive: local }
- { family: form/field, variant: Switch, file: Editor.tsx:130,360-361,392,433-436,446,466; BrandKit.tsx:74,78-81; Sources.tsx:100-101, primitive: Switch }
- { family: form/field, variant: inline-edit title input, file: Editor.tsx:91 + video.css:204-206, primitive: local }
- { family: form/field, variant: textarea caption per network, file: Editor.tsx:582, primitive: base .textarea }
# avatar/agent mark
- { family: avatar/agent mark, variant: Mark lg in PageHead/AgentBrief, file: Page.tsx:38,161, primitive: Mark }
- { family: avatar/agent mark, variant: Mark sm as line prefix (10+ times in editor), file: Editor.tsx:89,156,206,286,410,441,551,636,658,705; Sources.tsx:181; intents.tsx:91; agent.tsx:55, primitive: Mark }
# "Why?"/More info
- { family: "Why?"/More info, variant: Why popover, file: Page.tsx:214; Sources.tsx:44; Editor.tsx:94-95,538,636, primitive: Why }
- { family: "Why?"/More info, variant: always-open "Why this moment" sunk box, file: Editor.tsx:550-557 + video.css:285, primitive: local }
- { family: "Why?"/More info, variant: native title tooltips on words/frames/dubs, file: Editor.tsx:243,661; Page.tsx:107, primitive: local title= }
# section/section title
- { family: section/section title, variant: h2/h3 .section-title.flush, file: Sources.tsx:76,98,168,181,195; BrandKit.tsx:70,77,86, primitive: base }
- { family: section/section title, variant: Mark + <b> title row, file: Editor.tsx:551,705; Sources.tsx:181, primitive: local }
- { family: section/section title, variant: ed-label as section title inside inspector, file: Editor.tsx:316, primitive: local }
- { family: section/section title, variant: card-head h3 + count, file: Sources.tsx:206, primitive: base .card-head }
# "·" separators and metadata
- { family: "·" separators and metadata, variant: text " · " joins, file: Sources.tsx:152; Editor.tsx:98,438,478; Page.tsx:306, primitive: local }
- { family: "·" separators and metadata, variant: gap-separated meta (no ·), file: Page.tsx:105-110 (vc-meta), Sources.tsx:37 (vs-meta), primitive: local }
- { family: "·" separators and metadata, variant: NeedCard meta spans, file: Page.tsx:206-211,248, primitive: NeedCard }
# media exception (noted, not counted)
- { family: media (exception), variant: .cap-*, .frame-*, .cover-text, .clip-thumb-len, .vc-score overlay, .cap-sample gradient #3a4a3a/#1e2a35, .frame-hook #fff/#111, rgba overlays, file: video.css:9,13,22,79-81,167,177-191,236-257, primitive: media tokens --media-*/--on-media }

hierarchy:
- { surface: V1, problem: two orange primaries on screen at rest (PageHead "Add a video" + NeedCard primary), routine CTA in orange, evidence: Page.tsx:40,217-220, lead: "Add a video" secondary or blue; orange only on Juno's suggestion }
- { surface: V1, problem: "Send N to Atlas" (the batch decision) is a small secondary in the pile header, weaker than the one-clip primary, evidence: Page.tsx:188, lead: make batch the Suggests primary when Juno's go-batch >1 }
- { surface: V1, problem: clip tile foot uses the sunk .decide tray for pure info (scheduled link, views), so info looks like a decision, evidence: Page.tsx:113,301,306, lead: tray only when there is an action; info as "·" meta }
- { surface: V1, problem: NeedClip meta packs networks, source, Virality and "N to check" at one weight; Virality (a key named metric) reads as metadata, evidence: Page.tsx:206-211, lead: Virality next to proof in body }
- { surface: V5, problem: editor header has ~12 items at similar weight (back, Mark, title, status pill, score, stats, undo, redo, Not now, Release, Recut, Send); held => primary Send disabled while the fixing action is a plain secondary, evidence: Editor.tsx:87-113, lead: status+reason left, undo/redo near the stage, one primary = the unblocking action }
- { surface: V5, problem: Post tab is one long scroll of ~11 blocks (held, score, why, hook, trial, cover, YT title, networks, captions xN, label/campaign, slots), the send-critical ones (held, captions checks) buried, evidence: Editor.tsx:528-598, lead: split Post into Post (captions/networks/slots) and Hook & cover; score parts behind Why }
- { surface: V5, problem: Juno's Mark repeated ~10x in one screen at sm size, each a different callout style, evidence: Editor.tsx:89,156,206,286,410,441,551,636,658,705, lead: one Suggests pattern per Juno proposal }
- { surface: V5, problem: transcript panel stacks tools, flag, selection toolbar and fix form above the words; the words (main object) get pushed down, evidence: Editor.tsx:199-230, lead: selection toolbar floating on words; tools in a More }
- { surface: V3, problem: meta line of 7 items incl. quota count at body weight; Find clips and People cards compete with the player, evidence: Sources.tsx:152,180-203, lead: quota as named figure; People as status on the clip strip }
- { surface: V4, problem: KitPreview + Watching side by side then long BrandKit; no hierarchy between "what Juno watches" and "how clips look", evidence: Page.tsx:52-53, lead: two sections with section titles in order Watching, Brand kit }

grouping:
- { surface: V5, issue: "framing/format split over 3 places: version Seg above frame, aspect Seg + Safe zones in transport, VersionBar under it, framing in Layout tab", evidence: Editor.tsx:122,129-132,376-403, lead: one Layout group (version, aspect, safe zones, framing) }
- { surface: V5, issue: "captions split: caption slip fix in transcript panel, styles in Captions tab, caption language in Captions but dubs in Audio, per-network caption text in Post", evidence: Editor.tsx:204-210,339-366,465-494,576-586, lead: language+dubs together; slip fixes surfaced in Captions too }
- { surface: V5, issue: "length/trim in 4 places: Start earlier/End later links, Start later/End sooner btns, timeline handles, Ask Juno 'Shorter'", evidence: Editor.tsx:232,251-255; Timeline.tsx:100-101; Editor.tsx:680, lead: trim controls grouped at transcript edges only }
- { surface: V5, issue: "hook material split: hook choice + trial + cover text in Post, hook card switch in Brand", evidence: Editor.tsx:558-570,435, lead: Hook group (hook, trial, hook card, cover) }
- { surface: V5, issue: "B-roll suggested in Brand tab but placed/moved in timeline (empty lane points to Brand)", evidence: Editor.tsx:437-444; Timeline.tsx:107, lead: suggest on timeline lane }
- { surface: V5, issue: "undo/redo (editing) sits between status and the send decision", evidence: Editor.tsx:99-111, lead: move to transport/timeline bar }
- { surface: V5, issue: "held reason in head (Pill+Why) and its fix (Release signed) in the actions cluster, repeated in Post tab flag", evidence: Editor.tsx:94,107,529-535, lead: one held banner with its fix }
- { surface: V1, issue: "same clip decision has two shapes: NeedCard = Back tomorrow btn + Dismiss ▾; editor = Not now ▾ (both)", evidence: Page.tsx:224-227 vs 62-71, lead: one ClipNotNow everywhere }
- { surface: V1/V2, issue: "add-a-video entry twice (PageHead btn -> Sources#add card always open on Sources)", evidence: Page.tsx:40; Sources.tsx:75-89, lead: popover from the PageHead button }
- { surface: V4/V5, issue: "brand kit (settings) and per-clip Brand/Captions use same controls with drifting options and labels (words/line 1-4 vs 1,2,3,4,6; 'Add an emoji after key words' vs 'Emoji after key words'; 'Fernway logo in the corner' vs 'Logo')", evidence: BrandKit.tsx:73-74,78; Editor.tsx:358,360,433, lead: share one CaptionsFields/BrandFields block }

simplify:
- { surface: V2, what: "Add a video card always open above the grid", lead: popover from "Add a video" (PageHead) }
- { surface: V5, what: "Ask Juno dock always visible under the inspector (input + 6 chips + last reply) eating inspector height", lead: fold to a single input; presets in popover }
- { surface: V5, what: "Virality parts bars + Track record always visible in Post", lead: popover behind ScoreBadge / Why }
- { surface: V5, what: "'Why this moment' + evidence list always open", lead: Why popover (rich, sources) }
- { surface: V5, what: "autonomy sentences (Translate and dub set to X…) always visible in Audio", lead: InfoPop like Hook trials (Editor.tsx:641) }
- { surface: V5, what: "Label and campaign + Atlas slots (read-only info) in Post", lead: fold into a Details/More }
- { surface: V5, what: "ed-results 6 numbers + curve + caption line", lead: keep 3 named, rest in popover }
- { surface: V5, what: "Start one sentence later/End one sentence sooner row", lead: More on the extend links }
- { surface: V3, what: "People on screen card always open", lead: status on clips + popover }
- { surface: V3, what: "sample-transcript disclaimer paragraph", lead: InfoPop }

local_duplicates:
- { local: Field (.ed-field/.ed-label), file: Editor.tsx:316 / video.css:262-263, duplicates: base .field/.label }
- { local: .choice-row/.choices, file: Editor.tsx:384,561 / video.css:267-271, duplicates: base .choice/.options (decision choice) }
- { local: .ed-results dl, file: Editor.tsx:276 / video.css:363-366, duplicates: ObjectPanel Metrics (.obj-metrics) / base .stat }
- { local: .ed-list label|value rows (Label, Campaign), file: Editor.tsx:588-591, duplicates: ObjectPanel Props (.obj-props) }
- { local: .ed-flag (Mark + text + acts), file: Editor.tsx:205,409,530 / video.css:361, duplicates: Suggests / ObjectPanel Ask }
- { local: <div className="suggests-acts"> without head, file: Editor.tsx:208,291,417,637, duplicates: Suggests }
- { local: .ed-why sunk box, file: Editor.tsx:550 / video.css:285, duplicates: Why (popover) }
- { local: .ed-chips raw button.filter for actions, file: Editor.tsx:717 / video.css:292-293, duplicates: Filters look (state filter) misused; should be Btn ghost sm }
- { local: Link className="btn ghost sm icon", file: Editor.tsx:88, duplicates: Btn icon }
- { local: Change-the-words lock form, file: Editor.tsx:220-229, duplicates: InlineConfirm }
- { local: editor undo/redo + ⌘Z listener, file: Editor.tsx:64-76, duplicates: ActionDock ⌘Z (Feedback.tsx:196-206). Both listen on window and the dock ignores defaultPrevented: after "Send to Atlas" from the editor a ⌘Z likely fires video/undo AND core/undo (unverified at runtime) }
- { local: Not now menu vs Back tomorrow + Dismiss menu, file: Page.tsx:62-71 vs 224-227, duplicates: each other (one ClipNotNow) }
- { local: .src-head + back link, file: Sources.tsx:149-153, duplicates: PageHead / Sheet meta line }
- { local: .vq-bar, file: Page.tsx:315 / video.css:33-34, duplicates: filters row layout (other modules' filter bars) }
- { local: .ed-sel word toolbar, file: Editor.tsx:212, duplicates: BulkBar (deliberately inline; keep, note) }
- { local: .progress, file: Sources.tsx:42 / video.css:52-53, duplicates: none in src/ui; base has .stackbar/.hbar }
- { local: dead CSS .dq-row/.dq-rows/.dq-*/.vq-list/.vq-list-head/.vc-check/.vc-card.picked, file: video.css:31-51,82-84,90, duplicates: Selection/BulkBar remnants; no TSX user in repo }
- { local: .kit-row, file: video.css:160, duplicates: name collision with advocacy.css:25 (.kit-row link row); global CSS so both rules apply to both }
- { local: ScoreBadge, file: parts.tsx:79, duplicates: none (named metric chip); keep, decide Pill vs text }
- { local: Desk styles .clip-thumb too, file: desk/today.css, duplicates: n/a (cross-module coupling to keep in mind) }
- { local: outside consumers of video code, file: publishing/Bulk.tsx:27 (versionOf), library/slice.ts:9, insights/needs.test.ts:5, agent.tsx previews -> Desk, duplicates: n/a (constraints for merges) }

base_css_owned: []
# checked: every class used in video TSX that exists in base.css (.decide/.decide.compact, .suggests-acts, .link-btn, .section-title, .card-head, .well, .field, .chip, .filter…) has users in other modules. Video-only selectors all live in video.css.
