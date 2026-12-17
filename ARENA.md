# Iron Relay

[Play the arena](https://itsanji-dev.github.io/superbase/v2/game.html) · [Task world](https://itsanji-dev.github.io/superbase/v2/game.html#world)

The public release offers solo training and casual online duels. For a private match, choose **Host room**, select the code and send it to one friend. They choose **Join room** and enter the code. For a public pairing, both players choose **Quick duel**. One open matchmaking slot pairs two players at a time. Keep the host tab open and in the foreground.

The public client loads PeerJS only on demand. The free [PeerJS Cloud](https://peerjs.com/client/faq) introduces the browsers. WebRTC connects them and the host simulates both players. A peer may see your IP address. Only controls and match state are exchanged. No Firebase ID, personal records, voice or competitive scores are sent to the other player. A host can manipulate a casual result. Leaving the match ends it. Restrictive networks or signaling outages may prevent pairing. No dedicated game service or paid hosting is connected.

 Three compact layouts share an industrial kit. Each match ends at three eliminations. The lobby lists keyboard controls. Use a mouse click to capture the pointer, Esc to release it, right click to aim, Q to switch equipment and Shift + C to slide. On touchscreens use the stick, drag to look and tap the combat controls. Quality, sensitivity, audio and cosmetic XP stay on this browser. Task world uses the existing Tasks session and saves only on explicit edits. Cyan markers show other open tasks, gold marks the selected task and green means complete.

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
| dusk, yard, hangar | [Docklands](https://polyhaven.com/a/docklands_01), [Horn-Koppe](https://polyhaven.com/a/horn-koppe_snow), [Small hangar](https://polyhaven.com/a/small_hangar_01) | Savva Zakharov, Grzegorz Wronkowski, Sergej Majboroda |

Complete [artist credits, sources and software licenses](arena-credits.txt) ship alongside the game. The tactical model uses a retargeted animation set, with separate first-person arms and equipment. Three.js r170 and GLTFLoader include their MIT notice in three-local.js.

## Foundation review

| Candidate | What it would supply | Integration decision |
| --- | --- | --- |
| [Xonotic](https://xonotic.org/download/), [Red Eclipse](https://redeclipse.net/), [AssaultCube](https://assault.cubers.net/) | Desktop clients, maps, characters, game modes and network servers | Native distribution adds a browser port, touch input work and separate asset audits. |
| [Cube 2 WebAssembly](https://github.com/Dr1mS/Cube2-Sauerbraten), [QuakeJS](https://github.com/lnbits/quakejs), ioquake3 and OpenArena | Existing bot and multiplayer ecosystems, browser builds or ports | Requires testing relay infrastructure and mobile compatibility, auditing engine redistribution and clearing map and model rights independently. |
| [PlayCanvas](https://playcanvas.com/industries/games), [Babylon](https://www.babylonjs.com/), [Godot web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html), Unity WebGL | Browser rendering and authoring tools | Engine migration alone would leave authentication, art, mobile controls and dedicated hosting unresolved. |
| Three.js with local glTF and the shared simulation | Existing LifeHub session boundary, native JS modules, camera and touch input | Chosen for an incremental static deployment with separately licensed art and no additional engine download on ordinary pages. |
| [Colyseus](https://docs.colyseus.io/learn), [Nakama](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/) | Server room infrastructure and authoritative multiplayer patterns | Both need running services. Evaluate before expanding past duels. |

This is a compatibility review. Other engines were not benchmarked or forked.

## Optional dedicated match service

Run Node 24, `node build.js` and `node arena-server.js`. Use two independent tabs at http://127.0.0.1:8787/game.html for the guest developer queue or a private code. POST snapshots run on a 40 Hz authoritative simulation. Only two players per room have been tested. The 32 room memory cap is not a load rating. A client retries temporary network failures while the server keeps a seat for 15 seconds. Refresh and service restarts lose the session.

For public deployment provision a single Node 24 process from lifehub-v2, start with `node arena-server.js` and set ARENA_HOSTED=1 and PORT from the host. Put it behind HTTPS with edge request limits and check GET /health. Require outbound HTTPS for Google certificates. The server verifies [Firebase ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens) when entering a match, then uses short-lived room credentials. No Firebase admin key is needed. Keep request bodies out of logs. ARENA_RESULTS optionally names a private append-only JSONL file outside the served directory on persistent storage. It records hashed identities and final scores. Restrict access and set retention before enabling it. No competitive XP is awarded.

[Render Free](https://render.com/docs/free) can trial one instance at $0 subject to quota, cold starts and ephemeral storage. Durable disk and always-on service need a separate hosting decision. There is no connected server account or allocated public endpoint. After provisioning set matchOrigin in game.js to the exact HTTPS origin and add it to connect-src in game.html. Never accept an endpoint from URL parameters. Test with two separate Firebase accounts on different networks before enabling for users. The hosted server is unverified. GitHub Pages cannot run this process.
