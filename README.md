# Chillist

[Open the live demo](https://chillist.vercel.app) · [Implementation walkthrough](docs/walkthrough.md)

Chillist helps a household decide what to use first when groceries are easy to forget. Open **Use soon** to see items due today through three days from today. Expired items have their own filter so they stay separate from the planning list.

![Desktop inventory ordered by expiry date](docs/inventory.png)

[Live demo screenshot](docs/live.png) · [Mobile inventory](docs/mobile.png) · [Edit an item](docs/editor.png) · [Quantity validation](docs/validation.png) · [Recovery after deletion in another tab](docs/recovery.png)

## Live demo and local app

The [Vercel demo](https://chillist.vercel.app) starts with ten sample groceries. This deployment saves changes in the current browser using local storage. Clearing site data restores the samples. To evaluate the complete React, Express, Node.js and MongoDB workflow, use the local demo below.

For a MongoDB-backed Vercel deployment, set a server-side `MONGODB_URI` environment variable and redeploy. Never expose the URI through a Vite client variable. The [API handlers](api/items.js) use [a shared connection](server/hosted.js) to the `chillist_demo` database. A secure HTTP-only cookie separates visitors. Demo records have a seven-day expiry index. Without a URI, the Vercel build uses the browser demo and the database endpoints return 503.

## Run the demo

Use Node.js 24 and npm. From a terminal run

```sh
git clone https://github.com/bsahil979/chillist.git
cd chillist
npm ci
npm run build
npm run demo
```

Open [Chillist](http://127.0.0.1:3000). The first launch downloads a MongoDB server binary, about 882 MB on the Windows machine used for testing. Later launches reuse the cached binary. The demo starts a temporary database with ten groceries and resets on restart.

Try editing the milk expiry to a week from today. It moves from **Use soon** to **Fresh** and the counts update. Search for milk, change its quantity, refresh to verify the change, then use the trash icon to cancel or confirm removal. **Add item** supports separate batches with the same name and different dates.

## Persistent storage and development

Stop the demo with Ctrl+C. For a personal inventory, run `npm run local` after building. This starts MongoDB on loopback, opens an initially empty inventory, and saves data in `~/.chillist/data` outside the repository. Stop with Ctrl+C and use the same command to reopen the inventory. This mode uses the same binary cache as the demo. Run one local instance at a time.

To manage MongoDB separately, start a local MongoDB service and run `npm start` after building. The default database is `mongodb://127.0.0.1:27017/chillist`. To use another database, set `MONGODB_URI` in the server process environment. Keep connection credentials out of source control. The server binds to loopback and accepts a `PORT` override.

For live frontend development, keep the API on port 3000 and run `npm run dev` in another terminal. Open the URL Vite prints. Vite proxies `/api` to Express. Rebuild to see frontend changes when using Express alone.

## How it works

[Walk through an edit from React to MongoDB](docs/walkthrough.md) and try the failure cases.

- **React and Vite** render a responsive inventory, name search, status counts, sorting by date or name, and add, edit and confirmation dialogs. See [the inventory](src/main.jsx) and [the form](src/Editor.jsx).
- **Node.js and Express** serve the built client and [REST API](server/app.js). GET and POST use `/api/items`. PUT and DELETE use `/api/items/:id`. POST and PUT expect name, quantity, unit, category and expiry.
- **Zod and Mongoose** validate writes and persist them in MongoDB. Names are trimmed and limited to 60 characters. Quantities range from 0.001 to 99,999. Unknown fields, invalid dates and unsupported units or categories return HTTP 400. Missing items return 404.
- **Calendar logic** lives in [shared/inventory.js](shared/inventory.js) alongside the allowed categories and units. MongoDB stores fixed-width YYYY-MM-DD strings so date sorting works without a time zone conversion. The browser gets today's local date and compares the two calendar dates at UTC midnight to avoid daylight-saving rounding errors.

## Verification

```sh
npm test
npm run build
node tests/browser.js
```

The [API tests](tests/api.test.js) use Node's test runner, Supertest and a temporary MongoDB process. They check date boundaries, leap years, CRUD, sorting, rejected updates, invalid IDs and malformed JSON. The [Playwright test](tests/browser.js) requires Google Chrome and starts a separate database and HTTP server on a free port. It checks the empty state, creation, edits, persistence across reload, search, cancellation, deletion, validation, sorting, expiry filtering and recovery after deletion in another tab.

The [persistence test](tests/persistence.test.js) saves a document, restarts MongoDB on the same temporary directory and reads the document back. The [hosted API test](tests/hosted.test.js) uses an isolated MongoDB process and two cookie sessions to check visitor separation. All six test groups and the Chrome workflow passed on Windows with Node 24.12. The desktop and mobile overviews use the seeded demo. The editor, validation and recovery screenshots use isolated browser test records. To regenerate them, start the demo on port 3000 and run the browser test in a second terminal with `CAPTURE=1` set in its environment.

## Scope and limitations

The local server has a single inventory without accounts. Keep it on a trusted machine. The public demo is for sample groceries only. Filtering happens in memory and other tabs normally need a refresh to see changes. If a save or delete returns 404, the app refreshes the list automatically. Dates are user-entered reminders. The app does not evaluate food safety or send background notifications.

## Code0 development log

[Code0 for VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0) v2.3.5 was used during the second development pass. The Functions view used Codex to name features. The graph and Git views helped check dependencies and changes. The separate chat review failed to start in the Windows sandbox. No chat suggestions were used. Codex also assisted directly with implementation and testing.

| Activity | How Code0 helped | Independent verification and outcome |
| --- | --- | --- |
| Trace the API startup path | [Functions](docs/codezero-server.jpg) grouped the server files under Server Application and showed the demo and standard entry points converging on app.js. | Checked imports and the start function, including the newer local entry point absent from this snapshot. Kept validation in the common API and tested it with a real MongoDB process. |
| Consolidate validation | The [file graph](docs/codezero-dependencies.jpg) showed four consumers of inventory.js, including Editor.jsx and app.js. | Compared the HTML and Zod rules. Moved name length and quantity limits into the shared module. The API accepts both endpoints of the range. Chrome blocks zero and displays the allowed range. |
| Keep status badges and filters consistent | The graph linked main.jsx to inventory.js, which made it easy to trace where the same expiry decision was made twice. | Compared the badge condition with the shared status function. Both now use the same rule. Tested day three versus day four, then checked the filtered rows and badge colors in Chrome. |
| Check database persistence changes | [Git Tree](docs/codezero-history.jpg) showed that the local storage entry point and restart test were one commit ahead of the indexed revision. | Compared the six changed files against origin/main. A repeated test exposed an intermittent missing record on immediate restart. Enabled journal acknowledgement and verified six consecutive successful runs. |
| Review the release commit | Code0's [Write message](docs/codezero-message.jpg) used Codex to summarize the staged changes as “Improve inventory validation and recover from stale edits”. | Checked the staged diff, confirmed the two-tab workflow in Playwright and added details about persistence and tests in the [commit body](https://github.com/bsahil979/chillist/commit/ad9923d). |
