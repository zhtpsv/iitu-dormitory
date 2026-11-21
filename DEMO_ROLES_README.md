# Demo: Student and Administrator workspaces

1. Run `npm install`, then `npm run dev`. Copy your own `.env` to the project root (not included).
2. On `/login`, select **Student**, enter any 12 digits for IIN and a non-empty password. This is a prototype demo, not production authentication.
3. Student workspace: Dashboard -> Apply for Dormitory -> AI Agent -> Payments. Applications are stored in browser localStorage.
4. Log out from the profile menu, select **Administrator** at login, and sign in with the same demo form.
5. Admin workspace: Dashboard -> Applications. Change an application's status to Under review, Approved, or Rejected.
6. Log out and sign back in as Student to see updated application status in the student dashboard.

**Limitations:** Authentication, roles, and application data are local browser demonstrations. They are NOT secure authorization or shared multi-user storage. Use the same browser/profile for both demo roles. Payment links and Gemini require their existing external configurations. Admin data in the original dashboard may still be sample data.
