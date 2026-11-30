# Product requirements: Glow Snake Arcade

Revision 2, approved by the owner on 30 November 2026. Derived from the owner's original request and the answers recorded during scoping.

## Overview

A colorful, polished single-player browser snake game for kids, with smooth steering, three computer opponents, food-based growth, lives, and safe respawning. Original science-fiction visuals, ready-to-play child-suitable background music available at no cost and licensed for reuse in the distributed game, browser-local preferences, and automated tests are included in V0 without accounts or online services.

## Users

- Kids playing a single-player arcade game in a browser using a mouse or keyboard.

## V0 goal

Deliver a small, responsive, fully playable browser arcade game with all requested gameplay, original science-fiction graphics, reusable child-suitable background music available at no cost, audio controls, local saving, and automated tests. Apply the recorded steering, collision, respawn, and storage decisions, as revised by the current music direction, and use Monel's Fast mode to construct, test, repair, and complete the game autonomously after requirements approval.

## V0 capabilities

### REQ-001 · Play a smooth snake game

Steer a smoothly moving snake by mouse or screen-direction keyboard input, collect glowing food to grow and earn points, and play alongside three computer snakes that respawn after collisions. _(intent U001, U002)_

Acceptance:

- AC-001-1: Mouse input steers the player's snake with smooth movement rather than grid-based steps.
- AC-001-2: Arrow keys and WASD request screen-relative directions, and the snake curves smoothly toward the requested heading; Up requests the top of the screen.
- AC-001-3: Each collected food pellet increases the snake's length and adds 10 points.
- AC-001-4: Three computer-controlled snakes share the arena; a computer snake that hits another snake or a boundary is replaced at a clear location rather than disappearing permanently.
- AC-001-5: The player's head can cross its own body without losing a life.

### REQ-002 · Lose lives, respawn, and restart

Start with three lives, earn one at each new 30-point milestone, retain score after collisions, respawn at starting length with two seconds of visible protection, and restart after Game Over. _(intent U003, U004, U005)_

Acceptance:

- AC-002-1: A new game starts with three lives and awards one additional life at each successive 30 cumulative points; previously awarded milestones do not award another life after a respawn.
- AC-002-2: Outside respawn protection, a collision with another snake or an arena boundary costs exactly one life and leaves the game's earned score unchanged.
- AC-002-3: When a collision leaves lives remaining, the player respawns in clear space at starting length, losing collected growth but not score.
- AC-002-4: For two seconds after respawning, the snake has a visibly protected appearance and cannot lose a life; normal collision penalties resume after that period.
- AC-002-5: Losing the last life shows Game Over, the final score, the best score, and Restart; choosing Restart begins a new game with zero points and three lives.

### REQ-003 · Enjoy a polished arcade presentation

Provide colorful player and computer snakes and a strong science-fiction style across the arena, backgrounds, and interface, retaining original graphics, expressive eyes, glowing food, particles, and smooth animations. _(intent U001, U006, U008, U012)_

Acceptance:

- AC-003-4: The player snake and all three computer snakes are colorful, with original graphics and expressive eyes; food glows.
- AC-003-5: The arena, animated backgrounds, and interface consistently present a strong science-fiction visual style.
- AC-003-2: Background animation and particle effects are visible during gameplay.
- AC-003-3: Snake movement and visual animations are smooth rather than presented as discrete grid-based steps.

### REQ-004 · Choose music and control sound

Offer ready-to-play, child-suitable video-game background music in energetic arcade, relaxing ambient, and retro 8-bit styles, available at no cost and licensed for reuse in the distributed game, with volume controls and gameplay sound effects instead of local-file playback. _(intent U006, U007, U012)_

Acceptance:

- AC-004-6: The player can select and hear supplied child-suitable video-game background music in each requested style: energetic arcade, relaxing ambient, and retro 8-bit, without selecting a local file.
- AC-004-7: Every supplied music track is available at no cost and has a license permitting reuse in the distributed game; the distribution includes any attribution or license notices required by that license.
- AC-004-4: Volume controls change audio volume, and gameplay includes audible sound effects.
- AC-004-8: The game has no local music-file selection, retention, or reselection flow.

### REQ-005 · Keep best score and music preferences locally

Save the best score, selected supplied-music mode, and volume in the browser; continue with session-only values and a notice when saving is unavailable. _(intent U005, U009, U011)_

Acceptance:

- AC-005-1: With browser storage available, a new best score is saved locally and is shown as the best score after reopening the game.
- AC-005-6: With browser storage available, the selected supplied-music mode and volume are restored after reopening.
- AC-005-4: When browser saving fails or is unavailable, a notice explains that scores and preferences could not be saved and may be lost on reload or closing.
- AC-005-5: When saving is unavailable, best score and preferences remain available for the open page, and play and Restart remain usable.

### REQ-006 · Receive a lightweight, tested browser game

Deliver a small, responsive working browser game with automated tests, constructed and repaired autonomously in Monel's Fast mode after requirements approval, without multiplayer, accounts, backend, external APIs, or paid services. _(intent U010, U011, U013, U014)_

Acceptance:

- AC-006-1: The delivered game is playable in a browser, with its arena and controls adapting to browser-window size.
- AC-006-2: The delivered implementation contains automated tests exercising steering and scoring, lives and respawning, Game Over and Restart, and local saving including its failure path.
- AC-006-3: The game requires no multiplayer connection, account, backend, external API, or paid service.
- AC-006-6: The implementation uses compact original science-fiction drawings and compact, ready-to-play music assets available at no cost and licensed for reuse in the distributed game to keep code and assets small.
- AC-006-5: After requirements approval, construction, testing, repair, and completion use Monel's Fast-mode autonomous workflow.

## Simplifications and effort saved

- Keep play, score saving, and preferences entirely in the browser, as requested. **Effort:** Avoids server hosting, account screens, online synchronization, and multiplayer testing. _(intent U009, U010, U011)_
- Use the requested three computer snakes rather than adding opponent-count settings or online opponents. **Effort:** Keeps opponent behavior and collision testing focused on one arena population. _(intent U001, U011)_
- Use compact original science-fiction drawings and compact ready-to-play, child-suitable music assets available at no cost and licensed for reuse in the distributed game, retaining the requested musical styles. **Effort:** Reduces drawing and music-production work and download size without requiring newly composed music or local-file handling. _(intent U006, U008, U010, U012, U014)_

## Removed (not planned in any release)

- Remove local music-file selection, retention, and reselection requirements. **Why:** FB-1cd1c679-c1 replaces local-file playback with supplied ready-to-play background music. _(intent U006)_
- Remove the requirement that supplied background music be original compositions. **Why:** FB-1cd1c679-c1 requests ready-to-play music available at no cost and licensed for reuse in the distributed game while retaining original graphics. _(intent U012)_

## Assumptions

- Treat responsive as adapting the game and controls to browser-window size; touch controls are not part of the proposed V0. (The intent explicitly requests mouse and keyboard input, not a separate touch-control scheme.) _(intent U002, U010)_
- Graphics remain original; supplied background music is ready-to-play, suitable for children, available at no cost, and licensed to permit reuse in the distributed game rather than required to be newly composed. No particular existing game's soundtrack is required. (FB-1cd1c679-c1 explicitly replaces the original-only music and local-file approach while preserving original graphics.) _(intent U006, U012)_

## Decisions

- After losing a life, should the player keep the score earned during that game? **Answer:** Keep the score (recommended). **Applied:** Retain the game's score across respawns and award each 30-point life milestone only once per game.
- When the snake respawns, should it return at its starting length or keep its grown length? **Answer:** Return at starting length (recommended). **Applied:** Reset the player's snake to its starting length on each respawn, discarding collected growth.
- Should safe respawning include a short protection period, or only placement in a clear spot? **Answer:** Clear spot plus protection (recommended). **Applied:** Respawn in clear space with a visibly protected appearance and immunity from life loss for two seconds.
- Should touching the player's own snake cost a life? **Answer:** Allow crossing yourself (recommended). **Applied:** Allow the player's head to cross its own body without losing a life.
- Should keyboard directions steer toward a heading or turn the snake left and right? **Answer:** Steer toward a direction (recommended). **Applied:** Use arrow keys and WASD to request screen-relative headings that the snake turns toward smoothly.
- What should happen when a computer snake hits another snake or a boundary? **Answer:** Respawn the computer snake (recommended). **Applied:** Replace computer snakes at clear locations after collisions with other snakes or boundaries, preserving three opponents.
- Should a selected local music file be stored in the browser or selected again after reopening the game? **Answer:** Select the file again (recommended). **Applied:** FB-1cd1c679-c1 supersedes this answer's local-file selection and reselection behavior by removing local-file music entirely, while retaining local saving of supplied-music mode and volume.
- If the browser cannot save scores or preferences, should the game continue or require saving to work first? **Answer:** Continue with a notice (recommended). **Applied:** Continue play and Restart with page-session scores and preferences while showing a notice that saving failed and values may be lost on reload or closing.


## Customer journeys: Glow Snake Arcade V0

### 1. Collect food, recover, and play again

Actor: Player. Capabilities: REQ-001 · Play a smooth snake game, REQ-002 · Lose lives, respawn, and restart, REQ-003 · Enjoy a polished arcade presentation, REQ-005 · Keep best score and music preferences locally, REQ-006 · Receive a lightweight, tested browser game.

1. Steer with the mouse, then arrow keys or WASD, and resize the browser window. → **Expected:** Movement curves smoothly toward the requested direction, the arena and controls adapt, and three colorful computer snakes appear alongside the colorful player snake, expressive eyes, glowing food, animated backgrounds, and particles in an original science-fiction arena and interface.
2. Collect three food pellets. → **Expected:** The snake grows, the score reaches 30, and lives increase from three to four.
3. Collide with another snake. → **Expected:** Lives fall to three while score remains 30; the snake returns at starting length in clear space with visible protection.
4. Continue steering through the two-second protection period. → **Expected:** No life is lost during protection, and normal collision penalties resume when it ends.
5. Without collecting more food, incur three further unprotected collisions, continuing through intervening respawns. → **Expected:** The last life is lost; Game Over shows final score 30, best score, and Restart, with a new best saved locally when storage is available.
6. Choose Restart. → **Expected:** A new game starts at zero points and three lives without erasing the best score.

Path: New game ready → Steering among three opponents → Thirty points and extra life → Short snake visibly protected → Normal collision rules resumed → Game Over and scores → Fresh game started

### 2. Choose music and return later

Actor: Player. Capabilities: REQ-004 · Choose music and control sound, REQ-005 · Keep best score and music preferences locally.

1. With browser storage available, try energetic arcade, relaxing ambient, and retro 8-bit music, adjust volume, and play. → **Expected:** Each supplied child-suitable style plays without selecting a local file, volume changes are audible, and gameplay sound effects are heard.
2. Close and reopen the game. → **Expected:** The selected supplied-music mode and volume are restored, with no local-file selection or reselection needed.

Path: Audio choices available → Supplied music playing → Audio preferences restored

### 3. Keep playing when saving fails

Actor: Player. Capabilities: REQ-005 · Keep best score and music preferences locally, REQ-006 · Receive a lightweight, tested browser game, REQ-002 · Lose lives, respawn, and restart.

1. Open the game with browser saving unavailable, begin playing, and change music preferences. → **Expected:** Play remains available, preferences apply for the open page, and a notice explains that scores and preferences cannot be saved and may be lost on reload or closing.
2. Earn points and lose all lives. → **Expected:** Game Over shows final and session best scores without claiming they were saved.
3. Choose Restart without closing the page. → **Expected:** The game restarts while retaining the open page's best score and music preferences.

Path: Browser saving unavailable → Playing with saving notice → Unsaved session result → Restarted without storage
