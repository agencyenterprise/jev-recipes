# Support conversation web app

Copy the entire `support-routing/` folder if you move this app. The parent contains the manifest, configuration, workflow and tests. Run the following from that folder, skipping installation if you already ran `make setup` at the repository root.

```sh
npm ci --ignore-scripts
npm run dev
```

Open `http://localhost:3000`. Choose **Ask and continue**, run the request, then use its saved answer to resume. Choose **Still unclear** to see an unresolved conversation move to human review. Fixture responses demonstrate behavior only.

To [enable live calls](../README.md#connect-live-calls), configure `web/.env.local` and restart the server. Credentials stay on the server.

Edit [config.mjs](../config.mjs) in the starter root to define queues, required information, predefined questions, confidence threshold and question limit. The browser keeps the conversation in memory until reload. The endpoint accepts the original request and prior `{ requirementId, text }` answers, and returns `propose_question`, `propose_route` or `review`. Fixture mode only accepts the saved scenario's answer.

The handler passes cancellation to providers and hides their raw responses and errors. Invalid conversations fail before provider access. See [Verify changes](../README.md#verify-changes) for offline tests, type checking and production commands.

See the [starter guide](../README.md) for contracts, call counts, integration code, and application responsibilities. The starter has no authentication, persistent review queue, or ticket integration; those belong to the host application.
