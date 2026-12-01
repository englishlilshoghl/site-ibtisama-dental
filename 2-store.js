/* Data layer: talks to a real backend (Google Apps Script web app + Google Sheet). Demo copy: fake sample data only. */
window.IB=(function(){
  var K="ib_db_v2";
  var DOW=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  var MON=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  var DOCTOR={name:"د. سلمى عبد الله",title:"أخصائية علاج وتجميل الأسنان",bio:"بيانات تجريبية: الاسم والصورة افتراضيين."};
  var BRANCHES=[
   {id:"maadi",name:"فرع المعادي",addr:"المعادي، القاهرة",open:"14:00",close:"21:30",
    services:[{id:"exam",name:"كشف واستشارة",dur:30,price:"300 جنيه"},{id:"follow",name:"متابعة",dur:30,price:"150 جنيه"},{id:"clean",name:"تنظيف وتبييض",dur:60,price:"600 جنيه"},{id:"surg",name:"جراحة (خلع / عصب)",dur:90,price:"من 500 جنيه"}]},
   {id:"nasr",name:"فرع مدينة نصر",addr:"مدينة نصر، القاهرة",open:"12:00",close:"19:30",
    services:[{id:"exam",name:"كشف واستشارة",dur:30,price:"350 جنيه"},{id:"follow",name:"متابعة",dur:30,price:"150 جنيه"},{id:"surg",name:"جراحة بسيطة",dur:60,price:"من 450 جنيه"}]}];
  function pad(n){return n<10?"0"+n:""+n;}
  function dstr(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
  function pdate(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
  function label(s){var d=pdate(s);return DOW[d.getDay()]+" "+d.getDate()+" "+MON[d.getMonth()];}
  function mins(t){var p=t.split(":");return +p[0]*60+ +p[1];}
  function hm(m){return pad(Math.floor(m/60))+":"+pad(m%60);}
  function branch(id){for(var i=0;i<BRANCHES.length;i++)if(BRANCHES[i].id===id)return BRANCHES[i];return BRANCHES[0];}
  function service(b,id){var s=branch(b).services;for(var i=0;i<s.length;i++)if(s[i].id===id)return s[i];return s[0];}
  function times(b){var br=branch(b),a=[];for(var m=mins(br.open);m<=mins(br.close);m+=30)a.push(hm(m));return a;}
  function nslots(dur){return Math.ceil(dur/30);}
  var API="https://script.google.com/macros/s/AKfycbwhr5F0dHJutBKcYdnkCpaFCwGAQ1BDt9Ip_jQmpXzyvBcdDIJ4sJY8EGbijFKcm0ZP/exec",D={appts:[],blockedDays:[],blockedSlots:[]},PW=null,onch=null;
  function load(){return D;}
  function save(){}
  function post(o){if(PW&&o.action!=="book")o.password=PW;return fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(o)}).then(function(r){return r.json();});}
  function sync(){
    var p=PW?post({action:"list"}):fetch(API+"?t="+Date.now()).then(function(r){return r.json();});
    return p.then(function(r){
      if(!r||!r.ok)throw new Error(r&&r.error||"fail");
      if(PW){D={appts:r.appts.map(function(a){a.dur=+a.dur;a.created=+a.created;return a;}),blockedDays:r.blockedDays,blockedSlots:r.blockedSlots};}
      else{D={appts:r.occupied.map(function(a,i){return {id:"o"+i,branch:a.branch,date:a.date,time:a.time,dur:+a.dur,status:"active"};}),blockedDays:r.blockedDays,blockedSlots:r.blockedSlots};}
      if(onch)onch();return D;});
  }
  function login(pw){PW=pw;return post({action:"list"}).then(function(r){if(!r||!r.ok){PW=null;return r&&r.error==="locked"?"locked":false;}try{sessionStorage.setItem("ib_pw",pw);}catch(e){}return true;});}
  function resume(){var p=null;try{p=sessionStorage.getItem("ib_pw");}catch(e){}if(!p)return Promise.resolve(false);return login(p);}
  function mut(o,local){if(local)local();if(onch)onch();return post(o).then(function(r){return sync().then(function(){return r;});},function(){return sync().then(function(){return {ok:false,error:"net"};});});}
  function add(o){return post({action:"book",branch:o.branch,svc:o.svc,date:o.date,time:o.time,name:o.name,phone:o.phone}).then(function(r){
    if(!r||!r.ok)return {error:r&&r.error||"server"};
    return {id:r.id,ref:r.ref,branch:o.branch,svc:o.svc,svcName:r.svcName,dur:r.dur,price:r.price,date:o.date,time:o.time,name:o.name,phone:o.phone,status:"active"};
  },function(){return {error:"net"};});}
  function cancel(id){return mut({action:"cancel",id:id},function(){D.appts.forEach(function(a){if(a.id===id)a.status="cancelled";});});}
  function resched(id,date,time){return mut({action:"reschedule",id:id,date:date,time:time},function(){D.appts.forEach(function(a){if(a.id===id){a.date=date;a.time=time;}});});}
  function toggleSlot(b,date,t){var k=b+"|"+date+"@"+t,i=D.blockedSlots.indexOf(k);return mut({action:i>-1?"unblock":"block",kind:"slot",branch:b,date:date,time:t},function(){if(i>-1)D.blockedSlots.splice(i,1);else D.blockedSlots.push(k);});}
  function toggleDay(b,date){var k=b+"|"+date,i=D.blockedDays.indexOf(k);return mut({action:i>-1?"unblock":"block",kind:"day",branch:b,date:date},function(){if(i>-1)D.blockedDays.splice(i,1);else D.blockedDays.push(k);});}
  function slotState(d,b,date,time,ignoreId){
    if(d.blockedDays.indexOf(b+"|"+date)>-1)return "blocked";
    if(d.blockedSlots.indexOf(b+"|"+date+"@"+time)>-1)return "blocked";
    var m=mins(time);
    for(var i=0;i<d.appts.length;i++){var a=d.appts[i];if(a.status!=="active"||a.branch!==b||a.date!==date||a.id===ignoreId)continue;
      var s=mins(a.time),e=s+nslots(a.dur)*30;if(m>=s&&m<e)return "booked";}
    return "free";
  }
  function fits(d,b,date,time,dur,ignoreId){var n=nslots(dur),m=mins(time),end=mins(branch(b).close)+30;if(m+n*30>end)return false;
    for(var i=0;i<n;i++){if(slotState(d,b,date,hm(m+i*30),ignoreId)!=="free")return false;}return true;}
  function waLink(phone,text){var p=phone.replace(/\D/g,"");if(p.indexOf("0")===0)p="2"+p;return "https://wa.me/"+p+"?text="+encodeURIComponent(text);}
  return {DOW:DOW,MON:MON,DOCTOR:DOCTOR,BRANCHES:BRANCHES,pad:pad,dstr:dstr,pdate:pdate,label:label,mins:mins,hm:hm,branch:branch,service:service,times:times,nslots:nslots,load:load,sync:sync,login:login,resume:resume,onchange:function(f){onch=f;},add:add,cancel:cancel,resched:resched,toggleSlot:toggleSlot,toggleDay:toggleDay,slotState:slotState,fits:fits,waLink:waLink};
})();
