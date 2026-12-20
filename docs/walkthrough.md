# How Chillist works

## Follow one edit from the screen to MongoDB

Start the demo and change Whole milk from 1 L to 0.5 L.

1. In [main.jsx](../src/main.jsx), the pencil button passes the selected item into the modal state. React renders [Editor.jsx](../src/Editor.jsx) with the item's existing values.
2. The form prevents a page reload. FormData returns strings, so the editor converts quantity to a number. The item's MongoDB identifier stays outside the editable fields.
3. The save function sees the identifier and sends a PUT request to `/api/items/<id>`. PUT carries the entire editable record. Changing just the quantity in the UI still sends every required field.
4. In [app.js](../server/app.js), Express parses JSON and checks the identifier. Zod trims the name, checks the quantity and date, and rejects unknown fields. Server validation matters because scripts can call the API without using the form.
5. Mongoose updates the document by ID, waits for journal acknowledgement and returns the saved version. Two cartons with identical names can have different dates and IDs. Only the selected one changes.
6. React replaces the matching item with the returned document. It recalculates the displayed rows and filter counts. Refreshing the page reloads the records from MongoDB.

## Explain the expiry rule

The database holds the printed date as a calendar string. A date has no time of day. [inventory.js](../shared/inventory.js) uses the browser's local calendar to determine today and compares the two date strings at UTC midnight. That keeps a daylight-saving transition from changing the number of calendar days.

For example, on 28 February 2028 an item dated 2 March is three days away because that year has a leap day. It belongs in **Use soon**. An item dated 3 March is four days away and belongs in **Fresh**. The UI checks the current date every 30 seconds. The labels are reminders based on the entered dates.

## Try the failure paths

| Experiment | Expected result | Reason |
| --- | --- | --- |
| Enter zero quantity | The form blocks submission. A direct API request receives 400. | Both layers validate quantity. |
| Submit an impossible date such as 2027-02-29 through the API | 400 and no write | The server validates calendar dates. |
| Open the same record in two tabs, delete it in one and edit it in the other | 404 on save, the editor closes and the list refreshes | The identifier is valid but the document is gone. The notice explains why the edit could not be saved. |
| Cancel a removal | The item stays in the list | Only confirming removal sends DELETE. A successful DELETE returns 204 with an empty body. |

## Choose a storage mode

- The demo uses a real temporary MongoDB process. It starts with sample groceries so reviewers can explore immediately.
- Local mode uses a disk directory in the user's home folder. Restarting the process reopens that directory. The database stays outside Git.
- The regular server connects to a separately managed MongoDB instance through Mongoose. Set the connection URI through the environment when using a managed service.

## Design trade-offs to discuss

**Why filter in React?** A household list is small. Loading it once lets search and sorting respond immediately. For a larger inventory, move filtering, sorting and pagination into MongoDB and measure query performance.

**What happens if two people edit the same item?** The last successful write wins. An improvement would be to include a version in the update condition and report a conflict when the version has changed.

**What would a public deployment need?** Authentication, per-household access checks on every operation, and a managed database with credentials stored outside the repository. The current server listens only on the local machine.

## Rehearse the demo

Add two batches of the same product with different dates. Show how the filters separate them. Edit one batch, refresh, then cancel a removal before confirming it. Explain the difference between a browser refresh and a database restart. Run `npm test` and point to [the restart test](../tests/persistence.test.js) to demonstrate the difference.
