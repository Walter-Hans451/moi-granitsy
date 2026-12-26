(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Engine=api})(typeof globalThis==='object'?globalThis:this,function(){
const DAY=86400000, SCH=new Set('AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' '));
const day=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;let n=Date.parse(s+'T00:00:00Z')/DAY;return Number.isFinite(n)&&iso(n)===s?n:NaN};
const iso=n=>new Date(n*DAY).toISOString().slice(0,10), localToday=()=>{let d=new Date();return day([d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'))};
const zone=c=>SCH.has(c)||c==='SCH'?'SCH':c;
function days(trips,z,limit,skip){let s=new Set();for(const t of trips){if((skip!=null&&t.id===skip)||zone(t.country)!==z||t.exempt)continue;let a=day(t.in),b=t.out?day(t.out):limit;if(!Number.isFinite(a)||!Number.isFinite(b)||b<a||b-a>3660)continue;for(let n=a;n<=Math.min(b,limit);n++)s.add(n)}return s}
function count(s,from,to){let n=0;for(let d=from;d<=to;d++)if(s.has(d))n++;return n}
function period(r,d){return r.mode==='year'?day(iso(d).slice(0,4)+'-01-01'):d-(r.window||180)+1}
function used(s,r,d){return r.mode==='none'?null:count(s,period(r,d),d)}
function visaUsage(trips,v,at,skip){let s=new Set(),ranges=[];for(const t of trips){if((skip!=null&&t.id===skip)||t.visa!==v.id)continue;let a=day(t.in),b=t.out?day(t.out):at;if(!Number.isFinite(a)||a>at||!Number.isFinite(b)||b<a||b-a>3660)continue;ranges.push([a,Math.min(b,at)]);for(let n=Math.max(a,day(v.start));n<=Math.min(b,at,day(v.end));n++)s.add(n)}ranges.sort((a,b)=>a[0]-b[0]);let entries=0,end=-Infinity;for(let [a,b] of ranges){if(a>end)entries++;end=Math.max(end,b)}return {days:s.size,entries}}
function forecast(trips,r,c,start,visa,skip,asof=start-1){let z=zone(c),base=days(trips.filter(t=>t.out||day(t.in)<=asof).map(t=>!t.out?{...t,out:iso(asof)}:t),z,start+1095,skip);
let prior=visa?visaUsage(trips.filter(t=>t.out||day(t.in)<=asof).map(t=>!t.out?{...t,out:iso(asof)}:t),visa,start-1,skip):null;
let later=visa?visaUsage(trips.filter(t=>day(t.in)>=start&&t.out),visa,day(visa.end),skip):null;
if(visa&&(zone(visa.country)!==z||start<day(visa.start)||start>day(visa.end)||visa.entries&&prior.entries+(later?.entries||0)>=visa.entries))return 0;
if(r.mode==='none'&&!r.single&&!visa)return null;
let max=Math.min(r.single||1095,1095),n=0;
for(let d=start;n<max;d++){if(base.has(d))break;if(visa&&(d>day(visa.end)||visa.days&&prior.days+(later?.days||0)+n>=visa.days))break;base.add(d);if(r.mode!=='none'&&used(base,r,d)>r.cap){base.delete(d);break}
 // do not make a recorded subsequent visit violate its own rolling window
 if(r.mode!=='none'){let invalid=false;for(let q=d+1;q<=d+(r.mode==='year'?366:r.window||180);q++)if(base.has(q)&&used(base,r,q)>r.cap){invalid=true;break}if(invalid){base.delete(d);break}}
 n++;
}return n}
function currentLimit(trips,r,t,today,visa){return forecast(trips,r,t.country,day(t.in),visa,t.id,today)}
function ring(x,y,r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){let [a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes}return yes}
function locate(data,x,y){return data.filter(f=>f[2].some(p=>ring(x,y,p[0])&&!p.slice(1).some(h=>ring(x,y,h)))).map(f=>f[0])}
return {day,iso,localToday,zone,days,count,used,forecast,visaUsage,currentLimit,locate,SCH}
});
