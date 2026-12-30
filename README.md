# BOSS FIRE

[Play BOSS FIRE in your browser](https://zen-z3n.github.io/Stormdrop/)

Time your jump over Ember Cay, glide into the gold circle for a full shield, and chain knockouts to recharge your wings before the storm closes in.

## Boss Radio

The equalizer in the lobby and on the HUD toggles the music and announcements together. Use the button above the title to switch between Boss Orders and Classic. The timer, Hinglish captions and gold markers work on mute. Earn 25 XP and restore up to 25 shield per order. Two successful orders grant one automatic revive per round. It restores 55 HP, 25 shield and the current magazine, with brief protection. The last two pilots enter a duel without new orders.

- **Signal** — reach the floating gold beacon.
- **Freeze** — keep your feet still for 3 seconds. You can turn and shoot.
- **No Fire** — cover 20 metres without shooting. A shot resets the distance.
- **Hunt** — knock out the marked rival. If a bot takes the target, the order is replaced.
- **Final duel** — every five seconds a stereo ping and gold ripple reveal your rival's last position. Turn towards the sound or follow the arrow. The rival can move between pulses.

The heartbeat speeds up at low HP, outside the ring, in the last four seconds of an order and during a duel. Settings can mute that layer independently. A 54.5-second, 14-cue WAV can be selected for local voice playback in Settings. It stays in memory until you reload the tab. No recorded voice is bundled.

## Add your own sounds

The game works without external recordings. Add original or licensed MP3 or WAV files to the [audio folder](audio/) and edit [audio/config.js](audio/config.js) to match the exact filenames, including capitalization. Use a short seamless loop to limit decoded memory on phones. List more than one clip in a category for random selection. You can also try tracks privately from Settings → Custom audio → Load files. This uses matching names and accepts either extension for the current tab.

| Event | Default file |
| --- | --- |
| Gameplay loop | bg_biggboss_theme.mp3 |
| Announcements | bb_chahte_hain.mp3, bb_warning.mp3 |
| Knockout | mc_stan_kill.mp3, bb_eliminate.mp3, dialogue_1.mp3 |
| Headshot or double KO | headshot_dialogue.mp3 |
| Death or second chance | death_roast.mp3 |

Music starts at 27%. Announcements fire when the ring begins to close, then at random 60–90 second intervals. While any line plays, music drops to one fifth of its selected level. There is one voice channel, a bounded priority queue, and a 1.5 second gap between clips. Shooting a rival in the head deals double damage. A finishing headshot takes precedence over a normal kill, and two KOs within five seconds trigger the multi-kill category. Sound preferences persist in this browser. No television audio or celebrity recordings are distributed.

## First flight

- Choose Rook, Sahil or Arin in the lobby. Rook Elite, Sahil Regal and Arin Frost each open with their own cinematic key art. Select 3D View for the interactive model. LV 99 is the tactical outfit badge, while Career shows your earned level. Only the 3D view allows rotation by dragging. Use the magnifier to zoom either view. The artwork stays in place on taps and swipes. Tap the vest to switch between Classic and tactical gear. The running icon starts and stops the 3D stride preview. Pilot and outfit choices carry into the match.
- Try **Warm-up** for 20 seconds of target practice. It leaves your career stats untouched.
- In **Armory**, select a primary. You also carry a second weapon. Choose one of three landing areas on the map card and press **Deploy**.
- Jump as the marker reaches gold. Steer into the marked circle for full shields. If you wait, the aircraft drops you automatically.
- Outlast 15 computer-controlled pilots. Keep inside the shrinking blue ring, use cabins as cover, and collect green medkits, blue shields and gold ammo by walking over them. Every knockout refills Wing Dash.
- Check your placement at the end and choose **Play again** for a new match.

## Controls

| Action | Computer | Touch |
| --- | --- | --- |
| Jump from the plane | Space | Jump |
| Steer or move | WASD, Shift to sprint on foot | Left stick, push to the edge to sprint |
| Aim | Drag or use Q/E and arrows | Swipe the view. Your aim stays where you leave it. |
| Face the closest visible rival | C | Crosshair |
| Fire | Hold F or left mouse button | Hold FIRE, then slide to aim while firing |
| Zoom | Hold right mouse button | Tap the magnifier to toggle zoom |
| Wing Dash | Space | Wings |
| Switch weapons | X | Swap |
| Medkit or reload | H or R | Plus or circular arrow |
| Pause | Esc or P | Pause button |

A modern browser on a computer or touchscreen device is required. Phones and touch tablets open in landscape mode. Tap Play Now to request native fullscreen and landscape orientation. When a browser does not allow an orientation lock, the game rotates its own viewport and remains playable. Desktop play uses the normal window. Both layouts work. Touch controls activate automatically on phones and can be switched on in Settings. Drag in the lower left to place a temporary stick. Your other thumb can aim or fire at the same time. HD graphics is on by default. It keeps a fixed resolution budget during play and does not change when you touch the screen. Switch it off in Settings on slower devices. WebGL is recommended. A simpler canvas renderer is available when WebGL is unavailable. The game runs locally in a single tab. Sound starts after interaction. Settings and career records use local browser storage when allowed.

## About this build

BOSS FIRE is a solo browser game made with ChatGPT. The playable models use separate fitted front and rear jacket materials and animated hair, straps and sleeves. A panoramic sunset, curved palm fronds and directional shadows light the island. The pilot meshes, joint animation, island geometry, lighting, sky and shadows are rendered in JavaScript and WebGL. The fictional portraits, garment and environment textures and airstrip backdrop were created with ChatGPT image generation. WebGL is required for the full textured view. The canvas fallback has simplified shading and reduced performance. Effects use Web Audio synthesis. The game uses system fonts and runs without external scripts, accounts or payments.

To run a local copy, serve this directory with a local static HTTP server, or use the standalone HTML edition. There is no build step.
