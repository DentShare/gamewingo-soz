import {readFileSync,writeFileSync} from 'node:fs';
const root='output/food-truck-2026-11-30';
const code=readFileSync('scripts/food-motion-demo.js','utf8');
const css=`<style>.tabs{display:none}.stations{grid-template-rows:48px 1fr}.quick-stations{display:flex;align-items:center;gap:7px}.quick-stations>span{font-size:12px;flex:1}.quick-stations button{display:flex;align-items:center;justify-content:center;gap:5px;min-width:80px;height:48px;border-radius:13px;background:#fff9f0;border:1px solid #d8bd99;font-weight:600;color:#573a25}.quick-stations img{height:42px;width:34px;object-fit:contain}.motion-object,.motion-transfer,.motion-tray{position:fixed;z-index:50;pointer-events:none;object-fit:contain;transform-origin:center}.tray{cursor:pointer}.tray-ready{box-shadow:0 0 0 2px #4e9b90}.board{transform-origin:center bottom}@media(max-height:790px){.stations{grid-template-rows:48px 1fr}.app{grid-template-rows:40px 92px minmax(150px,1fr)48px 70px 48px 174px 14px}.tile img{max-height:35px}}</style>`;
const html=readFileSync(root+'/playable-layout.html','utf8');
writeFileSync(root+'/motion-layout.html',html.replace('</html>',css.replace('</style>','.tray,.board{-webkit-tap-highlight-color:transparent}</style>')+'<script>'+code+'</script></html>'));
console.log(root+'/motion-layout.html');
