import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

await mkdir('vendor', {recursive:true});
const pkg = name => 'node_modules/' + name + '/';
const peer = await readFile(pkg('peerjs')+'dist/peerjs.min.js', 'utf8');
await writeFile('vendor/peer.min.js', peer.replace(/\/\/# sourceMappingURL=.*$/m, ''));
await copyFile(pkg('qrcode-generator')+'dist/qrcode.mjs', 'vendor/qr.js');
await copyFile(pkg('@fontsource/press-start-2p')+'files/press-start-2p-latin-400-normal.woff2', 'vendor/press.woff2');
const names = ['peerjs', 'peerjs-js-binarypack', 'eventemitter3', 'webrtc-adapter', 'sdp', '@msgpack/msgpack', '@fontsource/press-start-2p'];
let notices = 'qrcode-generator (MIT)\nCopyright (c) 2009 Kazuhiko Arase\n\n';
for (const name of names) {
  const license = name === 'webrtc-adapter' ? 'LICENSE.md' : 'LICENSE';
  notices += name + '\n' + (await readFile(pkg(name)+license, 'utf8')) + '\n\n';
}
await writeFile('vendor/NOTICES.txt', notices);
