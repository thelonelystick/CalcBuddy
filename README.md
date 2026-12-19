# CalcBuddy

## Run locally

Use Node.js 24 or newer. Open a terminal in this folder and run `npm start`. Open [CalcBuddy](http://127.0.0.1:4173/) in your browser. There are no third-party packages to install. Use `npm test` to rebuild the standalone file and run the calculator and sharing checks.

The server listens only on this computer by default. Separate browser profiles on the same server represent separate students. A second tab in the same profile shares the first student's identity. Try a second browser profile to check joining.

## Share a folder

1. Open Library and select New folder. Private folders are visible only to the owner. Invite only gives anyone with the folder ID permission to join. Public lists the folder under Community.
2. Copy a folder ID from the folder view. A student ID or @username finds only the owner's public folders.
3. On the same server, select Join by ID, find the folder and select Join. Open Add material for gallery images or PDFs. Use Refresh folder to see new uploads.
4. Use the three-dot menu to manage access or leave. Setting a folder to Private revokes memberships and replaces its sharing code. Changing between sharing modes replaces the code. Check the reset option to revoke existing memberships as well.
5. Members can remove their uploads. Owners can remove any upload in their folders. Leaving keeps prior uploads in the folder. Remove them first to withdraw them.

Use only material you can share. Photos may include location metadata and PDFs may include author names. Review files for personal details before sharing. Each upload is limited to 10 MB, with 100 MB per student and 1 GB across this prototype server.

## Storage and deployment

The server uses one SQLite database in `.library.sqlite` beside `server.cjs`. Keep it private and out of source control. It contains student sessions and uploaded files. Use `CALCBUDDY_DB` for a persistent database path. Never host the project directory as a static public folder.

The username and student ID identify a browser session. They cannot sign a student in on a new device. Clearing the session cookie loses access to that identity. No Google login, account recovery or Supabase integration is included. Notes, stars, calculator history and settings remain browser-local.

For a shared deployment, run a single Node instance with a persistent database behind an HTTPS reverse proxy. Set `CALCBUDDY_ORIGIN` to the exact HTTPS origin without a trailing slash, preserve the Host header, and proxy to the loopback port (default 4173). `PORT` and `CALCBUDDY_HOST` configure the listening socket. Before allowing untrusted users, add managed authentication, moderation, upload scanning, rate limits and backups. This build is intended for local testing or a trusted group.

## Vercel deployment

Vercel builds and publishes the standalone browser edition from `CalcBuddy.html`. Its library and study data are stored in each visitor's browser; shared folders, uploads and cross-device sync are not available in this static deployment. The `npm run build` command generates `public/index.html`, which Vercel serves as the site. Use the persistent Node server described above if you need the shared library.

## Standalone copy

Opening `CalcBuddy.html` directly runs a separate single-browser version. Its Library uses IndexedDB and includes the bundled study sheets. IDs from this file cannot connect to another device or the server edition. It does not sync changes with the server. The floating assistant uses local math rules and browser speech recognition where supported.
