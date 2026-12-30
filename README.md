# BOSS FIRE

[Play BOSS FIRE in your browser](https://zen-z3n.github.io/Stormdrop/)

Time your jump over Ember Cay, glide into the gold circle for a full shield, and chain knockouts to recharge your wings before the storm closes in.

## Boss Radio

Tap the equalizer in the lobby to preview the signals, or switch between Boss Orders and Classic. The timer, Hinglish captions and gold markers work on mute. Earn 25 XP and restore up to 25 shield per order. Two successful orders grant one automatic revive per round. It restores 55 HP, 25 shield and the current magazine, with brief protection. The last two pilots enter a duel without new orders.

- **Signal** — reach the floating gold beacon.
- **Freeze** — keep your feet still for 3 seconds. You can turn and shoot.
- **No Fire** — cover 20 metres without shooting. A shot resets the distance.
- **Hunt** — knock out the marked rival. If a bot takes the target, the order is replaced.
- **Final duel** — every five seconds a stereo ping and gold ripple reveal your rival's last position. Turn towards the sound or follow the arrow. The rival can move between pulses.

The heartbeat speeds up at low HP, outside the ring, in the last four seconds of an order and during a duel. Settings can mute that layer independently. A 54.5-second, 14-cue WAV can be selected for local voice playback in Settings. It stays in memory until you reload the tab. No recorded voice is bundled.

## First flight

- Choose Rook, Sahil or Arin in the lobby. Drag the character to rotate and click or tap to zoom in. Tap the vest to switch between Classic and Field gear. The running icon previews your stride. Pilot and outfit choices carry into the match.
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
| Aim | Drag or use Q/E and arrows | Drag the view |
| Face the closest visible rival | C | Crosshair |
| Fire | Hold F or left mouse button | Hold FIRE, then slide to aim while firing |
| Zoom | Hold right mouse button | Tap the magnifier to toggle zoom |
| Wing Dash | Space | Wings |
| Switch weapons | X | Swap |
| Medkit or reload | H or R | Plus or circular arrow |
| Pause | Esc or P | Pause button |

A modern browser on a computer or touchscreen device is required. Phones and touch tablets open in landscape mode. Tap Play Now to request native fullscreen and landscape orientation. When a browser does not allow an orientation lock, the game rotates its own viewport and remains playable. Desktop play uses the normal window. Both layouts work. Touch controls activate automatically on phones and can be switched on in Settings. Drag in the lower left to place a temporary stick. Your other thumb can aim or fire at the same time. WebGL is recommended. A simpler canvas renderer is available when WebGL is unavailable. The game runs locally in a single tab. Sound starts after interaction. Settings and career records use local browser storage when allowed.

## About this build

BOSS FIRE is a solo browser game made with ChatGPT. The pilot meshes, joint animation, island geometry, lighting, sky and shadows are rendered in JavaScript and WebGL. The fictional portraits, garment and environment textures and airstrip backdrop were created with ChatGPT image generation. WebGL is required for the full textured view. The canvas fallback has simplified shading and reduced performance. Effects use Web Audio synthesis. The game uses system fonts and runs without external scripts, accounts or payments.

To run a local copy, serve this directory with a local static HTTP server, or use the standalone HTML edition. There is no build step.
