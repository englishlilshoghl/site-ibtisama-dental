/* Demo data layer: stores in this browser only (localStorage). In a client copy it is swapped for a real backend (Google Apps Script + Google Sheet). All names, prices and times here are fake sample data. */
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
  function seed(){
    var t=new Date();t.setHours(0,0,0,0);
    function day(n){var d=new Date(t.getTime()+n*86400000);if(d.getDay()===5)d=new Date(d.getTime()+86400000);return dstr(d);}
    var r=[["سلمى حسن","01011112222","maadi","exam","15:00",0],["كريم عادل","01022223333","maadi","clean","17:30",0],["منى فوزي","01033334444","nasr","surg","13:00",0],["ياسر نبيل","01044445555","maadi","follow","14:30",1],["هدى سمير","01055556666","nasr","exam","15:30",1],["عمر خالد","01066667777","maadi","surg","19:00",2]];
    return {appts:r.map(function(x,i){var sv=service(x[2],x[3]);return {id:"s"+i,ref:"EB-"+(2001+i),branch:x[2],svc:x[3],svcName:sv.name,dur:sv.dur,price:sv.price,date:day(x[5]),time:x[4],name:x[0],phone:x[1],status:"active",created:Date.now()-i*3600000,seed:1};}),blockedDays:[],blockedSlots:[]};
  }
  function load(){var d;try{d=JSON.parse(localStorage.getItem(K));}catch(e){}if(!d||!d.appts){d=seed();save(d);}return d;}
  function save(d){try{localStorage.setItem(K,JSON.stringify(d));}catch(e){}}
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
  function add(o){var d=load();var sv=service(o.branch,o.svc);if(!fits(d,o.branch,o.date,o.time,sv.dur))return null;
    var ref="EB-"+Math.floor(3000+Math.random()*6999);
    var a={id:"a"+Date.now(),ref:ref,branch:o.branch,svc:sv.id,svcName:sv.name,dur:sv.dur,price:sv.price,date:o.date,time:o.time,name:o.name,phone:o.phone,status:"active",created:Date.now()};
    d.appts.push(a);save(d);return a;}
  function upd(id,fn){var d=load();d.appts.forEach(function(a){if(a.id===id)fn(a,d);});save(d);}
  function waLink(phone,text){var p=phone.replace(/\D/g,"");if(p.indexOf("0")===0)p="2"+p;return "https://wa.me/"+p+"?text="+encodeURIComponent(text);}
  function reset(){try{localStorage.removeItem(K);}catch(e){}return load();}
  return {DOW:DOW,MON:MON,DOCTOR:DOCTOR,BRANCHES:BRANCHES,pad:pad,dstr:dstr,pdate:pdate,label:label,mins:mins,hm:hm,branch:branch,service:service,times:times,nslots:nslots,load:load,save:save,slotState:slotState,fits:fits,add:add,upd:upd,waLink:waLink,reset:reset};
})();
