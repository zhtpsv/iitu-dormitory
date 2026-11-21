# UI update

- `/apply` now renders inside the authenticated shared Layout (sidebar and topbar).
- Sidebar icons show a name tooltip on hover or keyboard focus.
- Bell opens a dropdown showing locally stored dormitory applications (no fake notifications). Data refreshes when an application is submitted.
- Profile opens a menu to edit display name, email, demo role, or log out. Changes persist in browser localStorage under `iitu_user_profile`.
- Profile role is **UI-only**, not an authorization mechanism. A real role system requires server-side auth.
- Gemini and Stripe page logic was not modified.

## Run
Copy your existing `.env` to the project root, then run `npm install` and `npm run dev`.

## Note
Build could not be run in the authoring environment because npm dependencies were not available offline. Please test after installation.
