# Word Bomb Pro

[Play on GitHub Pages](https://fleroxatin.github.io/wordbombpro/)

An original word game for one to four players. Answer with a previously unused dictionary entry containing the letters on the bomb. Running out of time costs a life. Playing all 26 letters across your answers earns one back.

Practice supports one to three bots. For multiplayer, create a room and share its code or link. The host validates answers and must stay connected. The room uses PeerJS for direct browser connections and BroadcastChannel for local tabs. Networks blocking peer-to-peer connections may prevent remote play.

## Dictionary

The game loads [UWG](https://fleroxatin.github.io/untitledwordgame/)'s public dictionary modules in a worker. It uses UWG's main word list, topic extensions, geography and chemistry packs, additional English headwords and on-demand senses. The deployed game also reads verified published updates and the local Biology pack when present on the same origin. A guest cannot force the host to accept a guest-only word.

This game depends on the UWG site being available. See [UWG's sources and dictionary licenses](https://fleroxatin.github.io/untitledwordgame/credits.txt) and [bundled dependency licenses](docs/licenses.md). The game artwork and synthesized sound effects are original.

## Development

Use Node.js 22.12+ and run `npm ci`, then `npm run dev`. Run `npm test` for the game rules. Run `npm run build` and commit the regenerated `docs/` alongside the source to update GitHub Pages.
