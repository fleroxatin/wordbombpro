# Word Bomb Pro

[Play on GitHub Pages](https://fleroxatin.github.io/wordbombpro/)

A word game for up to five players, with spectator seats and an auto-join queue. Answer with a previously unused dictionary entry containing the letters on the bomb. Running out of time costs a life. Playing all 26 letters across your answers earns one back.

Practice supports one to four bots. For multiplayer, create a room and share its code or link. The host validates answers and must stay connected. The room uses PeerJS for direct browser connections and BroadcastChannel for local tabs. Networks blocking peer-to-peer connections may prevent remote play.

## Dictionary

The game loads [UWG](https://fleroxatin.github.io/untitledwordgame/)'s public dictionary modules in a worker. It uses UWG's main word list, topic extensions, geography and chemistry packs, additional English headwords and on-demand senses. The deployed game also reads verified published updates and the local Biology pack when present on the same origin. A guest cannot force the host to accept a guest-only word.

This game depends on the UWG site being available. See [UWG's sources and dictionary licenses](https://fleroxatin.github.io/untitledwordgame/credits.txt) and [bundled dependency licenses](docs/licenses.md). This is an unofficial project, not affiliated with JKLM.FUN. The table layout, animations and timing are based on the supplied BombParty gameplay capture. The three short effect samples (miss, pass, blast) are excerpted from that recording. The source recording and its chat are not included.

## Development

Use Node.js 22.12+ and run `npm ci`, then `npm run dev`. Run `npm test` for the game rules. Run `npm run build` and commit the regenerated `docs/` alongside the source to update GitHub Pages.
