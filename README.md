# Chillist

Chillist helps a household decide what to use first when groceries are easy to forget. Open **Use soon** to see items due today through three days from today. Expired items have their own filter so they stay separate from the planning list.

![Desktop inventory ordered by expiry date](docs/inventory.png)

[See the mobile view with Use soon selected](docs/mobile.png)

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

The [API tests](tests/api.test.js) use Node's test runner, Supertest and a temporary MongoDB process. They check date boundaries, leap years, CRUD, sorting, rejected updates, invalid IDs and malformed JSON. The [Playwright test](tests/browser.js) requires Google Chrome and starts a separate database and HTTP server on a free port. It checks the empty state, creation, edits, persistence across reload, search, cancellation and deletion.

The [persistence test](tests/persistence.test.js) saves a document, restarts MongoDB on the same temporary directory and reads the document back. All four test groups and the Chrome workflow passed on Windows with Node 24.12. The screenshots were captured against the seeded demo at desktop and mobile widths. To regenerate them, start the demo on port 3000 and run the browser test in a second terminal with `CAPTURE=1` set in its environment.

## Scope and limitations

This is a single local inventory without accounts or access controls. Keep it on a trusted machine. Filtering happens in memory and other tabs need a refresh to see changes. Dates are user-entered reminders. The app does not evaluate food safety or send background notifications.

## Code0 development log

[Code0 (CodeZero) for VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0), version 2.3.5, was installed and activated during development. The following checks were attempted while signed out. No AI suggestions or repository analysis were available from the extension. Codex assisted with implementation and testing.

| Development activity | Code0 experience | Independent check and outcome |
| --- | --- | --- |
| Review the initial API commit before committing the React client | Git Tree opened a blank panel. | Git status and history confirmed that the API and demo were in 2f17a6d. The client was committed separately in 11ef28f. |
| Trace the three-day cutoff while writing tests | Toggle Inline Blame was invoked on the shared date helper. No attribution appeared. | Git blame traced the rule to 2f17a6d. Tests confirmed that day three stays in Use soon and day four is Fresh. |
| Check repository coverage for shared validation | Files and Show Indexing Status identified the sign-in requirement for the team graph. | A Git search confirmed that the editor and API import the same category and unit lists. Manual comparison found a quantity minimum mismatch. The API now matches the form and rejects 0.0001 in a regression test. |
