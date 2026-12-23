// node endt.js мир [сид0] — много случайных бесконечных: какие участки срывают эталон (не по времени)
const {G:X,CACHE}=require('./lib.js');const w=+process.argv[2];let seed=+process.argv[3]||100;
const E=X.ENDLESS[w];const n={},bad={},why={};const t0=Date.now();const res=[];
while(Date.now()-t0<55000){seed++;const lv=X.endlessLv(w,seed),S=X.simCreate(lv,E.m,'drive'),ctl=X.refCtl(lv.ref);let bx=-9,bt=0;
 while(S.state==='run'&&S.t<500){X.simStep(S,ctl(S));const x=S.cabPos().x;if(x>bx+0.3){bx=x;bt=S.t;}if(S.t-bt>14)break;}
 const x=S.cabPos().x;let k=lv.stages.findIndex(z=>x<z.x1);if(k<0)k=lv.stages.length-1;for(let j=0;j<=k;j++)n[lv.stages[j].i]=(n[lv.stages[j].i]||0)+1;
 const timeEnd=/Время/.test(S.why||'')&&S.t-bt<6&&k>=11;res.push([Math.round(x),k,S.why||S.state,Math.round(S.t)]);
 if(!timeEnd&&S.state!=='win'){const q=lv.stages[k].i;bad[q]=(bad[q]||0)+1;why[q]=S.why||'стоит';}}
console.log('мир',w,'заездов',res.length,'плохие',JSON.stringify(bad),JSON.stringify(why),'\n  ',res.map(r=>r[0]+'м/'+(r[1]+1)+'/'+r[3]+'с').join(' '));
require('fs').writeFileSync(CACHE+'/endt-'+w+'-'+(process.argv[3]||100)+'.json',JSON.stringify({n,bad}));
