import {fresh,reducer} from './src/store.js';import {ask,answer,UNSUPPORTED} from './src/engine.js';
let s=fresh(),bad=0;const t=(q,re,exp=true)=>{const r=ask(q,s),txt=r.L.join(' ');const ok=re.test(txt)===exp&&r.L.length>0;if(!ok){bad++;console.log('FAIL',q,'->',txt.slice(0,140))}else console.log('ok  ',q,'->',txt.slice(0,80).replace(/\n/g,' '))};
t('Will insulin run out at City General?',/Insulin Glargine at City General is critical/);
t('Which facility has surplus insulin to transfer?',/Sunrise Medical Centre → City General|→ City General/);
t('How much amoxicillin is available?',/Amoxicillin 500mg: .* across the network/);
t('What is the inventory at Thane?',/Metro Care/);
t('Which batches will expire soon?',/AMX-LL-B1/);
t('What should we procure for Lifeline?',/Lifeline Community/);
t('What if suppliers are late?',/supplier|late/i);
t('What happens if demand surges for Amoxicillin?',/demand rose 50%/);
t('highest risk medicines',/days left/);
t('What is the weather in Paris?',/rule-based assistant/);
t('',/./,true);
const a=answer('risk',s);if(!a.L.length){bad++;console.log('FAIL suggested risk')}

console.log(bad?bad+' failures':'ask(): all checks passed');process.exit(bad?1:0)
