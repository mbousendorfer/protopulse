# UI ledger

Rewritten by the UI cohesion pass (2026-12-04), from zero. One line per surface, from the 8 lot audits
(`design-plans/ui-cohesion/audit/*.md`). Status: `todo` → `done (#PR)` when the lot's PR is merged. The lot plans are
`design-plans/ui-cohesion/<lot>.md`; the rules are `design-plans/consistency-matrix.md`.

## A desk

| id | route | files | goal | status |
|---|---|---|---|---|
| desk | / (?card=<id> deep link) | Desk.tsx widgets.tsx Detail.tsx parts.tsx Batch.tsx Evidence.tsx Thread.tsx Day1.tsx keys.ts today.css desk.css | clear what needs Sam this morning, one item at a time, from a list + detail pane | todo |
| desk-day1 | / while s.phase==='day1' | Day1.tsx widgets.tsx(Band) Desk.tsx | see what the team started and finish the 4-5 activation steps | todo |
| focus | /focus | Focus.tsx focus.css + Detail/Row/Progress/AllClear from Desk | process Needs you full screen with the keyboard only | todo |
| desk-thread | sheet over / (Discuss) | desk/Thread.tsx (imports chats.css) | ask the agent why / tell it what to change on one card, turn a don't into a Playbook rule | todo |
| chats | /chats, /chats/:id | chats/Page.tsx Thread.tsx slice.ts respond.ts chats.css | ask or brief the team in plain words and act on its card answers | todo |
| activity | /agents/activity?agent=&status= (/activity redirects, main.tsx:35); header+tabs owned by AgentsLayout (agents/Agents.tsx:32-37) | activity/Activity.tsx activity.css | check what agents did and undo/redo what is still reversible | todo |

## B inbox

| id | route | files | goal | status |
|---|---|---|---|---|
| S1-list | /inbox (?view= ?label= ?sort= + filter params) | Page.tsx:257-405, parts.tsx | see what came in, narrow it, and act on one or many conversations | todo |
| S2-needs | /inbox (band above list, hidden while a conversation is open) | Page.tsx:268-281, Page.tsx:412-459 (NeedConvCard), ui/AgentPage NeedsStack | clear what Nova waits on Sam for, one card at a time | todo |
| S3-panel | /inbox/:id | Page.tsx:544-961 (ConversationPanel, AssignNote, HistoryTab, ContactTab, ProductFound) | read one conversation and send / decide / moderate it | todo |
| S4-rules | /inbox?rules=1 | RulesSheet.tsx, rules.ts | set what Nova does alone on arrival, and response targets | todo |
| S5-saved | /inbox?saved=1 | SavedSheet.tsx, saved.ts | manage the team's saved replies | todo |
| S6-labels | /inbox?labels=1 | LabelsSheet.tsx | rename / delete / add labels everywhere | todo |
| S7-cmdk | ⌘K bar + Chat (no own screen) | agent.tsx:50-171, filters.ts:58-85 | reach a conversation, a rule or a filtered list by asking | todo |

## C publishing

| id | route | files | goal | status |
|---|---|---|---|---|
| pub-landing | /publishing | P/Page.tsx:42-137 P/Needs.tsx | see what Atlas needs from Sam this week and clear it in place | todo |
| ideas | /publishing (show=ideas) | P/Ideas.tsx:187-246 | pick which of Atlas's ideas become posts | todo |
| idea-panel | /publishing/ideas/:id | P/Ideas.tsx:297-485 | judge one idea (why, the post) and redirect or schedule it | todo |
| drafts | /publishing?show=drafts | P/DraftsList.tsx | finish or file drafts and schedule the ready ones | todo |
| topics | /publishing?show=topics | P/TopicsList.tsx | hand Echo's rising topics to Atlas or ignore them | todo |
| plan-review | /publishing/plan | P/Plan.tsx | approve next week's plan as a set, partially, or ask for changes | todo |
| calendar | /publishing/calendar (week/month/list) | P/Page.tsx:146-501 | see and move what goes out when | todo |
| day-timeline | ?day=<ts> sheet | P/Page.tsx:299-336 | read one day (posts, notes, Atlas's reading) | todo |
| post-panel | ?post=<id> sheet (also in Insights) | P/Bulk.tsx:211-437 | decide what a post waits on, check it, edit its details | todo |
| bulk-dialogs | modals from bulk bar / post panel | P/Bulk.tsx:44-169 | act on N posts at once | todo |
| queues | /publishing/queues sheet | P/QueuesTab.tsx | keep recurring slots right and filled | todo |
| composer | /publishing/new, /publishing/post/:id | P/Composer.tsx P/ComposerParts.tsx P/Previews.tsx | write a post once and send it to the right profiles at the right time | todo |
| media | /publishing/media (?for= ?check=1) | L/Library.tsx:18-319 | find, file and check visuals for posts | todo |
| media-sheet | media item sheet (state) | L/Library.tsx:219-316 | describe, file, check one asset and see where it is used | todo |
| cmdk-intents | ⌘K / Chat | P/agent.tsx L/intents.tsx | brief Atlas/Juno in a sentence (no screen) | todo |

## D insights

| id | route | files | goal | status |
|---|---|---|---|---|
| IN-landing | /insights (+ /insights/reports) | insights/Page.tsx l.47-201 | see what Iris flags today (anomalies, report to approve) and decide on it in place | todo |
| IN-closed | /insights?show=closed | Page.tsx l.157-175 | review / reopen handled anomalies | todo |
| IN-report | /insights/reports/:id (+ ?view=read, print) | Page.tsx l.268-394, StudioPanels.tsx | read a sourced report, shape it (Studio), share it with Claire | todo |
| IN-explore | /insights/explore | Page.tsx l.396-533 | read performance over a period/network and find the posts behind it | todo |
| IN-audience | /insights/audience | AudienceTab.tsx | know who follows and brief Atlas when audience ≠ content | todo |
| IN-roi | /insights/roi | RoiTab.tsx | see which network/campaign/post sells, pass the fact to Sage | todo |
| IN-alerts | /agents/iris?tab=alerts | agent.tsx l.315-320, alerts.tsx (AlertsTable also rendered by Echo, listening/agent.tsx:214) | set when Iris raises an anomaly | todo |
| IN-cmd | ⌘K / Chat | agent.tsx intents | ask Iris numbers/reports without opening Insights | todo |
| AD-advocates | /strategy/advocates | advocacy/Advocates.tsx l.20-167 | manage who shares Fernway's posts (invite, file in lists) | todo |
| AD-sheet | sheet over /strategy/advocates | Advocates.tsx l.169-219 | edit one advocate and see their results | todo |
| AD-lists | /strategy/advocates/lists | Advocates.tsx l.221-294 | shape diffusion lists | todo |
| AD-board | /strategy/advocates/leaderboard | Advocates.tsx l.296-316 | see who shares most | todo |
| AD-kitlist | /strategy (section under Campaigns) | Kits.tsx l.36-79 | see advocacy campaigns by status, ask Sage for one | todo |
| AD-kit | /strategy/advocacy/:id[/performance//audience] | Kits.tsx l.81-245 | approve & send a kit, then follow its results and remind advocates | todo |

## E listening

| id | route | files | goal | status |
|---|---|---|---|---|
| L0-landing | /listening and /listening/mentions (index) | Page.tsx:35-75, Needs.tsx:48-80 | see what Echo needs from Sam (brief + Needs you pile), then the mention feed | todo |
| L1-needs | (band on every tab root, hidden on sub-pages Page.tsx:49) | Needs.tsx:69-268 | decide each waiting item on the card (spike, competitor move, mentions batch, creator, trend) | todo |
| L2-mentions | /listening/mentions?sentiment&product&search&topic | Page.tsx:317-518 | triage the feed — read, answer via Nova, hide, tag, correct sentiment | todo |
| L3-mention-sheet | Mentions + local openId | Page.tsx:468-515 | decide one mention (reply/Atlas) and fix its sentiment/tags | todo |
| L4-searches-sheet | ?searches=manage | Page.tsx:599-652 | manage the 15 search slots (new/edit/pause/delete) | todo |
| L5-search-scope | ?search=<id>[&topic=] | Page.tsx:381-396,546-578 | read one search (volume, negative share, Echo's read, topics) and export it | todo |
| L6-report-modal | Mentions › Export search | Page.tsx:520-544 | pick sections, download .md or send to Claire | todo |
| L7-tags-modal | Mentions › product/tag menu › Manage tags… | Page.tsx:703-726, tags.ts | edit tags and their auto rules | todo |
| L8-benchmark | /listening/competitors[?net=] | Page.tsx:136-225,654-700, Overview.tsx | compare Fernway with tracked rivals (all networks or one) | todo |
| L9-event | /listening/competitors/:id | Page.tsx:78-134 | pick a counter-move for one competitor event | todo |
| L10-profile | /listening/competitors/profile/:cid | Page.tsx:227-305 | understand one rival vs Fernway, answer its open move | todo |
| L11-manage-competitors | /listening/competitors/manage | Manage.tsx | add/edit/pause/remove watched rivals, accept Echo's suggestions | todo |
| L12-watching | /listening/watching | Needs.tsx:271-280,319-362 | see creators/trends Echo follows without asking, act if wanted | todo |
| L13-done | /listening/done | Needs.tsx:271-315 | see what was decided, reopen dismissals | todo |
| L14-creator-sheet | any /listening*?c=<handle> | Needs.tsx:365-406 | decide a collab with one creator | todo |
| L15-echo-alerts | /agents/echo?tab=alerts | agent.tsx:210-253 (+ features/insights/alerts AlertsTable) | set when Echo raises mention alerts and their sensitivity | todo |
| L16-cmdk-chat | ⌘K bar / Chat | agent.tsx:32-208 | answer listening questions with screen numbers + CTAs | todo |

## F strategy

| id | route | files | goal | status |
|---|---|---|---|---|
| S-landing | /strategy, /strategy/campaigns, /strategy/pillars (band above tabs) | Page.tsx:40-68, 106-144, 213-365 | See what Sage needs from me now (plans, adjustments, moments, proposals, kits, Desk cards) and decide each in place | todo |
| S-campaigns | /strategy (Campaigns tab) | Page.tsx:146-211, 367-392 | See how each campaign is doing at a glance and open the one that matters | todo |
| S-brief | /strategy/new (?brief=&auto=1) | Page.tsx:394-584 | Turn a two-line brief into a campaign plan, answering Sage's one question | todo |
| S-campaign | /strategy/campaigns/:id (states review / live / done) | Page.tsx:586-819 | Review: approve / change / discard the plan. Live: check trajectory and accept Sage's adjustments. Done: read the recap | todo |
| S-pillars | /strategy/pillars | Page.tsx:821-937 | Check the content mix and weekly cadence against targets and adjust them | todo |
| S-cmdk | ⌘K bar + agent chat (no screen) | agent.tsx | Ask Sage about campaigns, pillars, advocates, brand; brief a campaign | todo |
| S-adv-OUT | /strategy/advocates/*, /strategy/advocacy/:id(/:tab), KitList on Campaigns tab | src/features/advocacy/{Advocates,Kits}.tsx (mounted at Page.tsx:21-22,59-63,163) | NOT IN LOT, NOT INVENTORIED — orchestrator must confirm an advocacy lot covers it | todo |
| S-preview-OUT | PreviewBlock inside DeskNeed | src/features/desk/parts (Page.tsx:15,235) | NOT IN LOT — desk lot owns it | todo |

## G video

| id | route | files | goal | status |
|---|---|---|---|---|
| V1-clips | /video | [Page.tsx, parts.tsx, Sources.tsx(SourceCard)] | Decide the clips Juno left for Sam (send, release, recut, start a video), then follow what is being made, on trial, later, sent and published. | todo |
| V2-sources | /video/sources | [Sources.tsx] | Add a video (link or file) and see every source video with its state. | todo |
| V3-source-detail | /video/sources/:id | [Sources.tsx SourceDetail] | Read one video: its picked moments, ask Juno for more clips on a topic, clear people on screen. | todo |
| V4-settings | /video/settings (Sheet; /video/brand redirects, Page.tsx:33) | [Page.tsx:50, BrandKit.tsx, Sources.tsx Watching] | Set once what Juno watches and the brand kit every clip gets. | todo |
| V5-editor | /video/clips/:id | [Editor.tsx, Player.tsx, Timeline.tsx, BrandKit.tsx pickers, parts.tsx] | Check and fix one clip, then send it to Atlas (or read its results once published). | todo |
| V6-desk-preview | / (Desk card preview) | [parts.tsx ClipPreview, agent.tsx previews] | See which clip a Desk card is about and jump to the editor. | todo |
| V7-cmdk-chat | ⌘K / Chats | [agent.tsx clip intent, intents.tsx] | Ask Juno about clips in words (why held, best, version, find, trial, recut, retention). | todo |

## H team & shell

| id | route | files | goal | status |
|---|---|---|---|---|
| shell | all except /focus, /onboarding | [src/app/Shell.tsx, base.css .app/.rail/.top] | Move between departments and see at a glance where something needs Sam. | todo |
| agents-team | /agents | [Agents.tsx Team/AgentCard, AgentDecisions.tsx] | Decide autonomy requests and check each agent's state and trust. | todo |
| agent-profile | /agents/:id(?tab=how/record/alerts) | [Agents.tsx AgentProfile/HowItWorks/Record, autonomy.tsx] | Tune what one agent does alone and check its record. | todo |
| shared-rules | /agents/rules(?section=&agent=) | [SharedRules.tsx, rules.css] | Keep the Playbook right: decide proposed rules, edit rules, words, voice, brand. | todo |
| escalation | /agents/escalation(?agent=) | [Escalation.tsx] | Set what is always raised to a person and who decides it. | todo |
| command-bar | overlay, ⌘K | [CommandBar.tsx, command.css] | Ask, brief an agent or jump anywhere in one line. | todo |
| settings | /settings(?tab=accounts/notifications/profile) | [settings/Page.tsx, settings.css] | Keep profiles connected and set notifications and profile. | todo |
| bell | top-bar popover | [Shell.tsx Notifications, bell.ts, bell.css] | See what agents flagged outside the Desk, undo or jump. | todo |
| moderator | sheet, ⇧D (tester only) | [Moderator.tsx, moderator.css] | Drive the demo clock, scenarios and tester log. | todo |
| onboarding | /onboarding/signup/about/team-org/connect/playbook/team/results | [onboarding/*.tsx, onboarding.css] | Get a trial from signup to a working team and honest first results. | todo |
