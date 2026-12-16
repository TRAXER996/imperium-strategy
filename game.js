(() => {
  "use strict";
  const KEY = "imperium_rise_v1";
  const catalog = {
    factory: {name:"Металлургический завод", cost:1000, metal:120, income:{metal:18}, xp:60},
    power: {name:"Электростанция", cost:850, metal:80, income:{energy:30}, xp:55},
    farm: {name:"Агрокомплекс", cost:700, metal:60, income:{credits:22}, xp:50}
  };
  const initial = {nation:"Новая Республика",credits:2500,energy:850,metal:420,science:120,xp:120,buildings:{factory:0,power:0,farm:0},research:{production:false},lastTick:Date.now(),log:[{title:"Государство основано",detail:"Вы заняли место на карте мира.",time:"СЕЙЧАС"}]};
  let state = load();
  const $ = id => document.getElementById(id);
  function load(){
    try { const saved = JSON.parse(localStorage.getItem(KEY)); return saved ? {...initial,...saved,buildings:{...initial.buildings,...saved.buildings},research:{...initial.research,...saved.research}} : structuredClone(initial); }
    catch { return structuredClone(initial); }
  }
  function save(){ state.lastTick=Date.now(); localStorage.setItem(KEY,JSON.stringify(state)); }
  function fmt(n){return Math.floor(n).toLocaleString("ru-RU");}
  function hourly(){return {credits:12+state.buildings.farm*22*(state.research.production?1.1:1),energy:state.buildings.power*30,metal:state.buildings.factory*18};}
  function addLog(title,detail){state.log.unshift({title,detail,time:"СЕЙЧАС"});state.log=state.log.slice(0,5);renderLog();save();}
  function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2400);}
  function applyElapsed(){const now=Date.now();const seconds=Math.max(0,Math.min((now-(state.lastTick||now))/1000,60*60*24*30));const rate=hourly();state.credits+=rate.credits*seconds/3600;state.energy+=rate.energy*seconds/3600;state.metal+=rate.metal*seconds/3600;state.lastTick=now;save();}
  function renderLog(){$("activityLog").innerHTML=state.log.map(item=>'<div class="activity-item"><i></i><span><b>'+escapeHtml(item.title)+'</b><small>'+escapeHtml(item.detail)+'</small></span><time>'+escapeHtml(item.time)+'</time></div>').join("");}
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function render(){
    $("nationName").textContent=state.nation;
    $("credits").textContent=fmt(state.credits);$("energy").textContent=fmt(state.energy);$("metal").textContent=fmt(state.metal);$("science").textContent=fmt(state.science);$("scienceMetric").textContent=fmt(state.science);
    const rate=hourly();$("creditsRate").textContent="+"+fmt(rate.credits)+" / час";
    $("xpText").textContent=fmt(state.xp)+" / 500 XP";$("xpBar").style.width=Math.min(100,state.xp/5)+"%";
    document.querySelectorAll("[data-building]").forEach(btn=>{const key=btn.dataset.building,b=catalog[key],owned=state.buildings[key];btn.innerHTML=owned?"Построено: "+owned+" <span>Улучшения скоро</span>":"Построить <span>"+fmt(b.cost)+" ₡ · "+fmt(b.metal)+" ◆</span>";btn.disabled=owned>0||state.credits<b.cost||state.metal<b.metal;});
    $("researchButton").disabled=state.research.production||state.science<100;
    $("researchButton").textContent=state.research.production?"Исследование завершено": "Изучить · 100 науки";
    if(state.research.production)$("researchNote").textContent="Технология изучена. Доход кредитов от агрокомплексов увеличен на 10%.";
    renderLog();
  }
  function build(key){
    const b=catalog[key];if(!b)return;
    if(state.buildings[key]>0){toast("Улучшения этого здания появятся в следующем обновлении.");return;}
    if(state.credits<b.cost||state.metal<b.metal){toast("Недостаточно ресурсов для строительства.");return;}
    state.credits-=b.cost;state.metal-=b.metal;state.buildings[key]++;state.xp+=b.xp;
    addLog("Построено: "+b.name,"Предприятие введено в эксплуатацию и начало производство.");
    render();toast("Строительство завершено. Производство запущено!");
  }
  document.querySelectorAll("[data-building]").forEach(btn=>btn.addEventListener("click",()=>build(btn.dataset.building)));
  $("researchButton").addEventListener("click",()=>{if(state.research.production||state.science<100)return;state.science-=100;state.research.production=true;state.xp+=80;addLog("Исследование завершено","Открыта технология «Эффективное производство»." );render();toast("Новая технология изучена!");});
  $("renameButton").addEventListener("click",()=>{const name=prompt("Введите название вашего государства:",state.nation);if(name&&name.trim()){state.nation=name.trim().slice(0,32);addLog("Изменено название государства","Теперь ваша страна называется «"+state.nation+"».");render();}});
  $("expandButton").addEventListener("click",()=>toast("Расширение карты появится после подключения общего игрового мира."));
  $("profileButton").addEventListener("click",()=>toast("Профиль и регистрация будут подключены на следующем этапе."));
  document.querySelectorAll(".bottom-nav a").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".bottom-nav a").forEach(x=>x.classList.remove("active"));a.classList.add("active");}));
  applyElapsed();render();
  setInterval(()=>{applyElapsed();render();},10000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){applyElapsed();render();}});
})();