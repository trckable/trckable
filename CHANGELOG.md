# Changelog

All notable changes to trckable are written down here. Versions follow
[Semantic Versioning](https://semver.org): the `VERSION` file is the one
source, and the server, the tracker and the npm package always carry it.
Every release is tagged `vX.Y.Z` and gets a section here before it ships.
Changes not released yet are one-line files in `changes/` (see
`changes/README.md`); `pnpm release X.Y.Z` compiles them, with whatever stands
under Unreleased, into the release section.

## Unreleased

## 0.12.1 (23 Dec 2026)

- On a phone, a card's More menu no longer closes by itself while the page behind it is still loading.
- A site's timezone can be set on a server that has no timezone list of its own, like a bare Linux install.

## 0.12.0 (23 Dec 2026)

- The chart's hover card is easier to read: the change as a tag, a bar against the same day before, and icons for signups and sales.
- The chart's hover card waits for the mouse: point at a day, move to the card and click it to open that day.
- Explore's chart writes money in your currency: with Money chosen, its scale showed cents, so $2,500 read as 250k.
- The Money chart writes $0 once on its scale when nothing was sold; it was there twice.
- Explore's Money and Signed up charts draw the days without a sale or a signup as 0, from the first day with visitors; they were left empty before.
- Hover over Explore's chart for that hour or day, and click it to see where those people came from, their countries, pages and devices.
- The shortcuts list says Explore where it said Briefing, and no longer lists the Replay key, which did nothing.
- Customers are a tab of Explore's Goals card: the five who paid most. A click opens that customer, and Details lists everyone.
- Explore's numbers keep their size on a site with only two or three of them, instead of stretching across the page.
- Explore is one page: four numbers, a chart and four cards with tabs. Click a row to filter everything, Details for the full list (with a world map for countries and cities), More for the other tables. Every old address still opens the right table.
- The Explore button always opens the one page, notes work there on a site without a visit yet, and on a phone the date button is clear of the header.
- One sentence above Explore's numbers says the change most worth knowing, and says nothing when there is none.
- The funnel editor removes any step, the suggested ones too, while two are left, and steps you add are kept when you save the funnel.
- Explore is one page: "See it in Explore" from a busy moment, and old What changed links, open it with the moment marked on the chart.
- The server's and the dashboard's packages are up to date.
- The Wrapped chip in the header has the same size and look as the Share and Search buttons.

## 0.11.0 (16 Dec 2026)

- The Add a site dialog is shorter, 620 px instead of 680 px, with less empty space; every step and every install tab still fits without scrolling.
- Mark all read in the bell now sticks, however long the list: it stays read after you go to another page or reload, and if it cannot be saved you are told.
- Share: Brand searches counts your domain's name on its own, and when no one searches it yet, the tile opens Seen in Google
- Share: the Brand searches card stays in Sources, greyed out with what it still needs, instead of disappearing
- Share: a brand name entered as a domain (kalendarfestash.com) counts searches for the name alone
- The Brand name setting under Search Console suggests up to three names people really search Google for the site by, taken from its Search Console queries; one click uses one.
- Share: the Brand searches card says when Google has no searches for the brand name, and its reasons fit the tile
- Share: the Brand searches card says plainly when no one searched Google for the name yet
- Live's globe keeps its colours: the land no longer turns the same grey as the sea now and then.
- Live's globe no longer turns all grey now and then: a country on the globe's edge is closed the short way round.
- Live's globe stays still: a pin pulses only when someone opens a page or reaches a goal, not each time the list refreshes.
- With Compare set to Off, the overview cards show their numbers alone: no change against an earlier period, no "too little before to compare" note and no red tint.
- Live's globe view is one screen: a 3D or flat map with visitors as faces and the countries they are in tinted, Rooms for the pages people are on, and an Activity strip, with a "new" badge on people first seen today.
- In the share dialog you can pick which small numbers show under the chart of the People picture, up to three, in the order you pick them.
- Share: pick the period and size from two tidy menus, with our own calendar.
- Explore → Sources opens with Google's details already open under its row, so it is clear there is more to see. With payments connected, the All sources table ends with a "Revenue by source" link that opens Sources that pay.
- A traffic surge on one site no longer slows the dashboard for everyone: surge checks run once a minute in the background, reads of the analytics store queue instead of piling up, and who you are signed in as is read without waiting for writes.
- Wrapped: in December and January each site gets a year-in-review story of eight slides, with every slide saved as a post or square picture or shared

## 0.10.0 (3 Dec 2026)

- Every visit says how it opened your site: Desktop, iOS browser, iOS app, Android browser, Android app, or a social app. Overview shows how many used your app, Explore's Devices gets a "How they open it" bar you can filter by, and apps that hide what they are (Expo, Ionic Portals, Tauri, Electron, or any web view) are found, or told with `app`, `inApp()` or `?app=1`. `data-app` now also counts a desktop visit, shown as "Desktop app".
- Live: a new visitor row glows for its own two seconds; on a busy site, later visits no longer keep earlier rows glowing.
- Share cards: a new Brand searches picture shows how many people search Google for your site's name, from Search Console.
- The Briefing is four cards (Today, What moved, Where they came from, What they looked at), with Google shown, clicked and arrived in one path; Notes and the daily email moved into the ⋯ menu.
- Live Analytics, Devices: visits through your own app get their own row ("iPhone app", "Android phone app", "Mac app"), apart from the same device in a browser. Sites without an app see only the devices, as before.
- Live's Analytics card names the devices: iPhone, iPad, Mac, Android phone, Android tablet, Windows PC, Linux and Other, each with its logo.
- Every dialog keeps one fixed size, whatever step or tab it is on: the title bar and the buttons stay in place and only the middle scrolls, rows are compact, and each dialog has icons beside its words (on a phone it is a full-height sheet).
- Explore: the page header is one row, the subtitle sits beside the title and the update time sits under the date.
- Explore: the menu's Goals & sales row no longer shows a Connect mark under its arrow; on phones the date button no longer adds the update time.
- Explore's menu has seven sections (Overview, Pages, Sources, Audience, Goals & sales, Site health, AI & web) and none shows what another does: Sources is one table with Seen, Clicked, People and Signed up, and a tap on Google opens what it shows and clicks beside it (the old Search address leads there); Site health holds speed and uptime; AI & web has one table of robots; the Overview's top lists are gone, they live in Pages and Sources.
- Goals & sales is four pages (Goals, Funnels, Sales, Coming back), and each goal has its own page with each time it happened; the bell tells a day's goals as one card that says which stand out, and you can choose to hear of a goal only when it stands out.
- The goals card in the bell keeps one size whichever goal you open, with an icon for each kind of goal and a flag, a source and a device mark on each time; goal names and times fit on a phone; share cards for 7 days, 30 days and 12 months print their dates again.
- Live tells each number once: people on the site now sits in the top card only, today's people and how it compares to a usual day sit under it, and a site that is down shows one box.
- Live's right-now list lines up: the source logo sits the same distance from its name in every row, every column keeps one place, and an in-app visit shows a small badge on the device icon instead of a text chip that repeated the source.
- Live: today's people are the third figure beside the two big numbers, with how it stands against a usual weekday under it.
- The weekly email and text, scheduled reports, share cards and widgets now write their numbers, money and changes through one set of words, so the same week reads the same everywhere: a count is grouped the way its language does, an amount is rounded to the nearest whole unit, and a change is up, down, about the same or new by one rule.
- Everyone who arrives on your site is now called people, in the dashboard, emails, share pictures, milestones and widgets, in all five languages; on a site without cookies a count over more than one day says it is counted once per day.
- In Explore, Sources and Goals & sales keep their entries open in the section list; the chevron still folds one away.
- Share cards tell the same numbers as the dashboard: the last 7 and 30 days end today, the last 24 hours count the hour still running (a site with visitors never reads 0), and All time begins at the site's first recorded data, imported history included, instead of the day the site was added.

The comparison on a card ("+12% vs previous 7 days") is told the dashboard's way: a period still running is set against the same stretch of the one before, not all of it. The Share dialog's period hint now says the period runs up to now. On the demo data, Engaged reads 0 because every seeded visit is a single page.
- Sharing a card writes the post for you from what you picked: the number, the period's dates, the change against the period before and the top lines, shaped for the network (a line or two for X, Threads and Bluesky; a short post with a closing line for LinkedIn and Facebook). Your own edits stay, and Reset text brings the written one back.
- The share studio shares any period: 7 days, 30 days, 12 months, all time or a custom range of days. The card says its period in words, a link keeps the period it was made with (a link made for 12 months now draws a 12-month card, not a 30-day one), and Post and Copy link work for all time.
- Share is a studio on one screen that never scrolls: pick where the card goes (LinkedIn, X, Instagram, Threads, Facebook, Bluesky, a file or a link), pick a card (people, what changed, best day, each milestone, sources, Seen in Google, top page, leaderboard), style it (six backgrounds, six colours, kept for the site) and post it with the post written, download it or copy a link; each place gets the card at its own size.
- Live's Speed card says what is true while it collects: how many readings it has, why a busy site with mostly iPhone visitors fills slowly (iPhones do not report load speed), and, once enough browsers report it, the time the first content appears, labelled as such. The script also reports the first contentful paint with the other Web Vitals (30 bytes more).

## 0.9.0 (20 Nov 2026)

- Each site has an Allowed domains setting under General: add a staging site or an old domain so its visits count, with the hostnames refused this week offered as one-tap suggestions, and the bell notice about refused visits opens it directly.
- Every share picture of a site whose Google Search Console connection works carries the Verified badge with the Search Console mark: Overview, Big number, In numbers, What changed and the digests. A picture of revenue that a payment provider vouches for keeps that provider's badge.
- A visit sent as a page closes stays queued until the server confirms it, so none is lost during an outage.
- The phone app and the web bell share one read state: the notifications list says which rows are read, and one call marks them all read.
- A card's title in an answer opens it in Explore, and a chart's axis says Today or Now instead of a raw timestamp.
- What changed lists your pages and your sources as Top, Trending up and Trending down, each with the change against the period before.
- Search: a command typed in full, like Why visitors leave, runs on Enter instead of going to Peek.
- Switching Explore's tabs no longer scrolls the page the dashboard is shown in.
- The outage card in the bell says its time once, not twice.
- A changed period no longer leaves the old comparison note in the command palette while the new report loads, and AI & Search's links to a section no longer scroll the page the dashboard is shown in.
- The sites list loads in a fixed handful of queries however many sites you have, and the tracker script is built once per site instead of on every request.
- Visits from an app's web view or a social app's browser are told apart from a phone's normal browser: Explore's Devices table lists them under Mobile and Tablet, and Live tags them with "App" or the app's name.
- Dashboard: a page that shows the same incidents period in two places reads it from the server once.
- Live's "On the site right now" list no longer shows a Replay label on each row; a click on the row still opens the visitor.
- The add-a-word field in Mentions no longer closes, and no longer saves a half-typed word, when the browser window loses focus.
- A build's Add a site guard is handed the Sites menu's close, so the menu can shut when the guard opens something else.
- The milestone share link opens in the sharer's dashboard language; English links stay unchanged.
- The page a shared milestone link opens, and its preview picture, come in your language (German, French, Spanish, Italian, Dutch), chosen by the link or the visitor's browser
- The page's ⋯ menu opens Milestones.
- A visit is no longer lost when the page closes right after loading, when the server briefly does not know a new site yet, or when a no-cookie visitor changes page during an outage.
- Pages shows each page's title, as Search Console does, with its path small and grey under it; the script sends the title with a page view (no email address, 200 characters at most, none from a page whose html says data-trckable-ignore, none for a consent-free site), 70 bytes more on a new site's script.
- Search: no stale 'Go to Briefing' or 'Refresh the numbers', no kind labels, periods read as their names.
- The setup checklist's invite row no longer claims a seat count.
- Changing the period, the comparison or a filter no longer leaves the old figures on screen under the new label: the numbers, charts and tables give way to the loading shape until the new ones arrive.
- Rolling numbers (Live, every counter) settle to plain digits after rolling and keep their baseline, so 9 after 10 no longer sits shifted and 20 no longer sinks below the number beside it.
- The setup screen is quieter: Install with AI and the Cookieless switch moved off the page under the code and onto the floating Install status card (on a phone they sit under the code as two compact rows).
- While a new site waits for its first visit, the setup screen shows a dotted globe behind the page with visits flying in, softly blurred, still under reduced motion.
- Adding a site now shows a floating Install status card next to the code: it ticks off "Site created" and "First visit", checks when you ask with a clear result, and celebrates when the first visit lands. A site with no visit yet shows this setup screen in Live and Explore instead of empty charts.
- Share links are made with one builder (in the Share dialog and in Settings), can be changed after they are made, choose the sections and the period they show (the server refuses what a link leaves out), preview the real shared page, and Copy link names the link it copied; a text post goes to X and LinkedIn and can be copied for Slack.
- The Found on Google picture carries a small Verified by Google Search Console badge when it shows Search Console numbers.
- A shared link offers Last 7 days, Last 30 days and Last 12 months with a Refresh button, shows a live visitor count when its owner turns it on, and carries a slim credit in its header where the footer one is shown.
- A shared link leaves out what its page cannot show: Sales without payments, Uptime and One page only without a figure, the ⋯ menu, the search button and its shortcut.
- Share pictures and their post text come in your language (German, French, Spanish, Italian, Dutch), with numbers, money, dates and country names the way that language writes them
- A shared link shows a preview card when it is pasted, and its browser tab carries the site's name.
- The share sheet is simpler: the pictures sit in a compact grid, pictures a site cannot make are not shown, and one Download button leads, with Copy image under it. The date row no longer repeats Share next to the header's Share.
- In the site menu a site that has never received a visit says "Not installed" instead of "down", no longer counts as down or opens the "Site down" bar, the "All sites" row hides its number when it is 0, and a row's drag handle only shows on hover or focus (always on touch).
- Sites with a visitor are never listed as quiet, and the sites list no longer prints "quiet" under a name.
- The browser tab's online count is the same reading as the Live pill and Live, so the tab no longer says 4 while the page says 3.
- A site found down now also says whether tracking itself works, the Live down box and the bell always agree on which sites are down, visits from a hostname a site refuses raise one bell notice a week, and what your own settings left out and what was too old to count show beside the bots.
- Revenue pictures carry the badge of the payment provider that vouches for them (Stripe, Paddle, Lemon Squeezy, Dodo Payments, Polar), and on a shared link the Sales title shows the same logo with Verified and a check while that provider is delivering.
- The visitor window says how the person came: the phone's browser, an app, or a social app like Instagram, in its header and on each visit.
- The visitor window is calmer and clearer: a soft band behind the face and name, how they came drawn with the system's mark, the browser's logo or the social app's brand, a quiet rail down the visits with the current one lit. A long visit shows its first and last two pages with one "+N pages" row that opens in place, and a visitor with many visits shows the latest three and one "N earlier visits" row; the window scrolls inside and never outgrows the screen.
- If the analytics writer ever freezes, trckable now says so in its log, shows "degraded" on /readyz with when it stalled, and restarts itself after 15 minutes so no visit stays uncounted (TRCKABLE_WRITER_STALL_EXIT_MINUTES, 0 turns the restart off).

## 0.8.0 (11 Nov 2026)

- Accessibility: the site chip, the pickers, the email chip and the name field say their visible text; the incident badge's red reads in light mode.
- Switching a feature on shows at once: Live's Speed & uptime and AI & mentions cards read their figures again the moment a module or an Answers setting is saved, and show their first state ("Collecting…" until data arrives) with no page refresh.
- A link into the add-a-site wizard can carry the domain (?add=site&domain=…): the wizard opens with it filled in and Continue ready, and says so calmly when the domain is already added to another account.
- The Add a site field shows the site's favicon as you type, and a new site starts with it as its icon.
- AI & Search now says in one line what each part is: the Google searches that brought people, the people AI assistants sent, the AI bots that read your pages and the visits each page then got.
- AI & Search now opens on what matters: how many requests AI bots made, how many for each human visitor, the busiest company and the visitors AI assistants sent. Each assistant shows what its robots read against the people it sent ("1 visitor per 92 fetches"), and a short "How to improve" lists up to three things your own numbers show (broken pages AI asked for, an assistant that reads a lot and sends nobody, bots your server turned away, pages Google ranks that AI never read), each with one action. The AI picture in Share uses the same four numbers. Google, the crawlers and the page reads are below, as before.
- Install: the AI install prompt for each documented platform is part of the install canon, so the docs show the same prompt as the dashboard.
- AI & Search: the crawler table also lists the search engines' indexers (Google, Bing and others), so a blocked or failing Googlebot shows in the Blocked / failed column. The section is now called Crawlers; which pages AI read still counts AI robots only.
- Alerts can tell you when sales, revenue or visitors reach a number you choose in a day, a week, a month or in total, once for each period, from Settings → Alerts.
- In Settings, the Alerts rows now fit a 360 px screen, so every switch can be reached.
- Answers has its own place in the dashboard where the server holds an AI key: Explore, Site, Answers tells in how many of the answers ChatGPT, Perplexity and Claude named or linked your site ("Seen in 9 of 30 answers", against the round before), with a ghost for each assistant on every question ("Named and linked", "Named, no link", "Linked, not named", "Not there"), who was named instead, and the pages they linked set against what AI crawlers read, what assistants sent and what that earned; a question opens the answers as plain text with the naming sentence marked. Settings, Data, Answers holds the questions, up to five other sites to compare, the country they are asked from, "Ask now" and the month's budget, and only an owner can change them. AI & search carries a one-line summary that opens the section, and the Briefing says when an assistant starts or stops naming you.
- Answers now holds each site to its fair share of the monthly budget even after its questions are edited, skips sites of suspended accounts, stops a round when the month passes its budget, and shows an Owner their own site's spend while the server total stays with the operator.
- Answers reaches the places that tell you what changed: an assistant that starts or stops naming you for a question is a moment on the chart and a row in the bell ("ChatGPT stopped naming you for “best analytics”", and "Peekaboo. ChatGPT just named you." the first time any assistant does), the **Answers** alert has its line in Settings, Alerts, the privacy report says that Answers sends your questions to OpenAI, Perplexity and Anthropic and nothing about your visitors (only for the assistants that are on), and the MCP server has a read-only `trckable_answers` tool with the same numbers as the section and no answer text. `docs/answers.md` tells what is asked, what leaves your server, what it costs and how to turn it off, and the README links it.
- Answers asks ChatGPT, Perplexity and Claude the questions your buyers ask, once a week, with web search on, and keeps whether each one named your site, linked it, or named someone else: it turns on when `TRCKABLE_OPENAI_KEY`, `TRCKABLE_PERPLEXITY_KEY` or `TRCKABLE_ANTHROPIC_KEY` is set (`TRCKABLE_ANSWERS_EVERY`, `TRCKABLE_ANSWERS_RUNS`, `TRCKABLE_ANSWERS_QUESTIONS` and a monthly `TRCKABLE_ANSWERS_BUDGET` of 20 US dollars keep it small), with up to 10 questions and 5 other sites per site that Owners change and everyone on the site reads at `/api/v1/sites/{site}/answers/setup` and `/report/answers`, which joins every page the assistants linked to the AI reads, the visitors AI sent and the revenue they made, a "stopped naming you" alert, a line in the weekly email and a new setup item, and `trckabled answers check example.com "best privacy-friendly analytics"` tries it from the command line.
- The site menu is arranged with one drag list that a team menu shares: a grip at the left of each row (always there on a phone, where it is the handle), the whole row draggable with a mouse, a soft lift and a thin line where it lands, the list scrolling when held at its edge, Escape to cancel, and Alt + ↑/↓ with "Moved X to position N" said aloud. Every row has the same layout (name, then one quiet status) and the selected one is a soft fill only. A build with several teams can pass `onReorder` to let the team menu be arranged the same way.
- Where the build has Peek, the header chip and the phone's third tab read "Ask or search" again and open ⌘K; without Peek they stay Explore. The chip has a soft fill and no border. In ⌘K, the Ask Peek row leads for a question or a request (a "?", a question or request word in English, German, French, Spanish, Italian or Dutch, four words that match nothing, or a figure or date with a metric), and otherwise sits last, one arrow away.
- Two development-only packages move to their patched versions: happy-dom (used by the tests) and zod (used by the lint plugin). Nothing that ships changes.
- Payments are re-read automatically after an upgrade that changes how amounts are counted.
- Explore: names sit in the middle of their bars, and a picked row is a soft green fill instead of a hard green border.
- Bar names sit in the middle of their bars again, and a long page address in a card's headline keeps its start and end.
- The bell opens at once from its last list and tells everything on all your sites from one server list: down and back up as one row, milestones under their day, busy spells, sales, signups, goals, mentions and fired alerts, each at its true time and in a steady order.
- A day's Goals row in the bell opens into its goals, each with its count and when it was last reached; a tap on one opens Explore on that goal.
- The bell: opening a day's Goals row marks it read.
- The bell's goals row keeps its title short and lists the day's goals on the second line, which wraps to two lines on a phone instead of being cut off.
- The bell shows each busy spell, mention and milestone with the real mark of the site that sent it (Facebook, Google, X, Reddit, Hacker News and more, drawn from our own files, nothing fetched), the kind as a small badge, one short line of facts, and one quiet footer row for the archive and the alert settings.
- The bell draws source marks in the theme's text colour, a busy row opens its story with one way on to Explore, and an empty bell says it is all caught up.
- The bell reads only what you open: opening the panel no longer marks everything read (this reverses the 4 Nov rule); only the opened row, or Mark all read, is read. The badge counts every unread notice whatever the filter shows. A milestone keeps its place when the sites load, and rows of the same second keep one fixed order.
- The bell writes every time in the site's time zone, as Live does: its rows, its Today and Yesterday groups, the event, surge and visitor cards. When the site's zone is not yours, the day group says so once.
- The notification bell moves softly: its count pops when it changes, read marks fade, and rows close up when one is put away.
- The bell stays put while it refreshes: a read of the list never brings the placeholder back, a goal always shows its number ("Outbound clicks: 126"), the same milestone of a site and day is one row, and opening the panel reads everything at once so the badge stays clear after it shuts.
- The Briefing tells the truth about the period on screen: the speed card follows the picked period, the outage sentence takes its times from the outages it counts, minutes down are counted the same way everywhere (the part of each outage inside the period), the headline is fully translated, "today" for mentions starts at the site's own midnight, the stuck-page card needs rage clicks on the page people land on most, the fewer-go-on card reads only a funnel the site saved, a site with a handful of visitors gets plain counts with no "above usual", and a day with history still loading no longer flashes "quiet".
- Where there is Peek, "Why?" on the who-changed, sales and Google Search cards asks it too, with the question about that card already sent.
- The Briefing's cards are one family now: the same shape for every card, the figure that matters lit, one picture, one action and one link; and the revenue card counts a new customer correctly.
- The Briefing's chart now sets the period against the one before it: a thin dashed line (last month, last week) replaces the grey "usual" area, the line over the chart says "+18% vs last month" in green or red, the hover reads "Oct 6 · 2,480 visitors · last month 1,910 · +30%", and a site without enough history says when the comparison begins instead of showing "usual 0–0". Under the four cards, an incident now shows as one card with the time the site was down drawn in red (it was missing on longer periods) and "Everything else was normal" as its last line, Watch and Why? are quiet beside "Open the incident", locked features such as revenue and Search Console are one slim row with a small Connect link, the email row is a plain card, and the gaps match the cards above.
- The Briefing's "Last 7 days" chart no longer draws the dashed line of the week before from the wrong buckets: the earlier week is now read by the hour like the line over it, so the dashed line runs the whole chart on the same scale and the change and the hover figure compare an hour with an hour. A comparison is only drawn when both periods are in buckets of the same size, and a small key names the solid line "This period" and the dashed one "Previous".
- The Briefing's daily email is one quiet line under its top ("Emailed daily at 08:00 · Change"), and Change opens the preview with the time and the switch together; the closing line is plain text ("No other unusual changes in sources, devices or pages") with a small Explore all data link.
- Where the Briefing's leaking signup path and a page people got stuck on are one story, it is one card: the steps with the page people pressed again and again named in its line, and a Why? that asks Peek where there is Peek.
- The Briefing's goals card is easier to read: the goal is named the way a person says it ("Form submissions", "Outbound clicks"), the title says how far it moved ("Form submissions up 48%"), the line under it gives the number and the usual range ("672 today · usually 420–490"), every goal has its own row with its usual range, a small "usual" label and its percent, the "and 1 more goal" is gone, and the action reads "Alert me next time".
- The Briefing's goals card with a single goal no longer has an empty gap under its sentence: it shows the goal's number and its usual range there ("672 today · usually 420–490"). With several goals the rows already say this, so nothing changes.
- The Briefing head is the buttons and one row: the period, a small "Usual range 15/30 days" ring while it builds, and the controls. The record day is a star on the chart.
- The Briefing is lighter: Pageviews sits beside Visitors in place of Revenue per visitor, small cards appear only when they have something to say, only one prompt shows at a time, and the keyboard hints and the quiet "nothing else" row are gone.
- Briefing sentences in German, Spanish, French, Italian and Dutch read right again: the people-count clauses take the same arguments as English.
- The Briefing's daily email is one small chip beside Replay ("Daily · 8:00 AM", or "Email me this" when off), and the chart's header is one quiet row: the periods, the legend, one Compare menu (previous period, last year, off) and Notes, with the comparison's reason said once. Hovering the chart reads the point's figures next to it.
- What was sold and what went back is one card in the Briefing: "Sold $120, $50 refunded, $70 net", with the receipt adding up to the net, instead of a refund card and a sales card side by side.
- The Briefing now has a row of key numbers under the headline: visitors, revenue, conversion rate, revenue per visitor, bounce rate and session time, each with its change against the period before.
- The Briefing shows one nudge at a time: what is worth doing now (the site stopped, a source to answer) when there is one, otherwise the first thing not set up yet, instead of every setup row at once.
- In the Briefing, cards that are problems come before cards that are wins, and the button for the cards that are not shown says why they are hidden ("Show 3 more (less urgent)").
- The Briefing's Google Search card says what it is compared with: the period before ("Last period it sent 40 clicks", "3.0× the period before"), not a "usual" Search Console does not have.
- The Briefing's "Slower" card now leads with "Alert me", and the speed prompt to copy sits in the card's "⋯" menu.
- The Briefing is tidier: the search card is a plain list led by the query it is about, each card keeps one button with Why? in the ⋯ menu, the dot strip stays on one line, and cards in a row are the same height.
- The Briefing's Watching card now looks like the cards around it: the same corners and spacing, each watched topic with its icon and how it moved since you started watching, "back to normal" as a badge and Stop as a button. On a card that went down, the number in its sentence is red instead of green, and a long page name under "Also changed" stays on one line.
- The Briefing shows one "who changed" card, for the source, country, device or page that moved most, with the others that moved named under it ("Also changed: United States · See all") instead of a card each; the card keeps its one action beside Why?, and Watch and Go deeper sit behind a "⋯".
- Explore: the busy moment shows on the chart as a soft band with a marker and a small tip, no line over the page; "See it in Explore" opens What changed, where the chart is.
- The busy moment looks the same in the corner card and over Explore: people on the site, how many times the usual, the last hour in small and where it came from; the day chart no longer glows while the usual is still being learned, and rising rows in What changed are lime.
- Explore: the light under the pointer on cards is much fainter, so the text stays easy to read.
- Summary cards show a small icon in a soft square before their label, on every row of number tiles.
- Cards side by side are one height, and a sections tile's symbol comes alive on hover while the tile stays put.
- Explore: a card's Why? asks one short question ("Why does Browsers look like this?"), not the dates and numbers.
- A site's domain can be changed in Settings → General (owners and admins): the site keeps its id, snippet and history, the old address still counts visits for 30 days (with a "Stop now"), the uptime check, status page and share links follow the new address, a note on the chart says when it changed, and Settings says plainly if the connected Search Console property is not the new domain's.
A domain changes once a day at most, the other owners are told when it does, a visit from the old address is not counted as a referral, and the sites list carries the old addresses still accepted.
- What changed shows the four number cards, People, Pageviews, Sign-ups and Money with each one's change, in every state, above the biggest changes.
- Explore: What changed no longer repeats Overview's four numbers, and Overview leaves downtime to What changed, so each page says its own thing.
- What changed: one number with too little behind it (no sales, a few sign-ups) now says so for itself and keeps the page; a card never says as before when the period before was too thin to compare; a downtime under a minute reads as under a minute.
- What changed: no visible change; the summary line is written without a nested ternary so the lint passes.
- What changed lists the biggest changes of every table as one ranked list, with the top three as chips under the headline.
- Channels: where nobody can set up a platform, the section is hidden instead of showing disabled buttons; on a self-hosted server an owner sees one link to the setup steps, and the hint for people who cannot connect names the roles that can.
- The moment chips on the chart are tidy pills with a structured tooltip and a guide only while one is pointed at, and the name of the period before no longer runs through the lines.
- The period and Compare are switched right over the chart, on the Briefing and in Explore's shape of the period: 7d, 30d, 90d and 12m as quiet segments, a Compare switch, and a choice of the period before or the same time last year (once the site is a year old); the header's period chip and the address follow, and arrow keys and Space work.
- The chart in the Briefing and in What changed shows your usual range as a soft band, with one lane under the plot for notes, sales, outages and moments, and a pill where the current run outside it started.
- Briefing: the month's pace line under Visitors is gone; on a phone the cards keep the same gap under the key numbers; the AI crawlers read is asked once per load; the bell's count and the setup ring are named as they read.
- Every click lands somewhere useful: a source, referrer, page, country, device or goal opens its own Overview, never an empty What changed; a visit's source opens a period that holds the visit; What changed with too little to compare shows the plain numbers and a way to widen the period; a signup's card leads to that goal's report and shows the path as page chips with time to convert, visits before and pages seen.
- Tech: the three leader tiles are compact.
- With the comparison on, the dashed line on today's chart now runs the whole of yesterday while the solid line still stops at now; the change figures stay against the same hours.
- Comparing with the period before shows on every period chart: Explore's shape of the period draws it as a dashed line with a key and a hover that reads both figures and the change, the Replay keeps the key (and says why when there is too little before), the period menu says why a comparison draws nothing, and the people count no longer sits over the markers.
- New sites start cookieless: no cookie, nothing stored in the browser, visitors counted by a daily hash. Cookie mode is an opt-in in Settings, Data & privacy, with a note that it needs a consent banner in the EU. Sites you already have keep their setting. The daily salt is now deleted at the day change, so only today's exists.
- AI & Search shows how many AI robot visits your server or CDN turned away or found broken, and the Briefing warns when an answer robot such as ChatGPT cannot read your site.
- Sales shows the name your payment provider has for a buyer who has no visit linked, instead of "Unknown visitor", and a customer opens a sheet with their payments and, where the provider keeps license keys (Dodo Payments), each key's status, activations and devices, read live and never stored.
- Fix: the delete-site label's words pass the text lint.
- Development tools and the dashboard move to their latest patch and minor versions (React 19.3.1, Vite 8.3.5, Vitest 5.0.5, Playwright 1.64.1, ESLint 10.13, lucide-react 1.61).
- The test suite's reference Web Vitals library moves to version 6, with no change for visitors or sites.
- Sales and payments show the product name for Dodo Payments purchases: Dodo sends only the product id, so trckable reads the name from your Dodo account once and keeps it for a day.
- The revenue card now names every connected-capable provider (Dodo Payments included) from one list, says "<Provider> is connected" while it waits for the first payment, and a refused or unreachable Dodo key is explained under the key field (a test key in Live mode, or the reverse, is named).
- Dodo Payments: revenue is the settlement amount in your currency (before Dodo's fees), not the buyer's local-currency total converted back. A $5.99 sale paid in pesos now shows $5.99, and a refund or dispute in pesos removes the same share of it. Payments already stored are corrected by reprocessing (`trckabled payments reprocess <site>`, from the stored webhooks of the last 30 days).
- A site seen on several domains gets a small "All domains" picker after its name, and the site menu lists only sites.
- Live's globe is back to the dotted look: grey dots for land on a dark sphere, a flag for each visitor, a number where several share a place. Zooming in (up to 8x), clusters that open into a list of their people, the visitor card and full screen stay as they were; the Earth imagery is gone, which makes the page lighter.
- A site that changes its domain no longer shows as down from the old address: the old failures are cleared and the new address is checked at once, and a new address that doesn't exist is refused. When our check fails but visitors still arrive, Live, the footer and the site card say so in amber instead of claiming nobody can reach the site, and outages read as "1 day 22 h" instead of thousands of minutes.
- The downtime card names its status first (Down for 10 minutes, then the site and the times muted), draws the incident's own day with the stretch as a visible segment, uses one primary and two quiet buttons with icons, and a watched line's status is a chip instead of wrapping.
- No change for people: two browser checks no longer depend on how fast the test machine is.
- A link opened signed out opens itself after you sign in, a bad date in the address no longer breaks the page, a Briefing or period that cannot be read says so with a Retry instead of staying blank or showing the last period's numbers, closing Explore leaves it behind so Back does not open it again, an unknown site address says so, a viewer opening a settings link is told, the incident page fits a phone in German, French and Dutch, and a theme or language chosen in one tab reaches the others.
- Every notification in the bell opens its event: the visit behind a goal or signup (who, where from, the page and the way in), the sale, the outage with what the checks saw, or the post, with one link on to where it lives; setup, alert, answer and account notices now lead to their own settings.
- The header chip and the phone's third tab always open Explore; where Peek is available, ⌘K gets one "Ask Peek" row (with the Peek mark and ↵ Ask) when you type a question, and the permission table gains team.manage, with site.delete and data.erase named on the server.
- In Explore, the four cards at the top of Overview follow the width of their pane: two by two in the side panel, four across when it is wide, one column on a phone. Every card has the same layout, with the label wrapping instead of being cut and the number at the same height, so no number is clipped.
- Explore: tables in the side panel keep their names; Share and Conversion show at full width.
- Explore is now one page per topic with stacked cards, connected sections and a drawer on phones: it replaces the Briefing screen, clicks on Live open the matching table, and Docs, Feedback and What's new move to the avatar menu.
- Whatever opens from Explore now opens and closes smoothly: a sheet such as the Answers question fades and scales in (rises on a phone) above the Explore panel with one dimming layer instead of popping in beside it, Escape closes only the sheet and not Explore as well, the page behind stays locked when a dialog closes over the panel, and the panel fades away under a dialog and back instead of cutting.
- On a tablet or a folding phone's inner screen, the cards at the top of each Explore section sit two across instead of four, so their labels and numbers have room, and the two tables below them stack.
- The refusal to export now says "Your role cannot export data", and a test makes every file download a viewer can reach need the export permission.
- Charts and cards appear faster when you first open a site.
- Isometric figures where a page waits: a desk computer on the first step of adding a site, a logic board on the setup card of a site that has had no visit yet (every check lit, with a check, when the first visit comes), and a server rack with its red LED on the uptime page while a site is down; each loads on its own and a phone does not draw them.
- The first load is smaller again: the site status chip no longer pulls the install guide's words in.
- First run: Install with AI is its own card under the code, and "Can't reach your site" gives reasons that fit an unreachable site.
- First run: no "Skip for now" before a site is added, so nobody lands on an empty page. An account with no site always opens the first run; a skip only holds once a site exists. The rare no-site page now has the site field and Start right on it, with the three steps that follow.
- Skipping the first run with no site yet lands on a calm page with one action, "Add your first site", instead of an empty All sites page. The skip is remembered per account, so a second person in the same browser still gets their own first run.
- Installing is compact and guided. The Install step of Add a site fits one screen without scrolling (one-line title, small stepper, segmented tabs, code with Copy inside, Cookieless as one switch, Install with AI as one row, one "I've installed it" that checks and goes on to Revenue, a quiet Later; a full-height sheet on a phone). A site with no verified install opens one setup screen with that install and one status card (headline, one line, one action, a small "Why?") that reads only what the server found: waiting, script not found, can't reach the site, another site's id, script does not load, script found, first visit received (then Live opens); after three days it says so, offers to remove the site and puts one reminder in the bell. Its chip says "Not verified"; Live, Briefing, Explore and the period are hidden until the first visit, and the setup ring shows Install first with the rest locked. The Install step counts as done at the first visit (it needed two pages before).
- The notifications bell opens complete and stays still: the list is read before it is opened (when you point at the bell, or at start), the last list is kept for the next open, the number on the bell and the rows come from the same list and the same read marks, rows keep one order, reading a row does not move it, one placeholder row shows only when nothing has been read yet, and a notice that arrives while the list is open slides in on top without moving what you are reading (a fade with reduced motion).
- Explore's Bots tab shows its empty state instead of "We could not load this" on a site that no robot visited in the period.
- Boot-time address handling moved out of the main entry file and two stale browser specs now follow the quiet-row and hover designs; nothing changes on screen.
- The Explore "Why did it rise or fall?" question reads the same in German, Spanish, French, Italian and Dutch as in English: whether the card rose or fell is now part of what is asked.
- The people list on Live keeps its head fixed while the rows scroll, with a soft fade at the top and bottom edge instead of a hard cut.
- German, French, Spanish, Italian and Dutch now have the words of the team overview and the quiet-site label, and no longer carry the retired all-sites lines.
- Fields have no border and no coloured ring anywhere: one soft fill, and on focus a slightly stronger fill with a faint neutral line (the ⌘K search no longer glows lime, Settings selects lose their outline), all from one shared stylesheet that a test now guards.
- The command palette's list scrolls inside the panel instead of running past its bottom edge, and the search field keeps its room at the top so its focus ring sits fully inside the panel.
- A viewer is offered no way to create or change anything from the ⌘K palette (no Create rows, no Settings rows), and an old ?add=site link no longer opens the add-a-site wizard for them; the server's route table now also checks that the owner gets through every route, and a role change takes effect on the person's next request.

What each role may do now lives in one table on each side (dashboard/src/lib/permissions.ts and server/internal/permissions/permissions.go), asked with `can('goal.create')` and `Can(role, action)`; the screens and handlers no longer compare a role themselves, a lint rule keeps it that way, and a shared fixture (dashboard/src/lib/permissions.json) fails the dashboard's or the server's tests if the two tables drift. A build with a role of its own adds its row with `defineRole` (dashboard) or `DefineRole` (server). No permission outcome changes.
- The dashboard footer is quieter: only the status on the left, and the version, Docs, Feedback and GitHub on the right. The / and ? key hints are gone from it; the keys still work, and Shortcuts is in the account menu.
- Form goals can carry what the visitor entered in a field you mark with data-trckable-keep (a scanned site, a plan), and the journey shows a goal's details as readable "Site: example.com" chips with the site's mark, instead of raw JSON.
- On Live's globe, a visitor card's Replay and Open in Explore buttons now work in full screen and on a phone, and the globe's space fades into the card under the header.
- On a phone, the globe's visitor card now closes when you tap Replay or Open in Explore, so it no longer covers the replay.
- A cluster on the Live globe that zooming cannot split any more (people of one city, or the closest zoom) opens as a list of its people, and each row opens that visitor with a way back. The globe zooms in to 16x.
- On the Live globe, pressing Enter on a focused pin now opens the list of people at that place, the same as a click.
- Live's globe view shows the people online now, big, with the last half hour as a small line above the recent activity (and floating over the full-screen globe), and crowded pins open out at the default zoom.
- Live's globe is the real Earth: NASA's satellite picture by day and the lights of the cities by night, lit by the sun where it is now, in deep space with a blue atmosphere. Zooming in (up to 8x) brings sharper land and names (seas, countries, cities), places close together are one marker with their people added up, and a visitor from a known city is pinned on it. Where the picture cannot be drawn, the vector earth stays.
- The Live globe is real land with borders on a softly lit sea with a glow at the rim, and everyone at one place is one glowing marker with their number.
- Live's globe shows one pin for each visitor, and its full screen is the globe alone with a floating "New visitors" card.
- Globe: zoom stops at 8x, where the Earth pictures are still sharp.
- Live's globe zooms: the + and − buttons, Ctrl or Cmd with the wheel (the plain wheel in full screen), a pinch, double-click or double-tap, and the +, − and 0 keys. Zoomed in, crowded pins spread apart and the globe stops turning.
- Goals and funnels can be seen without opening Explore: the Briefing shows your top goals and your first saved funnel as small cards with their change, and a Goals button before Explore in the header opens a short list with a suggested goal to add and a way to track a new one.
- The Sections grid popup stays on the screen at widths between a phone and a tablet.
- The top bar is a rounded pill with a frosted background once the page scrolls under it, so no cards show at its ends.
- Scrolled, the top bar is now the same rounded glass bar as on the website, inset from the window's sides, with a thin lime line under the active view, instead of a bar stretched across the window.
- Header: the site, its setup and a settings gear sit in one pill, so settings are one click away.
- The main chart looks finer: smooth curves, a fill that fades out, busy stretches glow, the live point rings.
- The Install dialog says what the site runs ("example.com runs Next.js") when its homepage plainly shows it, and opens on that tab; a tab you pick stays, and when the site is unclear nothing is said and the default tab stays.
- The Next.js install shows only what is needed to start counting: install the package and add one line to the layout. The same-origin route and its two environment variables moved into a folded "Count visitors with ad blockers too" section, with the same content.
- The install screen's waiting card now shows its illustration big and centred above the words, and the whole screen sits in the middle of the page.
- Kosovo shows as KS (not XK) in the Live feed and visit cards.
- Your links and Mentions: no back link, the Briefing's period pill and a row of figures on Your links, a plain title on Mentions; the old date picker is gone.
- Your links: a link seen as ?ref=newsletter and as ?utm_source=newsletter is one row, with both counted in it.
- Live: hovering, tapping or arrowing along the half-hour chart (bars or line) shows that minute and its views in one tooltip; Devices is back in the Analytics card beside Pages and Countries; and the sources count each visitor once, under the channel of their first page in the half hour, so they add up to the half hour's visitors.
- Live's Speed & uptime, AI & mentions and Analytics cards show a placeholder shaped like their figures while they load, the Analytics pages and countries now cover the same day as the visitor count above them, and the answers ring no longer overlaps its label.
- Live: the Analytics, Speed & uptime and AI & mentions cards are the same height in a row and never run past the screen edge on a phone; the empty states of the lower cards show a faint preview, one line and one button, in one place.
- The Live half-hour line fades softly at both ends, and a guide with a dot follows the pointer, a finger or the arrow keys.
- Live: the count on the left drops at the same moment a person leaves the list on the right.
- Live: the "On the site now" count takes the newest reading, so it no longer stays on an old number next to a list that moved on.
- Live has a Globe switch in its header: a slowly turning dotted globe with a pin for each visitor on the site now (flag, a count where several share a spot), a card for each visitor with Replay, the recent activity beside it, and full screen. Off, Live looks as before, and the choice is kept in this browser. Visitors now have a drawn face and a two-word name, the same in the journey.
- Live's three cards under the half hour are Analytics (today's visitors with a bar list of the pages or the countries), Speed & uptime (a fast, OK or slow gauge and thirty days of uptime, red with how long while the site is down) and AI & mentions (AI crawler visits with the assistants that came, the Answers ring where Answers is on, and mentions where they are on), and "Set up" opens the settings where there is nothing yet.
- In Live, the line now plots how many people are on the site each minute, so its end always matches the number beside it.
- Live draws the half hour as a line by default; the bars stay one tap away and a choice already made is kept.
- Live no longer shows the busier-than-usual line under the numbers.
- Live: Revenue today sits centred in its column.
- The "On the site right now" card on Live shows everyone on the site and scrolls inside its fixed height; the "See all" button is gone.
- A rolled number on Live (the people on the site now) no longer leaves the tops of the other digit showing above it.
- Flags are real pictures everywhere in the dashboard, so they also show in Windows browsers.
- A visitor in the Live list shows their country's flag before its code, and the row's hover is a soft rounded fill.
- Live: each person in the list shows how long ago they were last active again ("12s", "3m").
- Live's Set up on Speed goes to the loading-speed switch in this site's settings and on AI crawlers opens the connect sheet; Uptime has nothing to set up, and a viewer sees only the empty line.
- Live: the minute tooltip also shows for a mouse or pen that does not report itself as a mouse, so it appears in every browser.
- A part of a day when the check was paused reads correctly in every language.
- The ghost in the header is Home: one click goes to the current site's Live (its setup screen while the site is not verified), or to All sites when no site is in view, closes any open sheet, panel or settings and clears the filters; its tooltip says "Home".
- A long page path in a sentence ("Most landed on …", "finished on …") is cut to its readable end with an ellipsis instead of wrapping inside the slug, and the home page reads as Home.
- Share pictures: the small previews no longer make the picture you are saving wait for its turn.
- The notification bell tells screen readers how many notes are unread.
- Internal: the lint gates are green again (speed bands bind their limits, one label moved out of JSX).
- A team or site in the menu shows a pointer; only its grip shows it can be moved.
- Milestones now include Google Search clicks over 28 days and visits from AI assistants, in the Milestones window, the bell and the share card.
- On a phone the top bar scrolls out of the way as the page goes down and comes back as soon as it scrolls up a little; the empty pill beside the site is gone.
- Dialogs: a lighter backdrop, more blur and less dark.
- Dialogs: the page stays visible behind them (light dim, small blur, no dark halo).
- Every dialog and sheet (the bell's cards, Settings, the search box's windows) now opens over the page you are on, which stays in place under the dimmed, blurred backdrop: Explore no longer goes blank behind them.
- While a dialog, sheet or the Peek search is open, the page behind it no longer scrolls, and "Add a site" is a small button at the top of the Sites page instead of a box at the bottom.
- The chart on Overview and What changed is now one chart: the people line, with the site's main outcome as bars on a right-hand axis (revenue, else sign-ups, else pageviews) and a small face on the line at each payment or sign-up.
- What changed: country movers show the flag and the country's name.
- Alerts can be muted for a number of hours, one to a week, and a day is still the default.
- Networks: Tech has a new table of internet providers with their visits, conversion and load time, and one line comparing the weakest with the strongest; the provider's name is kept with region and city when the instance has the network database (`trckabled geo update`).
- Empty states that can be fixed now have the button: turn on Speed, check the install, add Mentions words, connect payments or AI crawlers, add funnel steps, turn on heatmaps.
- Sign-in, team and data changes are told to the people they concern, and an alert or notice that could not be delivered is kept and tried again for a day instead of being lost.
- The notifications panel lists rows under Today, Yesterday and the date with only their time, tells each time a site was down as one row (red while it goes on), merges busy moments of several sites into one, can be narrowed to Down, Busy or Milestones (and to one site), and gives every alert row a floating ⋯ menu to mute that alert for the site or change it, which opens Settings at that alert. The first-goal milestone now remembers which goal it was reached by.
- The offline notice now waits about 5 seconds before it appears (so a short Wi-Fi blip stays quiet), reads "No internet connection. Showing data from 09:24. Reconnecting…", and goes away as soon as you are back online.
- The offline notice now checks the same API address the dashboard uses, so it no longer shows when the app is reachable behind a proxy.
- The offline notice asks our own server before it speaks, so a browser that wrongly says offline (VPN or Wi-Fi handover) no longer shows it; it is shorter, and its time has no leading zero and never breaks.
- The first run's header sits where the dashboard's does (same column, height and top space, and Skip is quiet text with a ring only for the keyboard), and the code step is calmer: one inline site picker in the sentence instead of a row of chips, cookieless and the AI prompt as one quiet row, and a small note, not a big picture, when the check finds a problem.
- The first run is a proper first moment: a three-step row, a roomy address field with its error under it, the code as the centre of step two with a calm wait line, and a celebration with "Open my dashboard" when the first visitor arrives.
- Every dialog now shares one frame: a solid surface over a dimmed page, a header with an icon, title, subtitle and a close button, and a footer with the main action on the right, Cancel beside it and any extra link at the far left. Settings-style windows and a few dialogs with live headers keep their own layout inside the same solid surface.
- The bell, the apps grid and the account menu look the same: one frame, one head and one foot.
- The header shows one tick, and one popup behind it: all set, what is verified and what is left in setup.
- The bell and the other header buttons stay lit while their menu is open, like the usage pill.
- Setup prompts are optional: the Revenue and Search Console prompts on Live and the Briefing show only while their step is wanted in the setup progress. Skipping a step, or never choosing it, hides the prompt and its space at once; bringing it back shows it again, with no reload.
- The Overview has a Share button: a picture of your numbers for a post (the people, how they changed, a chart of the period, engaged visits, average time and the top country, with trckable small in the corner) that you can share, copy or download, in a dark or light card, with a read-only link if you want one.
- Only an owner can delete a site or erase a person; the automation token no longer can delete a site.
- The Pages cards wear small icons on their headings, and every page row and map tile has an icon for what the page is (home, pricing, blog, docs and so on).
- Pages no longer breaks when no page has earned money in the period.
- Pages lists entry pages next to exit pages, each with the share of its visits that left after one page; the Overview shows engaged visits, pages per visit and time on site against the period before; Over time can draw pageviews.
- Explore, Pages: a new Paths table shows how visitors move through the site, the busiest routes through their first three pages and where visits ended, with the numbers above them.
- Explore's Sales has two new lists: Payments (every payment, newest first, with the visitor, their source and refunds marked) and Customers (one row per paying customer, biggest spender first); a row opens that visitor's journey.
- Payments settings: "Recalculate payments" in a connection's menu reads the saved payment notices of the last 30 days again with the current rules (owners and admins).
- Sales: Payments and Customers rows have room between them, and flags, provider and source marks replace the words.
- Answer blocks: a number card, a line, a ranked table, an incident timeline, a mentions list and a comparison, drawn from typed data with the dashboard's own formatting.
- The period menu now keeps what you pick: Compare (Off, Before, Last year, Custom) and Group by stay selected, the pill says the same words as the menu, Off on Today drops the "vs usual" line and the change figures, Last year opens for a site with a year of data, and the label stays on one line.
- The site pill's parts are split by a soft line that fades at both ends.
- Places: four numbers (countries, regions, cities, top country with its flag) over a filled world map shaded by visitors, and one switch for the tables of countries, regions, cities, time zones and languages; the time zone is now recorded with region and city, and languages read as names.
- The dashboard stays on its first picture until the page's skeleton is there instead of going blank on a slow connection, the Live count is not clipped by its rolling digits on a phone, Explore's sub-tabs fade at the edge where more lie beyond it, the French period button reads with its space, and going offline says so with "You're offline: showing the last data".
- Sales: each payment shows what was bought and how it was paid (card, PayPal, Apple Pay and so on) when the payment provider says; older payments fill in on their own.
- A quiet or down site's report opens in a modal (a bottom sheet on a phone) from the short list, instead of expanding inside the panel. The chip says "Tracking stopped" only when a check fails; when every check passes it says "No visits for 15h", in the site list, the notice and the email alike.
- Explore: Payments and Customers fold under Sales in the section list; they show while you are in one of the three, and a small chevron opens or closes them anywhere else.
Segmented switches (Pages | Countries | Devices and the others) centre their labels exactly in each button and in the chosen pill.
- Explore: a soft line, fading at both ends, divides the menu of sections from the page.
- README: figures refreshed from CI's latest measurements.
- The README leads with everything about your site in one place (Briefing, Live, Mentions, Answers, alerts, revenue); revenue is one feature in the list, not the headline.
- README: benchmark numbers refreshed (tracker 2,098 B gzip, 61 MB idle).
- The README opens with a plain description of what trckable is and links to the website and Cloud in its top row.
- The README leads with what trckable is for, links the live demo, and asks for early users.
- Replay plays in a cinema: the page dims, the chart rises into a stage with a big count, the moment told as a caption, a progress bar, and Pause, Skip and Close (Space, right arrow and Esc work too); it ends on a short summary with Replay again.
- Replay: the count over the Live chart sits on its own card-coloured backing, so the chart lines and the playhead no longer run through the number.
- Reports: emailed and PDF reports keep trckable's name on the free plan, like share pages and pictures.
- Layouts follow one set of widths on every screen: card rows always fill their row, the Briefing chart keeps a sensible height from a phone to a tablet, the day's chart runs to the end of the day, the scores sit side by side on a phone, and a sheet is never covered by the bottom bar.
- A revenue target takes cents (49.90): it is checked against the site's currency (no third decimal in dollars, none in yen) and shown with its cents in Settings.
- Header: the setup ring shows just the count (4/8); the full words stay its label.
- Sales shows more at a glance: a row of cards (net revenue, orders, customers, average order, refunds), where buyers are from, and a country flag, provider and the time on every payment and customer row.
- Funnels can be saved by name for a site: Explore's funnel view opens a saved one in a click, and saves, renames or deletes them. The steps are pages or goals, and the numbers are counted when one is opened.
- Setup panel: the header is one line, rows show only a name and their state, and the extras and done steps sit behind one "More" link.
- The setup ring and its Install step update as soon as the first visit lands, and Settings > Verify says the install works whenever visits arrive, even when the homepage could not be read.
- The setup panel's step menu and Site type menu open under their buttons, inside the window, and once everything is done the panel shows the check and All set like the header.
- Setup: a connected payment provider counts as done, and says when no sale has come yet, instead of asking to connect again.
- The setup checklist is read once as a page opens, and the Briefing's list of cards no longer shifts a few pixels while a slow connection loads.
- Share picture: every country's flag now draws correctly (some showed as blobs).
- Share has Sources, Pages, Places and Tech pictures, a background, date and site-name choice, and a dialog that keeps one size while you pick.
- Share has What changed, Google Search, AI and mentions, Goals, Sales and Milestone pictures, each disabled with a reason when the site has nothing for it.
- Share has a Picture or Text post switch, Copy link, and a Share icon in each Explore section (first item of the menu on a phone).
- Share has a gallery of pictures: the overview with its chart, the big number with three stats, and the month in four numbers.
- Share picture: a site's own icon stands on its own, without the tinted square behind it.
- Share a picture: choose the big number (visitors, pageviews, engaged visits or revenue) and up to three small stats (including top page and top source), with flags for countries and icons for sources.
- Share your numbers is a picture with a panel beside it: pick the period (7 days, 30 days, all time or a custom range), switch on Compare for a green or red change pill, and the picture's dates are the real ones and end on the last full day.
- Paid plans can take trckable's logo and name off the share picture, from a button in the Share dialog.
- Share cards come in four sizes: link preview, square, story and wide.
- A site's own icon is on the Overview picture in place of its first letter, the top country has its flag beside it, and on a phone Share is in the page's ⋯ menu as "Share a picture" instead of the header.
- Share picture: the small stats under the chart are bigger and easier to read.
- Share picture: a long stat such as "United Kingdom" shrinks to fit instead of being cut.
- Share dialog: every button in the top rows is one height.
- Shared pages no longer show trckable's wordmark in the header; a server can add a small Powered by link at the bottom instead.
- Customers: opening one now floats the sheet over the list, with a lightly dimmed, softly blurred backdrop on every dialog.
- Every Explore panel is opened for each period in a browser test, so a panel that fails to draw is caught before release; in development the error screen also logs what went wrong.
- What changed: long page addresses shortened in the headline and chips; the full address on hover.
- The Explore sidebar lists Payments and Customers as their own entries under Sales, each opening that table directly. They appear only where the tables are offered today, in the side list and the phone menu alike.
- Signups get their own place: the goal called "Signed up", "sign_up" or similar (or the one you pick under Track a goal) shows as Signups and the signup rate in the Briefing's numbers, as a Signups column in the Explore tables, and as a highlighted row, a toast and a bell entry in Live when someone signs up.
- The All sites page shows each site's own icon again, with the letter only for a site that has none.
- The site's ⋯ menu is set in three groups with a thin line between: Site settings and Open site, then Share, Status page and Widgets, then pin, move and groups.
- The site menu hovers as one: All sites, each site (its open and ⋯ buttons inside the fill), Add a site and keyboard focus share one fill and shape; the selected site has the same fill with a bar at its left, and a group heading shows only its chevron and ⋯ instead of a darker box.
- The site menu is tidier: All sites is a plain row, group headings are just their name (the ⋯ shows on hover), the numbers are muted under a small Today label, a quiet site keeps its number with the quiet time in its tooltip, and everything lines up on one left edge.
- Header: one tick for done and verified, at the gear's size; on a phone the pill keeps the site and its tick and settings stay in the site menu.
- Sites overview: the sort tabs and Add a site are the same height and font, and each tab has an icon.
- Settings → Sites: the delete-site dialog lives in its own file.
- Speed shows what slow pages cost: About $X a month lost against your fast pages (or conversions, or engaged visits, without payments), with the Slow, Needs work and Fast bands one tap from their pages.
- Settings: the "Timezone and currency" step is now "Time & currency"; the Paths flow and the Top pages list wear the page icons.
- Channels on All sites shows the views of your own YouTube, Instagram and Threads accounts, each platform on its own card and never added together; connect with your own app keys, read-only, and disconnecting deletes what was stored.
- Sites overview: on a phone the icon-only sort tabs are square and centred, with no empty space after each icon.
- Sources and Referrers rows now wear a mark: an icon for each channel and the site's own mark for known referrers (a globe for the rest), drawn in the dashboard so nothing is fetched.
- Sources: the quality table ranks each source by its goal, sales or engaged-visit rate, names its best one with the page it lands on and how fast that page loads, and a click filters by that source.
- Sources that pay lines its columns up in one row again, and a Sales moment's tooltip no longer says "sales" twice.
- Stripe sync test no longer depends on today's date.
- A page-visit goal can be added in one click: Track a goal suggests up to four from the pages your site really recorded (thank-you, sign up, pricing, contact), and offers to count form submissions when they are off.
- One summary card on every page: All sites, Channels, Settings Health and the share-link preview use it, the setup screen no longer loads the old Briefing look while it opens, and the old tile styles are gone.
- Explore: Tech opens with its top device, browser and system, Pages with five reading numbers, Search is its own section with a line for each day, and the click heatmap has a legend.
- Explore: a busy moment opens as a small card (an amber mark with a live dot while it lasts, what and when, where from), with an Only chip and a close, instead of a dashed strip of text.
- Explore: the entry and exit pages' Left column sits in its own column, wide cards end their last column at the card's edge, the Time to convert rows clear the Table button, and Overview names the home page like Pages does.
- Live: a down site in the site list says how long it has been down, not how long since its last visit; the Analytics card says when nobody has come today; Live no longer asks for Mentions on sites that have them switched off.

Live: on a phone the header says "Last 30 min · 19:30" so it is never cut; in a narrow Peek card the visitor's name and where they came from keep their room, the source going under the name when they do not fit side by side.
- The site button in the top bar is narrower: the state shows as a dot on the site's icon, and the name has room.
- Folding phones and small tablets (701–767 px): the dashboard's top bar stays at the top while scrolling
- All sites is the team's overview: a strip (online now, today against usual, revenue today when there is any, sites that need attention), one line for the day, and a sortable row for each site (Attention, Traffic, Change) with its state in the site list's words, people now, a seven-day trend, today against usual, top source and revenue, a ⋯ menu (Site settings, Share, Status page, Widgets, Open) and Add a site. Every figure is read from the new `GET /api/v1/team` and left out when the server does not have it (no usual before two weeks of history, no source without a visit); the strip's totals are the sum of the rows. The old All sites page (period, View menu, Table, Uptime lens) is gone.
- The Tech tabs wear small icons (Devices, Browsers, Networks, Browser versions, Screens), and the Devices table marks desktop, mobile and tablet rows.
- The setup tick in the header is the same size as the verified tick.
- Sections grid: each tile's symbol moves by its meaning on hover, instead of redrawing and scaling.
- The Features list is now "Tracking options" and shows the same switches as Settings → What the script records: goals, outbound links, form submissions, Web Vitals and heatmaps. The "Built in" rows that only opened a view are gone (Explore and ⌘K already open those), and so is the search. The heading no longer overlaps the rows when the list scrolls. Viewers still see the status only.
- The setup card of a site with no visit yet says when visits are arriving from another hostname ("Visits are arriving from other.com: add it, or fix the script"), from a small bounded count of refused hostnames kept for 7 days (the top 5 and a total, hostname only), and a site still without a visit three days after it was added sends its owners one email with the install line.
- In the uptime day view, a day shows as paused only when the check was paused for all of it; a part of a day paused keeps its real up or down state, with the paused time in the tooltip.
- The uptime check can be paused for a site, and look at up to five more pages of your own domain besides the homepage (Settings, Alerts). A paused check looks at nothing and reports nothing; with more pages, the site counts as down when any of them fails.
Time the check was paused is told as paused on the uptime page and left out of the uptime share: neither up nor down.
The All sites and Live uptime figures leave paused time out too, and the Briefing's uptime card says the check is paused.
- Uptime & incidents: no back link, the Briefing's period pill, the site's state first (Up, Down for 9m, Quiet), one row of figures that equal the incident rows under them, only the days we watched in the strip, a clean list with an empty state, and the explanations behind small (i) marks.
- On Live, the Analytics card tells how today stands against a usual day of the week in one quiet line under the number ("↑ 32% above a usual Monday"), with the colour only on the arrow and the figure, instead of a loud badge beside it; it says nothing while last week had too few visitors to measure against.
- Explore: the funnel editor is one card surface with numbered step chips and a single Add step search, and empty cards show an icon, one line and one action.
- Sales and Search: the "verified" pill by the total is now a small mark, its source named in the tooltip.
- Settings, Verify is calmer: the state is one large mark with a soft glow (a check, or a red cross when the snippet is not there) and "Checked 2 min ago", and the three checks read as one line of steps joined by a rule instead of three boxes, each ticking in turn while Verify again runs; a passing check keeps to one line with its full text on hover, a failing one keeps its words in full.
- Viewers can read every dashboard and report and ask Peek about it, but see no add, edit or delete controls, no setup checklist and no settings window. Where a goal, funnel or note list is empty, they see the same empty state an Owner does, with the line "Ask an Owner or Admin to add one" in place of the button.
- Viewers can no longer export data: the CSV export now needs the owner role, and its button is off for viewers with a tooltip saying why. API keys keep reading and exporting reports as before.
- Visitor ids minted by the tracker no longer start with a zero, so the cookie, the checkout reference and the reports spell each visitor the same way.
- A Why? and a question typed into the search open Peek and ask it at once.
- Fix: the Why? reasons pass lint again.
- Explore cards: Why? shows the card's biggest mover at once, and hands Peek the card's numbers.
- The avatar menu is short: Profile, theme, Shortcuts and Sign out under who you are. Language, Features, Install app and "Count this browser again" moved into the Account tab of the account window (Appearance, Preferences, and a Privacy card for your own visits on the site you are looking at), and every one of them, with Profile, is found from the ⌘K palette (a language is picked from it directly).
- The site list: every number and state word ends at one right edge (All sites included), a row's actions sit in their own column (shown on hover or focus, always on touch) and never cover the name, a row's ⋯ opens Site settings first, every state of a site shows in the list (receiving, down, quiet, not verified) and All sites says how many are not fine; Site settings is also in the profile menu and the ⌘K palette.
- Explore at full width always shows the whole section list: the collapse arrow that folded it to icons is gone, since the room is there, and a folded list saved from before is ignored.
- Setting up your own visits is an extra, no longer a core step: it sits under "More you can add" and no longer counts in "N of M" (a new site counts eight steps, not nine). The steps come in the order that suits the site's kind, so the next one is the most valuable: a shop gets the goal, then payments, then Search Console; a SaaS gets the goal, then a funnel; a blog starts with Search Console.
- The setup panel is simpler: one title with the header's ring ("Set up · 2 of 7", no second percentage and bar), the next step as one highlighted card with one filled button, the other open steps as rows that are clickable as a whole with a chevron ("Not for me" waits in a small ⋯ menu), the done steps and "More you can add" as one quiet line each, the site type as a small chip that opens its four choices, and a quieter "Only you see this · Hide this". Rows have hover and focus states, and the menus work with the keyboard.
- The header, once the page has moved under it, is a frosted layer that fades out along its lower edge instead of a solid band ending in a line; clear at the top, solid without blur support or with reduced transparency, and no transition when motion is reduced. The site chip shows the site's mark, with a dot only when the site is down (red) or not receiving data (amber), so Live's pulsing dot is the only green one.
- The custom date calendar is fixed: each month has one title with the arrows on it (it was named twice and the arrows did not line up), the menu stays inside the window when it opens wide (October was cut off with no next arrow), the range's ends are round and lime with the days between joined in one band that rounds where a week ends, the start and end fields have no border and the one being picked has a soft fill, the arrow keys move between days and across months, and a phone shows the month the dates end in. A new browser spec checks the menu inside 1440, 1024 and 390 px, one title a month and every day's number.
- On a phone, the period line in the Briefing's hero opens the period menu again (it looked for a button that no longer exists, and the header's own period button is hidden at that width).
- Explore's numbers are the rows behind them. The tables read up to 100 rows (the report takes `?limit=`, 1 to 100, default still 10) instead of the first ten, so "Show all" lists everything it says and a row far down is no longer missing its comparison; a share is the row's people out of the period's people (it was out of the rows on show, so ten rows always added up to 100%), and a row under half a percent says "<1%". Regions, cities, languages, screens and the other breakdowns the report does not attribute sales to no longer carry a Conversion and Revenue column of zeros. Sales lists what each kind took before refunds with the refunds as their own line (an upgrade used to show the refunded amount), and says there are none in a period with no payment. The latest buyers say they are the latest few new customers, not the period's sales. The uptime card draws no made-up line, Search tells no "usual" without a period before to count from, Speed shows no empty table of slowest pages when no visit measured any, a robot named once lists all its errands, a mention shows a dash for points and comments its place does not count, the locked cards (Explore, the Briefing, Live) show what connecting gives in words and the one button, with no blurred example amounts, and the UTM table's heading no longer promises a source and medium its rows do not show. The browser suite holds every table to a site counted by hand (`explore-truth.spec.ts`).
- Switching between Live and the Briefing is smooth both ways: both screens stay built once shown (the one not on is hidden), and Live is built behind the Briefing when the page is idle, so a switch moves no data and builds nothing. Gone: the loading shape on the first trip to Live, the Briefing coming back dimmed with its cards, uptime and sources read again and two cards arriving a moment late (a page that grew about 650 px on a phone), and Live's numbers starting from nothing. A screen's width-dependent layout (Live's card fit, the chart's size and labels) is re-measured before the first frame it is shown in, not a frame after. A browser spec switches both ways twice at 1280 and 390 px and asserts one screen at a time, a height that does not change after the first frame, and no layout shift.
- Page speed is measured the way Google defines it, and the numbers that were wrong are fixed. The script reads INP by interaction (a tap is several events; hovers are not interactions; the slowest, with one set aside per 50) instead of the slowest single event; reports a layout shift of 0 as 0 (it was dropped, so a site's CLS was the 75th percentile of only the pages that shifted); takes the last entries the browser had not yet delivered when the page is hidden; ignores an LCP of a page that loaded in a background tab or came after it was hidden; times a prerendered page from its activation; and puts the vitals on the view the page was loaded as only, so a back/forward restore or a soft navigation no longer repeats the first view's numbers. The server counts one sample per page view (the largest of its reports; a tab left three times was three samples), keeps a measured 0 apart from "not measured", honours the filters (a page's own speed in the page panel), and reports how many page views stand behind each score and the scores by device. The Speed section shows a loading time by device, and shows no score built from fewer than 5 page views ("not enough yet: 2 of 5 visits") instead of a 75th percentile of a handful; the Briefing's speed story and the page panel follow the same rule. A new browser spec loads a deliberately slow page in Chromium beside the web-vitals library and checks the beacon, the stored values and the Speed section against it. The default script grows by 247 bytes gzip (2,068 → 2,315 for goals and vitals; 2,091 → 2,095 without vitals).
- The Briefing's headline agrees with the score and the run of days: when the site as a whole is above its usual, a source that sent fewer people is told as a contrast ("590 people came, above usual, though Google sent fewer") and no longer replaces the verdict with "Google sent far fewer people"; the mood word, the headline, the traffic score and "Nth day in a row above usual" all read the one verdict. A source's usual for today is the same hours of the same weekday, as before.
- Live moves as it used to: the number's changed digits roll to the new value with no blank or reflowed frame, a new visitor slides in at the top and a leaving one fades out and folds away (it vanished at once), and with the system's reduce-motion setting on the same things fade instead of slide.
- A slimmer site menu: it lists only the sites it is given (one team's), one line a site with a grey dot and "quiet 3d" when a site is quiet ("down 3d" in red when it is not reachable), the domain only where two names are alike, All sites with the total of those sites, a finder with no border from six sites (a letter typed on a shorter list brings it up), one "+ Add a site" in the foot, and no key hints. A build with several teams can put a small square with the current team's initial before the site (an optional slot of the header); it opens a short list of the teams, the current one checked, and Manage teams. The old account line inside the menu and the online-now poll behind it are gone. Without the slot (self-hosted) there is no square.
- All sites has the same header as the Briefing and Live (no darker band behind it), the site pill carries no key hint, and its head line says that only the charts follow the period ("Today · charts: last 7 days") when the numbers are today's.
- Live audit fixes: on a phone the first row under the sticky header is no longer cut off, the site's name keeps its place in the header, and the last line clears the bottom bar; on a tablet a card's note sits on its own line so labels are not cut; Escape and a real key close the account menu; the bell tells a milestone in a sentence with its currency instead of its raw key; times of day are 24-hour on All sites, the site list and the bell (which showed UTC); Mentions opens as its own page and is in the palette where it is on; the palette is a dialog, Replay and Explore's close have names, "as usual" is no longer said without a usual, Speed says when nothing is measured, short tables in full-width Explore keep a readable width, and the theme is "Auto" in both menus.
- The header shows one indicator at a time: the setup ring while setup is open (the verify step is a row in its panel), and the verified seal in the same slot once the ring has gone.
- `mentionreplay -data <dir> -days 30 -csv out.csv -md out.md` replays the Mentions matcher over the stored items of a data directory (or a copy of one), reading the sites, names and rules from the database itself and opening both databases read-only, and lists each hit with its rule and the site's pageviews and the visitors from the item's host from the day before to the day after; `-in` still reads a JSON dump.
- A new site's page before its first visit fits a phone screen (390x844 and 375x667) without scrolling: the foot, which pushed it about 20 px past the screen, is left out there until the first visit turns the page into the Briefing.
- A filter set from an address with both `f=` and `x=` (`?f=channel:AI&x=ai`) can be taken off: the cross on its chip and Clear used to put it straight back, because the address's own `f=` won over the panel's. Filters under Explore's panel are now the panel's alone, so Back undoes the last one, Escape leaves none behind, and Live (which has no period, comparison or filters) opens with a clean address; the Briefing gets its period, comparison and filters back when you return to it.
- Audit leftovers. Settings → Health stamps "Live" in the app's 24-hour time without seconds. The Briefing's email line no longer quotes today's partial headline as tomorrow's email. Explore's Sources has one UTMs tab instead of UTMs plus UTM source and UTM medium. Explore's Sales heads the list "All sales" instead of a payment count its few lines (one per kind) could not match; the net equals the lines shown.
- Replay in the Briefing is now one story for every period, one run of about seven seconds: the chart's frame and axes stay put and only the line draws on (the markers, notes and sales come in as it reaches them, and it ends exactly on the still chart), a time marker sweeps it, a count in a small pane climbs with the line to the period's exact total, and the line rests on each real moment (the day's own record for today, the report's moments for any other period; none at all when there is none) while a caption tells it. The chart's own label over its rise steps aside while a caption is pinned. The buttons (Skip, Replay again, Share, Close) and the one-line wrap-up sit over the row above the chart, so nothing is kept in the page for a replay while none is up and the page never shifts. Esc stops it, Skip goes to the end, and with reduced motion the end state shows at once. The older plain replay, its bar at the bottom of the page and its development switch are gone.
- Rows brought in with `trckabled import` get their channel from the same rules as a live visit (referrer, utm_source and utm_medium), instead of a shorter look-alike that matched pieces of a host name.
- Explore's AI view lists only the AI assistants we know (ChatGPT, Claude, Perplexity, Gemini and the rest), named by their referrer or, for an app that sends none, by its utm_source: Google, Instagram and "(unknown)" no longer show up as rows, the header is exactly what the rows add up to, and the API's ai-search answer carries the same `assistants` list.
- The browser suite's replay specs compare the chart's label offsets to a tenth of a pixel, so a label measured twice with a last-digit difference no longer fails a run.
- The chart's labels are moved by whole pixels, so a text measured twice with a last-digit difference no longer moves a label or changes the chart between two looks.
- The time on a bell row is the viewer's own clock and day, not UTC, so a row told at 09:10 where you are no longer reads 07:10, and "today" turns at your midnight.
- The bell's number stays right: it is counted from exactly the rows its menu lists (one rule for the dot on a row and the badge), and the list is read again when /now answers, when a tab is shown after a minute away and when the menu opens, so a notice that arrives while the page is open reaches the badge without a reload; reads stay at most one a minute and none in a hidden tab.
- Four numbers that disagreed between screens now agree. A month in the Briefing is told against a usual month (the months before it), no longer against one day's range, so 169 people are not set beside "usual 0-5"; a day's people use one usual, the last same weekdays that Why? lists, so the headline, the People card and the visit card cannot say "busy" and "usual 0-0" at once, and a usual of under one person says it is still learning instead of calling anything above it. The sales card lists the renewals the buyers list leaves out and totals what was kept, so 2 sales are 2 lines that add up to the headline. Explore's Overview lists the same sources as the Sources tab (a direct visit has no referrer and used to leave the list empty).
- Live's two numbers are back in their order: "On the site now" is the big one on the left and "Came in the last 30 min" the smaller one beside it (below it on a narrow phone), with the clearer labels kept and both on one baseline.
- One dialog at a time, everywhere: a dialog opened from a sheet or from another dialog takes its place (the way back is Cancel or Escape) instead of stacking on it, and the page's own sheets (the Briefing's notes and email, Explore) no longer sit over a dialog opened from them: Notes, then Add a note, was two sheets at once, and the delete confirmation on a note was drawn behind the notes sheet. A confirmation still shows over what it asks about. Sheets give focus back to what opened them and keep Tab inside. A deleted note can be brought back with Undo. A toast on a phone goes to the top while a dialog is open, so an error never covers the button it is about. Fields have no border: a soft fill, 40 px tall, with a ring in focus.
- One dialog at a time, everywhere: a dialog opened from a sheet or from another dialog takes its place (the way back is Cancel or Escape) instead of stacking on it, and the page's own sheets (the Briefing's notes and email, Explore) no longer sit over a dialog opened from them: Notes, then Add a note, was two sheets at once, and the delete confirmation on a note was drawn behind the notes sheet. A confirmation still shows over what it asks about. Sheets give focus back to what opened them and keep Tab inside. A deleted note can be brought back with Undo. A toast on a phone goes to the top while a dialog is open, so an error never covers the button it is about. Fields have no border: a soft fill, 40 px tall, with a ring in focus. On a phone the bottom bar sits under every sheet and menu and cannot be pressed while one is open, so the last button of a sheet is never covered. Escape in the add-someone and new-key forms closes the form and not the whole account window, a bad email address is named by the form itself instead of the browser's bubble, and a note's row has no stray accent edge.
- Live's two numbers no longer read as the same kind: "Came in the last 30 min" is the big one and "On the site now" the smaller one beside it, with the labels on one line and the numbers on one baseline, so 16 in the half hour against 4 online now is no longer mistaken for a mistake.
- The Briefing chart's words and marks each have a place of their own: the chart is taller (a lane for the moments' markers, one under it for the period's label, then the plot), every label is measured and placed in free space (never over the line or another label, a marker pushed aside or, with no room, counted in a +N), the biggest jump's line is in the chart's header row, the moment label uses the interface's font, and the days before a site's first visit are shaded with no usual band and no line.
- One number, said the same everywhere: a source that jumps above its usual (Hacker News "23×") reads the same in the Briefing's headline, the label over the chart's rise and Explore's rows, because all three count it against the same weekday usual (the chart label used to give the whole site's hour under the source's name, and Explore used the day before). The funnel's last step says "Paid after Signed up" (it counts people the shop could tie to the steps before it, not every sale). The "→ ~36K this month" line under Visitors shows only on This month. Explore's "vs usual" column says "as usual" or a dash instead of staying blank. In a site's first week the Briefing opens on Today, and the line under the cards says it is still learning instead of "Everything was normal".
- The v2 dashboard's rough edges from the UX audit: only one sheet of the Briefing is open at a time (opening another closes the first, Escape closes it); a settings section is in the address (`?settings=alerts`) so it can be linked and survives a reload; ⌘K finds every settings section, Share, Alerts, the Mentions page, the theme and Sign out; "Move up" and "Move down" are left out at the ends of the site list; Data & privacy and Health say they could not load, with Retry, instead of a bare "Not found"; the Verified seal counts a source only if it has answered; Verify's "Checked at" uses 24-hour time in the site's zone; the "vs usual" column shows a dash instead of blank cells; Mark all read is disabled with nothing unread; Mentions hides sources with no mentions; the Full width button is left out on a phone; a KPI card's label and note wrap instead of being cut; Peek shows a busy pointer while it opens.
- The Briefing and Live no longer shift while loading: the foot of the page is drawn once the page has settled, and the Visitors tile keeps the room of its pace line.
- More of the audit: the public product no longer offers "Ask Peek" in ⌘K or on the logo (it has no Peek; the logo goes to All sites), a build that has Peek keeps both; the funnel card says "usually about 31 of 169" instead of mixing a count and a percent; the Install check says what it looked at ("Snippet seen" or "Snippet not seen") instead of "Not verified"; desktop copy says "click a row", a phone "tap" (all six languages); Explore at full width has the period, with its menu; the Overview shows Downtime only when there was some; the Briefing's notes sheet is titled "All notes"; a single calm topic reads "Search looked normal"; General shows "Saved" only after a save; Explore's mentions text no longer names Product Hunt when it is not searched.
- A narrowed view of today (a page filter in Explore) no longer fails to load its funnel: the report said the day before ended the day before that when it compared today with the same stretch of yesterday.
- On a slow connection the page's foot waits until the Briefing has its numbers, so it no longer jumps down when they arrive; the suite's test ports can be moved with E2E_PORT_BASE (default unchanged) so two runs on one machine do not collide.
- The setup ring shows at once: it comes from what this browser last read for the site and is refreshed quietly behind it, instead of leaving an empty place for the first few seconds. A site this browser has not read yet shows it at the next look (so it never pushes the header's controls), and a site that is fully set up never flashes it.
- Mentions you can trust (still off unless `TRCKABLE_MENTIONS=on`; when unsure, a mention is not shown). The site's address is the only automatic evidence, matched whole and in any case (`acme.example`, `www.`, a subdomain, `acme[.]example`), never inside a longer name or another ending (`acme.example.org`), and a site's own pages are never mentions. A name word the owner adds counts only with a topic word of the site beside it (in the news also only as a phrase of two words or more), so "Dan Albas MP Report" is not a mention of albas.al. Per site: topic words, required words, excluded words and blocked sites (`/mentions/rules`). "Not about us" hides a mention for good, keeps it in a hidden list and offers to exclude the words that set it apart or block its source (`/mentions/{id}/not-about-us`, `/restore`, `/mentions/hidden`). A page that sent visitors is a confirmed mention with its visitor count and is listed first. Adding a name word can be checked against the news first: a headline that names it without the site is shown with words to exclude (`/mentions/lookalike`). A story told by several publishers, or by Google News and the publisher, is one mention (the same address or a near-identical headline, Google's link read as the publisher's), and every count is the rows a person can see. What was already found is checked against the rules again each round. A build can set one more check, "is this about the site?", that runs only after a match and keeps refusals hidden (`SetMentionJudge`); without it nothing changes. `go run ./cmd/mentionreplay -in dump.json` runs the matcher over a JSON dump of stored items and prints every hit, read-only.
- Mentions no longer match a site by its bare name: only the address (`acme.example`, `www.acme.example`) is searched unless the owner adds a word, so a headline about someone who shares the name ("Dan Albas" for albas.al) is no longer a mention. News items kept under the old rule are dropped at the next round when the site's words no longer name them. Mentions is now off until `TRCKABLE_MENTIONS=on`: while off nothing is searched, and the dashboard, API, bell, setup list and weekly email show nothing of it.
- A Briefing "Why?" can lead on to Peek again: under its text a build that has Peek shows Ask Peek, which opens Peek with the question and the numbers behind it ready to send. The public product has no Peek and shows the text alone, with no button.
- The site menu is the one place for sites and accounts: a build with several accounts opens their list in place from the account line, All sites opens the overview (it opened the last site), the person is always the last thing on the right of the header, the header keeps a band of its own so the page scrolls under it without touching the controls, a full Explore uses the whole window's width, and Explore's tab bars (Goals, Retention, Time to convert and the rest) keep every label whole, with the open tab in view, at the side panel's width and on a phone. From 700 to 1100 px (a tablet, an unfolded phone) the header is compact: no key hint on the site, the setup ring's line in the site menu, the period said short with the whole in its tooltip, and the search a square like the bell and the person; no control overlaps another at any width.
- The header's controls look like one set at every width: the site, the search, the bell and the person are boxes of the same height (40 px on a phone) with the same border and fill, one gap between them, and a long site name is cut with an ellipsis before anything is pushed off the screen.
- The bell on a phone works again: pressing a row, Dismiss, Mark all read or Archive in its sheet no longer shuts the sheet before the press lands, and the sheet is announced as a dialog.
- Live moves a little more calmly: the half hour's bars slide one place left when a minute passes instead of jumping, and the Live dot beats once for each new visit. A long "On the site right now" list scrolls inside its card with a soft fade at the bottom while more rows are below, the two cards keep one height, and "See all" turns into "Show fewer" to fold it back.
- The first hints (rows, then Peek) show again: the old Story-card hint pointed at a page that no longer exists and held the others back. "See this page" in the leaving-after-one-page guide opens Explore on that page, and the last leftovers of the old Data page's address handling are gone (an old address still opens the Briefing, or Explore, and a test keeps that).
- An open dashboard asks the server far less: the 30-day report, the sites list, the mentions and the bell's lists are read on load, when the page, site or period changes, when a burst of visits settles (at most every 30 s) and on return to a tab left for 5 minutes, no longer every few seconds or again whenever the sites list moves; only /now polls, and a hidden tab asks for nothing. The footer's server dot no longer calls /api/v1/health for accounts that cannot read it, so the 404 on every load is gone, and a site's modules are read once for the page.
- Which notices the bell has read are kept at /api/v1/me/bell-read (it was never released under the old name).
- The Journey dialog writes whole-dollar amounts like the rest of the dashboard ($49, not $49.00).
- Settings looks like the rest of the dashboard: the same cards, type and controls in every section, light and dark, the site name once, and on a phone a list of sections that opens the one you pick.
- The visitor journey window keeps one height (the visitor and the numbers stay in view, the visits scroll inside it), and every visit lists its own pages: visits after the first could show "2 views" with no pages, and a very long visit no longer takes the room of the others (its list says "+1,960 more" and the view count stays exact).
- A setup ring sits right of the site switcher, following the selected site: how many of the steps that count are done ("4/9 set up"), and under it (a bottom sheet on a phone) the checklist with the one action each step needs, "Not for me" on the optional ones (they move to "More you can add", where one click brings them back), a line about what kind of site it looks like with a way to change it, and "Hide this". When everything counted is done the ring is a check for 7 days, then goes; it comes back if a step becomes undone. Viewers see it and cannot act, and shared links and embeds do not show it. Settings → Data & privacy has an "Add my current IP" button.
- The new pages' last few words (Try again, Upgrades, the empty earners hint, the lower-than-usual line, and three load errors) are in German, Spanish, French, Italian and Dutch.
- The Briefing's chart has its own row for the words above it and the Notes button, so they no longer sit on the chart's labels, and Replay and Why? have room between them
- The menus and lists share one row: the palette, the site list, the period, Explore's menus and the bell and the account menu show one active row at a time (the mouse moves it, the arrow keys move it, no second fill), neighbouring rows have a small gap so their fills no longer merge, icons sit on the title line, and the spacing between title, hint, group label and panel edge follows one 4px rhythm. The chosen row is told by its colour and check, not a fill.
- The header stays at the top of the window while you scroll (its bottom edge shows once the page has moved under it), and N (Now) and 4 (28 days) pick a period again, with the ? list naming them.
- Switching between Live and the Briefing is smooth: the other tab's code is fetched while the page is idle, a tab you come back to shows what it showed at once and refreshes behind it (no "Loading" line, no page building up piece by piece), the first visit shows a loading shape with the page's own boxes and sizes (Live too, no layout shift), and Explore opens and closes with a fade and a glide that finish before it leaves (instant with reduced motion).
- The Briefing's numbers agree and compare like with like. A period that is still running (today, this week) is told against the same stretch of the one before, not all of it: the report takes `sofar=1` with `compare=previous`. The headline, the People card, the score and the run of days above usual read one verdict, and people are counted the way their usual is (hour by hour against hour by hour), so a busy day no longer reads "as usual" on one card and "above" on another. "Since this morning" is a count of people (the report takes `sincehour=9`), never a sum of hours, and goals without a label read as words ("Outbound clicks", "Form submissions") instead of their event names. A source that sent far fewer people cannot lead a "busy" headline, Facebook and other known places are named, not their hosts, and the chart no longer says hours were above the usual band when the day as a whole was inside it. An Uptime nobody measured is left out of the score and the cards instead of showing a dash, and a part that cannot be told no longer counts in the score. The score and its three parts open a sheet that shows how each is worked out from the day's numbers, with a link to the table behind it.
- The light theme reads clearly across the new pages: the Briefing chart's lime lines, labels and sales pills use the darker green, the selected tab and palette row, the skeleton shimmer, the phone's tab bar and the scrims are light instead of dark slabs, and the down band, usual band and the "now" shade show on white. The colours are tokens now, so dark looks the same.
- Settings → Payments shows the number of payments recorded, and its Finish setup button sits under the text inside the card on a phone.
- Explore's numbers agree with the Briefing: the Sales tab counts every payment and lists upgrades beside new customers and renewals, so it adds up to the same net as the Briefing and the latest buyers; the sources, countries, devices and browsers tables carry each row's sales and revenue; the search average position is the one Search Console gives (weighted by impressions) in the Briefing and in Explore, and the Briefing's search card labels it; Highlights no longer says "nothing changed" when it could not be read; All sites names the sites below their usual instead of saying all look fine; and every Explore tab that reads its own numbers shows a loading state, an empty state or a clear error with Try again, with the phone's sub-tab strip scrolling instead of clipping its labels.
- Live's left card is as tall as what is in it: the top sources are rows (a bar, how many, the percent), the revenue sample is one short block, the bottom row is one column when the card is narrow, a quiet half hour draws a visit as a short bar, the two big numbers are one pair, and Online now can no longer be more than the visitors of the last half hour (someone still on a page opened earlier counts in both).
- Live's "online now" number is bigger than the old Live's, and when it changes it rolls to the new value with one brief accent flash (only a swap with reduced motion).
- Live's sample Revenue today card keeps its size, so its Connect button is no longer cut off; the account menu sits at the bottom as a sheet on a phone; and a notice told while a screen is being drawn again waits for the next one instead of getting lost.
- Live welcomes a new visit again: the row slides in at the top while the rows below make room, a soft lime glow fades and its dot beats once, and the online and last-half-hour numbers count up instead of swapping. Ten or more at once enter together, reduced motion keeps only the glow, and nothing moves on the first look. The half hour can also be drawn as a line (a small bars and line switch on the card, remembered in this browser), with the same minutes, tooltip and axis.
- A build with its own list can show it in the bell: a notice can be put away (a small x), the archive is a second view and Mark all read reaches the build's list; a build can also put its own rows around Profile in the account menu, name the person and their role, change what Sign out does, show a workspace mark, a site being handed to someone (a note and a Stop on its row) and draw Add a site off with a reason.
- The setup checklist has an API: `GET /api/v1/sites/{site}/setup` says which steps are done (the script seen on two pages, your own visits left out, time zone and currency, a goal, payments, a funnel, Search Console, AI crawlers, your own-domain script) with what counts toward the total, steps you can skip with "not for me", and a guess at what kind of site it is (shop, SaaS, content) read from the homepage by the install check; the setup docs are in docs/setup-checklist.md.
- The header holds the brand's ghost again; the site switcher is calm (a mark with its state dot, name and today's visitors on every row, one seal beside the name, Add a site and Settings in one foot row with the rest under More); the bell lists only what has a number to say, a build's own feed replaces the site's own surges and milestones where it tells them, and a new notice chimes (the sound setting) and wiggles the bell; a period other than today has a × beside it, and Esc, that goes back to today.
- The Visitors tile says "→ ~9.4k this month" again once three days of the month have gone, and the chart's header says how many mentions the period has (pointing at it lights their dots, a click opens the Mentions page).
- The Briefing keeps what the old Data page had, each in its place: the moments' markers, the sources' and links' pills and the mentions' dots over the chart (the search list, ⌘K, puts the pills away or brings them back), the busy moment's band and the line that leads back to it, a long period played as a story with a card that sums it up, the guide to leaving after one page (a line under the numbers, and the search list), the seal on the cards that rest on payments or Google's own data, and Google's searches beside the assistants in AI & search.
- Shared links and their embeds open the new page, read only: the Briefing and Explore on what the public report carries (no Live, no site list, bell or person, nothing that writes), under a header with the site's name, logo and colour. The old Data page is gone: its addresses (?view=data, ?v=explore, Full) open the Briefing or Explore, and the share card and the link's look (logo, colour, domain) are one tap away in Settings → Sharing.
- The weekly email has a "Who talked about you" section: up to three mentions of the week, each with its source, its title as a link and the visitors it brought, and a link to the rest on the Mentions page; a week with none leaves it out. The new pages now say Mentions watches Hacker News, Product Hunt and the news and blogs, in all six languages.
- Sales and refunds say more: a refund shows as its own line on the Briefing with the number in the last 90 days, a sale shows the buyer's billing country when the payment provider sends one (Stripe and Polar), and the signup path ends in a Paid step once payments are connected.
- The bell remembers which notices you have read on your account, so the count is the same in every browser and on every device; and in the Briefing a refund and the sales beside it each open their own Why?, the number's Why? can be closed again on a phone, and a test opens every kind of Why?.
- There is no Modules page any more: funnels, notes, the weekly rhythm, journeys, the map, retention and crawlers are simply there, each with a short empty state and its one first step when nothing was collected; revenue and Search Console appear once connected (connecting is the switch); and Settings → General has one list, What the script records, with Goals (outbound links and form submissions are two checkboxes inside it), Core Web Vitals and Heatmaps, each line showing its size in the script. New sites record Core Web Vitals; sites that already chose keep what they have, and turning a choice off never deletes data. A new site's script (goals and Core Web Vitals) is 2,068 B gzip, held to the 2 KB budget by the build; turning Goals off also stops outbound links and form submissions. Turning off a choice, or turning on cookie consent, asks first. Sites that had connected a payment provider or Search Console are switched on for them. The API for modules still answers, so older clients keep working.

## 0.7.25 (17 Oct 2026)

- The dashboard's keys follow the new pages: E opens Explore only, L and B switch, T Y 7 3 9 1 W M, the arrows, C, R and A work on the Briefing, and the list and the docs say exactly that; Explore tells a day against the same usual as the Briefing, an address with filters opens Explore with the chips on, notes can be edited and deleted from the notes sheet, Create (goal, funnel, note) is in the palette, Live names new visits to a screen reader and shows phone against computer, numbers follow the language, and all five languages have the new pages again.
- Explore's tabs that were the old cards (highlights, sources that pay, pages that sell, latest buyers, people, retention, the charts, AI and search) are drawn in the panel's own tables and lines, every tab has a name in the tab bar, and an old address with a funnel's steps (fs=) or ?x=ai opens what it names.
- The light theme of the new header and menus reads clearly (the site list, the Live and Briefing tabs, the fields and hover fills), the faint grey text is a little lighter in the dark theme, and the bell and the online counts are read a moment after the page, not with it.
- Tooltips and menus (the site list, the period, the bell, your menu, Filter, the (i) tips) are drawn on the page's top layer and kept whole inside the window, so a card's edge never cuts them off; a test opens each at a phone, a tablet and two desktop widths.
- The dashboard's new header and Briefing: one header on every page (site list with pins, groups, drag and the domain choice, the bell, your menu), a Briefing that reads like the walkthrough (the signup path leaking, a first customer from a new country, numbers and lines that glide to the next period, loading shapes that match the page), and a page for a site before its first visit with the one line to paste, the check and every other way to install.
- Switching between Live and Data keeps the scroll place you left in Safari too: the page holds it while the cards fill in, until you scroll yourself.

## 0.7.24 (16 Oct 2026)

- The site list's search box shows a thin border while you type instead of a bright ring, and a test keeps the phone's site list a sheet on the screen in every browser, light and dark.
- Money coming in is told the moment it arrives, in plain words: "New customer · $42 · via Google", "Upgrade · Pro → Business · +$218", "Renewal · $348", "Refund · −$12" (the source and the plans only when they are known, never guessed). The Live pulse, the toast and the browser notice say the same line, a Sales moment on the chart says what its payments were, and a payment a reconciliation finds later is told with its real time and no pulse. A charged change of plan is now an upgrade, not a renewal (Stripe, Paddle, Polar, Lemon Squeezy), and each payment is told once however many events the provider sends. The "Someone paid" alert became "Money in": one message for each new customer, upgrade and refund as it happens, on by default for new sites and for sites that already have alerts on, to where those alerts go, and off with its switch. Test-mode payments tell nothing, and a connection in test mode says so.
- Every email is drawn from one kit: a white card on a soft grey page with the ghost and the name on top, the inbox preview line, hairline rows with the value bold on the right, a lime pill button with an arrow (also in Outlook on Windows), and a footer that says why you got it with its stop and settings links. Each kind has its own top: the milestone cheers in confetti with a bar to the next step ("Next up: 25,000 · 40% of the way"), the surge shows the last 30 minutes of people online as bars, a site that is down or stopped gets a calm red note with what we checked, a site that is back a green "It was down for 23 minutes", a mention a quote card with the source's mark, points and the sentence that named you, and the weekly and client reports a stat row with green and red change chips, a bar for each day (the best one lit) and bars under the top sources and pages. The sign-in code email moved onto the same kit. Dark mode works in Apple Mail, the Gmail apps and Outlook.com, no domain or date turns into a blue link, and the plain-text part is written from the same blocks, so it always says the same. `trckabled emails preview <dir>` writes every email as a page with a gallery to look at them side by side.
- The milestone email is a celebration: the ghost cheers with a little confetti at the top of a lime-tinted box, the headline is warm ("librarialbas.al just passed 10,000 pageviews 🎉"), the number is the lime hero, one real line says how long it took from the first visit (only when that is known; otherwise the day it was reached) with "Next up: 25,000", and the button says "Open librarialbas.al". The plain-text part says the same. Other alerts keep the sign-in code email's layout.
- Alert emails look finished: the site name sits muted under the logo, the number is the hero with its word under it ("10,000 pageviews"), one line says "Reached on 15 Oct 2026", and one lime button opens the dashboard. Gmail and Apple Mail no longer turn the domain or the date into a blue link, the footer links are normal size, the layout is 600 px wide, and the plain-text part says the same. The surge, mention, stopped and down alerts share the layout.
- Badge and widget links to trckable.com are nofollow.
- The story's loading boxes follow the three-column answer cards, so nothing jumps when the numbers land.
- On a desktop with nobody on the site, the "On the site right now" card stretches to the height of the Live card again, with its line in the middle, instead of shrinking to a short box. The green "Back" chip after a gap now shows only for a gap of 15 minutes or more, and goes an hour after visits came back (not a day).
- The story's answers are compact: three columns and two rows on a desktop (1100 px and up; with five cards the last takes the two slots left), two columns on a tablet, one on a phone, with tighter padding and a shorter chart so no card looks empty. The heading no longer counts: "Your questions, answered" (also in German, French, Spanish, Italian and Dutch).
- A site that stopped is told once and nothing floats over the page: the foot's status (red for down, amber for quiet) opens what happened and what to do, the Live card says Down or Quiet in its header, and the site's name carries a red or amber dot (a site that fails is never drawn green, even while visits still arrive). The floating Down badge is gone. Live is quieter when empty: a faint flat line instead of a wave and a pill, no heading over an empty sources bar, "Quiet since 14:05" instead of "Waiting for the first visit", the explanation behind a "?", and a card as tall as what it says; on a phone the on-site list is one line, Today comes first and the "Import your history" sheet no longer covers the first screen. The sign-in page keeps its help behind a "?".
- Mentions left their own card: the chart marks each day a mention was posted with a small dot (a count when several share the day; hover lists the source, title and the visitors it brought, a click opens the link), and the Sources card has a Mentions tab with one compact row per mention: source, title, date, visitors. A phone keeps only the dots. Notifications for new mentions are unchanged. The markers wear the source's own mark (a count when several share a day), the chart's header says "Mentions · 3" for the period (hover lights the markers, a click opens the Mentions tab, a sheet on a phone), the tab carries the count, and the "what sent this jump" line names a mention that brought a notable share of it.
- Sites overview, honest rows: a quiet site's pill ("no visits 10h") and its line ("No visits for 10h. Last visit 02:14.") now come from the same last-visit time; the pill used to read "1m" for any quiet site. A last visit from today is given as a time, not a weekday. The header says "Today" where the numbers are today's (the period control still sets the sparklines, named on hover), each site's avatar carries the Verified seal when an independent source stands behind it, and the Uptime tile says "1 quiet" next to its percentage while a site has no visits instead of reading as all fine.
- Which link worked?: the story has a card in "Your five questions" that names your best tagged link of the period (a ?ref tag or a utm_source) and one runner-up: "Your producthunt link brought 120 visitors and 6 sign-ups. betalist brought 40, none signed up.", with the sign-ups as the big figure (visitors when no goal is counted), how well that link converts against your usual, and a button that shows only that link's visitors. It shows only when a tagged link has 20 visitors in the period or someone reached a goal through it, and has no empty state. It replaces the Your links card under the cards (the All links page stays in the ⋯ menu). localhost, 127.0.0.1, ::1 and addresses ending in .local, .localhost or .test are never counted as a link or a source, at the server and on the page.
- A quieter foot: no logo and no card, one hairline over a single line. It says "All systems normal" with a lime dot (red, with the site and why, while one of your sites is down), hints the keys that exist ("/ Filter", "? Shortcuts"), shows "v0.7.23 · What's new" (with a lime dot while a newer release is out), Docs, Feedback and the project's GitHub link. A phone gets two quiet lines and no sideways scroll.
- One period control: the calendar, "Last 30 days", a small "± vs before" tag while a comparison is on, and the chevron are one button instead of a button and a box beside it. The comparison's choices (Off, Before, Last year, Custom) moved into the same list, no longer hidden under More. The C key and the screen-reader text stay.
- A refresh no longer jumps through three loading screens: the page paints the dashboard's own boxes at once (with your site's name in them), the numbers land in the same places, and nothing moves. The story shows its own boxes while its first numbers load instead of Explore's layout first, and the loading ghost is kept for sign-in and setup.
- A tidier header: the site's avatar carries a small Verified seal (the "Verified · N" pill is gone; hover says what, a click opens what stands behind the numbers), the cog is "Site settings" in the site list, and the domain choice (All or one domain) lives in the same list, with "· All" or the picked domain after the site's name. A badge is now one independent source of its kind: Payments (any of Stripe, PayPal, Paddle, Lemon Squeezy, Polar, Dodo) and Search (Google Search Console); trckable's own snippet no longer counts, so its "Live" badge on Visitors is gone and a site with no independent source has no seal. The panel lists what is earned and a Connect row for what is not.
- Less wasted work: a report that is still on its way is cancelled when you move to another site or period (a read another part of the page still wants goes on), and the pulses on Live's chart and a hover delay on the Visitors sources are cleared when you leave the view.
- Verified sources: a small seal on your site's avatar in the header says which independent sources stand behind your numbers ("Verified · Payments"), and its panel lists each one with a Connect row for the ones you have not set up. A badge is one independent third party, one per kind: Payments (Stripe, PayPal, Paddle, Lemon Squeezy, Polar or Dodo count as the same badge) and Search (Google Search Console, synced in the last 3 days). The trckable snippet on your site is not a source and gives no badge; with no source there is no seal at all, and one that stops working drops out at once. Small badges ("Payments verified", "Search verified") sit on the Revenue, Which source pays and Search terms cards, the site switcher marks sites that have one, shared links show the same seal for the people reading them, and Settings → Widgets has a Verified badge for your own pages that shows nothing while no source works. `GET /api/v1/sites/{site}/verified` returns the same list.

## 0.7.23 (15 Oct 2026)

- Where a jump came from, on the charts: when Hacker News, Indie Hackers, Product Hunt, Reddit, X, LinkedIn, Google, Bing or an AI assistant (or one of your tagged links) brings its first visits or a jump on a day, the Visitors chart and "What happened, day by day" show a small marker ("+40"), at most three, the biggest only. Open one and it says "Hacker News sent 40 visitors on Oct 2" with one button, "See these visitors". When one source explains most of a day's rise, one line on the chart says so. "Show markers" in the replay speed menu turns them off. Nothing is asked for on the first load.
- Domain switcher: a site seen on more than one domain shows All and each domain beside its name in the header; a click filters the whole dashboard to that domain, All clears it, and it stays in step with the "Domain is …" chip. With more than four domains the rest sit behind More; on a phone it is one chip with a menu.
- Domains: a site that runs on more than one domain (example.com and docs.example.com) gets a Domains tab in the Pages card, listing the visitors per domain; a click on a row filters the whole dashboard to "Domain is docs.example.com". A site on one domain shows no tab. The API takes `f=hostname:docs.example.com` as a filter and returns the list in `dims.hostname` (with `hosts`, the count) once two domains were seen.
- A site's state follows its visits without a refresh: the Quiet and Down badge, the switcher's dot and line, All sites, and the Sites list read one sites list that the dashboard re-reads every 15 seconds, so a new visit clears "Quiet" at once and a site goes quiet with the clock.
- Info tips stay inside their panel: a tip near the edge of a table or a sheet slides back in instead of being cut off.
- Cards and alert emails can hand a question to an add-on: a card raises a `trckable:ask-about` window event, alert mails can carry an optional link, and the footer loads lazily. Nothing changes on a plain install.
- Your links is on the dashboard now, not only in the ⋯ menu: a card above Mentions with the three tagged links that brought the most (mark, tag, a bar, visitors, and a goal badge), a tap shows the dashboard for that link, and "All links" opens the page. With no tagged visit yet it is one slim line with a sample link to copy, which you can hide. It loads when it is about to be seen, so the first load is unchanged.
- Mentions looks lighter: the card on the dashboard now sits right under the chart, with each mention as a small tile; the page shows every mention as a card (place, time, title, author, the visitors it brought big, with their curve), and with nothing found yet it is a calm "No mentions yet" card with a live "Watching" dot, your words as chips with a + chip to add one, the places we look as logo tiles, and a faded sample card. Explanations moved into tooltips.
- Changing the period or a filter no longer flashes: the numbers and chart on screen stay, a little dimmer, until the new ones land, the markers on the chart no longer blink out and back, and cards waiting for their first data show a soft shimmering block of their final height instead of a spinner. Nothing moves when the data arrives, and reduced motion turns the shimmer and the fade off.
- Chart hover tips stay fully inside their card: at the first or last minute of Live, and in every other chart, the tip moves to the side of the cursor that has room, or above it, and never covers the point you are on.

## 0.7.22 (14 Oct 2026)

- Your links, in the ⋯ menu: every link you shared with a ?ref= tag or a utm_source as one row, with a bar for its visitors, the visitors who reached a goal, the revenue credited to it, a 30-day line and when it last brought someone, for the dashboard's period. A tag and the site it names count as one row. A tap on a row opens the dashboard for that link alone. Before the first tagged visit it offers a sample link to copy.

## 0.7.21 (14 Oct 2026)

- All sites: each site card shows who is online right now, large with a live dot (grey "0 online" when no one is), with today's visitors under it and a small ↓/↑ percent chip against the same time last week (amber when lower; the sentence is in its tooltip) and a red "no visits 22 h" chip for a quiet site. Sites are grouped by the real comparison: 15% or more below the usual pace is "Lower than usual", 15% or more above is "Busier than usual", else "Steady" (before, 15 to 26% below sat under Steady), and sites with no visit in 30 days are "Quiet". The Live card keeps only events (busy moments, went quiet, stopped answering). On a phone the footer is one row and stays clear of the Peek button.
- Mentions: see where your site is talked about and what it brought. Every 20 minutes (`TRCKABLE_MENTIONS_EVERY`) trckable searches Hacker News, the news and blogs, and Product Hunt (with `TRCKABLE_PRODUCTHUNT_TOKEN`) for your address, your site name and up to 10 words you add in Settings → Mentions, and shows each mention on the dashboard with the visitors that came from it in the next two days. A traffic jump that a mention explains says so in Replay ("posted on Hacker News, 212 visitors came from it"), Live shows "From Hacker News now" while one is sending people, and a new Mention alert (off until you turn it on) tells you when one brings 20 or more visitors or reaches the Hacker News front page. Only the link, a short title, the author's public handle and the time are kept, and they are removed with the site and with its retention. `GET /api/v1/sites/{site}/mentions` and `/mentions/keywords` serve the same to the API.
- Mentions has a page of its own (the ⋯ menu, or "All mentions" under the dashboard's cards): who is talking about your site right now, a feed you can filter by place and period with what each one said and how many people it brought, and a panel per mention with the traffic it sent over your usual traffic, what those visitors read and where they are from. Mentions are marked on the main chart, a site with a fresh one shows "Talked about" in the All sites list, and Live's chip opens it.

## 0.7.20 (14 Oct 2026)

- A site whose firewall blocks our uptime check (a 403 or 429 answer, or a Cloudflare challenge page) is no longer called down: those looks do not count as failures, send no down mail and do not end a real outage. The site shows "Can't check" with the plain note "We can't check this site: its firewall blocks our checks. Your visitors aren't affected.", and the panel's list of checks marks such looks as blocked. A homepage behind a login (401 or 407) now counts as answering; a 404 or other client error, no answer, a failed lookup or handshake, a timeout or a server error (5xx, including Cloudflare's 520 to 526) is still down.
- Emails look like trckable. The sign-in code email says why it was sent ("Someone asked to sign in to the trckable mobile app with this email address"), shows the code large in a box, and where and when it was asked from (device, time with timezone, approximate place); the subject is "Your trckable app sign-in code: 331 983". Every alert email now has the logo header and the trckable.com footer, and "Tracking stopped" says what happened in plain words ("No visits for 6 hours"), what the checks suggest (quiet night, script removed, or site down), the last visit with its timezone, and an "Open site status" button; its subject is "example.com: no visits for 6 hours".
- A link tagged `?ref=trustmrr` and a visit from trustmrr.com are one source in the Referrers list: the tagged visits join the site's row when that site also sent visitors in the same period. A tag whose site never appeared stays as it is. New-referrer insights and a spike's top referrer count them as one source too.
- The uptime check spreads its looks over the whole 5 minutes instead of bunching most of them at the end, and only ever calls a plain domain: a site address with a port, login, `?` or `#` (for example `1.2.3.4:6379`) is refused when you add it, with a message saying to use just the domain, and is skipped by the check if it is already there.

## 0.7.19 (14 Oct 2026)

- A site that stops answering is noticed within minutes, not a day: every 5 minutes the server loads each site's homepage (one plain request, no scripts). Two failed looks in a row open a Down incident with the cause in plain words (for example "Your homepage answered 503" or "No answer within 10 seconds"), mail the same address as the tracking-stopped alert once, and one good look closes it and says how long it was down. The Uptime & incidents page and the Sites Uptime card count these looks. Self-hosters can change the interval with `TRCKABLE_UPTIME_EVERY` (default `5m`, `0` turns it off).
- A site that is not answering our checks now says so everywhere: Sites lists it under Needs attention with a red dot and "Not answering since 10:42", its headline leads with it instead of "look fine", every page of the site carries a red bar with the cause and a link to the incident, the Live switch shows a red dot, and the down alert uses the same words. A short watch on the Uptime & incidents page says "Checked for 4m, down for 3m" instead of an uptime percentage until a site has been watched for an hour, the status badge and its panel also show on the Live view, the panel lists the last five checks (time, answer, how fast) and says the time down once, and the footer reads "trckable: all normal" so it is clear it is about our service, not your sites.
- The panel behind the floating site-status badge scrolls inside itself on a short screen and keeps its buttons in view, and the page foot leaves room under its line so the badge no longer covers the Changelog, Docs and Feedback links.
- The page foot and the Feedback box speak your language (German, French, Spanish, Italian, Dutch): the server status, Changelog, Docs, Feedback and the shortcuts label.
- Feedback notes are removed together with the person who wrote them and with the site they were written on (and notes left behind by people or sites already gone are cleared on upgrade).
- The View menu on Sites only offers what changes the page: Layout is gone from Uptime, which has its own list. The Add site button is gone from the Sites header (it stays in the site menu). Period and View look like one set (same height, radius and icon size), and View shows a small dot when it differs from the default.
- Sites is honest about a site nobody has visited yet: it sits in its own "Setting up" group with an Install button instead of under Steady, the headline says it is waiting instead of "looks fine", the Uptime card says "Not watched yet" until a site has been watched, and the "against last week" line hides when there is nothing to compare. The install card has a "← Sites" link back.
- The close button on the first-screen cards (Import your history, Weekly email) sits at the right edge of the card's header, round like the one on dialogs, instead of right beside the title.

## 0.7.18 (14 Oct 2026)

- The foot of every page is one faint line: the ghost and how the server is doing (normal, delayed, or can't be reached, checked once a minute while the tab is open), then the version, Changelog, Docs, Feedback and the shortcuts. Feedback opens a small box; what people write is kept for the instance's owners, who can read it at `/api/v1/admin/feedback`. On a phone only the dot, the version and the shortcuts stay.
- The Uptime & incidents page is calmer: a period without an incident is one card instead of four, the day strip explains each day on hover, and the period menu opens under its picker. Days before a site was watched show as "Not watched yet" instead of green, uptime counts only watched time, and a quiet site says its uptime is from down checks only.

## 0.7.17 (13 Oct 2026)

- On Sites, each row shows the site's icon (or its letter) and, under its name, its web address; the Live panel lines up with the list and shows each site's icon, the period, View and Add site buttons share one height, and the chosen segment of every segmented switch (View menu, Live | Data) stands out as a raised pill.
- The mobile app can sign in with a six-digit code sent by email (where the server can send email) and keeps its own sign-in per phone; Account lists those devices and removes them, and removing a person ends theirs; a new password ends every other sign-in. A server without email keeps the password.
- On Sites, the totals strip has an Uptime card (incidents in the period and how much of it your sites were up), and the Uptime and Revenue cards open their view.

## 0.7.16 (13 Oct 2026)

- The page with every site is called Sites and lives at /sites; old /all links still open it.
- On All sites each site is one line: who is online now is left to the Live column, and a row compares today with the usual instead.
- Add a site refuses placeholder domains such as example.com, test.com and demo.com, in the dialog and in the API, and says to enter your own site's address.
- The share bar under Where they're from fades out softly at both sides, like the card lines.
- On All sites, the period moves out of the View menu into a pill beside it, like the site dashboard's. The View menu is about half as tall: Show and Layout as switches, and the sites as a short checklist with All and None.

## 0.7.15 (13 Oct 2026)

- In the site switcher, the tooltip of a down or quiet site opens beside the menu instead of over the list.
- The small charts on cards keep their line off the bottom edge and fade out softly at both sides.
- Every time a site was down or quiet is now kept: when it began and ended, how long it lasted, what the checks saw and about how many visits it cost, with a short note you can add. A small mark on the chart shows where one began; the badge's panel and the ⋯ menu lead to a page with the figures, a day-by-day strip (a year grid for long periods) and the full list. All sites has an Uptime view in its View menu.

## 0.7.14 (13 Oct 2026)

- All sites tells you the day: one sentence about every site, the sites that need you first, who is online now and a live feed beside them. One View menu sets the period, Visitors or Revenue, which sites, and Overview or Table (every site as a sortable row); your choice is in the address and is remembered.

## 0.7.13 (13 Oct 2026)

- When a site is down or quiet, the dashboard shows a small badge in the bottom-right corner instead of a large card above the report. Click it to see the gap chart, what was checked and what to do.
- The down or quiet icon in the site switcher shows its tooltip again.
- Menus and pop-ups have a fainter edge.

## 0.7.12 (13 Oct 2026)

- The "stopped receiving visits" alert now sends one email when a site goes quiet and one more after three days if it is still quiet, then stops until visits come back. It used to repeat every 6 hours for as long as the site stayed silent.

## 0.7.11 (13 Oct 2026)

- The bounce guide no longer says "nothing unusual" and "usual ~0%" for a site with too few visits. When the period or the 4 weeks before have fewer than 100 visits, it shows the share that leaves after one page and says there are not enough visits yet to say what is usual.
- The site switcher marks the chosen site with a small dot in the text colour instead of a check, and filled rows keep a small gap so they never merge.
- Cards that come up beside the chart (a surge, a sale, a milestone and the rest) now have a clear start, body and footer: a header with the icon, what it is ("Busier than usual" for a surge), when ("today 16:45") and the close; a body with the number and one line under it ("2.4× the usual · mostly from facebook.com"); and a footer with the buttons, "See it" outlined and "Share" filled at the same height. Other moments that landed beside the open one are listed under their own label ("Also around then") instead of as a loose line.

## 0.7.10 (13 Oct 2026)

- Far fewer requests from an open page. The tracker's "still here" report goes every 3 minutes instead of every minute (the live count covers the last 5, so nobody drops out of it), and only while the tab is shown; back on screen, the next minute reports. The dashboard no longer refreshes anything in a hidden tab, and reads once when the tab is shown again; how often it refreshes while shown is unchanged.

## 0.7.9 (12 Oct 2026)

- Bounce guide: when visitors leave after one page clearly more than usual, the amber bounce chip on a site in All sites and a new card in the Story ("8 in 10 leave after one page (usual ~5 in 10)" with "See why") open a four-step walkthrough: what happened (the rate, a daily line against the usual band, the day it started), where they leave (the pages, sources on a device and slow loads, this period against the usual), why (a picture for each cause), and a short list to try with buttons ("Open the page like they do", "See this page in Data", "See speed details") and ticks that stay in your browser. Arrow keys move between the steps. When fewer leave than usual the Story says so. It is listed in Features. API: `GET /api/v1/sites/{site}/report/bounce-guide` (`from`/`to`, or `days`) also returns the daily rate (`days`).
- Site switcher: a site that needs attention says why in a line under its name ("Not reachable · 2d"), and the keys hint stays on screen.
- In every ranked list (pages, sources, countries and the rest) the count no longer touches the right edge of its row: it has the same inner gap there as the name has on the left, on desktop and on a phone.
- Dashboard: the comparison next to the date is an outlined control without a fill, so it no longer looks stuck to the date button.

## 0.7.8 (12 Oct 2026)

- The "Busier than usual" line in Live is one short line ("+15 from Facebook · +8 from Albania · since 16:45 · still going", no page) and the line and "Why?" open the same busy-moment card as the notification. The old wide box with the long sentence is gone. Also: the five translated languages have "Revenue per visitor" again.
- The period and the words of its comparison ("vs the 30 days before") in the header now sit a full toolbar gap apart instead of almost touching.
- A busy moment no longer wraps a long landing page into its sentence: the page sits on its own row as a chip with the middle cut (full path on hover, tap on it to filter Data to that page), in the story and on the line over Data, where "Only <source>" and "Back to today" are now two regular buttons side by side.
- Fixes from the settings check: a form that the server turned down says why again ("excluded paths start with /", the alert test's advice) instead of "Something went wrong"; strict bot filtering now drops clients that name no real browser (curl, scripts, empty or made-up user agents); the widget editor's Corners, Placement and Mode groups are named once for screen readers.
- The site switcher shows a quiet site as a small moon and a down site as a red alert icon instead of "quiet · 19h" and "down · 12m" text; hover, focus or tap the icon to read how long and what it means.
- A tab you come back to after more than 30 minutes counts as a new visit, and a page left open and in view keeps you in the Live and Online counts: the script sends a small "still here" every minute, which adds no views or visits. The script grows by 34 bytes (about 2.04 KB).
- Goals show their name as it was written: "Start free" stays "Start free" on the Goals card, in funnels, journeys, Live, exports and the reports by email, and names with letters like ë, ü or Cyrillic keep them instead of losing them. Goals are still counted under the same lowercase key, so nothing already counted moves. The API adds a `label` next to `value` on goal rows.
- Cards: the Customers and Revenue columns keep their heads on one line, "Per visitor" is the short head of revenue per visitor (the full words on hover), and an empty card's button is a normal button with a shorter line.
- Settings: the timezone list always offers UTC (Chrome, Firefox and Safari leave it out), so a site moved to another zone can be moved back.

## 0.7.7 (12 Oct 2026)

- Serve the script and visits from your own domain: the server also answers on `/s/x.js`, `/s/e` and `/s/h`, and the npm package adds `withTrckable` (Next.js) and `nodeHandler` (Express, node:http) for a first-party proxy. Existing paths are unchanged.
- A busy moment opened from a notification is one solid card, 560 px at most, and one that has ended still shows its chart (half an hour either side, from the stored counts) with the time it ended.
- See it in Data on a busy moment opens Data on that moment: its hours, by the hour, against the same days a week earlier, with a band on the chart, a line saying what it was, an "Only <source>" chip and Back to today. All in the address, so the link can be shared.
- A site with no visits explains itself: the switcher says "down · 12m" or "quiet · 6h", and the dashboard shows a card with the time of the last visit, a chart of the last day, and checks run from outside (page answers, script tag found, script loads), each with what to do. When visits return, a one-line note says how long the gap was.
- The server now remembers when a site first stopped answering, and the card says "down since 14:20". "Mute alerts for 24 h" on that card snoozes all of the site's alerts (stopped, spike, customer, surge, milestone) for a day; Undo lifts it.

## 0.7.6 (9 Oct 2026)

- The create list (Goal, Funnel, Note) closes when you press ⋯, so the ⋯ menu never opens on top of it.
- The comparison pill ("vs the 7 days before") no longer touches the period button: there is a gap between them and the words have room at the left.

## 0.7.5 (9 Oct 2026)

- Payments: the provider search matches the start of a word ("s" finds Stripe, Shopify, Square, not every provider with an s inside), and 26 more checkouts such as Shopify, WooCommerce, PayPal and Gumroad are found by search and connect through the custom webhook.

## 0.7.4 (9 Oct 2026)

- Goals: the "Your server" example in Track a goal now sends a goal the server keeps (it sent the wrong fields and no user agent), and the dialog and the empty Goals card say that a goal shows up after its first click or event.
- Settings → Payments: connecting a provider starts with a search box and the most used providers (Stripe, Paddle, Lemon Squeezy, Polar), shows matches as you type (also by "Apple Pay" or "card"), and ends with a line to the custom connection, so the list stays short as providers are added.
- All sites: Online now and the rows come from one live read, refreshed every 15 s.
- Revenue attribution for Gumroad and PayPal, next to Stripe, Lemon Squeezy, Polar, Paddle and Dodo. Gumroad pings are unsigned, so the ping URL carries a secret that trckable checks; with an access token trckable subscribes to sales, refunds and disputes itself. PayPal webhooks are verified with PayPal's published certificate and your webhook ID. Setup steps are in docs/gumroad-paypal.md.

## 0.7.3 (8 Oct 2026)

- Explore and Story compare a preset period with the one before again, without asking: the change figures show for Yesterday, 7 days and the rest. The Compare button is back on the control line on desktop ("No comparison" in its menu, or compare=none in the address, turns it off), and when the period before has no visitors at all the page says so under the key numbers instead of showing nothing.

- Explore: Bounce rate and Session time put their icon and name on one row like the other key numbers, so all the figures sit on the same line at every width.
- Story: the headline uses the full width of the page instead of the left half, and is set a little larger on wide screens.

## 0.7.2 (8 Oct 2026)

- The busy-moment dialog opened from a notification now shows the whole story (the last hour as a chart, the beats, and the sources, page, countries and devices) instead of only the number: it loads the story while it opens, and says so when the moment is over.
- Scroll depth at the top of a page is 0% again (it counted as 100%), Android phones from Cubot and the Baidu app are no longer counted as bots, a link tagged ?ref=producthunt (or another social name) lands in the same Social channel and source row as a visit from that site, only Google search counts as Search (accounts., docs., sites. and other Google services are Referral), and compare to the previous period keeps its whole days across a clock change.
- Goal names with spaces, dots or slashes are no longer refused: "Sign up" is recorded as "sign-up" and "signup.done" as "signup-done".
- Every list with a bar behind its rows now follows the same rule: a 4px gap between rows, 4px corners, and the bar ends exactly where the visitors number ends (the Countries, Cities and Pages lists no longer let it run past the numbers; the pages on Live no longer touch each other).
- Live numbers show a new visit within about 2 seconds again: under load a live report is reused for at most 2 seconds, and the dashboard checks once more 2.5 seconds after a visit.
- Live view: "Online now" no longer jumps up by one for a second and back. The count is the server's own, and an older polled count or answer never replaces a newer one.

## 0.7.1 (8 Oct 2026)

- Reports hold up under a rush of visitors: at most four read the analytics store at once, the same report asked for by many people at once is read once, a report that takes more than 25 seconds is stopped with a clear "try again" message, a live report is kept for a few seconds even on a busy site, the all-sites view reads sites a few at a time, a public share link is rate limited and limited to two years, and the CSV export carries up to 1,000 rows per breakdown again (it was cut to 10).
- Closing the period menu (or any dialog) in Safari no longer moves the page: it comes back to the same place, with the control line still stuck.
- Charts draw in when they first appear: lines run left to right (about 0.7 s, a little later for each series), fills fade in behind them, the sparklines on the stat cards do the same a bit quicker, and the big numbers count up from 0. Live updates and period changes just update; nothing moves with reduced motion. Applies to All sites, the site dashboard, Story and the full charts.
- The busy-site card is a quick look: the number and the chart open the full view of the moment, next to See it in Data, and other parts of the app can open it by its id. The line on the chart is faint before the climb and lime from where it began.
- The background glows are about a third softer, same colours, so the numbers and charts stand out more.
- Form errors say what to do, with an example, in one place: left-aligned under the field with a small icon, the field's border and focus ring turn red, screen readers hear it, and it clears as soon as the value is valid. Applies to add site, sign-in and setup, passwords, share links, goals, API keys, people, revenue connect and settings fields.
### Fixed

- A failed write to the analytics store no longer freezes the dashboards: the writer retries the batch with backoff (events are applied once), /readyz answers 503 and Settings → Health alerts while it fails, and after about five minutes the server exits so the next start replays the write-ahead log. A panic in a background task now logs its stack and exits instead of leaving the server half alive.
- A big site's report no longer fails with "Out of Memory" on the first load after a start: the breakdowns are computed two at a time instead of all sixteen at once, the database's default memory limit is a quarter of the available memory (at least 512 MB, up from 256 MB), a report that still runs out of memory is tried once more, and if it fails again the dashboard says to pick a shorter period or add a filter. `TRCKABLE_DUCKDB_MEMORY` still overrides the default.
- The ranked lists (pages, channels, countries, devices) have a small gap between rows so each bar is its own piece, and a bar ends where the number columns end instead of running to the card's edge.
- A milestone's card no longer covers the dashboard: it is a small card without the picture (Copy image and Share… still have it), comes up four seconds after the page, and puts itself away after 12 seconds unless the pointer or the keyboard is on it.
- The menus (site switcher, period, ⋯, Filter) are nearly solid with a stronger blur, so the page's text never reads through a row; the switcher's key hints are larger and clearer.
- Menu rows are one style: 32 px (44 px on a phone), 12 px padding, a 16 px icon column, an 8 px corner; the chosen period has its check at the left like the chosen site, and the period's list hangs from the period button's right edge instead of running past the screen.
- Full mode no longer moves the Story/Explore and period row up by 8 px.
- Phone: Live | Data is not cut off at the left edge and Story, Explore, Filter, the period and ⋯ fit one 390 px line; Filter is a funnel (no longer a twin of Story's lines) and Story and Explore have a tooltip.
- The bars in the ranked lists (pages, channels, countries, devices) sit inside the card with the same inset as the column heads, and their corners are tighter.
- The sticky control line keeps working while you are scrolled down: opening the period (or any dialog) no longer carries the line off the screen, so Story, Explore, Filter, the period, Share and ⋯ all act from it. It is also a little more opaque, so chart labels no longer show through it.
### Changed

- Install methods (Add a site, onboarding): the tabs and More… are one segmented row of one height; tabs that do not fit scroll with a fade at the edge, and a method picked from More… scrolls into view instead of peeking out half cut off. In the More… search there is one focus border, and a chosen result shows its full name with the keywords cut instead.
- Segmented controls (Live | Data, the view toggles, the period tabs): the same 3 px inset all round the chosen pill, the pill's corner follows the track's, a quieter outer line and a soft fill, and the same height as the buttons beside them.
- The did-you-know bubble stays clear of the control row, and Got it and Turn hints off sit on one line.
- "Was this useful?" is a small glass card at the bottom right (a card above the foot on a phone) that comes once after a while of reading, with proper buttons and a close; once answered or closed it stays away.
- Glass: controls (segmented tracks and their chosen pill, chips) have one even quiet border with no brighter top line; cards have an even edge that follows the rounded corners all the way round, with at most a very faint lift at the top, instead of a straight line cut off at the curves.
- The colour glows behind the page are about half as strong, in both themes.
### Fixed

- The bars in the ranked lists (pages, channels, countries, devices) sit inside the card with the same inset as the column heads, and their corners are tighter.
### Changed

- The main card on a site's dashboard keeps one inner padding on every side (22 px, 16 px on a phone): the key numbers, the chart's heading, axis labels and plot, and the note buttons no longer hug the card's edges, and the chosen number's underline lines up with its text.
- All sites: the filter, search, sort and layout controls share one height, the list lines run edge to edge with them, and each column title sits over its numbers.
- First run, step 2: "+ Add another site" adds more sites while waiting (the same domain rules as Add a site; a plan's site limit shows its message under the field). Each site gets a chip with a waiting or receiving dot and its own snippet, and the first visit on any of them moves on. "Skip for now — open my dashboard" opens All sites and is remembered, so the first run does not come back. The script tag tab hints at `data-dev` for testing on localhost.
- First run: after "Someone's here." Continue opens Live straight away; the second "You're live." screen is gone.
### Changed

- Site switcher: no hover tooltip over a row and no number badge (the 1-9 keys still open a site); the drag handle sits inside the row at the check's column; the number, the open arrow and the ⋯ have fixed right-hand slots so nothing jumps or overlaps on hover; the top line reads "27 live  413 today" on one baseline. Rows are 32 px (44 px on a phone).
### Changed

- Live: the Online now and last-30-minutes numbers roll digit by digit to the new value, with a brief tint (green up, muted down) and a fading change line; reduced motion swaps them at once.
- Thin data is told plainly: below 20 visits Bounce rate and Session time show a dash and "Too few visits yet" (Story and Explore), "What needs fixing?" says "Not enough visits yet", and "1 visitor so far" is singular.
- One rule for a change against the period before, everywhere (Explore tiles, Story, Highlights, Moments): an earlier period with fewer than 20 visitors shows no percentage, a rise over ten times reads "more than 10x" instead of "141300%", and Explore says under the strip why no change is shown.
- Explore's key numbers explain themselves in a tooltip that opens on hover, focus or a tap (visitors, revenue, paid conversion, per visitor, pageviews, bounce rate, session time); Bounce rate's says whether the move is better or worse. "Conversion" is "Paid conversion".
- Story's "Normal" verdicts explain what normal is when tapped; a Story answer whose big number is a share labels its change ("visits up 10x+"); the AI hint strip has its own padded row; "What needs fixing?" with nothing to fix no longer draws an empty chart.
- Sources and Devices say that shares can add up to more than 100% (a visitor can be in more than one row); the Pages tabs are "Landing pages" and "Most viewed"; Goals has an "of visitors" column head instead of "converting" on every row, and the funnel's "Engaged" is "Read past the first page"; Sources that pay read "Last visit" / "First visit", Customers, Revenue per visitor, Revenue.
- Moments on the chart say "Moment: ... , date" and, once, that chips mark moments worth a look; the weekday and hour chart says its timezone and how to read a square; Live's "Today so far" says "vs the same time last week".
- The WordPress and Next.js lines in the install step read as complete sentences and match the code shown.
- The dashboard's first-load size limit is 132 KB (was 130 KB) while the launch fixes land.
- The soft light on a glass card under the pointer no longer follows it: it sits in the card's top right corner and is a little weaker (70%).
- Phone: the key numbers on the Data view have no icon before their names and the names wrap instead of being cut ("Bounce rate", "Session time"), all left-aligned; the number in a Story or All sites stat card shrinks to fit its card, so "$12,839" and its 105% chip stay inside it; Peek's connection snippet wraps instead of running off the screen.
- The rows of tabs in "Who came" and "What they did" fade on the side that has more tabs and keep the open tab in view, so "Time to convert" no longer looks cut off.
- Live: the cards under the two panels fill the row when there are one or two of them (no lone half-width card), with the same 16 px between every card; "Online now" and "Visitors, last 30 min" share one top line; an empty "On the site right now" puts its line in the middle of the card.
- The Data chart keeps 28 px (was 18) between the visitors plot and the revenue plot under it, so their axis labels no longer touch; Story's moment labels have 10 px more room above the plot, clear of the line's peak label and the top axis label.
- Story: the sentence under the headline no longer repeats the headline's percentage ("Mostly from Search. Signup followed.") and starts every sentence with a capital.
- The footer's logo and wordmark are in the quiet AA grey (no longer faded with opacity) until pointed at, so they pass the colour contrast check.

## 0.7.0 (8 Oct 2026)

### Added

- Monitoring: `GET /healthz/collect` answers 200 when trckable can take pageviews (database writable, log and analytics writer keeping up, tracker served, disk space) and 503 naming the failing part otherwise, for an external uptime monitor.

### Changed

- Contributors build the dashboard (`pnpm --filter @trckable/dashboard build`) before running the server from source; the build is no longer committed. Without it the server answers 503 with that command.
- Story: "Which page carries you?" and "What needs fixing?" draw their own page's and channel's days in the card's chart, not the whole site's line.
- Menus (sites, account, ⋯, Filter, the period, replay speed) are one quiet frosted pane: about 78% opaque with a blur, a lit top edge and a soft shadow, 32 px rows with thin dividers, small grey section labels and a check at the left of the chosen row; under the pointer a row lightens like glass, never a coloured border. On a phone the same pane is a bottom sheet with a grab handle and 44 px rows.
- The dashboard is glass: every card, the header bar when it sticks, menus and pop-ups, dialogs and sheets, toasts, tooltips and the side cards are see-through with a blur behind them, a thin light line, a lit top edge and a soft shadow, over very dark (light theme: very pale) colour fields fixed to the page. Pop-ups over cards are more opaque than the cards so their text never competes with what is behind them; controls and chips are lighter glass. Under the pointer a card catches a soft light that glides across its glass (a brief sheen on a touch, a static lighter glass with reduced motion); nothing lights a border or lifts any more, and small controls and tiles just lighten a touch. Where the browser cannot blur, or Reduce transparency is on, the flat surfaces stay. The quiet text colours in the dark theme are a little lighter so they stay AA on glass. One set of glass tokens lives in the card kit.
- Story: moments that belong together (the same kind and cause on days that follow each other) are one moment, a soft band over its days with a small glass label that names it in plain words ("Google found you", "Sep 27-29 · +7,800 visitors"); the list beside the chart and the numbered circles are gone and the chart has the whole card. A click, tap or Enter on a label opens a story card in the page's top layer (the days, visitors against a normal stretch, the share of its main source, where most landed, what came after, "Open these days"), flipped to stay on screen; Esc closes it. On a phone the most important moment has the label and every moment is a band to tap.
- Side cards (a surge, a first visit or sale, tracking stopped, a milestone) share one anatomy on glass: icon tile, kind and time, one big number with a chip, one context line, quiet buttons (the main one in the page's ink, never the accent) and a soft chart to the bottom edge; the ghost stands on the card's top edge; a bottom sheet on a phone.
- Segmented controls (Story | Explore, Live | Data, period tabs) are one rounded glass track with the chosen segment an inset pill; on a phone the Story | Explore switch shows its two pictures. Phone stat cards (Story's four and All sites' strip) are compact and level: a short name, the number with its chip beside it, a low chart strip.
- A card or chart with no data shows a faint placeholder wave with a small "No data" pill instead of a flat line.
- Story: each key number draws in its own colour from the chart tokens.
- All sites and Story: every stat card draws its days behind the number with the soft fill (Pageviews, Bounce rate, Online now over the last 30 minutes, Story's Bounce rate and Session time), and a number that has a period before it shows its change chip.
- All sites: the site cards have the same gap between rows as between columns, and the heading line and its controls sit on one centre line.
- Story: the five answers share one card anatomy (question and a quiet status on the top line, one big number with a chip, the answer as one line, one link, a chart to the bottom edge); the stat cards' statuses are short ("Far above normal") with the full line as the tooltip, and on a phone drop under the name instead of being cut.
- Cards: the Data page's key numbers are cards on the card kit (icon tile and name, the number with its change chip, a soft chart to the bottom edge; the one on the main chart is told by its border). Live's two panels, the settings and health cards, the account and site cards share the same flat surface, icon tile and hover border.
- Phone: stat cards on All sites and Story no longer cut their status or the Online now badge; the All sites period choice uses the full width.
- Milestones: the milestone card is one flat card with the number, one line of context, Copy image and Share; the share image says Revenue milestone reached with the growth line when revenue is hidden.

## 0.6.5 (7 Oct 2026)

### Fixed

- Hints: the did-you-know bubble on Story points at the whole answers row and sits under or over it, so it no longer covers an answer card.

### Changed

- Cards: every card shares one anatomy on the card kit: an icon tile and name, a quiet status and the open arrow on the top line, one number with a change chip, a chart to the card's bottom edge; flat, with a thin border that lights on hover. All sites (stats, one line per site with a tap-to-hide key, four site cards to a row on wide screens), Live, Story, Data (tabs, ranked lists with soft bars, Goals, crawlers) and Milestones use it.

- Alert emails (busier than usual, milestones, tracking stopped, test) are designed: the number, a few rows, one button and a footer with Stop these alerts and Alert settings, with the plain text kept beside it and light and dark colours; a surge email is titled "<site> is having a moment".
- Dependencies updated to their latest minor and patch releases (the dashboard, the tracker's test tools, the npm package and the lockfile).

- Header: a light header that scrolls away, and one control line that stays at the top (filters on the left, the period on the right, glass with the site's name once the page runs under it); Live | Data and Story | Explore are plain text tabs; the Data and All sites cards lose their boxes for hairlines; on a phone the line holds the tabs, a filter button and a short period that each open a sheet.

- The searchable lists (timezone, currency), the ⋯ menus and the Create menu now open the same way as the other pop-ups: same placement, keys and phone sheet.

- Milestones: one flat card (the number, one line of context such as "18 days after the first sale", the picture, Copy image and Share…) with no coloured edge and no mascot over the buttons; the share image leads with the number in the milestone's colour (revenue says "Revenue milestone reached" with the growth line under it, and shows the amount only with "Show amount" on), with the date and wordmark in the footer, and the picture and Copy image follow the same setting; on a phone it is a full-width bottom sheet.

## 0.6.4 (7 Oct 2026)

### Added

- Three short hints, one at a time beside what they are about, at most one a visit: that each Story answer opens the full picture, that a row filters the page, and that Peek is a key press away. Got it puts one away for good, and Turn hints off silences them all; read-only people and shared links see only the first two.
- Live: a row of three cards under the panels, today so far against the same time last week, the pages people are on right now, and where they are from, each opening Data.
- Connect crawler data is a three-step wizard with a progress bar.

### Changed

- All sites: the summary cards and each site card are redrawn with a soft area chart of the days behind the number, a pill for the move, and the site's own colour on its card; Milestones shows each next step as a gauge.
- Story's takeaway now says why when the data shows one: the page, referrer, campaign or country that explains at least half of the move ("most of it from Kosovo").

- Data: Sources shows the channels as a ring with thick bars, Goals gets an icon, a plain name and a status for each goal plus a small visit-to-goal funnel, and Pages, Locations and Devices use the same bars; the rows' small charts are gone.
- Story: the four key numbers are cards with a pill for the move (Visitors draws its days behind the number, Revenue offers a Connect chip), "Did it work?" is a finding, "Is it good or bad?" is a one-word verdict, and the other answers sit in open, hairline cards.
- One rule for "busier than usual": Live, the surge card, the busy-moment marker and the Traffic surge alert all use at least one and a half times the usual number of people online and 10 more, so a site sees the same answer everywhere (the surge card used to wait for twice the usual).

- Live: the three cards under the panels are drawn with the shared card kit and the open look (hairlines, no boxes), and Data's goal status is the same small tag as elsewhere.

## 0.6.3 (7 Oct 2026)

### Added

- All sites has a Cards | List switch next to Sort; your choice is remembered, and until you pick it stays automatic (cards up to 8 sites, a list above).
- Story opens with a setup card while a first step is open: install the snippet, verify tracking, set a goal, connect revenue. Steps tick from your real data, one button leads to the next open one, and Later hides it for a week. It replaces the two small step chips in the header.

### Changed

- Connect crawler data is a three-step wizard (pick where your site runs, copy the code and key, wait for the first robot) with a progress bar, instead of one long sheet.

### Fixed

- Translations for Live's busier line and milestone progress.

- All sites on a phone: a site card spans the full width with its open arrow inside it, the filter row scrolls inside itself instead of widening the page, and the Sort control no longer shows a ring after a tap.

## 0.6.2 (6 Oct 2026)

### Added

- Live says when the site is busier than usual ("Busier than usual: 50 vs ~20. Why? →"): the panel names who brings the extra people (a source, the page they land on, a country or campaign), when it started and that it is still going; the usual is the same hour on the last same weekdays, and a site needs a week of history.

### Removed

- The Calendar view in Data (the Chart | Calendar switch and the month grid); old `cal=` links open the chart.
- The Online now tile in the key numbers: the Live | Data switch already says the number.

### Changed

- Milestones count in finer steps (1, 2.5, 5 per power of ten) and the list shows how far the next one is, with a rough number of days at the recent pace; the steps in between are recorded quietly, with no notice, and sites already past them get no flood.
- The Conversion tile no longer shows a dash: it keeps the period's value while a day is picked or Replay plays, and is left out only where there is no revenue data.
- Story says the takeaway in one sentence under the headline (change on the period before, what drove it, whether goals followed), puts a small up or down arrow with the percent on each answer, and replaces the boxed feedback bar with one quiet line: Was this useful? Yes, Not really, Tell us what you came for.
- The header's first row (logo, site, Live | Data, Peek, avatar) is a floating glass bar: as wide as the page's content, rounded, sticky a little below the top, with a soft shadow once you scroll and a solid fallback where blur or transparency is off; the row below sits on the page with more space.
- The side card that opened Data is gone: Story now says the most important thing since your last visit right under its headline, and the heatmap and AI hints sit as one line beside the answer they belong to.

## 0.6.1 (6 Oct 2026)

### Changed

- All sites is calmer: Online now first among four small cards with icons, a shorter chart that starts where tracking started ("Tracking since …"), and up to 8 sites as cards (icon, who is online, sparkline, visitors, bounce, amber at 75% and up) or, above 8, a slim list; a Sort menu beside Search sites; revenue shows only once payments are connected.
- On All sites the open-site arrow no longer covers the online count or the last column, and Shift + Enter on a row opens the site.

## 0.6.0 (6 Oct 2026)

### Changed

- The Live | Data switch says how many are on the site now ("Live · 20"), the same number as the Online now tile.
- On a phone the Story/Explore switch sits in the page under the Live | Data row, so the period pill keeps its full width and every control in the row stays 44 px.
- The Data header's controls are one row that never wraps: the Story/Explore switch, a small "← question" chip back to the story (replacing the green bar), the filters in force, then Save view and Views as icons, with the period and Share on the right; filters that do not fit fold into a "+N more" menu.
- The Story view's five answers are cards, as on the landing page: an icon and the question, the answer in bold, a short faint line under it and a plain link instead of a heavy button. Clicking a link or switching between Story and Explore dims the page under the loading ghost ("Preparing your numbers…") until the new numbers are in, then the view fades back in, instead of jumping.
- The Story view's header for a new site is tidier: the note under the headline is one short sentence, and the two first steps (tracker installed, count a sign-up or a sale) sit side by side as small chips, the finished one dimmed.
- The switcher's online count and the All sites "Online now" tile are now one number: both read the same value, which is read again every 15 seconds while either is on screen, so they agree and stay current without a refresh.
- The pop-ups in the header (the avatar menu and the other dropdowns) sit one step lighter than the page, with a clearer edge and a softer, deeper shadow, so they stand out from the near-black page; the avatar menu's items are fetched as soon as a pointer, focus or touch reaches the avatar, so it opens without a wait.

### Added

- Data has two views, Story and Explore, switched in the period row (icons on a phone). Story is the default: one sentence for the period, four tiles each with a plain verdict, the visitors chart with up to three numbered moments, and five questions answered (did it work, which page carries you, what to fix, which source pays, is it good or bad), each opening Explore already filtered, with a bar that leads back. Every sentence comes from the period's own numbers. Explore is the Data page as before. The words are in the message files (German, French, Spanish, Italian and Dutch need review).

- Client reports are added and changed in a dialog (a full-height sheet on a phone) with a live summary, and the page is a plain list with Edit, Send now, Pause and Delete.
- Every side card's main button opens a dialog that tells the moment in detail, with this site's own numbers for the period, instead of scrolling or switching a tab: the AI & Search card shows which assistants sent visitors (a bar each), the pages they landed on, the days as a small line and what it means, with **See all in AI & Search** to go on; the one-thing-today card shows the moment's figure, source and the days around it, with its **Show** or **Filter** button; the guide cards (your own visits, Replay, Full, the weekly email, Search Console) show the period's visitors and what the thing is, with the card's old action; the heatmaps card shows today's views of the page by the hour; the notices card shows the sale that made it ask; a day's card in the calendar shows the day by the hour with its facts and **Open this day**; the surge card's one button, More, opens its story (See it in Data is in it). One shared dialog: a focus trap, Escape, focus back on the card's button, a full-height sheet on a phone, dark and light, nothing moves with reduced motion. It loads with the cards, not with the first page, and its words are in the message files (German, French, Spanish, Italian and Dutch need review). No new endpoints.
- A Features pop-up that lists every feature by group (Traffic, Insights, Revenue, Share & clients, Team & security, Setup), one card each with a short line and its state. A module that can be switched shows a switch ("Try it" while it is off; viewers see the state only); the rest show Open, which goes to where the feature lives. It has a search, opens from **Features** in the avatar menu (a small dot while there are features you have not looked at), from the `E` key, and from a link (`/?features`), and fits a phone as a full screen. A card in the side-card queue now offers AI crawlers once an AI assistant has sent a visitor and the module is off.
- The weekly email ("Your week") is a designed email, not plain text: the trckable header, the four numbers with their change on the week before, top sources and pages as small bars (long paths cut with an ellipsis), the AI line, the week's findings (a new referrer among them) and one button, Open your week. It reads in a dark mail app, is 600 px wide and uses only tables and inline styles, so Gmail, Apple Mail and Outlook draw it alike; the plain-text version still goes with it for clients that show only that. All sites now ends its header with the same avatar menu a site's page has.
- Settings → Widgets is compact: each widget is one row with its thumbnail, name and kind, and Edit, Copy code and Rename at hand; the editor's groups start shut, one open at a time, beside the live preview. The "Counted by trckable" line now sits inside the card, in the card's own colours, so it reads on a white, black, grey or coloured page. The page's words are in the message files (German, French, Spanish, Italian and Dutch need review).
- Widgets fit phones: the embed code carries a small loader (`/js/w.js`) that sets the frame's height from the card, the cards are fluid from 280 to 480 px, and the corner script scales down with a safe-area inset and a 44 px close target. Code pasted before keeps working at a fixed height.
- A small open-site icon on each row of the site switcher and of the All sites list: on hover or keyboard focus (always shown on a phone, as a 44 px target) it opens the site's address in a new tab, without switching the dashboard; Shift + Enter on a focused row does the same, and the switcher's footer lists the key. Sites without a domain have none.
- A calendar in Data: **Chart | Calendar** in the chart's head switches the chart for a month grid (the address keeps it: `cal=1` follows the period's month, `cal=2026-09` is one month, `cal=2026-09-07` has that day open). Each day is tinted by its visitors (scaled per month and capped near its busy days, so one spike does not flatten the rest) and shows its visitors, the change against the same weekday over the last four weeks, revenue where the report would show it, the shape of its hours, icons for the moments of the day (spike, surge, sale, milestone, new referrer, AI) and its notes; the header carries each weekday's average. A day opens a side card with the story (source, page, sales, the moments with their hours, notes, the 24 hours as a heat strip) and **Open this day**, which filters Data to that day. The arrow keys move between days, Enter opens one. A day to come is dashed, says what its weekday usually brings ("~480 expected") and has a + for a **plan**: a note for a day to come, kept as a note with a `planned` flag (`POST /api/v1/sites/{site}/annotations` takes `"planned": true`, for today or later), shown dashed on the chart, and scored once the day is over ("+188% vs a usual Sat"). Viewers and share links see plans but cannot add them (a link shows them only when it shows notes, never who wrote them). One request fills the month: `GET /api/v1/sites/{site}/calendar?month=YYYY-MM` (and `GET /api/v1/share/calendar?month=` for a link) with the days in the site's own time zone, the usual, revenue only where it may be seen, the hours, moments, notes and plans; filters narrow the numbers, while moments, notes and plans stay the whole site's, which the page says. On a phone the cells shrink to the number and dots, and the card slides up. Its words are in the message files in all five languages (marked as needing review). A column `planned` is added to the notes on upgrade. Lazy: the calendar is a chunk of its own.

- A privacy report per site: Settings → Data & privacy → Privacy report (View, or Print / PDF through the browser). It states, from the site's real settings, whether cookieless mode and consent mode are on, what is collected and what is not (no IP stored, no cross-site id; in cookie mode the first-party cookie `trckable_vid` and its 400 days), retention, how many paths and IP addresses are excluded, which modules are on and what each adds, where the data is, the privacy-policy paragraph, and a short "Do I need a banner?" with a not-legal-advice line. It opens only when asked (its code loads then), follows the dashboard language, and the translations are marked as needing review.

- The dashboard speaks German, French, Spanish, Italian and Dutch. Choose **Language** in the avatar menu (a short list in the same menu: Auto, then each language by its own name); Auto follows the browser, and the choice is kept in this browser and starts the page again in it. Every word held in the dashboard's message files is translated; numbers, money, percentages, dates, months and weekdays follow the language (Intl), and the CSV export stays raw. A few screens (parts of Settings, sign-in, the Privacy and Payments settings, the browser's own notices) still hold their words in the code and stay English until they move to the message files. The files are marked as needing a native speaker's review, and anything missing falls back to English. How to fix or add a language is in CONTRIBUTING.md ("Translations"): one file in `dashboard/src/i18n/locales/`, and a test (`pnpm --filter @trckable/dashboard test`) that lists every missing, unknown or misshapen key. English is the words written in the code and costs nothing: a page in another language downloads one extra file (about 18 KB gzip) before it renders, and the English first load grew by under 1 KB (128 KB of the 130 KB budget).
- "Why is it busy?": when a site has at least twice its usual number of people online and at least 10 (the usual is the median, over the last four weeks, of how many were on in this hour of this weekday; a site needs two earlier weeks), a short card says so in Live and Data alike: the number online counting up, how many times the usual as a chip, one line about who sent most of them ("Mostly from Facebook", with the source's icon) and the last hour drawing itself, with the ghost hopping; none of it moves with reduced motion. More opens the story as a dialog (a full-height sheet on a phone): the jump ("20 → 53 in 15 min"), the hour as a chart with the start marked and the peak labelled, the beats (started, peak, now), tiles for the sources against what each usually sends, the page, the countries and phone against computer, and one honest sentence ("Looks like a link on Facebook … started sending people. The exact post isn't visible."): every figure is counted, and nothing says why. See it opens today in Data filtered to the source; the dialog also offers browser notices, asked for only from its button. A surge ends when the site is back under one and a half times the usual, and there is at most one a site every three hours. Each is kept (a table `surges` is added on upgrade) and shows on the chart as a "Busy moment" marker, and the weekly report gains one line, "Busiest moment: Tue 18:45, 53 people online, mostly from Facebook." There is a new alert, Traffic surge (Settings → Alerts), on for new sites with the weekly report, that sends one message a surge, at most every three hours: an email or webhook titled "Your site is having a moment" with the numbers and a link to the dashboard filtered to the source. Sites that already have alerts on get it too, once, on upgrade, sent to where their newest enabled alert goes; a site whose alerts are all off, or that already chose about this alert, is left alone. The words are in German, French, Spanish, Italian and Dutch (marked needs review); the alert's email stays English. New: `GET /api/v1/sites/{site}/surge`.
- Import your Google Analytics history with one Google sign-in: in the first screen's import dialog, sign in, pick a GA4 property and watch the progress; the command-line import stays. It is read-only (`analytics.readonly`), owners only, and the access token lives in memory for the import only (no refresh token, nothing on disk or in the log). Daily totals and the top sources, mediums, pages, countries and devices of each day come in through the GA4 Data API, slowly and within Google's quota, and an import that stops can go on. They are stored as daily counters, never as visits, and a report adds them only for days before the site's first own visit, marked Imported, so nothing is counted twice and importing again replaces rather than adds. It appears when `GA_OAUTH_CLIENT_ID` and `GA_OAUTH_CLIENT_SECRET` (or `_FILE`) are set together with `TRCKABLE_BASE_URL`; the docs say how to create your own Google OAuth client. New: `GET /api/v1/sites/{site}/ga`, `GET /api/v1/sites/{site}/ga/start`, `GET /api/v1/ga/callback`, `GET /api/v1/sites/{site}/ga/properties`, `POST /api/v1/sites/{site}/ga/import`, `DELETE /api/v1/sites/{site}/ga`; a table `imported_daily` is added on upgrade.
- Client reports: Settings → Alerts → Client reports sends a site's numbers, weekly or monthly, by email and optionally with a PDF, to up to ten addresses, in the language chosen for that schedule (English, German, French, Spanish, Italian or Dutch; the five translations are marked "needs review" in `server/internal/reports/lang.go`). The email wears the site's share look (logo, colour, "Hide trckable branding") and has the four key numbers against the period before, revenue, and the top sources, pages and goals. Weekly goes on the first morning of the site's week at 08:00 in its zone, monthly on the 1st for the month that ended, and a period is sent once; a server that was down sends it when it is back. The PDF is made by the server itself with no browser and no library: one A4 page in Helvetica (Western European letters; others print as "?"), with the numbers and a bar for each day. A PNG, JPEG or GIF logo goes into both; an SVG logo does not. Each person gets their own message with a link that removes just their address (a page that asks first, then one click, and the one-click headers mail clients read), working without signing in. Reports need a mail server and `TRCKABLE_BASE_URL`; without both nothing is sent. A site can have five schedules; "Send me a test" is limited to three a day. New: `GET`/`POST /api/v1/sites/{site}/report-schedules`, `PUT`/`DELETE …/{id}`, `POST …/{id}/test`, `GET`/`POST /r/{token}`; a table `report_schedules` is added on upgrade. Owners only. The check runs with the alert check every ten minutes.
- Share links can carry your look: in Share → Link, a site gets its own logo (PNG, JPEG, GIF or SVG, up to 128 KB, at most 2000 by 2000 pixels), a colour for the page, a "Hide trckable branding" switch and a domain of its own for its links. The logo replaces the wordmark in the header and the page's accent follows the colour; unless the switch is on, a small "trckable" credit stays beside the logo (the embed bar's "analytics by" and the password page's wordmark follow the switch too). An SVG is read against a list of allowed elements and attributes and written out again from what was read; a file with script, an event handler, a style import, a `data:` or other address that leaves the file, a DOCTYPE or any element not on the list is refused, not edited. A logo is served as a picture with a policy that allows no script or loading, and a sandbox, and the shared page keeps its Content-Security-Policy. A domain is a plain host name: it is pending until its owner adds the TXT record `_trckable.<domain>` the dialog shows and presses Check, then it is served; point a CNAME at the server (https is the proxy's). On a verified domain only the share pages of that site answer, and every other path is 404 (paths with dot segments, double slashes or escaped dots and slashes too), so no sign-in, dashboard, tracker or other site's link opens there. A site can change its domain five times a day; `TRCKABLE_RESERVED_HOSTS` lists names that can never be one; `TRCKABLE_SHARE_DOMAIN_SKIP_VERIFY=1` skips the check on an instance with one owner. `GET /api/v1/share-domain/ask?domain=` answers 200 for a verified domain and 404 for any other, for a proxy's on-demand certificate check (Caddy's `ask`), and only to a caller on this machine that came through no proxy, unless `TRCKABLE_SHARE_DOMAIN_ASK_OPEN=1`. An editor's own bookkeeping in an SVG (Inkscape, Illustrator, metadata, `data-` attributes) is dropped, not a reason to refuse it. New: `GET`/`PUT /api/v1/sites/{site}/share-look`, `POST /api/v1/sites/{site}/share-look/verify`, `GET`/`PUT`/`DELETE /api/v1/sites/{site}/share-logo`, `GET /api/v1/share/logo`; a table `site_share_look` is added on upgrade. Owners only.
- A WordPress plugin, in `integrations/wordpress/` (the zip is built by `integrations/wordpress/build.sh`, for the wordpress.org directory and "Upload Plugin"). The trckable menu opens a first-run card (where trckable runs: Cloud or your own server; the site ID with a connection check; the first visit) and then the settings as cards beside a live preview with the exact tag. It takes the site ID and the server, a cookieless switch, and leaves out logged-in admins and editors (and any role you pick). It adds the same tag as the documented one (defer, `data-site`, `data-cookieless`) and bundles no tracker code: the script loads from your server. Optionally the script and the events go through your own domain (a WordPress REST route that forwards exactly the site's script and `POST /api/e`, with the proxy key and the visitor's address, and refuses everything else), and a dashboard widget shows visitors today and who is on the site now from a read-only API key, cached for a minute. `uninstall.php` removes what it stored. PHP 7.4 or later, WordPress 6.0 or later, GPLv2 or later (the server stays AGPLv3: the plugin only talks to it over HTTP). A separate workflow checks syntax, the WordPress coding standards and the zip, and runs a browser smoke test against a real WordPress.
- Deploy templates for Railway, Coolify, Dokploy, Umbrel and Kubernetes, next to the Docker Compose file: each runs the pinned release image with its data volume, the `/healthz` check and a longer grace period for draining, and generates the secret and the setup token where the platform can. `charts/trckable` is a Helm chart (one replica, a volume claim kept on uninstall, optional ingress, probes, your own Secret or a generated one). The release script moves the tag in each file with the version, and CI checks them (`scripts/deploy-check.sh`) when they change. How to set each up is in `deploy/README.md`.
- One AI & Search tab in Who came, where Sources' AI and Search tabs were, in three columns (stacked on a narrow card): Google (Search Console's searches and clicks as before; without Search Console, one Connect button), AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot and the rest, with their visitors) and AI crawlers (the robots that answer for someone or collect training data, with their hits, and under them the pages they read most). A click filters like any other list: an assistant by its referrer, a page by that page, and a page filter narrows the robots' hits to it. In Full, and in Compact once Search Console is on; never on a share link. A page shows how often AI read it against how many visitors AI sent to it ("AI read this 400 times, sent 12 visitors"), worked out in one query for all the pages, and carries a small badge in two cases: No credit (read at least 10 times, sent nobody) and Not read (Google sent it at least 5 clicks and no AI crawler read it; needs Search Console, and only said once robots are being reported). The visitors' share of all visitors, the change against the period before and the daily line that the old AI tab had are gone. `GET /api/v1/sites/{site}/report/ai-search`.
- Crawler data without a server proxy: "Connect crawler data", from the empty crawler column (and from the Crawlers tab), is a sheet of three steps with this site's id, key and address in the code, for a Cloudflare Worker (reports after the page has gone, with `waitUntil`), Vercel middleware, nginx (its `mirror`, or a JSON log and a small jq and curl forwarder that also sends the status), Caddy (its JSON log, the same forwarder) and plain curl, all posting the four fields `/api/crawl` already reads. It turns the crawlers module on, and says when the first robot arrives. Nothing about a visitor is sent. The same setups are in the docs (AI & Search), and the code in the sheet is checked against the docs and against the server's own list of AI robots.
- A guide card on the first AI visitor or the first AI crawler, for a site of any age: one side card, at most one guide card a day, and never again once put away. Its action opens the AI & Search tab. `GET /api/v1/sites/{site}/report/ai-seen`.
- The weekly report has one line about AI when there was something: "AI assistants sent 128 visitors; crawlers read 2,340 pages." (or only the half that is not zero).
- Sign in with Google, Microsoft Entra or any OpenID Connect provider, free on every install. Set `OIDC_GOOGLE_CLIENT_ID` and `OIDC_GOOGLE_CLIENT_SECRET`, or the same for `OIDC_MICROSOFT_*` with `OIDC_MICROSOFT_TENANT`, or `OIDC_<NAME>_*` with `OIDC_<NAME>_ISSUER` for another provider (needs `TRCKABLE_BASE_URL`; a secret can come from a `_FILE`), and the sign-in screen gets a button for each. It is the authorization-code flow with PKCE (S256), `state` and `nonce` in a sealed 10-minute cookie, and the ID token is verified for issuer, audience, expiry and nonce. Someone signs in only when the provider verified exactly the email of a person already on the instance, and only after first-run setup made the owner; an unverified address is never matched, and the provider's own id for the person is kept at their first finished sign-in (the same email with another id is refused; an owner resetting their password, or `trckabled admin clear-sso <email>`, forgets it). Google's address counts for gmail.com and googlemail.com, or when `hd` names the address's domain. Microsoft's counts only for the directories you list (`OIDC_MICROSOFT_ALLOWED_TENANTS` for `organizations` or `common`; personal accounts and guests are refused) and only for a verified domain (the optional claim `xms_edov`, or for one directory `OIDC_MICROSOFT_ALLOWED_DOMAINS`). `OIDC_<NAME>_ALLOWED_DOMAINS` with `OIDC_ALLOW_SIGNUP=true` lets people from those domains create a viewer account at their first sign-in; otherwise nobody is created. An owner with two-step on is always asked the authenticator code after the provider, and so is everyone else who has it on, unless `OIDC_REQUIRE_TOTP=false`. After a sign-in only a path on this site is opened. Each sign-in is logged ("signed in with google"), the session remembers its provider, and Account says "Signed in with Google". If an owner added the person with a one-time password that is not yet replaced, their first sign-in with a provider ends that password and every session opened with it. A browser that signs in this way is remembered like one that signs in with a password. Sessions gain a column and a table (`sso_links`) on upgrade; nothing is rewritten.
- An "Online" widget for your own pages, in three modes: a pill ("12 online" with a pulsing dot), the pill with a 30-minute sparkline, and a card with the chart and the top pages or countries. It counts the last five minutes like the dashboard's Online, reads itself again every 30 seconds, and keeps people unidentifiable: under three it says "A few" and draws no chart, and a page or country shows only with three or more on it. Paste it as a frame, or float it in a bottom corner with one separate script, `/js/<widget id>.online.js` (under 1 KB gzipped, checked in CI; the tracker did not change): the visitor can close it, it is hidden in print and fades in only without reduced motion. Widgets also gain a name, a language (English, German, French, Spanish, Italian, Dutch, Portuguese, Albanian, or the visitor's browser), wording you can change per label (40 characters, shown as text only), and an Edit view with the real numbers, a light or dark page, and a mock page with the widget inline or in a corner; saving keeps the same id and code. Settings → Widgets lists each widget with a live thumbnail and a ⋯ menu (Edit, Rename, Copy embed code, Delete). The store gains a name, a language and the wording on upgrade; nothing is rewritten. Lazy: the first load did not grow.
- The Visitors tile says how many bots were filtered. Its tooltip gains one line, "1,204 bots and AI crawlers filtered", for the period you are looking at, so a number you doubt can be trusted: robots and scripts, AI companies' crawlers, headless browsers and (with stricter filtering on) data-centre visits that the ingest endpoint turned away. They were always left out of Visitors; now they are counted, by site, UTC day and kind, and nothing else: no user agent and no address is kept. The counts are written to the store once a minute and at shutdown (a crash can lose the last minute of them, never of visits), and a new table `bot_daily` is added on upgrade. Visits you chose to leave out (an excluded path, Do Not Track) are not counted as bots. The report answers with `bots` (`total` and per `kinds`: `bot`, `ai-crawler`, `headless`, `hosting`) for the period, except under a filter, where the line is not shown. Days are UTC, so a site far from UTC sees its first and last day shifted by the hours between.
- Filters can say "is not" and "any of". The Filter menu adds a second value of one dimension to the first ("Country is DE or AT"), and the "is" on a chip turns it into "is not" ("Device is not Mobile"); a chip is one dimension and one of those, with its own ×. From two filters on, the chips offer "Save as segment?", which is the saved views' dialog. In the address and the API a filter is `f=country:DE`, `f=country!:US` for is not, and the same dimension twice is any of: `f=country:DE&f=country:AT`. Different dimensions all have to hold, and "is not" keeps visits that have no value for it. A dimension takes at most 20 values. Addresses and saved views from before work as they did. The report, the CSV export, the other reads and shared links take the same words, and `segment=<id>` in a request adds a saved segment's filters (a segment belongs to its site; another site's id is refused). Saving a segment checks its filters. Lazy: the first load did not grow.
- Full view: three more small tabs inside the cards you already have, never a new card. Devices gets Browser version ("Chrome 130": the browser and its major version, read from the user agent) and Screen (the width of the window a visit began in: ≤640, 641–1024, 1025–1440, 1441–1920, >1920 px), and Locations gets Languages (named, "German", and filtering by its code). A click on a row filters like any other tab, they are in the Filter menu, and the CSV export carries them (`browser version`, `screen width`, `language`). The tracker did not change. Visits recorded before this release have no version and no width: the version reads Unknown and they are left out of Screen. The store gains two columns on upgrade; nothing is rewritten.
- The dashboard installs as an app. It has a web app manifest (name, the ghost icon, standalone window, dark and light theme colours) and a small service worker that keeps only the page and its hashed files, so an installed app starts without a network (the numbers need the server, so it then says it cannot reach it, with Try again). The API, the tracking script, shared pages and anything signed in are never touched by the worker: they go straight to the server, and nothing of them is kept. The worker carries the page's hash as its version, so every deploy replaces it and drops the old copy. "Install app" is in the avatar menu, only where the browser offers it (Chrome, Edge, Android) or on iOS, where it says how: Share, then Add to Home Screen; nothing is shown in the installed app itself. No banners, no push. The first load grew by under 0.5 KB.
- A new site starts with the weekly report and "tracking stopped" on, so the numbers and the one alert that matters reach the owner without opening the dashboard. They go to where the account's other alerts already go (a Slack or Discord webhook someone set up), else to the account's first owner by email when the server can send email (`TRCKABLE_SMTP_URL`, or `TRCKABLE_RESEND_KEY` where the host blocks SMTP, as Railway does, with `TRCKABLE_MAIL_FROM`). With nowhere to send them nothing is turned on and the dashboard offers the weekly email as a switch that opens Alerts. Sites that already exist keep exactly the settings they have: nothing is changed on upgrade. A site that has never had a visit is not sent a weekly report.
- The weekly report ends with up to three findings from the week, the same ones Highlights show and under the same floors on volume (a source that moved, the source that pays best per visitor, a page that lost buyers, a new referrer), and one link to the dashboard on that week against the week before. When nothing clears a floor there are no lines, and money lines come only when payments are connected.
- Every alert email carries a link that stops that one alert, in its last line and in the `List-Unsubscribe` headers mail clients use for their own Unsubscribe button (one click, RFC 8058). It works without signing in, is signed with a key only the server has, names one alert on one site, and opening it changes nothing: the page asks for one click, and the same page turns the alert back on. Needs `TRCKABLE_BASE_URL`.
- The first screen nudges an owner with two small cards that slide in from the bottom-right corner (a sheet at the bottom on a phone), one at a time, over the page and never moving it: Import your history (what the importer reads today, GA4's BigQuery export and CSV, and the command that runs it, with the docs) and Turn on the weekly email. They show when the first visit arrives and on a new site's install card; the close button or Escape puts one away, and one that was acted on or put away does not come back for that site (remembered in the browser). Reduced motion: they just appear. Lazy: the first load did not grow.
- `TRCKABLE_RESEND_KEY` sends alert emails through Resend's HTTPS API, for hosts that block outgoing SMTP.
- `TRCKABLE_PAYMENT_NOTICE_DAYS` (default 30; 0 keeps them): a payment provider's raw notice carries the payer's email, name and address, and trckable keeps it so the ledger can be rebuilt. Once a notice has been read into the ledger and is that old, its body is emptied each day (the row and its key stay, so a retry or a reconciliation still finds it, and a site with a shorter retention is held to that). The ledger keeps what it always kept: amounts, dates, ids and a keyed hash of the email. A notice that could not be read is not emptied: it may be the only copy of a payment. Because a rebuild can no longer see emptied notices, `payments reprocess` on a site that has some applies the notices that are left on top of the ledger instead of resetting it first, and says so. Off-site backups still hold what they held when they were taken, until they age out.
- The Data view shows the value that was already there, as moments on the chart (never on Live). Small markers sit on the main chart for what the server already finds: a spike of visitors (with the site that sent most of it), the days with the most sales (only where revenue is shown), a new referrer (on the day it first sent anyone), a page whose buyers fell away (on the day its buying rate fell), a milestone, and an AI assistant's first visit in the period. At most six to a chart, the most important first, and markers that land close together are one that says how many. Each is a button in the page's tab order with a shape of its own (never colour alone), says what it is in one line when pointed at or focused, and a click applies its filter (the source, the page, the day) through the address, so the tiles, the lists and the chart all say the same thing, and opens a side card with the numbers and one action (Share). On a phone the card is a sheet. They are lazy: the first load did not grow.
- One thing today: opening the Data view, one side card names the most important thing since your last visit (a page that lost its buyers, a spike, a source that moved, the source that pays best, a sale, a new referrer), with Next for the second and third, and See it, which applies its filter the same way a marker does. It is put away for the day with its close button, and a finding it has said is not said again for a week. It stays quiet on a site without enough data: a spike needs 100 visitors that day, and the other findings keep the floors they already have. The last visit is kept per person and site in this browser. Never on Live or on a shared link.
- Without payments, an owner sees a dimmed Revenue tile in the key numbers, where the money numbers will stand and as wide as the other tiles; it opens a card listing the five providers (Stripe, Lemon Squeezy, Polar, Paddle, Dodo Payments), each leading to Settings → Payments with its connect step open. Viewers and shared links see nothing there.
- In a site's first seven days, an owner gets at most one side card a day for something not yet used: Replay, Full, the weekly email, Search Console. Never for what is already used or set up, never again once put away or acted on, and not on a day the card above has something to say.
- `GET /api/v1/sites/{site}/insights`: a `new_referrer` carries `since`, the day it first sent anyone, and a `conversion_drop` the day its page's buying rate fell most. Spike moments from `/moments` carry `visitors`, and the site list carries `created_at`.
- The browser tab says who is on the site: while anyone is online the title starts with "● 8 · " and the icon carries a small green dot; at 0 both are as they were, and leaving the dashboard puts them back. A still dot and a plain title, so there is nothing for reduced motion to stop. It is on until Account → Appearance turns it off (kept in this browser).
- A sale arriving while you watch is a coin toast over any view, Live included (the Live layout is not touched): "Cha-ching! +$49.00". An optional chime (two short notes made in the browser, nothing to download) is off until Account → Preferences turns it on; turning it on plays it once, which is also what lets the browser play it later. A burst of sales is at most three toasts and one chime.
- Browser notices, opt-in, for the three things worth one while a trckable tab is open: the first sale from a source that had none in the period on screen, a spike in who is online (three times what that tab has seen, and at least five people), and tracking going quiet for six hours. After the first sale a tab sees, a side card asks "Get notified?" once; the browser's own question is asked only from its button, never on load, and the same switch is in Account → Preferences. With the tab in sight the notice is a toast instead. No push: a closed tab gets none.
- A milestone is reached with a short celebration: the ghost hops in the corner for about a second and a half (nothing at all with reduced motion) and a side card says what was reached, shows the card the server draws for sharing, and offers Share. It replaces the one-line banner at the top of the dashboard; the timeline still replays a milestone as that line.
- Sources and Pages (Core) show a 30-day sparkline for each of the top rows. They are asked for after the list has drawn, in one request for all the rows (`GET /api/v1/sites/{site}/sparks`, one grouped scan), so the report is no slower, and the room for them is kept so nothing moves when they arrive. Full has other columns and a shared link has none.
- The Visitors tile says how today (or yesterday) compares with that weekday's usual: "+18% vs usual", against the average of the same hours of the last four same weekdays (only the weeks the site existed for, and nothing below an average of five visitors). Its tooltip names the weeks. For This month, the same place says where it is heading, "≈ 41k by 31 Oct": a straight line from the days gone, once three have run. `GET /api/v1/sites/{site}/usual`.
- Referring sites in Sources carry their own icon, or their first letter in a tile. The browser never asks the site, or anyone else: this server fetches the icon once, through the same guard alerts use (public hosts only, every connection checked, size and time limited, SVG left out), keeps up to 300 in memory, and serves it from here (`GET /api/v1/referrer-icons`). A site with no usable icon is remembered for a day. Not on a shared link.
- Settings → Alerts: "Send me this week's email now" sends the last week's report to the address of the person who pressed it, three times a day at most, only where the server can send email, and without changing when the scheduled one goes (`POST /api/v1/sites/{site}/alerts/weekly/send`).
- Shortcuts: S switches site, U opens your menu, "," opens Settings, / opens Filter, Shift S shares and R plays or pauses Replay. Each presses the control that does it, so a key does nothing where that control is not on the page, nor while a field has the keys or a dialog is open. They are in the list (?) under "On a dashboard" and "Getting around", can be changed there with the same conflict check, and Shift S is now told from S (and Shift C from C) everywhere.
- Goals, funnels, Sources that pay, notes and alerts, when they have nothing yet, show the ghost, one short line and one action (Track a goal, Create a funnel, Payments settings, Add a note, Add where to send them) instead of a bare line.
- Changing the theme is a short crossfade of the whole page (about 200 ms) where the browser has View Transitions, and elsewhere the colours ease for the length of the switch only; with reduced motion it is instant. Nothing re-renders, so the charts do not redraw or re-animate. The saved theme is applied by a tiny script before the first frame (`/theme.js`), so a person who chose Light does not see a dark frame first.
- Side cards are one design now, and a card that holds several things is a deck. A card says what it is (an icon with its own colour from the dashboard's tokens, and its name), when it happened ("yesterday", the date on hover), its figure counting up, where it came from (a referring site's own icon from the server's cache, or its first letter; a channel's colour; a page's path), and a small chart of the moment that draws itself (a spike against its dashed usual, the days' money as bars, the rate before and after a drop, a source's own days, a milestone's climb). Several things in one card show where you are as dots with the next card peeking out behind, and turn with the ← → buttons, the arrow keys (with focus in the card: they are the page's own for the period otherwise) and a swipe. The actions are two or three words ("Show Sep 28", "Filter source", "Filter page", "Play week", "Turn on"). Cards spring in and out, and with reduced motion just appear; on a phone a card is a bottom sheet with a grab handle. A milestone, the one kind with a ghost in its corner, replaces the old banner. `SideCard` takes the kind, when, chart, deck and ghost as optional props, so a card without them looks as it did, calmer.
- "See it" on the one thing today always shows something. It used to do nothing when the address was already what it asked for, or when the day it names is outside the period on screen. Now it opens the month around a day the period does not reach, the card leaves, a toast says what is on screen ("Showing google.com · Sep 27") with Clear, the chart comes into view and the moment's marker lights up for a moment.
- Leave out your own visits: open your site with `?trckable=ignore` and that browser is not counted from then on; `?trckable=track` undoes it. The tracker keeps the flag in the browser, so it works behind the npm proxy and any other proxy. It stores something, so it does nothing in cookieless mode. Settings → Data & privacy has both links.
- Leave out your own visits, from where you are. The avatar menu has "Exclude this browser" for the site on screen: it opens the site with `?trckable=ignore` in a new tab (the dashboard is on another address and cannot set anything on your site itself), and then offers "Count this browser again", which opens `?trckable=track`. It cannot see your site's browser, so it only says what was last chosen from this dashboard, and the real state where the dashboard is served from the site itself. Not offered in cookieless mode. On the first day this browser sees traffic for a new site, one side card asks "Exclude your own visits?", under the same one-card-a-day rule as the others.
- Settings → Data & privacy → Exclude IP ranges: up to 50 addresses or ranges (`203.0.113.7`, `198.51.100.0/24`, `2001:db8::/32`), for a home or office. A visit from one is dropped before the address is looked up or hashed: it is not counted, not billed, not in any report, and nothing about it is kept. Only your own list is stored, in the site's settings (the store gains one column on upgrade). Behind the npm proxy or another trusted proxy the address is the one it forwards with the site's key. `exclude_ips` is on `GET` and `PUT /api/v1/sites/{site}/config`; a bad entry or a fifty-first is refused with a 400.
- Heatmaps, without recording anyone: an opt-in module (Settings → Modules, off for a new site; its size and what it keeps are in the dialog before it turns on). A heatmap icon appears on hover over a row of Pages (entry, top and exit), and opens that page in a frame that runs nothing, with where people clicked laid over it as glows, a scroll map that is the depth the base script already sends (nothing new is collected for it), and marks for dead clicks (something that looks clickable, and the page then changed nothing) and rage clicks (three on one element within a second). The width is switchable between phone, tablet and desktop; beside the page are the most clicked elements and the form fields people reached and the one they left a form at. When a page has 100 views in a day and the module is off, one side card suggests it (under the one-card-a-day rule), with a preview on example data and "Turn on", which opens Modules. The frame is a page of this server (`GET /api/v1/sites/{site}/heat-frame?path=…`, for people who can read the site) that frames your own site with `sandbox` set to nothing (no scripts, no forms, no referrer) under a policy of its own: it may frame your domain and its subdomains and be framed by the dashboard only, so the dashboard's own policy still frames this server and nothing else. One GET of your own page, through the guard the install check uses, tells whether it refuses framing (`X-Frame-Options`, or a `frame-ancestors` that leaves this server out); if it does, or cannot be read, or the page is a sign-out or unsubscribe address, the frame says so and loads nothing. The module is a script of its own, `/js/<site id>.js` with the module after the base script, so the base script is the same bytes with it off and the 2 KB budget is untouched; the module has a budget of its own, 1.5 KB gzip, gated in CI (it is 1,430 B). It reports to `POST /api/h` (answers 202 and does nothing while the module is off), is quiet for Do Not Track, Global Privacy Control, excluded paths and addresses and robots, and is not sent while Cookie consent is on, because it cannot read a visitor's answer. `data-heat-sample="0.2"` on the tag reports one page view in five, and `0` none. In a site with hash routes (`data-hash`) a page is its path and its hash. A form is its id or name when that is a plain word, else "form"; a field is its name with the numbers of a list taken out, and one with a run of three digits in it is not named at all; the server takes nothing the script would not send. Days are the site's own days, strict bot filtering applies as it does to events, and one site holds at most 5,000 counters of the 50,000 in memory. Collected: the element clicked (tag, id and class names only, never text) and the tenth of it that was hit; dead and rage clicks; the name of a form field reached and of the one a form was left at. Never: a recording, a visitor or session id, a cookie or browser storage, typed text or any field's value, a password field (not even named), the mouse's path or the order of anything. A batch is added to counters in memory (at most 50,000 at a time) and written once a minute and at shutdown, to a new table `heat_daily` (added on upgrade): one row per site, UTC day, page, window width, element and place in the element, with counts and the sums an average place is worked out from. At most 20,000 rows a site a day (the page's own view count is never dropped), per-address and per-site rate limits, and the rows go with a site's deletion and its retention. `GET /api/v1/sites/{site}/heat?path=/pricing&width=1280&from=…&to=…` reads one page (404 while the module is off) and `GET /api/v1/sites/{site}/heat/ask` says whether a page had 100 views today with the module off. Settings → Modules, and the Pages icon, follow a change at once without a reload. Lazy: the first load did not grow.

### Changed

- The month's pace moved from the chart's head into the Visitors tile, as a quiet "→ ~33k this month" after the change; its tooltip says "On pace for ~33,000 this month". It shows only while the period includes today, and follows the same rules (nothing before three whole days).
- Settings → Widgets is compact: the site's widgets come first as small rows, and "New widget" opens a dialog to make one. The dialog and the editor share one layout: the six designs as small cards in one row, the preview beside the settings (it stays in view while they scroll), and every setting in a group that opens like an accordion, one at a time: Show, Look, Placement, Language & texts and Brand. Each closed group says what is set in it ("Look · Auto · lime · Rounded"); the open group is kept for the session. The explanations under the toggles are tooltips now, and the "Counted by trckable" line has a switch of its own (Brand).
- The trckable ghost keeps an edge on a light ground: on a light widget, the dashboard on a light page and a share page, the lime ghost gets an ink outline (it was 1.2 to 1 on white, now above 3 to 1). The "Counted by trckable" line under a widget sits on a small chip in the widget's own colours instead of on the customer's page, where a dark widget on a white page lost the name. The sender line of a client report is darker (it was 2.5 to 1 on white). A browser test measures the mark and the name of every widget, mode, theme and colour against the widget's own background.
- The dashboard's first load is 3.9 KB lighter (129.1 KB gzip, was 133.1), with nothing different on screen. The logo's font, which sat inside the first stylesheet, is a file of its own, asked for in the page's head beside the script so it is there before the logo is drawn; and Replay's clock and the arithmetic of its race (the tiles counting up, the lists overtaking) load when Replay starts, fetched as soon as its button is pointed at or focused.
- A server that is down for hours no longer loses the visits made meanwhile. A browser that counts with the cookie keeps what it could not send for 24 hours and up to 200 events (it was 30 minutes and 50), the oldest dropped first, and sends it when the server answers: on the next page or visit, when the browser comes back online, when the tab is shown, and on a pause that doubles from 2 seconds to about 4 minutes. After a failure it works through the queue oldest first and one request at a time, ahead of the page that found it, so a visit arrives in the order it happened. While the server answers, events go out as they happen, as before.
- The server dates a late event by the age the browser gives and counts it once. It takes an age of up to 25 hours (it was 30 minutes), so a visit made during an outage is stored on the day it happened, and refuses an older one with a 400 instead of putting it on a day it was never on. It remembers event ids for 30 to 36 hours (it was 30 to 60 minutes), also across a restart, so a resend is still recognised. That costs about 25 bytes an id in memory: under 4 MB for a site with 100,000 events a day. The total is capped at 8 million ids, about 200 MB, which is the most the old window could hold too; past it the window shortens and memory does not grow.
- The sessions of a visit that arrives late stay open for an hour after its last event arrives, so a visit that comes a request at a time is one visit. A visit the outage cut in two (its first page counted before, the rest after) is stored as two visits, every page view counted.
- Visitors counted without a cookie, or who have not answered the cookie bar, still have nothing stored in their browser. An event not delivered is sent again from memory, with longer and longer pauses, for as long as the page is open, and is lost if the page is closed first. A queue left by the earlier version of the script is not sent.
- The script stays under its 2 KB budget. To make room, its ids come from `Math.random` (about 52 bits, as many as before: an id has to be unique, not secret) instead of `crypto.getRandomValues`, which saved 42 bytes, and two small trims (an unused variable, a shorter pause formula).
- The side card floats clearly above the page in both themes: a raised surface a step lighter than the cards behind it, a crisp line, a layered shadow, and a darker, smaller deck peeking out behind it.
- A spike on a site whose usual is under ten visitors a day (or an hour, under two), or with less than a week behind it, no longer says "230.0× the usual": it is New traffic, told as the visitor count and the main source, in the chart's moments, One thing today, Replay and the busy-day alert (`GET /api/v1/sites/{site}/moments` and `/markers` leave `factor` out for it). Above that, a multiplier is rounded the same way in the dashboard, the weekly email and alerts: one decimal under ten (2.4×), whole numbers from ten (3×, 12×).
- Stricter bot filtering is on for a new site (and for a site that never saved the setting): visits from data centres such as AWS, Hetzner and Alibaba, and clients that name no browser, are dropped. Sites that already saved the setting keep what they chose, and Settings → Data & privacy still turns it off.
- "No comparison" now hides every change figure, not only the chart's dashed line: the arrows under the key numbers, the arrows beside the lists' rows, the "vs usual" chip, and the comparison row of the CSV export. Pick a comparison and they all come back, in the same words.

- The rings on the chart (a spike, a burst of sales) are now the markers above (a spike, and the biggest days of sales), and the quiet payments icon at the key numbers' end is the Revenue tile. `GET /api/v1/sites/{site}/markers` is still there for anyone who reads it.
- The cookieless salts keep two days on disk instead of three: today's and yesterday's, and making a new day's salt, or the daily pass, deletes the rest.
- In a site that routes by the part after `#`, that part is stored only if it looks like a route. A `key=value` pair, a query inside it, a second `#`, an address with `@` and a long opaque token (a JWT, a reset key) are dropped, so `#access_token=...` and `#/user/ann@example.com` no longer reach the stored path. A readable page name (`how-to-use-trckable-2026`) and a short numeric id are kept; the `#!/route` form keeps its `!`.
- The rate limiter keys every address with a hash seeded by a random value that exists only in the running process, and, with the next request that comes after a minute, forgets every address idle for ten minutes, whatever the size of its table. An instance that gets no requests at all keeps its table in memory until one does.
- The words about privacy say exactly what happens. The cookie bar reads "We count visits with one cookie and a short queue on this device. Nothing is shared." The paragraph for a site's privacy policy says the cookie holds a random id that counts as personal data, no longer says no data goes to any other company, says what the IP address is used for in memory (country, robots and floods, the daily number) and that it is never written down, and, with payments connected, names the payment notice (email, possibly name and address, 30 days) and no longer says nothing identifies the visitor. The README says the same, and the npm package's README gives the cookie's lifetime.
- Replay's playhead is a thin lime line that fades out towards the top, with a soft glow, in place of the white one. A small chip at its top names the moment ("Sep 14, 15:00" by the hour), the dot rides the line's own value with a ring around it, and what has not been played yet is drawn dim (30%) instead of left out, so progress reads at a glance. It moves smoothly, and steps from moment to moment with reduced motion. The playhead is a lazy chunk, so the first load did not grow. Until Replay reaches a first visit, the key numbers show a dash instead of 0, 0% and 0s.
- The comparison menu lists No comparison first, then Period before, Last year and Custom, with a check on the one in force (the small dashes before each choice are gone).
- Every control in the dashboard's header row is one height (38 px), with the same corners and the same gap: the site card, Live/Data, Ask and the avatar, and the capsules of a shared link. On All sites the picker is the same card as on a site's page. The Live card's title leads with the same pulsing dot as the switch (still for a person who asked for less motion). CSS only; the first load did not grow.

### Fixed

- A side card opened with Details (such as "An AI assistant sent a visitor") goes away once its card is closed, instead of staying in the corner beside the page; a side card cut off while it slides out still closes.

- A site with imported history but no live visit yet no longer shows "Waiting for the first visit" (and no period controls) when the chosen period is empty, such as a Monday's "This week".
- A widget changed in Settings reaches the pages that already carry its code at the next load, not minutes later. The widget page (`/w/<id>`) and the online corner script (`/js/<id>.online.js`) were kept by the browser for 15 to 300 seconds without asking; both are now kept but checked on every load (an ETag answers with a bare 304 while nothing changed), and the widget's service-worker scope no longer includes `/w/`. The corner of the online widget (bottom left or right) is now kept with the widget in Settings instead of in the pasted tag's `data-pos`, so it changes without pasting again. A script or page for a widget that is off, or gone, is never remembered.
- The weekly email now goes out on its own. The check that a site has sent something read a site's last event and creation time as zero, so the scheduled report was skipped for every site and only "Send me this week's email now" worked. A site with no events at all is still not sent one.
- The Create menu opens inside the window when the page is scrolled down and its key is pressed: it sat above the top, out of reach.
- The moments on the chart are calmer. The markers sit on a thin lane above the plot instead of on the line, one a day at most, with the count of a day's other moments inside the marker (never a badge over the curve or a neighbour), and the chart tints the day the open card is about. With a card open, pointing at another marker only lights it: no line floats over the chart. The numbers agree: a moment's marker, its line and its card say one figure, which is the site's own for that day or hour and no longer changes when a marker's click filters the page (the moments used to be asked again narrowed by the filter, so the card, which kept the numbers it opened with, and the chart told different ones). The card has a quieter header (when it happened in plain type with the date in a tooltip, a header that cannot be selected), a short cluster list, and "See it" beside Share.
- The count on a chart marker where several moments landed together is 12 px, like the rest of the text on a phone (it was 10 px).
- Opening a marker that holds several moments no longer lists the same lines again and again. Milestones reached on one day (100 visitors, 10 countries, the first pageview) shared one id, and the list keyed by it was drawn over and over; each is now its own, and a milestone or moment told twice, by the server or by two requests, shows once, on the day it was first reached. The card lists at most three others, the milestones together in one row ("4 milestones", the list on tap) and "+N more" opens the rest in place, and it is never taller than 60% of the screen: the list scrolls inside it, and the figure and Share stay.
- A browser that blocks cookies is counted without one, not as a new visitor on every event. The script used to make a new id each time it found no cookie, so pageviews, a click and a goal were three visitors.
- Behind the npm package's same-origin proxy, the visitor id is made in the browser and set by the script at once, so a click that leaves before the first answer (a checkout link) is the same visitor as the page, not a second one. The server sets the same id again as its own cookie, so Safari keeps it 400 days.
- A script loaded twice on one page (the tag and the npm package, or two bundles) counts once. Each copy used to send its own page view and patch the history again, so a page was two or three.
- A query that changes on the same path (a search box synced to `?q=`, a filter, `router.replace('?page=2')`) is not a new page. A page is a new path, or in hash mode a new `#/route`; the rule is the one Plausible uses. Back and forward, the bfcache and `trckable('pageview')` still count.
- A page read for longer than 30 minutes (a long document, a video) keeps its time. Its engaged time arrives when the tab is hidden, long after the visit's last event, and used to open a session with no page view, which was dropped with the time in it; the original session stayed at 0 engaged ms. It now joins the open session its page view belongs to, also after a restart. A page read past the hour the server keeps sessions open is still not credited.
- Events sent without a cookie (cookieless mode, or a visitor counted before they answered the banner) are tried again from memory, twice, with the same id, so a deploy or a dropped connection no longer loses them. Nothing is written to the browser.
- The npm proxy passes the browser's Do Not Track and Global Privacy Control headers on, so a site that honours them no longer counts those visitors behind the proxy.

### Security

- `proxy()` in the npm package refuses to forward without a proxy key and answers `500` with what to set (`TRCKABLE_PROXY_KEY`, or `{ proxyKey }`). Forwarding without it made every visitor arrive from the proxy's own address: one visitor, one country, one rate limit for everyone. `npx trckable doctor --proxy` (also run when `TRCKABLE_PROXY_KEY` is set) checks that the key is there.

## 0.5.8 (1 Oct 2026)

### Added

- The Data view says more about what happened, all from numbers trckable already has, and the extras are lazy (the first load did not grow). On the chart, rings mark a spike of visitors (with the site that sent most of it) and a burst of sales, at most three, each saying why in one line when pointed at or focused; the rules are tested (a spike is a bucket with at least 10 visitors and at least 3× the mean of the same bucket over the seven days before; a burst is at least 3 sales and twice the median of the buckets that had any, from three such buckets). The chart's head carries one quiet line, "On pace for ~9,400 this month", for visitors or revenue: this month's whole days so far spread over the days of the month, nothing before three whole days. Compact has both.
- In Full, Who came opens with a Highlights tab: up to four lines about the period against the one before it, each a button that applies its filter: the channel that moved most, the channel that earns most per visitor, an entry page whose buyers fell away, a new referrer. Each rule has a floor on volume, and the tab is not there at all when nothing clears it. Sources has an AI tab: visitors from AI assistants, their share of all visitors, the change, a line for the days, and ChatGPT, Claude, Perplexity and the rest one by one.
- What they did, with revenue on: Top earners is now Sources that pay, with revenue per visitor and the change in revenue on each row, and the Closed it | Found them switch (last touch or first touch) as before; Pages that sell shows the revenue credited to visits that read each page (a sale counts under every page of its visit); Latest buyers lists the last sales with the path to each (where from, the first pages, how many visits in the 90 days the report looks back, how long since they were first seen, how long ago), read the way the report credits a sale (its filters, first or last touch, test payments), never a name, an email or an id. Highlights compare a period still running with the same elapsed time of the one before, so today so far is set against yesterday so far.
- `trckabled restore s3:` restores straight from the off-site bucket in `TRCKABLE_BACKUP_S3`: `s3:` alone takes the newest backup, `s3:<name>` a given one. The file is downloaded to a temporary folder and removed after the restore.
- A share link can be copied again: each row in Settings → Sharing has Copy and Open. The link is kept sealed with the instance key (the one that protects payment provider keys), so a copy of the database alone cannot read it; a password link still needs its password, which is never kept in the clear. A link made before this has no address to copy: its row offers New address, which asks first, because the old address and the sessions opened through it stop working at once. If the instance key is missing or changed, a row falls back to New address and nothing fails. A row can also make a new address for a link that has one (a quiet icon after Open, asking first, at most ten times in ten minutes per site), so a link that got out can be replaced; its name, settings, password and history stay. A link opened at the moment its address was replaced no longer gets a session with the old one. The sealed address is bound to its link. Without `TRCKABLE_SECRET`, the key is the `secret.key` file in the data directory, so a copy of the whole data directory (database and `secret.key`) yields working share URLs: keep backups as private as the instance.

### Changed

- Every key number has a small mark before its name (Visitors, Pageviews, Revenue, Conversion, Per visitor, Bounce rate, Session time; Online now keeps its live dot), and a site with no payment provider connected shows a quiet dollar icon at the strip's bottom right, for an owner (not on a shared link), that opens Settings → Payments. It sits in the free room only: where the tiles wrap, it is hidden. The marks load after the first paint, so the first load does not grow.
- The key numbers keep one tile width: without payments, the five tiles are as wide as they are with Revenue, Conversion and Per visitor, and the free room sits on the right instead of stretching them across the row. Tablet and phone layouts are as before.
- Yesterday is in the date picker's quick list, right after Today (Now, Today, Yesterday, Last 7, 30 and 90 days, then More), no longer under More. `?period=yesterday` and the Y key are as before; it compares with the day before, and ← → step a day at a time.
- What goes wrong is said in a toast, not in red text under a form. A toast has a mark for each kind (success, info, warning, error), at most three show at once, it can be closed, it clears itself (an error stays longest, and stays while it is pointed at or focused), and it may carry one button such as Retry. Errors and warnings are announced at once to a screen reader, the rest politely. A failed request says a few friendly words ("Something went wrong", "Can't reach the server", "Not allowed", "Too many tries"), never the server's own text; what is wrong with a field (a domain, a wrong password, an empty name) stays under the field, short.
- Over time and New vs returning are one tab with two small ones, and Search (Google's queries) stays a small tab of Sources once Search Console is connected. Left out on purpose: a strip of "what changed" chips under the key numbers (Highlights, a tab, replaces it), a monthly goal with a meter (the pace line is the only month figure), and a first-touch against last-touch table (that is the Closed it | Found them switch on Sources that pay).
- Every dialog follows one pattern. The head is the title and at most one short line, with a small ? tooltip for anything longer; choices (the four ways to track a goal) are a grid of equal cards with an icon, a label and a hint, one radio group you move through with the arrow keys; fields have their label above, one height, and their error right under them; each step has exactly one primary button, bottom right, beside a quiet one. The padding, radius and gaps are the same everywhere and the empty band under the buttons is gone. Dialogs fade and scale in and out in 160 ms (not at all with reduced motion), focus moves in and returns, and on a phone every dialog is a bottom sheet. Track a goal lists the goals already set up as small rows with a check above the form, and its words are shorter throughout.
- The card at the bottom of Compact ("That's the whole story on one screen") is gone. A small Full button with its key sits at the end of the first card's tabs instead, with a tooltip saying what Full adds; ⋯ still has Full view.
- On a desktop, the filters in force (as chips), Save view and Views sit on the left of the date row, packed at its start, and the two capsules keep the right. Tablets, phones and a shared link's header keep the row under the date row.
- A dialog with tabs or steps (Track a goal) ends at its own content: switching tabs eases to the new height instead of keeping the tallest tab's height, which left an empty block under the buttons on the shorter ones.
- On All sites, every site has a colour of its own that follows the site, never its rank: the n-th site of the account always has the n-th colour of the chart palette, in the chart, its key, the hover card and the rows. Past the palette's seven colours, the rest are one grey "Other sites" band, so no two sites share a colour.
- A person's account and role now live in a membership (two new migrations; the database keeps a copy of each upgrade first), the first step toward one person belonging to more than one account. Nothing changes on an instance with one account: every person keeps their account, role and site limits. One rule is new: the first owner of an account cannot be removed or made a viewer by another owner (`trckabled set-role` and `remove-user` on the server still can), and an owner cannot reset the password or turn off two-step for someone who is in other accounts too.
- A site that has had visits opens in Live when the address names no view: the dashboard of a site that is getting traffic now starts with who is on it. A site with no visit yet still shows its install card, and an address with a period, filters, Full or `?view=data` stays Data, so links made before keep working. Choosing Data is kept in the address, so a reload stays in Data.
- Fewer redundant backups. A start writes its backup ten minutes after boot only if the newest backup is more than twelve hours old, none exists, or the last backup or the last off-site copy failed; after a skip the next one is due 24 hours after the newest, so a redeploy every few hours still gets one backup a day. Off-site, every copy is kept for 7 days, then the newest of each UTC day, up to `TRCKABLE_BACKUP_KEEP_DAYS` (default 30), and the rest is deleted. The newest copy is never deleted, and nothing is when the bucket's listing fails or looks partial.
- Phones are bigger and easier to use, on screens up to 640 px wide only (a tablet and a desktop look exactly as before). Text is 16 px (15 px for the smaller lines) and nothing is under 12 px; icons are 20 px; every button, tab, chip, toggle and list row is at least 44 px (list rows 52 px), and a small icon keeps its look inside a finger-sized box. The header is two clean rows (the site with room for its name, then Live | Data, the period as "30 days" and ⋯); on a narrow phone the site's settings are the first row of the site list. The key numbers are two columns, the milestone line is one line, and the site list, the ⋯ and avatar menus, the filter, saved-views, comparison, timezone and currency lists and the calendar rise from the bottom edge with a grab handle and rows 48 px tall. A tap on the chart pins its card where the finger was, and a tap outside lets it go. One set of sizes (`--ph-*`) in one place (`dashboard/src/phone.css`), the rules of screens that load later in their own files.
- The charts inside the two tabbed cards are tidier, in the same look as the main chart. The funnel and visit to sale are a vertical funnel: a row a step (number, name cut to one line with the full path as its tooltip, count, and the share of the step before), a bar whose width is its share of the first step, and "−93% · 1,452 left" between steps; the steps are one line of quiet chips, and two steps get taller bars instead of empty space. Page flow has thin accent nodes, ribbons coloured by the page they leave (the channel palette in a fixed order, a page keeping its colour in every column), "Other pages" as a hatched node no taller than the busiest page and "Left the site" as a small red one, each with its count in a name chip, and the columns are Entry, 2nd page and 3rd page; pointing at a node or ribbon lights its path and quiets the rest, and on a phone the chart scrolls sideways inside its box. Every chart has one head: its key on the left, a Chart | Table switch on the right; hover cards share the main chart's look, axis labels are at least 11 px, and time to convert writes its counts over the columns. Numbers are unchanged.
- On a phone every list row in the two cards uses the card's full width: the name on the left, the numbers right-aligned at the inner edge, the thin bar under the whole row, and the column heads on the numbers. An empty Goals tab is one short line and the "+ Track a goal" button.
- Under the chart there are two tabbed cards, in Compact and in Full, instead of a row of four cards and then a grid of more. Who came: Sources (channels, referrers, UTM), Pages (entry, top, exit), Locations (countries, cities, and the map) and Devices (devices, browsers, systems). What they did: Goals and, with revenue on, Top earners. Full adds tabs to both, each one of the cards it had before: over time, new vs returning, hours, the revenue map and crawlers beside who came; funnel, visit to sale, time to convert, page flow, retention, people and web vitals beside what they did. The tab you picked is remembered for each site and card, the arrow keys, Home and End move between tabs, a row of tabs wider than its card scrolls sideways, and on a phone the two cards stack.
- Every list is lighter: a thin line under each name that grows with its share, the numbers in mono, a small ▲ or ▼ for how the row moved against the period before, and its share of the whole when you point at it.
- Retention is a cohort table: the week people first came in the rows, the weeks after across, the first column their number (not 100%), one ramp of the accent for the cells, a dot for a week not over yet, and a small curve of the average above. With under two whole weeks of history it says how many came back the next week in one line. The funnel leads with its result ("6.3% made it"), one thin bar a step, and what was lost between steps. People shows a face in the colour of the source, the page they came in on, where from, pages and minutes, and how long ago, with how many are online in the head.
- The main chart is one clean line: two pixels, a soft fill, no glow; the period before a faint dashed line; today dotted, with a ring at its end, and "so far" in its hover card, which also says how it stands against the period before (▲ or ▼ and what it was). Notes are small flags on the time axis, not dots that look like data.
- The main chart shows the whole period you picked, even for a site younger than it: the days before its first visit are a faint dotted baseline instead of the chart being cut off, and the "since" label and its "Show since" link are gone. The numbers are the same.
- The "More numbers" row under the key numbers is gone.
- Faster to open and to switch: the dashboard's script, styles and every JSON answer over 1 KB are compressed on the wire (gzip; the dashboard's files are stored compressed once at build time, the image keeps one copy of each, and a client that does not take gzip is sent them unpacked; live streams are never buffered). A shared link asks for its session and its first report the moment the script runs, and so does a signed-in dashboard for the site the address names, instead of waiting for the page to render first.
- Picking a period shows what was read for it before at once, however old, and refreshes it in the background; a period that is over is kept for two minutes instead of ten seconds. Opening the period list starts fetching Today, 7, 30 and 90 days, so the pick is already there. Any change to a site's settings, payments or data drops what was kept for it.
- The server keeps a report for a period that has ended for hours instead of ten minutes, and drops only what a change can reach: a late or repeated visit, a refund, a new exchange rate, a zone, currency or setting change, or a retention delete. Its numbers are checked to be the same as a fresh read.
- A shared link keeps its address (`/s/<token>`) after it opens, so it can be copied, bookmarked and reloaded; a reload, including of a password link, goes straight back in while the session lasts, and a shared page sends no Referer.
- A shared link's header starts with the site's own mark (its icon, or its initial), served by the instance itself through the link's session, before the site's name.
- A shared link's header is one row on a desktop: the site's name on the left, the period, comparison and ⋯ on the right.
- On a desktop the Live | Data switch is in the header's right group, before the account; a phone or tablet keeps it in the row under the header.
- The site switcher's rows have a little more air on a desktop (4 px taller, the mark a bit further from the name). Dragging a site is now live: a grip shows at the row's edge, the row you hold lifts and follows the pointer, the others slide aside into the new order, dropping saves it, and Esc puts it back.

### Security

- The Docker image runs as an unprivileged user (65532) instead of root. A new Docker volume needs nothing. A volume an older image filled as root, or a bind-mounted folder Docker made as root, needs `chown -R 65532:65532` on it once; on Railway, which mounts its volume as root, set `RAILWAY_RUN_UID=0` on the service. When trckable cannot write to its data folder (or to the `wal`, `backups` or `geo` folders in it) it now stops at start and prints the fix for your case, instead of failing on the first database error.
- Behind a reverse proxy with `TRCKABLE_TRUST_PROXY` left on its default, the log now says once what to set; setting it remains the real fix. Sign-in limits changed so that nobody can lock the owner out. A wrong password (or a wrong two-step code) counts against three limits: the address (10 in ten minutes, 100 when every visitor looks like one private proxy address), the account on that address (10), and the account from every address together (100). A right password never counts, and slots are taken before the password is checked, so a burst of guesses cannot slip past. When a limit is used up, that sign-in is refused (429, even with the right password) until ten minutes after the oldest wrong password. Someone guessing from one address blocks that address from the account, not the owner anywhere else. If guesses from many addresses use up the account-wide 100, a browser that signed in to the account before (it holds a cookie with a random id, kept hashed, forgotten when the password changes or is reset) still gets in with the right password; any other waits out the ten minutes, or the owner runs `trckabled admin reset-password <email>`, which now also clears the sign-in counters of the running server within seconds. A share link's password takes 20 wrong tries in ten minutes from all addresses together, counted the same way.
- `/metrics` is off (404) unless `TRCKABLE_METRICS_TOKEN` is set, and then needs that token as a bearer token. It used to be open to anyone who could reach the server; a scraper needs `Authorization: Bearer <token>` (Prometheus: `authorization: { credentials: <token> }`). `TRCKABLE_API_TOKEN` does not open it.
- `/readyz` and error answers (HTTP 500) no longer carry the database's or the system's own words, only which part is failing; the detail goes to the log. `/_trckable/whoami` no longer has its debug mode.
- The sites a share link may be embedded on accept only a plain host (https, or http for localhost), and the cookie bar's privacy link only an https address (http for localhost) or a path on the site, such as `/privacy`. Alert webhooks are https only. Values saved before are checked again when used.

### Fixed

- Track a goal → In HTML shows goal properties as `data-trckable-goal-plan="pro"`, the attribute the tracker reads (it showed `data-trckable-plan`, which counted the goal without its property). `npx trckable` points to your account → API keys, where keys are made, not Settings.
- The chart's hover card no longer comes up without its lines (pageviews, new vs returning, bounce) when it opens in the moment the code that writes them arrives: it draws once more as it starts listening for it.
- The chart's line runs across the whole period, along zero on the days before the first visit, instead of starting where the data does.
- While the dashboard starts, the page shows its own background and a thin loading line, instead of a blank page (which Safari on iOS fills with a large copy of the site icon).
- The sites popover in People stays inside the window when sites are added while it is open, and a long domain is cut short instead of scrolling the list sideways; the chart's hover card fills in if the pointer was already on it when its numbers arrived.
- The page no longer shifts while the first numbers load: the chart, its revenue plot and the key numbers keep the room they will take. Bars and their figures settle in about a tenth of a second, and rows no longer slide to new places.
- The pulsing dot beside Online now is no longer cut off at its edge.
- A dashboard tab left open across an update no longer goes black. A file of the old build that is no longer there (a script the date picker asks for, say) used to be answered with the page itself, which a browser refuses as a script; the server now answers 404, plain text, never kept, and the dashboard reloads itself once, on the same address (period, filters and the number on the chart stay), and never twice in a minute. Changing the period with the pointer resting on the chart no longer throws either: the picked day is let go of when the new period has fewer days. A chart or the two cards under it that cannot be drawn now say so in their own place ("Couldn't draw this.", with a Reload), and anything else that breaks shows the same line instead of a black page.

## 0.5.7 (30 Sep 2026)

### Changed

- Widgets have their own section in a site's settings, next to Sharing: they go on your own pages, so they no longer sit under share links.
- The key numbers are one light strip instead of two rows of boxed cards: a small dim name, the number in mono, and its change under it as a small "54% ↑" (the arrow and figure green or red, nothing else coloured), with no icon tiles, sparklines or badges. The charted number has a thin underline, and every number is a button that puts it on the main chart: Visitors, Revenue, Conversion, Per visitor, Bounce rate and Session time (Pageviews where there is no revenue), each in its own units and on its own axis; Online now is last, with its dot. The choice is in the address (`metric=`), and a number the chart cannot draw at that grain (the days-only ones, when the chart is by the hour, week or month) is not a button. On a phone the strip wraps to three columns.
- A change is shown only when there is something to compare with: a period with no visits before it says nothing (no more "new" badges), and neither does one only part of which existed (a month against the three days a young site had of the month before it, which read as +2585%); the comparison is always the period of equal length just before.
- The chart settles in about a tenth of a second when the period or the number changes, and the tiles' numbers change in a blink instead of counting up. A line at zero rests on its axis instead of dipping under it, and a rate or a duration gets round axis labels.
- Revenue is on the main chart as a plot of its own under the visitors: about 96 px tall, its own labelled axis ($0, half, top) in the left margin, rounded money columns, the same dates, and one crosshair and one card over both plots, by pointer or keyboard. A day with no sales draws nothing, the day still counting is striped, the biggest sale is labelled, and a period with no sales says "No sales in this period". The Revenue tile can be pressed like Visitors: the main plot then shows revenue on a money axis, as columns (a glowing line once at least 80% of the days have sales) with last period dashed on the same axis, and the choice is in the address (`metric=revenue`). The hover card gives the day's revenue with its sales and their new and renewal amounts (the parts that are nothing are left out), revenue per visitor and conversion, or "No sales"; its figures are in the text colour beside a gold swatch. A site with no revenue, and a share link without it, shows none of this.
- The main chart is tidier and keeps its character: the line keeps a lighter glow, and today's point is drawn whole at the edge of the plot. Hovering no longer turns the rest of the line dark (only Replay, a drag or a picked day grey the far side, as a plain grey line), and the crosshair is lighter. Revenue under the chart is rounded columns, the hovered day in full and the others a little softer, with nothing drawn for a day without revenue. The hover card is tighter, and it leaves out a revenue block or a split of zero. On a phone it is a slim card (the day and figure on one line, revenue, a thin new/returning bar, four small figures in one row, a note as one line) that covers little of the plot. The scrubber lines up with the plot, its knob under the same day's point, and the x labels give way to the date under the cursor.
- Share these numbers is rebuilt: a new link is made in the card itself, with a name, Public or Password, revenue, notes, an end date (never, 7 or 30 days, or a picked day) and the sites it may be embedded on, next to a small live preview of what the reader will see (the lock shows the password screen). Right after creating, the link is shown once with Copy, Open, a QR code and the embed code. The list is one compact row per link: public or lock, what it shows, views (last opened on hover), end date, notes on or off in the row, and Revoke, which asks in the row.
- The header and the control row are lighter. The site and its settings cog are one card with a thin divider (on a phone too, where the cog used to sit in ⋯). The comparison is an icon until you set one, then it says "vs the day before"; its small menu offers the period before, last year, custom dates or none, and C still toggles it. The row folds by running its width to zero and » turns into «. The period opens as five choices (Now, Today, 7, 30 and 90 days) with keys shown only when you point at a row; More opens the other periods, Compare, Detail and Custom dates in place, and Compare and Detail apply at once. The Filter list is a flat list with a slim search, the filters with nothing to pick in one row, Clear in the search line and no Done button: click outside or press Esc. All popovers have a hairline border and a softer shadow, and on a phone they open as sheets from the bottom.
- The site switcher's density follows the count: one to three sites get roomier rows (40 px, a larger mark and name) and no All sites strip for a single site, four to six get 34 px rows, and longer lists keep the compact rows with search. The key hints at the foot of a short list are plain dim glyphs, on a desktop only.
- The site switcher is more compact: 30 px rows (40 px on a phone) with a small mark and a small state dot, today's visitors as a number on the right ("setup" or "stopped" where it applies), a check and a thin bar on the site you are on, All sites as a small chip with online now and today's total, and Add a site as a quiet row with the keys beside it (↑ ↓ enter esc, and 1–9 to open a site). The numbers load after the list opens.
- A text field in focus gets a thin accent border and a faint glow instead of the thick ring buttons get.

### Fixed

- Small money amounts keep their cents whichever currency format was written first: revenue per visitor could show as "$1" instead of "$1.27" after a page had formatted the same currency with no decimals.

## 0.5.6 (30 Sep 2026)

### Added

- The MCP revenue tool gives every row of its ranking the revenue of the comparison period and the change as text like +20% (`revenue_previous`, `revenue_change`), so an assistant can say which traffic earns most and whether it is up or down.

### Fixed

- The chart rests when nothing is happening: after Replay ends it no longer keeps a white line, a dot and a greyed half. They show in full only while you hover, drag or Replay plays and fade out when it stops; a day you picked or paused on stays as a thin dashed line with a small dot. Replay's slider spans the same days as the chart, so its thumb sits at the picked day even when the chart starts at the site's first visit.
- Live no longer shows the loading bar along the top the whole time: Live loads no report, and shows its own connection state.
- A person's picture shows wherever their avatar does: their row in People (yours too) uses it instead of the initial, and a new or removed picture changes the header, Profile and People together, without a reload. Pictures stay on this server, and only people of the same account can load one.

## 0.5.5 (30 Sep 2026)

### Fixed

- Connecting Paddle with one key finds the right Paddle by itself: live and sandbox keys are told apart by the key, an older key without a prefix is tried against live and then the sandbox, and a sandbox connection is tagged Sandbox and kept out of the real numbers. A key pasted with spaces or quotes is cleaned. A failed connect says what is wrong: the key wasn't accepted, which permission is missing, or that Paddle couldn't be reached.
- Closing a dialog gives focus back to the button that opened it, also when a field in the dialog took focus as it opened.

### Changed

- People is one compact row per person: a stack of site icons with "N of M sites" that opens a searchable list (each tick is saved at once), and a role pill that opens the two roles; every role change asks first, and making someone an owner takes one tick ("I trust them with all of this"). On a phone the row is two lines and the popovers are sheets from the bottom.
- Live mode drops its two green dots (before the title and before "Online now"): the dot in the Live | Data switch is the one, and it dims while Live's connection is down.
- The dashboard's first load is one script and one stylesheet, with React beside them: 1.9 KB lighter.
- The control row's fold toggle moved to the capsule's right end, after Filter, with a fold icon (unfold in the folded pill) instead of a chevron, so ‹ › only mean previous and next period.
- On a phone, the Live | Data switch sits in the control row, not only in the sheet.

## 0.5.4 (29 Sep 2026)

### Changed

- The Data view's control row is two capsules on the right (period with its dates and ‹ ›, comparison and Filter, which folds to a small pill; Share and ⋯ as icons, no filled button); on a phone it is one line, a pill that opens a sheet with Live/Data, the periods, comparison and filters.

### Fixed

- The account window keeps one size on every tab: a fixed sheet on a phone with the tabs in one row of icons that no longer scrolls sideways or cuts off People, and a fixed height on a desktop, with only the content scrolling.

## 0.5.3 (29 Sep 2026)

### Changed

- The chart's cursor is a quiet dashed line in the series colour from the top to the axis, with a date pill under it and a haloed point that eases from bucket to bucket; Live's line chart matches.
- Selects (the site picker in Share) share one style, with a chevron and a focus ring for the keyboard only, never on a click.
- The cookieless confirm is a With cookies against Cookieless comparison in four rows, and turning it off asks the same way with Use cookies.
- The dashboard's first load is 2.4 KB lighter: the milestones moment and the site layout code load when needed.

## 0.5.2 (29 Sep 2026)

### Changed

- Profile and a site's settings are now one window: same size, head and menu for every section, and a full-screen sheet on a phone.
- People is one row per person: a role switch (Owner | Viewer), a viewer's sites as chips, a status icon and the ⋯ menu; Add someone opens an inline row instead of a dialog, and the explainer cards are gone.
- API keys are one row per key with its start, when it was last used and Revoke; Create key is an inline row, the new key shows once with Copy, and three small tiles say what keys are for.
- Opening the Profile window no longer draws a focus ring on its close button.
- Share moved from the top header into the site's row, right before ⋯ (icon only on a phone).
- The site switcher opens without a jump: its list and layout load ahead, and site icons keep their box while loading.
- The footer text is one step smaller and fainter.
- The Milestones window is a hero for the newest milestone (big badge, the number, one sentence, Share the card and Replay the way there), a progress ring for each next step with what is left, and every milestone reached as a badge tile under its year; the badge pops in, the rings fill and the tiles rise in, all still with reduced motion, and a phone gets a full-screen sheet.

## 0.5.1 (29 Sep 2026)

### Changed

- The account window is now called Profile (it was Hideout).
- Ask trckable is now called Peek (⌘K). It is the owner's: viewers get no Peek button, key or panel.
- Filter moved from the top header into the period row, right before the period: same button, count badge and popup.
- The Profile header is cleaner: picture, name, email and a small Owner or Viewer pill.
- A viewer's Profile is the same window with the Account section alone: no sites, API keys or People.
- Viewers see no settings buttons: the site's cog, Site settings in ⋯ and every create, edit and delete control are gone, not just disabled.
- Limiting a viewer's sites is ⋯ → Allowed sites on their People row: a popup with All sites and a checkbox per site, saved with Save. The row keeps a small summary ("All sites", "4 of 8"). Dialogs now keep Tab inside them and return focus when they close.
- The avatar's menu holds only what is yours: Profile, theme, shortcuts and sign out. Refresh, Create, Core/Full, Milestones and Export as CSV moved to a ⋯ beside the period (Data only: Live has none), with their keys; both menus take the arrow keys, Home, End and Escape.
- Replay flows instead of stepping: one clock moves the playhead every frame, so the line, its marker and the tiles' numbers glide between points (even at the slowest speed) while the lists and cards move on a calmer beat and moments pop exactly where they happened. Reduced motion still steps from moment to moment.
- Replay speeds are durations, scaled to the period so a week and most of a year both feel right: Slow (~40 s), Normal (~20 s), Fast (~10 s), Faster (~5 s) and Rapid (~2 s), each shown with the time it takes for the period on screen. The speed is remembered in the browser, and `[` and `]` change it while Replay plays.
- The Replay speed menu is a compact list: a small speed glyph, the name and its duration, a check on the current one, arrow keys to move; the button shows the speed's name.
- First run: an owner cannot reach anything until one site has had its first visit. Every address shows the setup (add the site, install it, wait for its first visit) with no Skip, Esc does nothing, and Docs, Profile and Sign out stay reachable. An account with a working site is never held, and neither is one that also has a site still waiting for its first visit; there Add a site closes with Cancel, Esc or a click outside as any dialog does. A viewer with nothing shared sees "No sites shared with you yet."
- The setup is one centred column: progress dots, step, heading, then the card beneath.
- The site-less Settings page is gone; Sites live in Profile. `/settings` no longer shows a page: an old `/settings?site=…&tab=…` link opens that site's settings, any other address goes to the main dashboard.
- Add a site is a compact dialog that is as tall as its step, a bottom sheet on a phone. The domain field cleans a pasted address (`https://www.example.com/path` becomes `example.com`), says what will be counted, flags a domain that is not valid or already added, and Enter continues. The steps are a compact row where finished ones are ticked and can be clicked to go back, and the height follows the step smoothly.

### Fixed

- A site that has not had its first visit shows the install screen in Live as well as in Data, on first load, when switched to from another site and on a direct address; the Live | Data switch is hidden there, and the first visit opens the dashboard in the mode you had chosen.
- While Replay is playing the chart ignores the pointer, touch and keys: no crosshair, tooltip or dot pulls at the line. Pausing or ending Replay brings hover back; Live is unchanged.
- Live: "On the site right now" lists everyone Online now counts. Someone who opened a page long ago and is still active keeps their latest page (up to a day back), someone with no page at all shows as "Still on the site", and a list longer than 50 says "and N more". The header number is the tile's number. `GET /api/v1/sites/{site}/now` gains `more` (people left out of `recent`, absent when 0), and a `recent` row can have `kind: "active"`.

## 0.5.0 (28 Sep 2026)

### New

- AI assistants & crawlers: robot hits are kept as per-day counters (site, day, robot, page), never as events; the card splits AI assistants, training crawlers and search bots and shows which robot read which page. `reportCrawler` now passes every robot the server recognises.
- Live: click a minute on the line (or Enter on it; on a phone, tap it twice) to open that minute's day in Data, by the hour. The Online now and visitors numbers are a little larger.
- Replay tells the period as a story: only the part already played is drawn, with a faint unknown ahead; the tiles count up to the playhead (by the hour too), the lists race and the map lights countries as they arrive. Moments pop as the playhead passes them and sit as dots under the chart: sales (summed per bucket, with the channel that earned most; only where revenue is shown), spikes against the same bucket in the week before ("Traffic ×3, from news.example"), a country's first visit ever, the first AI assistant visit (crawlers module on), milestones reached and notes. ← and → jump between moments, Esc stops; with reduced motion it steps moment to moment. It ends on a one-line summary with Share. Speeds are 1×, 2× and 4×. API: `GET /api/v1/sites/{site}/moments` (aggregates only, day or hour buckets).
- Milestones: the site notices round numbers (lifetime visitors, pageviews, countries and revenue in the site's currency, a record day, the first goal and the first sale), checked once each finished day. One quiet line shows the biggest new one; ⋯ → Milestones keeps the timeline with Replay, Share and the next step of each. Share draws a 1200 × 630 card (dark or light, PNG drawn on the server) and makes a revocable link, `/m/{token}`, whose page carries the card as its preview; money shows its amount only with Show amount on. Closing a moment is per person. Settings → Notes turns them off; the optional Milestone reached alert is off by default. API: `GET/PUT /api/v1/sites/{site}/milestones`, `POST …/milestones/seen`, `GET …/milestones/{kind}/{step}/card`, `POST`/`DELETE …/milestones/{kind}/{step}/share`; MCP: `trckable_milestones`.
- People shows which sites each viewer may see, on their row: All sites, or a count; click it to choose. Owners set it for their own account through `GET /api/v1/site-access` and `PUT /api/v1/site-access/{id}`.

### Changed

- `/metrics` stays open as before; set `TRCKABLE_METRICS_TOKEN` to require that bearer token.
- The key-number tiles show no change chip when the period before has no data at all, instead of "new" on every tile.
- Share is one compact dialog: pick a card (Spotlight, Leaderboard, Dashboard or a Social post text), a period (24 hours, 7 days, 30 days), the site, light or dark and an accent, and download a PNG drawn by the server (`GET /api/v1/sites/{site}/card`); revenue only where the report shows it, visitors by default. On a phone it is a bottom sheet with the preview first. The read-only link moved to a small Link corner of the dialog; the browser-drawn picture and GIF card are gone. A site icon that fails to load shows its letter.
- The milestone notice above the numbers is now the Milestones moment (see New): its milestones are stored by the server instead of computed on each load, the first visit from an AI assistant is no longer one, and closing it is remembered per person instead of in the browser.
- Live's line chart reads one minute at a time: hover, touch or focus it and use the arrow keys for a crosshair and that minute's pageviews.
- The dashboard's footer is smaller: a smaller logo and text, less padding.
- The site's settings cog in the header is a plain icon button like the other header tools: the same size and radius, centred, a fill only on hover.
- The account window is called Hideout: its title and the menu entry that opens it ("Hideout, your account" for screen readers).

### Fixed

- Tapping a button or a chart on a phone no longer flashes a highlight or a focus outline. Focus rings show for the keyboard only.

## 0.4.3 (28 Sep 2026)

### New

- The Ask panel shows how to connect your own assistant over MCP: the config to paste, a link to the setup docs and a button that creates a read-only key.
- Modules drive the whole dashboard from one registry: a module that is off takes every way in with it (its cards, Create entries, filters, tabs and settings section), and the server refuses its writes with 404.
- Notes is a module of its own, on by default: off, the chart's markers, the notes list and adding notes go, and existing notes are kept.

### Changed

- The Create menu offers a goal, a funnel or a note, each only while its module is on; sites are added from the site switcher and All sites. A funnel with Funnels off is no longer shown greyed out.
- The header waits for the first visit: no Live/Data, period, Ask, Filter, Share or Create before it.

### Fixed

- Replay plays the chart on screen: a short span drawn by the hour plays hour by hour, and a new site's period starts at its first visit, instead of switching to the whole period by day.
- A viewer is read-only, and now provably so: a test calls every state-changing route as a viewer and with an API key, expects 403 and checks the database is untouched, and scans every answer a viewer may read for secrets. Funnels are a GET report, so viewers and read-only keys can open them. Settings switches and fields (General look, report rows, widgets, modules, privacy, alerts) are disabled for viewers instead of failing on save, and an unknown role reads rather than showing owner controls.

### Faster

- The account window, site settings and the site switcher open at once the first time: their code is fetched while the page is idle and renders without React's ~300 ms hold on a freshly loaded chunk (account window 385 → 114 ms, switcher 381 → 219 ms on the demo data).
- Opening the site switcher starts the first few sites' reports, and pointing at a site starts its own, so a switch shows numbers straight away (207 → 139 ms locally, 483 → 199 ms at 50 ms round trip).
- The first screen asks /setup, /me and /sites together instead of one after another: two round trips fewer before the numbers (1.7 → 1.1 s at 50 ms round trip).
- The report reads the period, the period it is compared with and who is online side by side.
- Every API answer carries a Server-Timing header, and CI checks a speed budget on the demo data: at most 8 requests on first load and an uncached report under 250 ms at p95.

## 0.4.2 (28 Sep 2026)

### New

- The dashboard header is two quiet rows. The first: the site, then borderless Ask (⌘K) and Filter, Share as the only filled button, and ⋯; Refresh, Create and Core/Full moved into ⋯ with their keys (A and F still work), and on a phone the site's settings too. The second says what the numbers are: Live/Data on the left, where it stays put in Live, then filters in force and saved views, and the period as plain words with ‹ › on the right (the comparison is its tooltip).
- Each key number shows its change against the period before (arrow, sign and colour, with the words for screen readers; "new" when there was nothing before). The charted one is lit by a slim accent bar instead of a heavy border.
- The main chart looks like Live's: one glowing line over a soft fill, three y labels and one label on the peak. When a site's first visit falls inside the period, the chart and the small lines start there, with a "since" chip and a one-tap "Show since …" period. Three days or fewer are drawn by the hour, up to the hour it is now.
- Replay is a small ▶ in the chart's corner; its speed and the scrubber show on hover or focus. Online now pulses while anyone is on the site and its count rolls to each new number.
- Settings → General → Reports has "Pages after the #" for hash-routed apps (/#/pricing): on, the part after # counts as its own page (with `data-hash` on the snippet); off, as before, it is dropped.
- TRADEMARKS.md: the code is open source (AGPL-3.0 and MIT), the name trckable and the logo are not; a fork is welcome under its own name and logo.

### Changed

- The dashboard's first load is 122.4 KB gzip, down from 129.2 KB, with nothing taken away: the menus behind a button (Create, ⋯, replay speed), the confirm dialog, the chart's hover card and note flags, the filter chips, Search Console's terms, the stopped-site notice, the sample dashboard and the update check are their own chunks, fetched while the browser is idle or as the pointer reaches their button, and the styles of screens that were already lazy now load with them.
- The site switcher is lighter: no second line under live sites, no duplicate
  settings button next to Add a site, and the reorder keys as a tooltip
- The dashboard footer is quieter: its logo is grey and faint until pointed at

### Fixed

- Retention's cohort numbers are readable on every cell: a cell's colour skips
  the band where neither light nor dark text meets WCAG AA
- A filter chip stays on one line: its name no longer wraps, and a long value
  is cut in the middle (the full value on hover)
- A stopped site in the site switcher shows its mark again, with the small red dot on its corner, instead of an empty red ring.
- Settings → Install on a site that is not verified: the "Not verified" card keeps its full height above the code, instead of being squeezed under it.
- The account window's New key and Add someone buttons keep their colour on
  hover, with the icon in line with the text

## 0.4.1 (27 Sep 2026)

- The loading ghost is in motion: on a page it traces itself in, fills and floats while its chart line draws and turns into rising bars, data drifts up into it and the name fades in; cards get a compact line-to-bars loop and inline spots a small hop and blink. Reduced motion shows one still, composed frame.
### Fixed

- Importing an Umami export that keeps its `event_type` column no longer turns pageviews into goals named "1": 1 imports as a pageview, 2 as a goal named by `event_name`, and a number is never taken for a goal name.
### Fixed
- The demo data seeder turns the Revenue module on when it seeds payments, so the demo shows revenue, Top earners and the money in Full mode instead of hiding them.
- The visitor journey tells one visitor's story: an identity card (generated avatar, country, device, browser and OS, new or returning, first and last seen, visits, time on site, and what they paid with the visit it is credited to), then a timeline per visit with the entry source, time on each page, repeated views folded (×3), goals and payments marked, and the exit. A visitor still on the site shows it with the page they are on. The source and pages filter the dashboard; copy id, Data request and Erase visitor sit in a small menu. A bottom sheet on a phone. A visit with no pages no longer breaks the dialog.
- Live's "On the site right now" matches it: each person's avatar with their source pinned to it, a device icon, the path cut in the middle, a ticking "5s" chip that glows for anyone active in the last 30 seconds, new rows glowing in and a round arrow on hover or focus that opens the journey.

## 0.4.0 (27 Sep 2026)

### New
- The main chart plays back under the cursor: everything right of it greys out (line, area, revenue bars, comparison) while the left stays lit, the crosshair riding the cut at 60 fps. Arrow keys, touch and Replay move the same cut, leaving the chart restores it, notes stay readable, and reduced motion drops the glide. A note in the hover card is now a labelled row like the figures.
- Live ↔ Data is one movement: the pill slides under your choice, the view below fades out as the other rises in, the visitor count and the chart travel between their places, Live's code loads when you point at the switch so nothing blank shows, Data comes back scrolled where you left it, and reduced motion switches at once.
- One loading indicator everywhere: the logo's ghost, bobbing and blinking
  over a soft accent glow, in place of the grey placeholders. The first paint
  is the ghost too, before any JavaScript. Still under reduced motion.
- Full mode, rethought: a grid of chart cards that each answer one question.
  Sources over time (visits stacked by channel), Visit to sale (visitors,
  your most-reached goal, then first sales, each step counted among the
  people who did the one before), Time to convert (first sales by the time
  since the buyer's first visit), New vs returning, Weekday × hour, Revenue
  by country (the dashboard's map, shaded by attributed revenue) and Page
  flow (the first three pages of every visit, and where visits ended). Every
  chart has one axis, a key, a tooltip on every mark (and the arrow keys on
  the time charts) and a Table switch with the same numbers. Four columns,
  two on a tablet, one on a phone; both themes; no motion when you ask for
  none. It is a lazy chunk (7.3 KB gzip), and the numbers come from one new
  read-only `GET /api/v1/sites/{site}/report/charts` that follows the period,
  filters and modules on screen. Full also drops the cards that no longer
  earn their place: the Live feed (Live mode shows it), the Campaign sources
  card (the Sources card's Campaigns tab has the same rows) and the Weekly
  rhythm card (now the Weekday × hour card)
- Full mode is one grid now: the chart cards, then Goals, Top earners, the
  funnel and the module cards, in rows that always fill. Cards in a row share
  its height, with the key and the note at the foot of each; a card with
  nothing to say (no sales yet, no revenue by country) drops out and the rest
  close up, with no holes. Four columns, two on a tablet, one on a phone. The
  Sources, Pages, Locations and Devices cards stay in Core (and on shared
  links, which have no charts); the jump links over Full follow the new
  sections
- A Create button in the dashboard toolbar, in Core and Full, for owners:
  a goal, a funnel, a note or a site, each in a short dialog on the spot. A
  opens it (C stays Compare); the Shortcuts list has it and lets you change it
- Full's funnel keeps its steps in the address (`fs=page:/pricing`), so a
  reload, a saved link or Create → Funnel land on the same funnel, with the
  period and filters around it
- A first run for a person with no site yet, on every server: three steps
  and three dots. "Which site first?" (the domain appears in a small
  dashboard preview as you type, Enter adds it), the one-line install (the
  install flow's own card, with its tabs, Check my site and the AI prompt),
  and "Someone's here" the moment the first real visit arrives on the live
  stream, then "You're live", which opens Live mode. "Skip for now" (or Esc)
  leaves at any step. Keyboard first, no motion when you ask for none, and
  its own lazy chunk (2.6 KB gzip). Adding more sites keeps the wizard
- A cookieless site says "Off: cookieless mode" where the dashboard showed
  new vs returning (More numbers, the chart's day) and journeys (the People
  card, Live's list of who is on the site): a daily hash recognises nobody the next day, so those
  numbers were every visitor new and every journey one day long. The sites
  list and share links now say whether a site is cookieless (`cookieless`)
- The chart's day tooltip shows that day's own numbers on a period with
  empty days (they are skipped in the report, and the tooltip counted by
  position, so it could show the wrong day's breakdown)
- A new install flow. A new site's dashboard is one calm card and nothing
  behind it: four tabs (script tag, Next.js, WordPress, npm/React, More… for
  every other way), the code with Copy, "Check my site" and "Copy a prompt for
  your AI editor". The add-site wizard (Your site → Install → Revenue,
  optional) adds numbered steps, a "Use cookieless tracking" switch that says
  what it costs before it saves the site's setting (the script tag stays the
  same: the server applies it) and "I've installed it". The check reads your
  homepage and says exactly what it found (this site's script, none, one
  without a site id, another site's, or a homepage that could not be read),
  looks again every 30 seconds, and turns live the moment the first visit
  lands. It loads only when needed, never with the first load
- Live mode: a Live | Data switch in the dashboard header (or L, or a click
  on Online now) shows the site right now on one screen: who is online,
  visitors in the last 30 minutes against the 30 before, pageviews minute by
  minute, the top sources and, with the revenue module on, today's revenue;
  beside it everyone on the site, new visits sliding in and anyone idle for
  five minutes leaving. The numbers come from a new read-only
  `GET /api/v1/sites/{site}/now` and the live stream; share links have no
  Live. Its code loads only when opened.
- Notes on the chart, redone: each day with notes gets a small flag on the
  x-axis (one flag with a count for several), never a label cut off at the
  edge. Pointing at it, focusing it from the keyboard or tapping it on a
  phone shows the words, the day and who wrote it. A Notes list, under the
  chart and in Settings → Notes, searches every note by words, author or
  day, edits and deletes them, and shows a note's day on the chart with one
  click. New: `PATCH /api/v1/sites/{site}/annotations/{id}`, and notes carry
  their author
- Share links show the chart's notes only when the owner turns on "Notes on
  the chart" (off by default, and off for every existing link), and never
  who wrote them. It can be flipped on an existing link from its ⋯ menu
  (`PATCH /api/v1/sites/{site}/shares/{id}`)
- Notes look like notes: the flags on the chart are round marks on the axis (a count when a day has several) that draw their day up the chart when pointed at; their tooltip names the day once above the notes; Add note and Notes are small chips under the chart with the count as a badge; the Notes list groups notes under a heading per day, with quiet edit and delete buttons until you point at a row
- The site switcher can be arranged: drag a site, or Alt + ↑/↓, or its ⋯
  menu, to reorder it, pin it to the top or move it into a named group
  ("Clients", "Shops") with a heading that folds. The layout is saved for the
  whole account (`GET`/`PUT /api/v1/site-layout`; viewers read it) and All
  sites lists the sites in the same order. Search appears past six sites,
  and the dot beside each site pulses when a visit came in the last five
  minutes. The list loads only when opened

### Fixed

- The date range picker is calm and even: every period in one two-column grid of equal rows, keys and the tick in one right-aligned column, Now's live dot beside its name, and the comparison, detail and footer on the same edges.
- At tablet width (about 768 px) the header no longer runs past the right edge: Ask shows its icon alone and the ghost drops its name until there is room.
- The header's menus (⋯ and the avatar) open above the date row and the
  cards, never under them
- Deleting a site, pruning or erasing a visitor on a quiet server could wait
  up to a minute instead of running at once, when the request arrived just
  as the writer went idle.
- Embedded widgets no longer show a scrollbar beside the card
- The note dialog shrinks back after the calendar closes, instead of keeping
  an empty space under its buttons
- The note dialog's calendar stays open after you pick a day, and the dialog
  shrinks back when you close it instead of keeping an empty space
- The site switcher opens scrolled to the site you are on
- The picture cropper for a site's icon and your own picture: the picture can be dragged with a mouse or a finger, moved with the arrow keys and zoomed out until all of it fits, so a wide logo shows whole; double-click or Center puts it back in the middle, and what is saved is exactly what the frame shows.
- Replay sits under the chart as its own footer, with room above the dates
- Every install snippet now works as given, and a browser test proves it:
  each method in Settings → Install runs in Chromium, Firefox and WebKit and
  its pageview has to arrive. Fixed on the way: the landing-page tag had no
  site id; Nuxt, Docusaurus and Gatsby had no data-domain; the Hono/Express
  route passed the proxy key under a name the package ignores (now proxyKey,
  as a Request handler, with the tag sending to it); the Nginx recipe did not
  say which tag to put on the page; the server-side curl was dropped as a bot
  and had the wrong fields; the AI crawlers and Electron/Tauri notes promised
  what the server does not do. `npx trckable init` and the READMEs write the
  same tag as the dashboard (`--domain` adds data-domain)
- Full mode's weekly rhythm put every weekday one row off (the row named
  Monday showed Tuesday's visits). The Weekday × hour card reads the days as
  the server sends them, Monday first
- Full mode no longer goes blank on a period with no visits while the
  retention module is on: the retention report answers an empty grid instead
  of null
- A ⋯ menu opened just as its list scrolled no longer closes at once
- The chart's last date on the axis no longer runs off its right edge

## 0.3.0 (27 Sep 2026)

### New
- Install → "Landing page and app": the script tag for a landing page on
  example.com and trckable/next for an app on a subdomain, prefilled, counted
  as one visitor with one journey; a browser test proves it, sale included
- Problems Health shows are now also sent: a failed backup, a failed
  off-site copy, the write-ahead log refusing events, and an instance key that
  does not match. Each goes to the alert destinations set up on the
  instance's sites once when it starts and once when it clears, never on every check,
  and nothing is sent when no alert is set up
- Upgrades keep a way back: before a new version changes the database, it
  writes an encrypted backup of everything, named for the version it upgrades
  from, into `backups/before-upgrade` (kept until the next upgrade replaces
  it). If that copy cannot be made (no disk space, the backups folder cannot
  be written), nothing is changed and trckable does not start until it can.
  Starts with nothing to upgrade are as fast as before

### Better
- The date picker's periods are tighter: Now, Today and Yesterday share one
  row, every group lines up on the same columns, and Now's live dot no
  longer pushes its label out of line.
- The default script is under 2 KB gzipped again, and the size check now holds it there.

### Fixed
- An address that names none of your sites (a typo, a removed site) opens your
  main dashboard with the address corrected, never the full-page Settings;
  site addresses match whatever the case or IDN spelling
- A site's own script (`/js/<site id>.js`, the snippet the dashboard gives) counts
  visits without `data-site` on the tag: before, it quietly sent nothing
- A site that never had a visit shows its install card from the first frame: a
  refresh no longer flashes an empty dashboard first
- The dashboard keeps today up to date on its own: a visit shows in Online
  now, the numbers and the chart within about two seconds, with no refresh.
  A report for today is no longer served from its 10 s cache once a newer
  visit or sale is in, and Online now is counted again right after a visit.
  When the live stream is blocked or held back by a proxy, the dashboard
  notices within 25 s and reads the numbers every 15 s until it is back
- Every install snippet names its site: the script tag is one attribute a line
  with `data-site` and `data-domain`, and so are the WordPress, framework and
  `npx trckable init` snippets
- Wizard steps (add a site, two-step, share links, keys, webhooks) run to the
  dialog's edge instead of stopping short after the last step
- The "Someone paid" alert counted every payment ever made, not only the new
  ones, and payment dates in a person's data export were far in the future
- A database read that fails part-way now says so, instead of showing fewer
  events, zero counts before deleting a site or account, or lower usage
- Payments in Icelandic króna or Ugandan shilling through Stripe counted a
  hundred times their value (Stripe writes both with two extra zero digits);
  they now count what was paid, in reports, live sales and data exports
- A partial refund of a payment with tax takes back its share of tax rounded
  to the nearest cent, where before the share was cut down. Refunds and
  revenue in reports from before may move by one cent: a $29.15 refund of
  $58.31 with $9.31 tax now counts $24.50, not $24.49
- A Stripe refund that failed after it was counted no longer stays subtracted
  from revenue, and Stripe refunds and disputes that name only the charge now
  reach their payment
- Erasing a payer by visitor now also removes the raw Lemon Squeezy notices
  about them and their renewals, erasing by email matches the whole address
  (never another payer's that contains it), and a payer's data export shows
  the real payment date
- A webhook that arrives before its connection has a signing secret (a manual
  setup half done, or after Start over) is now answered so the provider tries
  again later, instead of being refused for good
- Connecting a provider again no longer leaves old webhooks behind at the
  provider, a setup that failed halfway is undone, and the API key decides
  whether a connection is live or test
- Reconciliation now rides out rate limits and provider outages, fills gaps
  longer than a week after the server or provider was down, finds missed Polar
  refunds of older orders, and keeps what it fetched when it runs out of time
- A revoked or under-permissioned API key now says so in Settings → Payments,
  in words that say what to do
- Paddle can now be connected by hand in sandbox mode, so sandbox payments
  stay out of real revenue
- Payments in a currency the European Central Bank publishes no rate for are
  named on the dashboard, instead of "waiting for today's rate" forever
- Refunds take back their exact share of tax: no rounding error on large
  amounts
- The "you got paid" alert only reports payments since it last fired, with the
  amount in the site's currency, and the 30-day sales count in usage counts
  the last 30 days (both compared payment times in the wrong unit)
- Deleting a site now removes all of its analytics for good. Events still
  waiting in the write-ahead log when the site was deleted (or sent a moment
  before) used to be written back after the delete, and after a restart; now
  they are dropped, the site's open visits are forgotten, and other sites keep
  every event
- Settings → Health remembers the last off-site copy across a restart, instead
  of saying there was none since the server started
- Security: starting a new two-step setup no longer turns two-step off. The
  new phone's secret waits until a code from it is proven, so a setup given
  up half-way leaves the old phone working. While two-step is on, turning it
  off or setting up a new phone asks for a current code (or a recovery code)
  as well as the password. Turning it on asks for the password too, a new
  phone's setup expires after 10 minutes, codes are limited per person as
  well as per address, a recovery code is spent once even when sent twice at
  once, and an owner with two-step on needs their own code to reset someone
  else's password or two-step
- Security: a two-step code signs in once. The same code, or an older one
  still inside its 90-second window, is refused, so a code seen over a
  shoulder or replayed cannot be used again. The code that turns two-step on
  does not sign in either
- Security: resetting a person's password goes by their id within the
  account, never by their email address
- Security: the daily install check reads at most
  50 of one account's sites a day (the ones waiting longest first, so they
  take turns) and at most 4 at once, so one account cannot make the server
  fetch thousands of pages or hold up everyone else's checks
- Security: the widget numbers cache no longer empties itself when it holds
  10,000 entries, which made every widget read its numbers again at once. It
  drops the expired ones instead and, if all are still fresh, the oldest
- Security: viewers and API keys can no longer make the server ask Google
  for a site's Search Console properties with the stored key (owners only),
  and reading a payment connection's signing secret says "owners only"
  before it says whether the connection exists
- Viewers can keep their own keyboard shortcuts again (the server refused
  the change as if it were a setting of the instance)
- Security: a CSV export no longer carries a formula a visitor typed. A
  campaign, referrer or goal name that starts with =, +, -, @ (the way a
  spreadsheet starts a formula) is written with a leading apostrophe, so
  Excel, Numbers and Sheets show it as text instead of running it
- Security: the databases in the data directory (password hashes, sessions,
  two-step secrets, sealed provider keys) are readable by trckable's own
  user only. They used to be created readable by every user on the machine
  when the data directory was made by hand or by a volume mount; existing
  ones are made private at the next start, and everything trckable writes
  from now on is private from the start. A backup agent on the host that runs as
  another user can no longer read them: run it as trckable's user, or use
  trckable's own backups
- Security: two-step secrets are stored encrypted with the instance key
  (TRCKABLE_SECRET, or secret.key), and new recovery codes as keyed hashes,
  so a copy of the database alone cannot make codes or test guesses. Two-step
  set up before this keeps working and is encrypted at its next sign-in. If
  the instance key is ever changed or lost, authenticator codes stop working
  (the server says so at start): people sign in with a recovery code made
  before this release, or `trckabled admin disable-2fa <email>` lets them in
  to set two-step up again
- Security: sign-ins arriving together can no longer run the server out of
  memory. Each password check takes 19 MB while it runs, and ten at once (all
  within one address's limit) took a server from 23 MB to 229 MB; now two run
  at a time and the rest wait their turn, at most five seconds: after that a sign-in
  hears "busy, try again" (503) instead of hanging. Limits per address count
  an IPv6 /64 as one address
- Security: a share link's password can no longer be guessed from many
  addresses at once: after 20 wrong passwords in ten minutes, from wherever,
  the link waits before it takes another (other links, and people already
  reading this one, are not affected)
- Security: a webhook alert that could not be delivered no longer writes its
  whole URL (for Slack and Discord, the part that works as a password) into
  the server log; the log names the host it tried
- Security: webhooks, the install check and favicon fetches also refuse
  internal addresses written the IPv6 way (::10.0.0.1, the local NAT64
  prefix, the old site-local block, Teredo and IPv4-translated tunnels, and
  the discard, documentation and ORCHIDv2 blocks)
- Security: a password `trckabled admin add-user` or `admin reset-password`
  makes up now has to be replaced at the next sign-in, as the command already
  said and as one made in the dashboard does (a password piped in is the
  person's own and stays)

## 0.2.0 (25 Sep 2026)

### New
- Share what the dashboard shows as a card for a post: pick the big number and
  up to three more (pageviews, revenue, bounce rate, visit time, top source,
  top country), a look, and a size (post, square, story); download, copy or
  share it, or make it a looping GIF. It is drawn in your browser and follows
  the dashboard's period and comparison. Revenue is only in it if you add it
- Milestones worth a post (visitor counts, best day, first sale, first visit
  from an AI assistant), found in your own data and shared the same way
- Public widgets: a live visitor badge, counter, revenue card or privacy seal
  for your site, designed in Settings → Sharing and embedded with one line.
  The page runs no script and always says "Counted by trckable"
- Verify: the install check fetches your homepage and up to 20 of its scripts
  and says what it found. It runs daily too, and the dashboard says when a site
  that was working stops sending visits. Nothing recorded is deleted
- Health explains itself: disk, memory, backups, the instance key and refused
  visits, with a forecast from the last 7 days
- Branding per site: an icon and a colour, used across the dashboard
- A Refresh button next to Ask fetches every number again, in place
- The CSV export carries the compared period's totals when a comparison is on

### Better
- Redesigned: Account, People, API keys, Sites, General, Payments, Data &
  privacy, Search Console (as steps), Alerts (each as a sentence, with a test
  you can watch), the date picker and its calendar
- One inline editor for every name; wizards and dialogs keep their size;
  dropdowns stay open while their list scrolls; branded scrollbars
- Deleting a site is a serious dialog in two steps, with what will be removed
- Every comparison uses the date picker's words ("vs last year") on the tiles,
  the chart and shared cards. Calendar periods compare with the same stretch
  before, and the period button says what it is compared with
- Week starts on Sunday or Monday, and reports, weekly buckets and the weekly
  report follow it
- On phones: KPI numbers fit their tiles and the chart stays on screen
- An update notice in the dashboard when a new version is out
- The dashboard's first load stays under 130 KB gzip

### Fixed
- Reports no longer stop loading after the first large backup: in 0.1.x
  every database connection opened after it failed until a restart
- Backups work on a busy site, and say so when they do not; a failed off-site
  copy keeps local copies
- A full disk no longer turns visits away until a restart
- Importing the same file twice stores it once
- Erasing a person also removes their provider notices and customer links
- A lost instance key has a way out (reconnect payments), and Health says where
  the key lives; a new key is never made silently over existing data
- Upgrade steps that upgrade: `docker compose pull && docker compose up -d`
- Security, from a full audit: a one-time password can only choose a new
  password; owners cannot reset other owners; sign-in and setup accept JSON
  only; rate limits on password, two-step and favicon changes; more private
  address ranges blocked for outgoing webhooks; widget colours are checked;
  API keys and viewers no longer read alert destinations or the key list
- One writer per write-ahead log: an import no longer runs beside the server
- Proxy recipes forward the visitor's IP the way the server reads it

## 0.1.2 (24 Sep 2026)

- A visitor who declines is not counted at all, with or without a cookie:
  from the moment they say no (trckable's bar, the site's consent manager,
  `trckable('consent', false)`, Do Not Track or Global Privacy Control),
  nothing more is sent. A banner's default is not an answer
- With a banner, the first page waits for the visitor's answer: sent with the
  cookie after an accept, dropped after a decline, sent without a cookie if
  they leave without answering
- `trckable('consent', false)` now deletes the cookie, as a withdrawal should
- Consent-free mode is now called cookieless mode, and says what it does
  rather than what the law allows; the privacy-policy text the dashboard
  writes for you says the same, and names where a banner is still needed
- The script's budget is 2,060 bytes (was 2,048); the default script is
  2,051 bytes

## 0.1.1 (24 Sep 2026)

- The server's own error log no longer contains visitors' addresses: its
  lines pass through a filter first, so no IP address is stored anywhere
- The dashboard's logo is the one trckable uses everywhere, with its own
  small font (2.5 KB), and a hover animation; the name is set the same way
  in headings
- The dashboard is built with Vite 8: first load 125.8 KB instead of 127.0
- npm package: the README says what works without a key and what
  needs one; the `trckable` command is declared the way npm expects
- Contributing: pull requests, a contributor licence agreement (CLA.md),
  and `pnpm release` for maintainers

## 0.1.0 (24 Sep 2026)

The first public version. It includes:

- Cookie-free or cookie-based tracking with a 2 KB script, or the `trckable`
  npm package for React and Next.js through your own domain
- The dashboard in Core and Full views, filters, funnels, people and journeys
- Revenue attribution for Stripe, Lemon Squeezy, Polar, Paddle and Dodo
- An MCP server with read-only tools for AI assistants
- Encrypted backups, alerts, imports, 2FA, share links and WCAG 2.1 AA
