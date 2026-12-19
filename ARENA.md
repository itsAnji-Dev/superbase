# Iron Relay

[Play the arena](https://itsanji-dev.github.io/superbase/v2/game.html) · [Task world](https://itsanji-dev.github.io/superbase/v2/game.html#world)

## Play with friends

1. Pick a mode and a map. Choose **Private room** and **Copy invite link**. Send it privately. Your friend opens the link and chooses **Join room**. Players can join from different networks. Guests and signed-in players can share a private room.
2. Alternatively, copy the ID below your callsign. A friend can paste it in **Player ID**, choose **Add** and wait for you to accept. **Invite** starts a private room if needed. Sign in before exchanging IDs to use the same identity on your other devices. Live presence and invitations require mutual recognition.
3. In team modes you can switch sides before readying up. Use team chat while waiting. Everyone chooses **Ready up**, then the host chooses **Launch match**. Bots take open slots. A rematch starts when everyone votes for it. Exiting an active match ends it for everyone.
4. **Find match** pairs the first two waiting players in the same mode and sign-in group, using the first player's map. The remaining seats use AI. **Practice with bots** runs in this tab without matchmaking.

| Mode | Players | Win condition |
| --- | --- | --- |
| Duel | 1v1 | 3 eliminations |
| Team deathmatch | 2v2 | 10 eliminations |
| Free for all | 4 | 7 eliminations |
| Hardpoint | 2v2 | Control the moving zone for 40 seconds |
| Capture the flag | 2v2 | Return two enemy flags while yours is home |

Click the field to capture the pointer. **V** toggles between first person and [over the shoulder](https://itsanji-dev.github.io/superbase/v2/game.html?view=shoulder). Right click aims down the sights. Tight cover brings the camera back to the player's eyes. You can also select the camera under **Settings**.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk, jog, sprint | Hold Alt with WASD for slow steps, use WASD to jog, Shift + W to sprint | Push the stick progressively farther |
| Slide | Press C while sprinting forward | Tap Crouch at full sprint |
| Crouch | Hold C | Tap Crouch again to stand |
| Jump | Space | Jump |
| Peek | Hold Q for left, E for right | Tap a diagonal arrow, then tap it again to return |
| Shoot and aim | Left click or F to fire, right click to aim | Fire and Aim |
| Reload and swap | R to reload, X to swap or 1 and 2 to select | Reload and Swap |

Press Tab for scores, G for the next quick signal or Alt + 1–6 to choose one. Esc releases the pointer and P pauses practice. Drag the field to look on touchscreens.

The operator uses directional 100STYLE motion capture with separate arm and leg poses. Distance travelled controls the gait cycle. The server resolves acceleration, jump height, crouch, slide and lean. Camera height and shot tests use the same posture. See [animation and model credits](arena-credits.txt).

## Squad lobby and voice

Open **Invite friends** and use **Invite** beside an online friend. Accepted members appear on the 3D stage with their name, team and readiness. In team games use **Switch team** before readying up. Join the same side to play together. Select **Team chat** or press Enter during a match to type.

**Mic** (M), **Team chat** and quick signals reach only players on your current side in Team deathmatch, Hardpoint and Capture the flag. The server checks your room and seat before forwarding each packet. Switching sides clears your chat history and turns off voice. Duel and Free for all have no team channel. **Speaker** (L) enables voice playback. Both start off. Only turn on the microphone when you want to talk. On mobile, use the buttons. Microphone capture stops when the game is hidden, disconnected or leaves the room. The match service forwards short mono audio packets over its existing secure WebSocket and discards them. There is no end-to-end encryption between players. Voice works in hosted rooms, including the lobby. The browser needs microphone permission to transmit.

Choose **Settings** for frame limits, shadows, an FPS counter, camera motion and graphics quality. The lobby and Battery mode cap rendering at 30 FPS. The four-finger touch preset moves shooting and stance actions toward the top corners. Preferences stay on this browser. Frame rates depend on the display and hardware.

## Customize the mobile HUD

Choose **Settings**, select Two thumbs or Four fingers, then open **Customize HUD**. Drag any action, joystick, minimap or communication button. Select a control from the list to reach it if another control covers it. Adjust its size and opacity. The arrow button moves the toolbar between the top and bottom. **Reset** restores the selected control. **Reset all** restores the template in the editor. Choose **Save & use** to apply changes or **Cancel** to discard them.

Save once in each orientation. Portrait and landscape are stored separately for each preset on this browser. The global size and opacity settings also affect custom layouts. **Use default layout** deletes the saved edits for the current orientation and preset. Team actions appear only when a team channel is available. Pause appears only in practice.

## Cinder Basin

From Copper Quay, press the left map arrow once to select Cinder Basin. Explore the 112 × 112 metre outdoor area by following the roads between hangars, watchtowers and fuel tanks. Pine stands and supply stacks break up the long sightlines. The perimeter fence marks the playable boundary. All five modes use the same map, with a six-minute time limit. This map uses existing matches with two or four players. It has no battle royale loot, shrinking circle or elimination rules.

## Take your career to another device

Select **Sign in & sync** in the operator panel. The account shortcut is in the upper left. Use your existing LifeHub session, Google or email. Wait for **Cloud saved**. On another device, sign in with the same account. Your player ID, friends, blocks, rank, XP, wins, eliminations, deaths, last 20 completed matches, callsign and starting weapon follow you. Signing in elsewhere moves the game connection there. Sign out under **My account** on a shared device.

Each completed game awards 20 XP, plus 10 per elimination and 50 for a win. Each 300 XP adds a rank. The rank is personal progression. It is client-writable and unsuitable for a competitive leaderboard. Guest progress stays on the guest browser. The first signed-in save can import previously cached progress tied to that same account. Video and input settings stay local. Live rooms and pending invitations expire.

To bring over your own guest play, use **My account** → **Import guest career** after connecting. Check the preview before importing, especially on a shared device. This adds the guest XP once, counts up to 20 guest results toward career totals and fills available history slots after your existing results. It keeps your account name, weapon and blocks. Saved guest contacts fill available places up to 31, leaving room for requests. The original guest save stays on the device. Your signed-in ID differs from your guest ID. If a contact stays offline when both players are connected, use **•••** → **Request again** or exchange your new signed-in IDs.

If **Save pending** appears, reconnect and use **Retry save** on that device. Wait for the saved indicator before switching devices. The sync queue stores pending changes under a per-account key. Firestore transactions update users/{uid}/arena/profile separately from personal records. An owner-only rounds subcollection prevents the same match from granting XP twice. A game uses the LifeHub sign-in provider and passes the ID token only to the fixed match service for verification. The friend list contains player IDs and callsigns. Passwords, chat and game frames are excluded from the profile.

Task world uses the separate Tasks session and saves only on explicit edits. Cyan markers show open tasks, gold marks the selected task and green means complete.

## Asset manifest

The [Poly Haven license](https://polyhaven.com/license) covers the downloaded assets below under CC0. Credit is optional. Local derivatives include resized texture maps, cropped modular sets and simplified meshes. Sky images use tonemapped panoramas.

| Local file family | Source | Artist |
| --- | --- | --- |
| wall | [Industrial façade](https://polyhaven.com/a/modular_factory_facade) | James Ray Cock |
| crate | [Old military crate](https://polyhaven.com/a/old_military_crate) | Jack Mava |
| barrier | [Road barrier](https://polyhaven.com/a/concrete_road_barrier) | Amal Kumar |
| barrel | [Barrel](https://polyhaven.com/a/Barrel_01) | Jorge Camacho |
| sofa | [Sofa](https://polyhaven.com/a/Sofa_01) | Kirill Sannikov |
| desk | [Office desk](https://polyhaven.com/a/metal_office_desk) | Ulan Cabanilla |
| road | [Asphalt](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| snow | [Asphalt snow](https://polyhaven.com/a/asphalt_snow) | eye-candy.xyz |
| stone | [Concrete](https://polyhaven.com/a/concrete_wall_004) | Dario Barresi and Charlotte Baglioni |
| sunset | [Industrial sunset](https://polyhaven.com/a/industrial_sunset) | Sergej Majboroda |
| dusk, yard, hangar | [Docklands](https://polyhaven.com/a/docklands_01), [Horn-Koppe](https://polyhaven.com/a/horn-koppe_snow), [Small hangar](https://polyhaven.com/a/small_hangar_01) | Savva Zakharov, Grzegorz Wronkowski, Sergej Majboroda |

Complete [artist credits, sources and software licenses](arena-credits.txt) ship alongside the game. The tactical model uses a retargeted animation set, with separate first-person arms and equipment. Three.js r170 and GLTFLoader include their MIT notice in three-local.js.

## Foundation review

| Candidate | What it would supply | Integration decision |
| --- | --- | --- |
| [Xonotic](https://xonotic.org/download/), [Red Eclipse](https://redeclipse.net/), [AssaultCube](https://assault.cubers.net/) | Desktop clients, maps, characters, game modes and network servers | Native distribution adds a browser port, touch input work and separate asset audits. |
| [Cube 2 WebAssembly](https://github.com/Dr1mS/Cube2-Sauerbraten), [QuakeJS](https://github.com/lnbits/quakejs), ioquake3 and OpenArena | Existing bot and multiplayer ecosystems, browser builds or ports | Requires testing relay infrastructure and mobile compatibility, auditing engine redistribution and clearing map and model rights independently. |
| [PlayCanvas](https://playcanvas.com/industries/games), [Babylon](https://www.babylonjs.com/), [Godot web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html), Unity WebGL | Browser rendering and authoring tools | Engine migration alone would leave authentication, art, mobile controls and dedicated hosting unresolved. |
| Three.js with local glTF and the shared simulation | Existing LifeHub session boundary, native JS modules, camera and touch input | Chosen for an incremental static deployment with separately licensed art and no additional engine download on ordinary pages. |
| [Colyseus](https://docs.colyseus.io/learn), [Nakama](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/) | Server room infrastructure and authoritative multiplayer patterns | Both need running services. The deployed service uses a smaller dedicated Node process. |

This is a compatibility review. Other engines were not benchmarked or forked.

## Dedicated match service

The public client connects to wss://lifehub-iron-relay.onrender.com/play through TLS. GitHub Pages hosts the client under /superbase/v2/. One Node 24 process runs on Render Free in Singapore. The [health endpoint](https://lifehub-iron-relay.onrender.com/health) returns ok. [Free hosting](https://render.com/docs/free) can sleep when idle and runs subject to quotas. Allow about a minute on a cold start. Practice stays available during connection attempts. No paid disk or database is required.

Run node build.js and node arena-server.js locally. Use independent browser profiles at http://127.0.0.1:8787/game.html. The hosted service runs node arena-server.js from lifehub-v2 with ARENA_HOSTED=1 and the platform PORT. Auto-deploy is off. Deploy the reviewed server commit before publishing corresponding client assets. Restarting loses live rooms and pending requests. Check the deployed commit and health before testing a new release.

The server computes movement, hits, objectives, scores and match outcomes at 40 Hz and broadcasts snapshots at 20 Hz. Private rooms accept up to four players. Capacity guards of 32 rooms and 80 connections are not a throughput guarantee. There is no ranked ladder. On disconnect the seat stays reserved for about 22 seconds. Return promptly with the same browser identity. Inactive rooms and completed matches expire after ten minutes.

Guest access uses a random browser key. The public ID is a truncated digest. Explicit account play uses a [Firebase ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) checked on the server. The match service has no Firebase administrative key. Keep tokens, chat, session keys and request bodies out of logs. Invitations use room codes. Treat them as private. Mute chat in the room panel. Session blocking and removal are available from a friend's menu.

Peer-hosted duels are an optional fallback in Connection options. [PeerJS Cloud](https://peerjs.com/client/faq) brokers WebRTC. Your opponent may see your IP address. In fallback matches the host runs the simulation, must remain connected and can influence outcomes. Peer matches do not award XP.
