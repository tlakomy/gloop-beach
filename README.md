# Gloop Beach

Beach volleyball for jelly creatures with no arms. A 3D game for the TV (three.js), for one to four players, in English and Polish.

## Play

1. Open the site on the TV, or on a laptop plugged into it.
2. Scan the code with each phone, or open the same address and type the four letters.
3. Pick a gloop and press Start.

| | Move | Jump | Smash |
|---|---|---|---|
| Phone | slide on the left | tap on the right | tap again in the air |
| Gamepad | stick | A | A again in the air |
| Keyboard, TV remote | arrows | Up, Space or OK | again in the air |
| Second keyboard player | A, D | W | again in the air |
| Pointer remote, mouse | point | click | again in the air |

Three touches a side. Win by two. Back or Esc pauses.

Power-ups float over the court: pop a bubble with the ball or your head and your team gets it. Turn them off in the match options.

## Address switches

- `?fx=lite` fastest picture, `?fx=full` best picture. By default the game lowers its own resolution when the TV is slow.
- `?tv` forces the TV view on a small touch screen. `?lang=pl` or `?lang=en` picks the language.

## Connection

No server, no accounts. Phones connect straight to the TV's browser (WebRTC, introduced by the public PeerJS service). A phone with no direct link after about six seconds also tries a public MQTT relay (`broker.emqx.io`, `broker.hivemq.com`), encrypted between the phone and the TV.

## Files

`js/physics.js` rules, physics and computer players. `js/world.js` the beach. `js/gloops.js` characters, ball, title. `js/game.js` the TV. `js/phone.js` the controller. `js/net.js` the link. `js/text.js` every word.

## Made with Runway

The trailer (`video/`), the narrator in both languages (`audio/voice-*.mp3`), the eight cup posters (`img/p*.webp`) and the power-up art (`img/pow.webp`) were generated with Runway. Music, sound effects, clouds and textures were made with code for this game. three.js, PeerJS and qrcode-generator are MIT licensed; the fonts Chango and Baloo 2 are under the SIL Open Font License.
