# VanMitra: how we split the rest of the work (plain English)

Goal: submit VanMitra to "Tech for Tomorrow" as ONE final app of its own: the new look, the shop, orders, selling, delivery partners, messages, barter and the livelihood report, with REAL data from our servers. No "Sample" or "Demo" words anywhere.

The split is simple:
- **Antigravity (Gemini) does the SCREENS**: how things look and how screens behave.
- **Claude does the BACKEND and the DATA**: the servers, the database logic, and the code that fetches real data into the screens.
- At the end Claude joins the two halves and tests them.

The two never edit the same files. Each gets its own folder.

---

## 1. The folders

| Folder | Whose | What it is |
|---|---|---|
| `C:\Soham\college work\VanRojgar_ag1` | Antigravity | Its own copy of the project. Contains `UI_ROUND1_PROMPT.md`. No remote, nothing can be pushed. |
| `C:\Soham\college work\VanRojgar_redesign` | Claude | The main project. All backend and data work, and the final joining happen here. |
| `C:\Soham\college work\VanRojgar_final_module` | Claude | The main repository that holds the servers (`server/`, `livelihood_server/`). |

Antigravity must never open the other two folders.

## 2. What goes in which half

**Antigravity: screens only**
- Round 1 (starts now): remove every "Sample" and "Demo" word from the screens; the landing slides (words running over the pictures); the Top Deals tab strip (the dark-mode problem and the rounded tab shape); better sign-in and create-account pages.
- Round 2 (starts when Claude has finished the backend contract, see section 4): the full screens for Delivery partner (apply, hub, jobs), Messages, Barter, and the Livelihood report (all 8 screens), plus the Profile entries that open them. This replaces the "Opens in the full app" pages.

**Claude: backend and data**
1. Check every server route the app needs and write one contract file (`docs/API_CONTRACT_UI.md`) that says exactly which address returns what. This is what lets Antigravity build Round 2 screens without waiting.
2. Stock goes down when an order is placed (for example 95 kg available, an order of 10 kg leaves 85 kg), on the server, with tests.
3. A seller's listings (add, edit, pause, remove) go through the server, so they show in the buyer shop.
4. Delivery partner, messages and barter: check the existing server code, fix gaps, add tests.
5. Google sign-in on the server (needs one thing from you, see section 5).
6. Livelihood server: check it, prepare it for deployment, connect it to the app.
7. The data layer inside the app: replace the made-up in-memory data with real server data (shop, sign-in, listings, requests, orders, delivery, messages, barter, livelihood), including loading and "no data yet" states.
8. Remove all the made-up seed data from the app code.
9. Make the clean standalone project (only the new UI), the app id, the launcher icon, the release APK.

## 3. The honest point about "no Sample word"

Removing the word "Sample" from the screens is done in Round 1. But the products, prices and seller names the app shows today are made up. If we only hide the word, we would be showing invented data as if it were real, and that is not something I will do silently.
So the plan is: the screens lose the label (Round 1), and Claude replaces the made-up data with real data from the server (backend step 7 and 8). Before you submit, the products and sellers on the server must be real listings entered by real Gram Sabhas / CFR holders (or data you are sure is true). I will give you the exact commands to remove the old sample rows from the database; you run them.

## 4. The order of work (so nobody waits)

| Step | Antigravity | Claude |
|---|---|---|
| Now | Round 1 (no backend needed) | Backend steps 1 to 4 (contract first, it is quick) |
| When the contract file exists | Round 2 prompt (I write it then, you paste it) | Backend steps 5 to 7 |
| When both are finished | stop | Join the two halves, test, fix, build, install, standalone project (steps 8, 9) |

I will tell you the moment the contract is ready, and give you the Round 2 prompt in one copy-paste box.

## 5. What YOU have to do

1. **Now:** open the folder `C:\Soham\college work\VanRojgar_ag1` in Antigravity and paste the starter message below. Let it run until it says it is finished. It writes `UI_ROUND1_REPORT.md`.
2. When it is finished, tell me (you do not need to copy anything).
3. Later, I will ask you for these. Nothing is needed yet:
   - The web addresses of the two live servers (shop server and livelihood server), if they exist. I will never guess them.
   - A Google sign-in "client ID" for the app (a public ID, not a secret), if you want the Google button to work. If not, the button stays "coming soon" and I will say so on the screen honestly.
   - Running the database commands I give you (I am not allowed to change the database myself, I only write the commands).
4. Before submission: confirm the real products and sellers (section 3).

### The starter message for Antigravity (paste this, nothing else)

```text
Open and read UI_ROUND1_PROMPT.md in this folder completely, then follow it step by step. Work only inside this folder. Do not push anything. Do the tasks in the order written. When finished, write UI_ROUND1_REPORT.md as the prompt says.
```

## 6. What I (Claude) do while Antigravity works

I start on backend steps 1 to 4 in the main folders. I do not touch the screen files, so there is nothing to clash.
