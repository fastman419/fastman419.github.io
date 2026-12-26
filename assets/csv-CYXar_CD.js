const r=t=>{if(typeof t=="number"&&Number.isFinite(t))return String(t);let e=String(t??"");return/^[=+\-@\t\r]/.test(e)&&(e="'"+e),`"${e.replace(/"/g,'""')}"`},n=t=>"\uFEFF"+t.map(e=>e.map(r).join(",")).join(`\r
`);export{n as t};
