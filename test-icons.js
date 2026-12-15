const assert=require('assert'),fs=require('fs'),path=require('path');
const I=require('./site/icons.js');assert(Object.keys(I.ICONS).length>=26);
for(const n of ['lensSwap','bank','street','chart','amount','copy','check','basket','briefcase','bag','chicken','car','egg','ticket','signal','plate','scissors','bread','fuel','bus','droplet'])assert(I.ICONS[n],n);
const src=['index.html','icons.js','sw.js'].map(f=>fs.readFileSync(path.join(__dirname,'site',f),'utf8')).join('\n');
assert(!/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(src),'emoji left');
assert(src.includes('naira-lens-pwa-v9')&&src.includes('./icons.js'));
console.log(`Naira Lens icon tests passed (${Object.keys(I.ICONS).length} icons)`);
