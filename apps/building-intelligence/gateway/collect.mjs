import {readFile,writeFile,rename} from 'node:fs/promises';
import {readConfigured} from './read-property.mjs';
const config=process.env.WISE2_BACNET_CONFIG;const output=process.env.WISE2_TELEMETRY_SNAPSHOT;
if(!config||!output||process.env.WISE2_BACNET_AUTHORIZED!=='YES')throw Error('Explicit authorized point configuration, snapshot path and WISE2_BACNET_AUTHORIZED=YES required');
const data=await readConfigured(JSON.parse(await readFile(config,'utf8')));
await writeFile(output+'.tmp',JSON.stringify(data),{mode:0o600});await rename(output+'.tmp',output);
console.log('Read-only snapshot saved:',data.points.length,'points');
