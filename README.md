# Cable park session

A cable wakeboarding game for phones and PCs. Build your own wakepark, dress your rider, and ride alone or with up to three friends.

Play it at https://johnstinson99.github.io/cable-park-session/

## Riding together

1. Open **Multiplayer** on the start screen.
2. Friends scan the QR code with their phone camera, or open the link.
3. When you can see each other, any one of you starts it and you all go together.

Nobody needs an account. The game connects your devices directly to each other, using the free public [PeerJS](https://peerjs.com/) service to introduce them, so the devices in a ride can see each other's internet address. Some work, school and mobile networks block this kind of connection.

## Files

There is nothing to build: it is plain HTML and JavaScript. `index.html` is the page, `sim.js` and `lake.js` are the riding, `game.js` is the picture and controls, and `room.js` is riding together. The features in `features.js` come from my own OpenSCAD models. Libraries are in `lib`, with their licences in `LICENSES.txt`.

It's just a game. Learn the real thing with a coach.
