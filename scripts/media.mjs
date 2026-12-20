// Re-encode the four archived photographs once. No external service or resizing.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import encode,{init} from '@jsquash/webp/encode.js';
const source='design/stitch-v3/stitch_white_transfer_visual_identity_concept/';
const wasm=new URL('../node_modules/@jsquash/webp/codec/enc/webp_enc.wasm',import.meta.url);
await init(await WebAssembly.compile(readFileSync(wasm)));
const seen=new Set();
for(const name of readdirSync(source,{recursive:true})){
 if(!/[\\/]images[\\/].*\.png$/i.test(name))continue;
 const bytes=readFileSync(source+name);
 const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
 if(seen.has(hash))continue;
 seen.add(hash);
 const target='public/assets/media/'+hash+'.webp';
 if(existsSync(target))continue;
 const image=PNG.sync.read(bytes);
 const data=await encode(image,{quality:84});
 writeFileSync(target,Buffer.from(data));
 console.log(hash,bytes.length,data.byteLength);
}
