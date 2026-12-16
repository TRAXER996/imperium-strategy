(() => {
  "use strict";
  const KEY = "imperium_rise_v1";
  const MAX_LEVEL = 5;
  const catalog = {
    factory: {name:"Металлургический завод", type:"ПРОМЫШЛЕННОСТЬ", icon:"▥", className:"factory", description:"Производит металл для развития инфраструктуры.", cost:1000, metal:120, income:{metal:18}, xp:60},
    power: {name:"Электростанция", type:"ЭНЕРГЕТИКА", icon:"ϟ", className:"power", description:"Обеспечивает энергией растущие города.", cost:850, metal:80, income:{energy:30}, xp:55},
    farm: {name:"Агрокомплекс", type:"АГРОСЕКТОР", icon:"⌂", className:"farm", description:"Поддерживает экономику и снабжение государства.", cost:700, metal:60, income:{credits:22}, xp:50},
    lab: {name:"Научный центр", type:"НАУКА И ТЕХНОЛОГИИ", icon:"⌬", className:"lab", description:"Генерирует научные данные для новых технологий.", cost:1200, metal:150, income:{science:8}, xp:75},
    trade: {name:"Торговый комплекс", type:"ТОРГОВЛЯ", icon:"⇄", className:"trade", description:"Развивает внутренний рынок и приносит кредиты.", cost:1500, metal:100, income:{credits:45}, xp:70}
  };
  const initial = {nation:"Новая Республика",credits:2500,energy:850,metal:420,science:120,xp:120,buildings:{factory:0,power:0,farm:0,lab:0,trade:0},research:{production:false},lastTick:Date.now(),log:[{title:"Государство основано",detail:"Вы заняли место на карте мира.",time:"СЕЙЧАС"}],territories:{capital:true},surveyed:{}};
  let state = load();
  const $ = id => document.getElementById(id);
  function load(){
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (!saved) return structuredClone(initial);
      return {...initial,...saved,buildings:{...initial.buildings,...(saved.buildings||{})},research:{...initial.research,...(saved.research||{})}};
    } catch { return structuredClone(initial); }
  }
  function save(){state.lastTick=Date.now();localStorage.setItem(KEY,JSON.stringify(state));}
  function fmt(n){return Math.floor(n).toLocaleString("ru-RU");}
  function multiplier(){return state.research.production?1.15:1;}
  function hourly(){
    const total={credits:12,energy:0,metal:0,science:0};
    Object.entries(catalog).forEach(([key,b])=>{
      const level=state.buildings[key]||0;
      Object.entries(b.income).forEach(([resource,amount])=>total[resource]+=amount*level*multiplier());
    });
    return total;
  }
  function levelCost(key){
    const b=catalog[key], level=state.buildings[key]||0, factor=Math.pow(1.65,level);
    return {credits:Math.floor(b.cost*factor),metal:Math.floor(b.metal*factor)};
  }
  function addLog(title,detail){
    state.log.unshift({title,detail,time:"СЕЙЧАС"});
    state.log=state.log.slice(0,6);renderLog();save();
  }
  function toast(message){
    const el=$("toast");el.textContent=message;el.classList.add("show");
    clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2400);
  }
  function applyElapsed(){
    const now=Date.now(),seconds=Math.max(0,Math.min((now-(state.lastTick||now))/1000,60*60*24*30)),rate=hourly();
    Object.keys(rate).forEach(key=>state[key]+=rate[key]*seconds/3600);
    state.lastTick=now;save();
  }
  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function renderBuildings(){
    $("buildingGrid").innerHTML=Object.entries(catalog).map(([key,b])=>{
      const level=state.buildings[key]||0, cost=levelCost(key), production=Object.entries(b.income).map(([r,v])=>"+"+fmt(v*multiplier())+" "+({credits:"₡",energy:"ϟ",metal:"◆",science:"⌬"}[r])+" / час").join(" · ");
      const resourceOk=state.credits>=cost.credits&&state.metal>=cost.metal;
      const buttonText=level===0?"Построить":"Улучшить до ур. "+(level+1);
      const costText=level>=MAX_LEVEL?"МАКСИМАЛЬНЫЙ УРОВЕНЬ":fmt(cost.credits)+" ₡ · "+fmt(cost.metal)+" ◆";
      return '<article class="building-card"><div class="building-visual '+b.className+'">'+b.icon+'</div><div class="building-info"><span class="building-type">'+b.type+'</span><h3>'+b.name+'</h3><p>'+b.description+'</p><div class="building-stats"><span>'+production+'</span><b>Ур. '+level+'/'+MAX_LEVEL+'</b></div><button class="build-button" data-building="'+key+'" '+(level>=MAX_LEVEL||!resourceOk?'disabled':'')+'>'+buttonText+'<span>'+costText+'</span></button></div></article>';
    }).join("");
  }
  function renderLog(){
    $("activityLog").innerHTML=state.log.map(item=>'<div class="activity-item"><i></i><span><b>'+escapeHtml(item.title)+'</b><small>'+escapeHtml(item.detail)+'</small></span><time>'+escapeHtml(item.time)+'</time></div>').join("");
  }
  function render(){
    $("nationName").textContent=state.nation;
    $("credits").textContent=fmt(state.credits);$("energy").textContent=fmt(state.energy);$("metal").textContent=fmt(state.metal);$("science").textContent=fmt(state.science);$("scienceMetric").textContent=fmt(state.science);
    const rate=hourly();$("creditsRate").textContent="+"+fmt(rate.credits)+" / час";
    const nationLevel=Math.min(20,1+Math.floor(state.xp/500));const levelXp=state.xp%500;
    const levelNode=document.querySelector(".territory-footer > div:first-child strong");if(levelNode)levelNode.innerHTML=nationLevel+" <span>/ 20</span>";
    $("xpText").textContent=fmt(levelXp)+" / 500 XP";$("xpBar").style.width=(levelXp/5)+"%";
    renderBuildings();
    $("researchButton").disabled=state.research.production||state.science<100||(state.buildings.lab||0)<1;
    $("researchButton").textContent=state.research.production?"Исследование завершено":((state.buildings.lab||0)<1?"Нужен научный центр":"Изучить · 100 науки");
    if(state.research.production)$("researchNote").textContent="Технология изучена. Производство всех предприятий увеличено на 15%.";
    else if((state.buildings.lab||0)<1)$("researchNote").textContent="Сначала постройте научный центр. Он откроет доступ к исследованиям.";
    else $("researchNote").textContent="Научный центр работает. Доступно исследование: эффективное производство.";
    renderLog();
  }
  function build(key){
    const b=catalog[key];if(!b)return;
    const level=state.buildings[key]||0;
    if(level>=MAX_LEVEL){toast("Здание уже достигло максимального уровня.");return;}
    const cost=levelCost(key);
    if(state.credits<cost.credits||state.metal<cost.metal){toast("Недостаточно ресурсов. Дождитесь производства или развивайте экономику.");return;}
    state.credits-=cost.credits;state.metal-=cost.metal;state.buildings[key]=level+1;state.xp+=b.xp+level*20;
    const action=level===0?"Построено: ":"Улучшено: ";
    addLog(action+b.name,"Уровень "+(level+1)+". Производство предприятия увеличено.");
    render();toast(level===0?"Предприятие построено. Производство запущено!":"Уровень здания повышен!");
  }
  $("buildingGrid").addEventListener("click",event=>{
    const button=event.target.closest("[data-building]");
    if(button&&!button.disabled)build(button.dataset.building);
  });
  $("researchButton").addEventListener("click",()=>{
    if(state.research.production||state.science<100||(state.buildings.lab||0)<1){toast((state.buildings.lab||0)<1?"Для исследований нужен научный центр.":"Недостаточно науки.");return;}
    state.science-=100;state.research.production=true;state.xp+=100;
    addLog("Исследование завершено","Открыта технология «Эффективное производство». Доход всех предприятий увеличен на 15%.");
    render();toast("Новая технология изучена!");
  });
  $("renameButton").addEventListener("click",()=>{
    const name=prompt("Введите название вашего государства:",state.nation);
    if(name&&name.trim()){state.nation=name.trim().slice(0,32);addLog("Изменено название государства","Теперь ваша страна называется «"+state.nation+"».");render();}
  });
  $("expandButton").addEventListener("click",()=>toast("Расширение карты появится после создания общего игрового мира."));
  $("profileButton").addEventListener("click",()=>toast("Регистрация и профиль подключим на заключительном этапе."));
  document.querySelectorAll(".bottom-nav a").forEach(a=>a.addEventListener("click",()=>{
    document.querySelectorAll(".bottom-nav a").forEach(x=>x.classList.remove("active"));a.classList.add("active");
  }));
  
  const regionInfo={
    north:{name:"Северный регион",description:"Лесные массивы, залежи угля и ограниченная дорожная сеть.",population:"2 180",feature:"Лес · уголь"},
    capital:{name:"Столичный регион",description:"Административный и промышленный центр державы.",population:"12 450",feature:"Столица · инфраструктура"},
    east:{name:"Восточный регион",description:"Торговые пути и выход к речному транспортному коридору.",population:"3 760",feature:"Торговля · река"},
    south:{name:"Южный регион",description:"Сельскохозяйственные земли и площадки для будущих поселений.",population:"1 940",feature:"Плодородные земли"},
    west:{name:"Западные земли",description:"Пограничная территория с залежами строительного камня.",population:"860",feature:"Камень · граница"}
  };
  let selectedRegion="capital";
  const regionCosts={north:{credits:1800,metal:250},east:{credits:2400,metal:320},south:{credits:1500,metal:220},west:{credits:2100,metal:300}};
  function selectRegion(key){
    const info=regionInfo[key];if(!info)return;
    selectedRegion=key;
    document.querySelectorAll(".map-regions path").forEach(p=>{p.classList.toggle("selected",p.dataset.region===key);p.classList.toggle("owned",!!state.territories[p.dataset.region]);});
    $("regionName").textContent=info.name;$("regionDescription").textContent=info.description;
    $("regionPopulation").textContent=info.population;$("regionFeature").textContent=info.feature;
    const owned=!!state.territories[key],surveyed=!!state.surveyed[key];
    $("regionControl").textContent=owned?state.nation:(surveyed?"Свободная территория · изучена":"Неизвестная территория");
    $("regionPrimaryAction").textContent=owned?"Открыть управление":"Присоединить регион";
    $("regionPrimaryAction").disabled=!owned&&(!surveyed||key==="capital");
    $("regionSecondaryAction").textContent=surveyed?"Разведка завершена":"Провести разведку";
    $("regionSecondaryAction").disabled=owned||surveyed;
    $("mapActionNote").textContent=owned?"Регион под вашим контролем. Управляйте его развитием.":surveyed?"Регион изучен. Можно оплатить присоединение.":"Разведка откроет сведения и позволит претендовать на регион.";
  }
  document.querySelectorAll(".map-regions path").forEach(path=>path.addEventListener("click",()=>selectRegion(path.dataset.region)));
  $("regionSecondaryAction").addEventListener("click",()=>{
    const key=selectedRegion;if(state.territories[key]||state.surveyed[key])return;
    const cost={credits:350,metal:35};
    if(state.credits<cost.credits||state.metal<cost.metal){toast("Для разведки нужно 350 кредитов и 35 металла.");return;}
    state.credits-=cost.credits;state.metal-=cost.metal;state.surveyed[key]=true;
    addLog("Разведан регион: "+regionInfo[key].name,"Обнаружены местные ресурсы и свободная территория.");
    render();selectRegion(key);toast("Разведка завершена. Регион доступен для присоединения.");
  });
  $("regionPrimaryAction").addEventListener("click",()=>{
    const key=selectedRegion;
    if(state.territories[key]){ $("mapActionNote").textContent="Управление регионом: стройка, налоги и инфраструктура будут доступны в следующем модуле.";toast("Открыто управление регионом.");return; }
    if(!state.surveyed[key]){toast("Сначала проведите разведку.");return;}
    const cost=regionCosts[key];
    if(state.credits<cost.credits||state.metal<cost.metal){toast("Недостаточно ресурсов для присоединения региона.");return;}
    state.credits-=cost.credits;state.metal-=cost.metal;state.territories[key]=true;state.xp+=120;
    addLog("Присоединён регион: "+regionInfo[key].name,"Территория вошла в состав государства. Теперь она находится под вашим контролем.");
    render();selectRegion(key);toast("Регион присоединён к государству!");
  });
  const cityInfo={
    "capital-city":{title:"Столица",detail:"Административный центр. Здесь расположено правительство и основные службы.",region:"capital"},
    port:{title:"Новый порт",detail:"Торговый узел у речного коридора. Потенциал для внешней торговли.",region:"east"},
    industrial:{title:"Промышленный узел",detail:"Промышленная площадка. Подходит для металлургии и энергетики.",region:"south"},
    mine:{title:"Северный рудник",detail:"Месторождение полезных ископаемых. Для разработки требуется контроль над регионом.",region:"north"}
  };
  document.querySelectorAll(".map-poi").forEach(node=>node.addEventListener("click",event=>{
    event.stopPropagation();const city=cityInfo[node.dataset.city];if(!city)return;
    selectRegion(city.region);$("regionName").textContent=city.title;
    $("regionDescription").textContent=city.detail;
    $("regionFeature").textContent="Городской объект";
    $("mapActionNote").textContent=state.territories[city.region]?"Объект доступен для управления.":"Сначала получите контроль над регионом.";
  }));
  document.querySelectorAll(".map-poi").forEach(node=>node.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();node.click();}}));
  let mapZoom=1;
  $("mapPlus").addEventListener("click",()=>{mapZoom=Math.min(1.5,mapZoom+.1);document.querySelector(".map-svg").style.transform="scale("+mapZoom+")";});
  $("mapMinus").addEventListener("click",()=>{mapZoom=Math.max(.85,mapZoom-.1);document.querySelector(".map-svg").style.transform="scale("+mapZoom+")";});
  selectRegion("capital");

  applyElapsed();render();
  setInterval(()=>{applyElapsed();render();},10000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){applyElapsed();render();}});
})();