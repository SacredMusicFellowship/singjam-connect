# SingJam plugin for ChatGPT

The package uploaded to OpenAI's plugin dashboard (platform.openai.com/plugins, Sacred Music Fellowship organization). It points ChatGPT at the connector at `https://singjam.org/mcp`; the tools themselves come from `apps/web/lib/mcp/` and OpenAI reads them from the live server.

- `plugin.json` holds the listing (name, descriptions, category, links), the review test cases and the release notes.
- `mcp.json` holds the server URL and its OAuth endpoints (Supabase, with dynamic client registration).
- `assets/logo.png` is the app icon, the same as `apps/native/assets/icon.png`.

## Uploading a new version

1. Bump `version` in `plugin.json` and rewrite `publication.release_notes`.
2. Zip the three items from this folder, with no folder around them:
   `cd integrations/chatgpt-plugin && zip -qr -X ~/Desktop/singjam-chatgpt-plugin.zip plugin.json mcp.json assets`
3. In the dashboard choose **Upload new version**, then **Rescan** on the MCPs tab if the tools changed.

Rules learned the hard way:
- `review.test_cases[].tools_triggered` is a string, not an array.
- `interface.category` must be one of OpenAI's list (Productivity, Creativity, Developer Tools, Business & Operations, Data & Analytics, Communication, Education & Research, Security, Finance, Healthcare, Travel, Entertainment, Other).
- Reviewer credentials and the demo video link are entered in the dashboard (Review information), never in this package.
