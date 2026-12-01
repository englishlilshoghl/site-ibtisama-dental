/* Data layer: talks to a real backend (Google Apps Script web app + Google Sheet). Demo copy: fake sample data only. */
window.IB=(function(){
  var K="ib_db_v2";
  var DOW=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  var MON=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  function defDays(o,c){var a=[];for(var i=0;i<7;i++)a.push({on:i!==5,periods:[{open:o,close:c}]});return a;}
  var DOC={name:"د. سلمى عبد الله",title:"أخصائية علاج وتجميل الأسنان",photo:""};
  var CFG={branches:{
   maadi:{name:"فرع المعادي",addr:"المعادي، القاهرة",slot:30,days:defDays("14:00","22:00"),doctor:DOC,
    services:{exam:{name:"كشف واستشارة",dur:30,price:"300 جنيه"},follow:{name:"متابعة",dur:30,price:"150 جنيه"},clean:{name:"تنظيف وتبييض",dur:60,price:"600 جنيه"},surg:{name:"جراحة (خلع / عصب)",dur:90,price:"من 500 جنيه"}}},
   nasr:{name:"فرع مدينة نصر",addr:"مدينة نصر، القاهرة",slot:30,days:defDays("12:00","20:00"),doctor:DOC,
    services:{exam:{name:"كشف واستشارة",dur:30,price:"350 جنيه"},follow:{name:"متابعة",dur:30,price:"150 جنيه"},surg:{name:"جراحة بسيطة",dur:60,price:"من 450 جنيه"}}}}};
  var IDS=["maadi","nasr"];
  function pad(n){return n<10?"0"+n:""+n;}
  function dstr(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
  function pdate(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
  function label(s){var d=pdate(s);return DOW[d.getDay()]+" "+d.getDate()+" "+MON[d.getMonth()];}
  function mins(t){var p=t.split(":");return +p[0]*60+ +p[1];}
  function hm(m){return pad(Math.floor(m/60))+":"+pad(m%60);}
  function branch(id){var b=CFG.branches[id]||CFG.branches[IDS[0]];id=CFG.branches[id]?id:IDS[0];
    var sv=[];Object.keys(b.services).forEach(function(k){var x=b.services[k];sv.push({id:k,name:x.name,dur:x.dur,price:x.price});});
    return {id:id,name:b.name,addr:b.addr,slot:b.slot,days:b.days,doctor:b.doctor,services:sv};}
  function branches(){return IDS.map(branch);}
  function service(b,id){var s=branch(b).services;for(var i=0;i<s.length;i++)if(s[i].id===id)return s[i];return s[0];}
  function dayCfg(b,date){return branch(b).days[pdate(date).getDay()];}
  function isOpen(b,date){return !!dayCfg(b,date).on;}
  function times(b,date){var br=branch(b),a=[];if(!date)return a;var d=dayCfg(b,date);if(!d.on)return a;d.periods.forEach(function(p){for(var m=mins(p.open);m+br.slot<=mins(p.close);m+=br.slot)a.push(hm(m));});return a;}
  function pText(d){return d.periods.map(function(p){return p.open+" - "+p.close;}).join(" و ");}
  function hoursText(b){var br=branch(b),on=[],h={};br.days.forEach(function(d,i){if(d.on){on.push(DOW[i]);h[pText(d)]=1;}});var k=Object.keys(h);return on.length?(k.length===1?"مواعيد "+br.name+": "+k[0].replace(/ - /g," لـ ")+" ("+on.join("، ")+")":"مواعيد "+br.name+" بتختلف حسب اليوم"):"الفرع مقفول حاليًا";}
  var API="https://script.google.com/macros/s/AKfycbwhr5F0dHJutBKcYdnkCpaFCwGAQ1BDt9Ip_jQmpXzyvBcdDIJ4sJY8EGbijFKcm0ZP/exec",D={appts:[],blockedDays:[],blockedSlots:[],blockedRanges:[],notes:{}},PW=null,onch=null;
  function load(){return D;}
  function save(){}
  function post(o){if(PW&&o.action!=="book")o.password=PW;return fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(o)}).then(function(r){return r.json();});}
  function sync(){
    var p=PW?post({action:"list"}):fetch(API+"?t="+Date.now()).then(function(r){return r.json();});
    return p.then(function(r){
      if(!r||!r.ok)throw new Error(r&&r.error||"fail");
      if(r.cfg&&r.cfg.branches)CFG=r.cfg;
      if(PW){D={appts:r.appts.map(function(a){a.dur=+a.dur;a.created=+a.created;return a;}),blockedDays:r.blockedDays,blockedSlots:r.blockedSlots,blockedRanges:r.blockedRanges||[],notes:r.notes||{},seen:+r.seen||0};}
      else{D={appts:r.occupied.map(function(a,i){return {id:"o"+i,branch:a.branch,date:a.date,time:a.time,dur:+a.dur,status:"active"};}),blockedDays:r.blockedDays,blockedSlots:r.blockedSlots,blockedRanges:r.blockedRanges||[],notes:{}};}
      if(onch)onch();return D;});
  }
  function login(pw){PW=pw;return post({action:"list"}).then(function(r){if(!r||!r.ok){PW=null;return r&&r.error==="locked"?"locked":false;}try{sessionStorage.setItem("ib_pw",pw);}catch(e){}return true;});}
  function resume(){var p=null;try{p=sessionStorage.getItem("ib_pw");}catch(e){}if(!p)return Promise.resolve(false);return login(p);}
  function mut(o,local){if(local)local();if(onch)onch();return post(o).then(function(r){return sync().then(function(){return r;});},function(){return sync().then(function(){return {ok:false,error:"net"};});});}
  function add(o){return post({action:"book",branch:o.branch,svc:o.svc,date:o.date,time:o.time,name:o.name,phone:o.phone,nid:o.nid||""}).then(function(r){
    if(!r||!r.ok)return {error:r&&r.error||"server"};
    return {id:r.id,ref:r.ref,branch:o.branch,svc:o.svc,svcName:r.svcName,dur:r.dur,price:r.price,date:o.date,time:o.time,name:o.name,phone:o.phone,status:"active"};
  },function(){return {error:"net"};});}
  function cancel(id,keep){return mut({action:"cancel",id:id,keep:!!keep},function(){D.appts.forEach(function(a){if(a.id===id)a.status="cancelled";});});}
  function setStatus(id,st){return mut({action:"setStatus",id:id,status:st},function(){D.appts.forEach(function(a){if(a.id===id)a.status=st;});});}
  function adminBook(o){return post({action:"adminBook",branch:o.branch,svc:o.svc,date:o.date,time:o.time,name:o.name,phone:o.phone,nid:o.nid||""}).then(function(r){return sync().then(function(){return r;});},function(){return {ok:false,error:"net"};});}
  function markSeen(){return post({action:"markSeen"}).then(function(){D.seen=Date.now();if(onch)onch();});}
  function resched(id,date,time){return mut({action:"reschedule",id:id,date:date,time:time},function(){D.appts.forEach(function(a){if(a.id===id){a.date=date;a.time=time;}});});}
  function toggleSlot(b,date,t){var k=b+"|"+date+"@"+t,i=D.blockedSlots.indexOf(k);return mut({action:i>-1?"unblock":"block",kind:"slot",branch:b,date:date,time:t},function(){if(i>-1)D.blockedSlots.splice(i,1);else D.blockedSlots.push(k);});}
  function toggleDay(b,date){var k=b+"|"+date,i=D.blockedDays.indexOf(k);return mut({action:i>-1?"unblock":"block",kind:"day",branch:b,date:date},function(){if(i>-1)D.blockedDays.splice(i,1);else D.blockedDays.push(k);});}
  function slotState(d,b,date,time,ignoreId){
    if(d.blockedDays.indexOf(b+"|"+date)>-1)return "blocked";
    if(d.blockedSlots.indexOf(b+"|"+date+"@"+time)>-1)return "blocked";
    var m=mins(time),sl=branch(b).slot,pre=b+"|"+date+"@",R=d.blockedRanges||[];
    for(var q=0;q<R.length;q++){if(R[q].indexOf(pre)!==0)continue;var ft=R[q].slice(pre.length).split("-");if(m<mins(ft[1])&&m+sl>mins(ft[0]))return "blocked";}
    for(var i=0;i<d.appts.length;i++){var a=d.appts[i];if(!(a.status==="active"||a.status==="arrived"||a.status==="done")||a.branch!==b||a.date!==date||a.id===ignoreId)continue;
      var s=mins(a.time),e=s+Math.ceil(a.dur/sl)*sl;if(m<e&&m+sl>s)return "booked";}
    return "free";
  }
  function fits(d,b,date,time,dur,ignoreId){var br=branch(b),day=dayCfg(b,date);if(!day.on)return false;var sl=br.slot,n=Math.ceil(dur/sl),m=mins(time),ok=false;
    day.periods.forEach(function(p){var op=mins(p.open);if(m>=op&&(m-op)%sl===0&&m+n*sl<=mins(p.close))ok=true;});if(!ok)return false;
    for(var i=0;i<n;i++){if(slotState(d,b,date,hm(m+i*sl),ignoreId)!=="free")return false;}return true;}
  function saveSettings(cfg){return post({action:"saveSettings",cfg:cfg}).then(function(r){return sync().then(function(){return r;});},function(){return {ok:false,error:"net"};});}
  function blockRange(b,from,to,note){return post({action:"blockRange",branch:b,from:from,to:to,note:note||""}).then(function(r){return sync().then(function(){return r;});},function(){return {ok:false,error:"net"};});}
  function unblock(kind,key){return mut({action:"unblockKey",kind:kind,key:key},function(){var L=kind==="day"?D.blockedDays:kind==="range"?D.blockedRanges:D.blockedSlots,i=L.indexOf(key);if(i>-1)L.splice(i,1);});}
  function blockTime(b,date,from,to,note){return post({action:"blockTime",branch:b,date:date,from:from,to:to,note:note||""}).then(function(r){return sync().then(function(){return r;});},function(){return {ok:false,error:"net"};});}
  function cfgCopy(){return JSON.parse(JSON.stringify(CFG));}
  function waLink(phone,text){var p=phone.replace(/\D/g,"");if(p.indexOf("0")===0)p="2"+p;return "https://wa.me/"+p+"?text="+encodeURIComponent(text);}
  return {DOW:DOW,MON:MON,branches:branches,dayCfg:dayCfg,isOpen:isOpen,hoursText:hoursText,saveSettings:saveSettings,blockRange:blockRange,unblock:unblock,setStatus:setStatus,adminBook:adminBook,markSeen:markSeen,blockTime:blockTime,pText:pText,cfgCopy:cfgCopy,pad:pad,dstr:dstr,pdate:pdate,label:label,mins:mins,hm:hm,branch:branch,service:service,times:times,load:load,sync:sync,login:login,resume:resume,onchange:function(f){onch=f;},add:add,cancel:cancel,resched:resched,toggleSlot:toggleSlot,toggleDay:toggleDay,slotState:slotState,fits:fits,waLink:waLink};
})();
