/* Demo data layer: stores in this browser only (localStorage). Swapped for a real backend (Google Apps Script + Sheet) in a client copy. */
window.IB=(function(){
  var K="ib_db_v1";
  var DOW=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  var MON=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  function pad(n){return n<10?"0"+n:""+n;}
  function dstr(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
  function pdate(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
  function label(s){var d=pdate(s);return DOW[d.getDay()]+" "+d.getDate()+" "+MON[d.getMonth()];}
  function times(){var a=[];for(var m=840;m<=1290;m+=30){a.push(pad(Math.floor(m/60))+":"+pad(m%60));}return a;}
  function seed(){
    var t=new Date();t.setHours(0,0,0,0);
    function day(n){var d=new Date(t.getTime()+n*86400000);if(d.getDay()===5)d=new Date(d.getTime()+86400000);return dstr(d);}
    var names=[["سلمى حسن","01011112222","كشف واستشارة","15:00",0],["كريم عادل","01022223333","تنظيف وتبييض","17:30",0],["منى فوزي","01033334444","حشو وعلاج عصب","19:00",0],["ياسر نبيل","01044445555","كشف واستشارة","14:30",1],["هدى سمير","01055556666","تقويم وتجميل","20:00",1],["عمر خالد","01066667777","تنظيف وتبييض","16:00",2]];
    var a=names.map(function(r,i){return {id:"s"+i,ref:"EB-"+(2001+i),svc:r[2],date:day(r[4]),time:r[3],name:r[0],phone:r[1],status:"active",created:Date.now()-i*3600000,seed:1};});
    return {appts:a,blockedDays:[],blockedSlots:[],log:[]};
  }
  function load(){var d;try{d=JSON.parse(localStorage.getItem(K));}catch(e){}if(!d||!d.appts){d=seed();save(d);}return d;}
  function save(d){try{localStorage.setItem(K,JSON.stringify(d));}catch(e){}}
  function slotState(d,date,time){
    if(d.blockedDays.indexOf(date)>-1)return "blocked";
    if(d.blockedSlots.indexOf(date+"@"+time)>-1)return "blocked";
    for(var i=0;i<d.appts.length;i++){var a=d.appts[i];if(a.status==="active"&&a.date===date&&a.time===time)return "booked";}
    return "free";
  }
  function add(o){var d=load();if(slotState(d,o.date,o.time)!=="free")return null;
    var ref="EB-"+Math.floor(3000+Math.random()*6999);
    var a={id:"a"+Date.now(),ref:ref,svc:o.svc,date:o.date,time:o.time,name:o.name,phone:o.phone,status:"active",created:Date.now()};
    d.appts.push(a);d.log.push({t:Date.now(),k:"new",ref:ref});save(d);return a;}
  function upd(id,fn){var d=load();d.appts.forEach(function(a){if(a.id===id)fn(a,d);});save(d);}
  function waLink(phone,text){var p=phone.replace(/\D/g,"");if(p.indexOf("0")===0)p="2"+p;return "https://wa.me/"+p+"?text="+encodeURIComponent(text);}
  function reset(){try{localStorage.removeItem(K);}catch(e){}return load();}
  return {DOW:DOW,MON:MON,pad:pad,dstr:dstr,pdate:pdate,label:label,times:times,load:load,save:save,slotState:slotState,add:add,upd:upd,waLink:waLink,reset:reset};
})();
