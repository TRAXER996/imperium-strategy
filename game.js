(() => {
  "use strict";
  const KEY = "imperium_rise_v1";
  const MAX_LEVEL = 5;
  const catalog = {
    factory: {name:"Металлургический завод", type:"ПРОМЫШЛЕННОСТЬ", icon:"▥", className:"factory", description:"Производит металл для развития инфраструктуры.", cost:1000, metal:120, income:{metal:18}, xp:60},
    power: {name:"Электростанция", type:"ЭНЕРГЕТИКА", icon:"ϟ", className:"power", description:"Обеспечивает энергией растущие города.", cost:850, metal:80, income:{energy:30}, xp:55},
    farm: {name:"Агрокомплекс", type:"АГРОСЕКТОР", icon:"⌂", className:"farm", description:"Производит продовольствие для населения и снабжения городов.", cost:700, metal:60, income:{food:65}, xp:50},
    lab: {name:"Научный центр", type:"НАУКА И ТЕХНОЛОГИИ", icon:"⌬", className:"lab", description:"Генерирует научные данные для новых технологий.", cost:1200, metal:150, income:{science:8}, xp:75},
    trade: {name:"Торговый комплекс", type:"ТОРГОВЛЯ", icon:"⇄", className:"trade", description:"Развивает внутренний рынок и приносит кредиты.", cost:1500, metal:100, income:{credits:45}, xp:70},
    coalMine: {name:"Угольный разрез", type:"ДОБЫЧА СЫРЬЯ", icon:"⬟", className:"mine", description:"Добывает уголь. Нужен угольный пласт.", cost:900, metal:90, income:{coal:16}, xp:55, resourceRequired:"Уголь"},
    oilRig: {name:"Нефтяная вышка", type:"ДОБЫЧА СЫРЬЯ", icon:"♨", className:"oil", description:"Добывает нефть из местного месторождения.", cost:1500, metal:120, income:{oil:12}, xp:80, resourceRequired:"Нефть"},
    sawmill: {name:"Лесопильный комплекс", type:"ЛЕСНАЯ ПРОМЫШЛЕННОСТЬ", icon:"♣", className:"sawmill", description:"Заготавливает и перерабатывает местную древесину.", cost:800, metal:70, income:{wood:18}, xp:50, resourceRequired:"Древесина"}
  };
  const initial = {nation:"Новая Республика",credits:2500,energy:850,metal:420,food:4500,coal:500,oil:0,wood:250,science:120,xp:120,stability:94,taxPolicy:"normal",army:{infantry:0,armor:0,artillery:0,garrisons:{},moving:[]},buildings:{factory:0,power:0,farm:0,lab:0,trade:0,coalMine:0,oilRig:0,sawmill:0},research:{production:false},lastTick:Date.now(),log:[{title:"Государство основано",detail:"Вы заняли место на карте мира.",time:"СЕЙЧАС"}],territories:{capital:true},surveyed:{}};
  let state = load();
  const $ = id => document.getElementById(id);
  function freshProvinces(){
    const populations={north:2180,capital:12450,east:3760,south:1940,west:860};
    const out={};Object.keys(populations).forEach(k=>out[k]={buildings:{...initial.buildings},population:populations[k],infrastructure:k==="capital"?3:1,development:{road:k==="capital"?2:0,urban:k==="capital"?2:0,fort:0}});return out;
  }
  function load(){
    try {
      const saved=JSON.parse(localStorage.getItem(KEY));
      if(!saved){const fresh=structuredClone(initial);fresh.provinces=freshProvinces();return fresh;}
      const merged={...initial,...saved,buildings:{...initial.buildings,...(saved.buildings||{})},research:{...initial.research,...(saved.research||{})}};
      merged.provinces={...freshProvinces(),...(saved.provinces||{})};
      Object.keys(merged.provinces).forEach(k=>{
        const defaults=freshProvinces()[k];
        merged.provinces[k]={...defaults,...merged.provinces[k],buildings:{...initial.buildings,...(merged.provinces[k]?.buildings||{})},development:{road:0,urban:0,fort:0,...(merged.provinces[k]?.development||{})}};
      });
      merged.food=Number.isFinite(merged.food)?merged.food:4500;
      merged.stability=Number.isFinite(merged.stability)?merged.stability:94;
      merged.taxPolicy=merged.taxPolicy||"normal";
      merged.army={infantry:0,armor:0,artillery:0,garrisons:{},...(saved.army||{})};
      merged.army.garrisons={...(saved.army?.garrisons||{})};
      merged.army.moving=Array.isArray(saved.army?.moving)?saved.army.moving:[];
      if(!saved.provinces)merged.provinces.capital.buildings={...merged.buildings};
      return merged;
    } catch {const fresh=structuredClone(initial);fresh.provinces=freshProvinces();return fresh;}
  }
  function save(){state.lastTick=Date.now();localStorage.setItem(KEY,JSON.stringify(state));}
  function fmt(n){return Math.floor(n).toLocaleString("ru-RU");}
  function multiplier(){return state.research.production?1.15:1;}
  function provinceBuildings(key){return state.provinces?.[key]?.buildings||initial.buildings;}
  function totalBuildingLevel(key){return Object.entries(state.provinces||{}).reduce((sum,[province,p])=>sum+(state.territories?.[province]?(p.buildings?.[key]||0):0),0);}
  function economyFlow(){
    const total={credits:0,energy:0,metal:0,food:0,coal:0,oil:0,wood:0,science:0,maintenance:0,population:0,workers:0,buildingLevels:0};
    const taxFactor={low:.65,normal:1,high:1.45}[state.taxPolicy]||1;
    Object.entries(state.provinces||{}).forEach(([provinceKey,p])=>{
      if(!state.territories?.[provinceKey])return;
      total.population+=p.population||0;
      const buildings=p.buildings||{};
      Object.entries(catalog).forEach(([key,b])=>{
        const level=buildings[key]||0;total.buildingLevels+=level;
        Object.entries(b.income).forEach(([resource,amount])=>total[resource]+=amount*level*multiplier());
      });
      const levels=Object.values(buildings).reduce((a,v)=>a+v,0);
      const dev=p.development||{};total.maintenance+=levels*.75+(dev.road||0)*.35+(dev.fort||0)*.5;total.credits+=(dev.urban||0)*2.5;total.workers+=levels*85+(dev.urban||0)*20;
    });
    total.credits+=12+(total.population/1000)*.8*taxFactor-total.maintenance-(total.population/1000)*.12;
    total.food-=(total.population/1000)*2.1;
    total.energy-=(total.population/1000)*1.15+total.buildingLevels*1.1;
    const army=state.army||{infantry:0,armor:0,artillery:0};
    total.credits-=(army.infantry||0)*.08+(army.armor||0)*.3+(army.artillery||0)*.2;
    total.food-=(army.infantry||0)*.06+(army.armor||0)*.12+(army.artillery||0)*.08;
    return total;
  }
  function hourly(){const f=economyFlow();return {credits:f.credits,energy:f.energy,metal:f.metal,food:f.food,coal:f.coal,oil:f.oil,wood:f.wood,science:f.science};}
  function levelCost(key){
    const b=catalog[key], level=provinceBuildings(selectedRegion)[key]||0, factor=Math.pow(1.65,level);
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
    const now=Date.now();processArmyMovements(now);const seconds=Math.max(0,Math.min((now-(state.lastTick||now))/1000,60*60*24*30));
    let remaining=seconds;
    while(remaining>0){
      const step=Math.min(remaining,3600),hours=step/3600,flow=economyFlow();
      ["credits","energy","metal","food","coal","oil","wood","science"].forEach(key=>{state[key]=Math.max(0,(state[key]||0)+(flow[key]||0)*hours);});
      if(state.food<=0||state.energy<=0||state.taxPolicy==="high")state.stability=Math.max(0,state.stability-(state.food<=0?1.8:state.energy<=0?.7:.025)*hours);
      else state.stability=Math.min(100,state.stability+.08*hours);
      if(state.food>0&&state.stability>65){
        Object.entries(state.provinces).forEach(([key,p])=>{if(state.territories[key])p.population=Math.max(0,(p.population||0)+(.002+(p.development?.urban||0)*.001)*hours);});
      }else if(state.food<=0){
        Object.entries(state.provinces).forEach(([key,p])=>{if(state.territories[key])p.population=Math.max(0,(p.population||0)-.000001*(p.population||0)*hours);});
      }
      remaining-=step;
    }
    state.lastTick=now;save();
  }
  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function renderBuildings(){
    const province=provinceBuildings(selectedRegion),owned=!!state.territories[selectedRegion];
    const heading=document.querySelector(".buildings-panel .panel-heading .muted");
    if(heading)heading.textContent=regionInfo[selectedRegion].name+" · "+(owned?"под вашим контролем":"нет контроля");
    $("buildingGrid").innerHTML=Object.entries(catalog).map(([key,b])=>{
      const level=province[key]||0,cost=levelCost(key),production=Object.entries(b.income).map(([r,v])=>(v>=0?"+":"−")+fmt(Math.abs(v*multiplier()))+" "+({credits:"₡",energy:"ϟ",metal:"◆",science:"⌬",food:"🍞",coal:"⬟",oil:"♨",wood:"♣"}[r])+" / час").join("");
      const resourceOk=state.credits>=cost.credits&&state.metal>=cost.metal;
      const depositOk=!b.resourceRequired||(regionInfo[selectedRegion]?.resources||"").includes(b.resourceRequired);
      const buttonText=level===0?"Построить":"Улучшить до ур. "+(level+1);
      const costText=level>=MAX_LEVEL?"МАКСИМАЛЬНЫЙ УРОВЕНЬ":fmt(cost.credits)+" ₡ · "+fmt(cost.metal)+" ◆";
      return '<article class="building-card"><div class="building-visual '+b.className+'">'+b.icon+'</div><div class="building-info"><span class="building-type">'+b.type+'</span><h3>'+b.name+'</h3><p>'+b.description+'</p><div class="building-stats"><span>'+production+'</span><b>Ур. '+level+'/'+MAX_LEVEL+'</b></div><button class="build-button" data-building="'+key+'" '+(!owned||level>=MAX_LEVEL||!resourceOk||!depositOk?'disabled':'')+'>'+(owned?(depositOk?buttonText:"Нет месторождения"):"Нет контроля")+'<span>'+costText+'</span></button></div></article>';
    }).join("");
  }
  function renderLog(){
    $("activityLog").innerHTML=state.log.map(item=>'<div class="activity-item"><i></i><span><b>'+escapeHtml(item.title)+'</b><small>'+escapeHtml(item.detail)+'</small></span><time>'+escapeHtml(item.time)+'</time></div>').join("");
  }
  function render(){
    $("nationName").textContent=state.nation;
    $("credits").textContent=fmt(state.credits);$("energy").textContent=fmt(state.energy);$("metal").textContent=fmt(state.metal);$("science").textContent=fmt(state.science);$("scienceMetric").textContent=fmt(state.science);
    if($("food"))$("food").textContent=fmt(state.food);
    const flow=economyFlow(),rate=hourly();
    ["coal","oil","wood"].forEach(k=>{if($(k))$(k).textContent=fmt(state[k]||0);if($(k+"Rate"))$(k+"Rate").textContent=(rate[k]>=0?"+":"")+fmt(rate[k])+" / час";});
    $("creditsRate").textContent=(rate.credits>=0?"+":"")+fmt(rate.credits)+" / час";
    if($("populationTotal"))$("populationTotal").textContent=fmt(flow.population);
    if($("employmentTotal"))$("employmentTotal").textContent=fmt(flow.workers);
    if($("foodBalance"))$("foodBalance").textContent=(flow.food>=0?"+":"")+fmt(flow.food)+" / час";
    if($("energyBalance"))$("energyBalance").textContent=(flow.energy>=0?"+":"")+fmt(flow.energy)+" / час";
    if($("maintenanceCost"))$("maintenanceCost").textContent=fmt(flow.maintenance)+" ₡ / час";
    if($("stabilityValue"))$("stabilityValue").textContent=fmt(state.stability)+"%";
    if($("taxPolicyLabel"))$("taxPolicyLabel").textContent=({low:"Низкие",normal:"Стандартные",high:"Высокие"}[state.taxPolicy]||"Стандартные");
    document.querySelectorAll("[data-tax]").forEach(b=>b.classList.toggle("active",b.dataset.tax===state.taxPolicy));
    const stabilityNode=$("stabilityBar");if(stabilityNode)stabilityNode.style.width=Math.max(0,Math.min(100,state.stability))+"%";
    const nationLevel=Math.min(20,1+Math.floor(state.xp/500));const levelXp=state.xp%500;
    const levelNode=document.querySelector(".territory-footer > div:first-child strong");if(levelNode)levelNode.innerHTML=nationLevel+" <span>/ 20</span>";
    $("xpText").textContent=fmt(levelXp)+" / 500 XP";$("xpBar").style.width=(levelXp/5)+"%";
    renderBuildings();renderArmy();renderProvinceManagement();
    if($("provinceBuildings"))$("provinceBuildings").textContent=Object.values(provinceBuildings(selectedRegion)).reduce((a,b)=>a+b,0)+" уровней зданий";
    const hasLab=totalBuildingLevel("lab")>0;
    $("researchButton").disabled=state.research.production||state.science<100||!hasLab;
    $("researchButton").textContent=state.research.production?"Исследование завершено":(!hasLab?"Нужен научный центр":"Изучить · 100 науки");
    if(state.research.production)$("researchNote").textContent="Технология изучена. Производство предприятий увеличено на 15%.";
    else if(!hasLab)$("researchNote").textContent="Постройте научный центр в любой своей провинции. Наука поступает в общий бюджет.";
    else $("researchNote").textContent="Научный центр работает. Доступно исследование: эффективное производство.";
    renderLog();
  }
  function build(key){
    const b=catalog[key];if(!b)return;
    if(b.resourceRequired&&!(regionInfo[selectedRegion]?.resources||"").includes(b.resourceRequired)){toast("В этой провинции нет подходящего месторождения.");return;}
    if(!state.territories[selectedRegion]){toast("Строительство возможно только на вашей территории.");return;}
    const province=state.provinces[selectedRegion];
    const level=province.buildings[key]||0;
    if(level>=MAX_LEVEL){toast("Здание уже достигло максимального уровня.");return;}
    const cost=levelCost(key);
    if(state.credits<cost.credits||state.metal<cost.metal){toast("Недостаточно ресурсов. Дождитесь производства или развивайте экономику.");return;}
    state.credits-=cost.credits;state.metal-=cost.metal;province.buildings[key]=level+1;state.buildings={...province.buildings};state.xp+=b.xp+level*20;
    const action=level===0?"Построено: ":"Улучшено: ";
    addLog(action+b.name,"Провинция: "+regionInfo[selectedRegion].name+". Уровень "+(level+1)+".");
    render();toast(level===0?"Предприятие построено. Производство запущено!":"Уровень здания повышен!");
  }
  $("quickBuildButton")?.addEventListener("click",()=>{const key=$("quickBuilding")?.value;if(key)build(key);});
  document.querySelectorAll("[data-settlement-build]").forEach(node=>node.addEventListener("click",()=>{
    const key=node.dataset.settlementBuild;
    if(key)build(key);
  }));
  $("buildingGrid").addEventListener("click",event=>{
    const button=event.target.closest("[data-building]");
    if(button&&!button.disabled)build(button.dataset.building);
  });
  document.querySelectorAll("[data-tax]").forEach(button=>button.addEventListener("click",()=>{
    state.taxPolicy=button.dataset.tax;
    addLog("Изменена налоговая политика",({low:"Низкие налоги: меньше доход, выше устойчивость.",normal:"Стандартные налоги: сбалансированный режим.",high:"Высокие налоги: больше доход, риск падения стабильности."}[state.taxPolicy]));
    render();toast("Налоговая политика обновлена.");
  }));
  function armyManpowerUsed(){return (state.army.infantry||0)*100+(state.army.armor||0)*30+(state.army.artillery||0)*45;}
  function armyManpowerAvailable(){return Math.floor(economyFlow().population*.08);}
  const unitCatalog={
    infantry:{name:"Пехотный батальон",credits:180,metal:15,food:40,manpower:100,units:100},
    armor:{name:"Бронетанковая рота",credits:600,metal:90,food:20,manpower:30,units:30},
    artillery:{name:"Артиллерийский дивизион",credits:450,metal:65,food:25,manpower:45,units:45}
  };
  function renderArmy(){
    const a=state.army,total=(a.infantry||0)+(a.armor||0)+(a.artillery||0);
    if($("armyTotal"))$("armyTotal").textContent=fmt(total);
    if($("armyManpower"))$("armyManpower").textContent=fmt(Math.max(0,armyManpowerAvailable()-armyManpowerUsed()));
    if($("armyGarrison"))$("armyGarrison").textContent=fmt(a.garrisons[selectedRegion]||0);
    document.querySelectorAll("[data-recruit]").forEach(button=>{
      const d=unitCatalog[button.dataset.recruit];
      const can=!!d&&!!state.territories[selectedRegion]&&state.credits>=d.credits&&state.metal>=d.metal&&state.food>=d.food&&armyManpowerAvailable()-armyManpowerUsed()>=d.manpower;
      button.disabled=!can;
    });
    const source=$("armyMoveSource"),countInput=$("armyMoveCount"),moveButton=$("armyMoveButton"),status=$("armyMoveStatus");
    if(source){const previous=source.value,available=Object.entries(state.army.garrisons||{}).filter(([key,count])=>state.territories[key]&&count>0);
      source.innerHTML=available.length?available.map(([key,count])=>"<option value=\""+key+"\">"+regionInfo[key].name+" · "+fmt(count)+" бойцов</option>").join(""):"<option value=\"\">Нет доступных гарнизонов</option>";
      if(available.some(([key])=>key===previous))source.value=previous;
    }
    const availableCount=source?.value?(state.army.garrisons[source.value]||0):0;
    if(countInput){countInput.max=availableCount||1;if(!countInput.value||Number(countInput.value)>availableCount)countInput.value=availableCount||1;}
    if(moveButton)moveButton.disabled=!source||!source.value||!state.territories[selectedRegion]||source.value===selectedRegion||availableCount<1;
    if(status){const active=(state.army.moving||[]).length;status.textContent=active?"В пути: "+active+" соединений. Время зависит от расстояния.":"Пункт назначения: "+regionInfo[selectedRegion].name+". Выберите исходный гарнизон.";}
    renderArmyRoutes();
  }
  function recruit(type){
    const d=unitCatalog[type];if(!d||!state.territories[selectedRegion]){toast("Набирать войска можно только в своей провинции.");return;}
    if(state.credits<d.credits||state.metal<d.metal||state.food<d.food){toast("Не хватает ресурсов для формирования подразделения.");return;}
    if(armyManpowerAvailable()-armyManpowerUsed()<d.manpower){toast("Недостаточно свободной рабочей силы для набора.");return;}
    state.credits-=d.credits;state.metal-=d.metal;state.food-=d.food;
    state.army[type]=(state.army[type]||0)+1;
    state.army.garrisons[selectedRegion]=(state.army.garrisons[selectedRegion]||0)+d.units;
    state.xp+=25;
    addLog("Сформировано подразделение",d.name+" размещён в провинции «"+regionInfo[selectedRegion].name+"».");
    render();toast("Подразделение сформировано.");
  }
  $("armyGrid").addEventListener("click",event=>{const b=event.target.closest("[data-recruit]");if(b&&!b.disabled)recruit(b.dataset.recruit);});
  function renderArmyRoutes(){
    const layer=document.getElementById("armyRoutes");if(!layer)return;
    const routes=(state.army.moving||[]).map(m=>{const a=mapGridPos[m.from],b=mapGridPos[m.to];if(!a||!b)return "";return '<path d="M'+a.x.toFixed(1)+" "+a.y.toFixed(1)+" L"+b.x.toFixed(1)+" "+b.y.toFixed(1)+'" class="army-route-line"/><circle cx="'+b.x.toFixed(1)+'" cy="'+b.y.toFixed(1)+'" r="5" class="army-route-destination"/>';}).join("");
    const garrisons=Object.entries(state.army.garrisons||{}).filter(([key,n])=>n>0&&mapGridPos[key]).map(([key,n])=>{const p=mapGridPos[key];return '<g class="army-map-marker" data-region="'+key+'" transform="translate('+p.x.toFixed(1)+' '+(p.y+11).toFixed(1)+')"><circle r="10"/><text y="3.5">'+(n>9999?Math.floor(n/1000)+"k":n)+'</text></g>';}).join("");
    layer.innerHTML=routes+garrisons;
    layer.querySelectorAll(".army-map-marker").forEach(marker=>marker.addEventListener("click",()=>selectRegion(marker.dataset.region)));
  }
  function startArmyMovement(){
    const source=$("armyMoveSource")?.value,to=selectedRegion;
    if(!source||source===to||!state.territories[source]||!state.territories[to]){toast("Выберите два своих региона.");return;}
    const available=state.army.garrisons[source]||0,count=Math.max(0,Math.min(available,Math.floor(Number($("armyMoveCount")?.value)||available)));
    if(count<=0){toast("В исходной провинции нет гарнизона.");return;}
    const a=mapGridPos[source],b=mapGridPos[to],distance=Math.abs(a.row-b.row)+Math.abs(a.col-b.col),roadLevels=(state.provinces[source]?.development?.road||0)+(state.provinces[to]?.development?.road||0),seconds=Math.max(30,Math.round(distance*45/(1+roadLevels*.12))),now=Date.now();
    state.army.garrisons[source]-=count;state.army.moving=state.army.moving||[];
    state.army.moving.push({id:"march_"+now+"_"+Math.floor(Math.random()*10000),from:source,to,units:count,startedAt:now,arrivesAt:now+seconds*1000});
    addLog("Начат марш войск",fmt(count)+" бойцов: "+regionInfo[source].name+" → "+regionInfo[to].name+". Прибытие примерно через "+Math.ceil(seconds/60)+" мин.");
    render();toast("Марш начался. Отряд появится в пункте назначения после прибытия.");
  }
  function processArmyMovements(now=Date.now()){
    if(!state.army?.moving?.length)return;const arrived=state.army.moving.filter(m=>m.arrivesAt<=now);if(!arrived.length)return;
    state.army.moving=state.army.moving.filter(m=>m.arrivesAt>now);
    arrived.forEach(m=>{state.army.garrisons[m.to]=(state.army.garrisons[m.to]||0)+m.units;state.log.unshift({title:"Войска прибыли",detail:fmt(m.units)+" бойцов прибыли в провинцию «"+(regionInfo[m.to]?.name||m.to)+"».",time:"СЕЙЧАС"});});
    state.log=state.log.slice(0,6);save();
  }
  $("armyMoveButton")?.addEventListener("click",startArmyMovement);
  $("armySourceHere")?.addEventListener("click",()=>{if(!state.territories[selectedRegion]||(state.army.garrisons[selectedRegion]||0)<1){toast("В этой провинции нет своего гарнизона.");return;}$("armyMoveSource").value=selectedRegion;renderArmy();toast("Источник войск выбран: "+regionInfo[selectedRegion].name);});
  $("armyMoveSource")?.addEventListener("change",renderArmy);

  $("researchButton").addEventListener("click",()=>{
    if(state.research.production||state.science<100||totalBuildingLevel("lab")<1){toast(totalBuildingLevel("lab")<1?"Для исследований нужен научный центр.":"Недостаточно науки.");return;}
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
    far_north:{name:"Арктический край",description:"Тундра и северные месторождения.",population:"420",feature:"Газ",resources:"Газ · никель · редкие металлы",infrastructure:"Экстремально низкая · зимники"},
    northwest:{name:"Северо-запад",description:"Лесная промышленность и залежи железной руды.",population:"1 850",feature:"Железо",resources:"Железо · древесина · вода",infrastructure:"Низкая · грунтовые дороги"},
    north:{name:"Северный регион",description:"Лесные массивы, залежи угля и ограниченная дорожная сеть.",population:"2 180",feature:"Уголь",resources:"Уголь · древесина · камень",infrastructure:"Низкая · грунтовые дороги"},
    northeast:{name:"Верхнее плато",description:"Высокогорные месторождения и ветровая энергетика.",population:"760",feature:"Медь",resources:"Медь · уран · ветер",infrastructure:"Низкая · горные перевалы"},
    east_north:{name:"Восточные равнины",description:"Промышленная зона у транзитных коридоров.",population:"2 100",feature:"Железо",resources:"Железо · уголь · глина",infrastructure:"Средняя · магистраль"},
    far_west:{name:"Западное побережье",description:"Порты, рыболовство и морская торговля.",population:"1 650",feature:"Рыба",resources:"Рыба · нефть · соль",infrastructure:"Средняя · морской порт"},
    west:{name:"Западные земли",description:"Пограничная территория с залежами строительного камня.",population:"860",feature:"Гранит",resources:"Гранит · железная руда",infrastructure:"Очень низкая · пограничный тракт"},
    central_west:{name:"Озерный край",description:"Пресная вода и лесные ресурсы.",population:"1 320",feature:"Вода",resources:"Вода · древесина · кремний",infrastructure:"Средняя · региональные дороги"},
    capital:{name:"Столичный регион",description:"Административный и промышленный центр державы.",population:"12 450",feature:"Металл",resources:"Металл · вода · рабочая сила",infrastructure:"Высокая · шоссе · электросеть"},
    east:{name:"Восточный регион",description:"Торговые пути и выход к речному транспортному коридору.",population:"3 760",feature:"Рыба",resources:"Рыба · песок · речной порт",infrastructure:"Средняя · речной терминал"},
    highlands:{name:"Горная дуга",description:"Сложный рельеф, руды и гидроэнергетический потенциал.",population:"920",feature:"Медь",resources:"Медь · золото · камень",infrastructure:"Низкая · горные дороги"},
    central:{name:"Центральная долина",description:"Плотная сеть поселений и крупные сельхозугодья.",population:"2 940",feature:"Пшеница",resources:"Пшеница · глина · вода",infrastructure:"Средняя · шоссе"},
    southwest:{name:"Юго-западный край",description:"Нефтяные пласты и стратегические транспортные узлы.",population:"1 480",feature:"Нефть",resources:"Нефть · газ · известняк",infrastructure:"Средняя · трубопровод"},
    south:{name:"Южный регион",description:"Сельскохозяйственные земли и площадки для будущих поселений.",population:"1 940",feature:"Плодородная почва",resources:"Плодородная почва · известняк",infrastructure:"Низкая · сельские дороги"},
    southeast:{name:"Юго-восточные степи",description:"Большие пространства для аграрного сектора и солнечной энергетики.",population:"1 160",feature:"Зерно",resources:"Зерно · литий · солнце",infrastructure:"Низкая · степные трассы"},
    delta:{name:"Дельта реки",description:"Речной узел, водные ресурсы и транспорт.",population:"1 880",feature:"Вода",resources:"Вода · рыба · песок",infrastructure:"Средняя · речные порты"},
    desert:{name:"Сухие земли",description:"Жаркий регион с редкими минералами и солнечным потенциалом.",population:"540",feature:"Литий",resources:"Литий · фосфаты · солнце",infrastructure:"Очень низкая · редкие трассы"},
    island:{name:"Островной округ",description:"Островная территория с портами и морскими ресурсами.",population:"680",feature:"Рыба",resources:"Рыба · газ · соль",infrastructure:"Низкая · морское сообщение"},
    frontier:{name:"Восточная граница",description:"Пограничный промышленный пояс и железнодорожный узел.",population:"990",feature:"Уголь",resources:"Уголь · железо · камень",infrastructure:"Низкая · ж/д ветка"},
    south_coast:{name:"Южное побережье",description:"Морская торговля, курорты и глубоководные порты.",population:"1 730",feature:"Рыба",resources:"Рыба · газ · соль",infrastructure:"Средняя · портовая сеть"}
  };
  // 100-провинциальный атлас. Первые 20 ключей оставлены для совместимости со старыми сохранениями.
  const legacyRegionKeys=Object.keys(regionInfo);
  const resourceProfiles=[["Уголь · железо · древесина","Уголь","Лесная промышленность"],["Нефть · газ · известняк","Нефть","Энергетика"],["Железо · медь · камень","Железная руда","Металлургия"],["Пшеница · вода · плодородная почва","Пшеница","Агросектор"],["Литий · редкие металлы · солнце","Литий","Высокотехнологичное сырьё"],["Древесина · вода · кремний","Древесина","Лесная промышленность"],["Рыба · соль · газ","Рыба","Портовая экономика"],["Золото · медь · уран","Медь","Горнодобывающий сектор"]];
  const provinceNameRoots=["Северный","Восточный","Западный","Южный","Центральный","Лесной","Речной","Горный","Степной","Прибрежный","Солнечный","Медный","Угольный","Золотой","Зелёный","Туманный","Каменный","Озёрный","Пограничный","Высокий"];
  const provinceNameKinds=["край","пояс","округ","хребет","берег"];
  while(legacyRegionKeys.length<100){const n=legacyRegionKeys.length+1,key="sector_"+String(n).padStart(3,"0"),profile=resourceProfiles[(n-1)%resourceProfiles.length];regionInfo[key]={name:provinceNameRoots[(n-21)%provinceNameRoots.length]+" "+provinceNameKinds[Math.floor((n-21)/provinceNameRoots.length)]+" "+String(n).padStart(2,"0"),description:"Стратегическая территория. Разведайте местность и оцените ресурсы перед освоением.",population:String(350+((n*791)%6800)),feature:profile[2],resources:profile[0],infrastructure:"Низкая · требуется развитие дорог"};legacyRegionKeys.push(key);}
  const provinceSlots=Array(100);
  const legacyPlacements={far_north:10,northwest:12,north:14,northeast:16,east_north:18,far_west:31,west:33,central_west:35,capital:37,east:39,highlands:50,central:52,southwest:54,south:56,southeast:58,delta:81,desert:83,island:85,frontier:87,south_coast:89};
  Object.entries(legacyPlacements).forEach(([key,index])=>{if(legacyRegionKeys.includes(key))provinceSlots[index]=key;});
  let freeSlot=0;legacyRegionKeys.forEach(key=>{if(provinceSlots.includes(key))return;while(provinceSlots[freeSlot])freeSlot++;provinceSlots[freeSlot]=key;});
  legacyRegionKeys.splice(0,legacyRegionKeys.length,...provinceSlots);
  const mapGridPos={};
  function buildHundredProvinceMap(){
    const regionLayer=document.querySelector(".map-regions"),labelLayer=document.querySelector(".map-labels");if(!regionLayer||!labelLayer)return;
    const x0=45,y0=55,cw=107,ch=61;
    const vertex=(c,r)=>{const edge=c===0||c===10||r===0||r===10;return [x0+c*cw+(edge?0:Math.sin(c*17.13+r*31.71)*11),y0+r*ch+(edge?0:Math.cos(c*23.37+r*13.19)*7)];};
    let paths="",labels="",points="";
    for(let r=0;r<10;r++)for(let c=0;c<10;c++){
      const index=r*10+c,key=legacyRegionKeys[index],p1=vertex(c,r),p2=vertex(c+1,r),p3=vertex(c+1,r+1),p4=vertex(c,r+1),points=[p1,p2,p3,p4].map(p=>p.map(v=>v.toFixed(1)).join(",")).join(" "),cx=(p1[0]+p2[0]+p3[0]+p4[0])/4,cy=(p1[1]+p2[1]+p3[1]+p4[1])/4,num=String(index+1).padStart(2,"0");
      mapGridPos[key]={row:r,col:c,x:cx,y:cy};
      paths+='<polygon data-region="'+key+'" points="'+points+'" fill="'+(index%7===0?"#73866a":index%5===0?"#617a6c":"#687f68")+'" fill-opacity=".72" stroke="#d9d2b2" stroke-width="1.7"><title>'+num+" · "+regionInfo[key].name+'</title></polygon>';
      labels+='<text x="'+cx.toFixed(1)+'" y="'+(cy+3).toFixed(1)+'" class="sector-number">'+num+'</text>';
      points+='<g class="province-point" data-region="'+key+'" transform="translate('+cx.toFixed(1)+' '+(cy+17).toFixed(1)+')"><circle r="5.2"/><text y="2.8">+</text></g>';
    }
    regionLayer.innerHTML=paths;labelLayer.innerHTML=labels;const pointLayer=document.getElementById("provincePoints");if(pointLayer)pointLayer.innerHTML=points;
    document.querySelectorAll(".province-point").forEach(point=>point.addEventListener("click",event=>{event.stopPropagation();selectRegion(point.dataset.region);}));
    document.querySelectorAll(".map-regions [data-region]").forEach(path=>path.addEventListener("click",()=>selectRegion(path.dataset.region)));
  }
  buildHundredProvinceMap();
  Object.entries(regionInfo).forEach(([key,info])=>{
    if(!state.provinces[key])state.provinces[key]={buildings:{...initial.buildings},population:Number(String(info.population).replace(/\s/g,""))||500,infrastructure:1,development:{road:0,urban:0,fort:0}};
    state.provinces[key].development={road:0,urban:0,fort:0,...(state.provinces[key].development||{})};
    if(state.territories[key]===undefined)state.territories[key]=false;
  });
  let selectedRegion="capital";
  const regionCosts={north:{credits:1800,metal:250},east:{credits:2400,metal:320},south:{credits:1500,metal:220},west:{credits:2100,metal:300}};
  const provinceUpgradeCatalog={road:{name:"Дороги",credits:500,metal:60,max:5},urban:{name:"Городской центр",credits:750,metal:40,max:5},fort:{name:"Оборона",credits:650,metal:100,max:5}};
  function provinceUpgradeCost(type,key=selectedRegion){const d=provinceUpgradeCatalog[type],level=state.provinces[key]?.development?.[type]||0,factor=Math.pow(1.7,level);return {credits:Math.floor(d.credits*factor),metal:Math.floor(d.metal*factor)};}
  function renderProvinceManagement(){
    const p=state.provinces[selectedRegion]||{},dev=p.development||{},owned=!!state.territories[selectedRegion];
    if($("provinceDevSummary"))$("provinceDevSummary").textContent="Дороги "+(dev.road||0)+" · Город "+(dev.urban||0)+" · Оборона "+(dev.fort||0);
    Object.entries(provinceUpgradeCatalog).forEach(([type,d])=>{const btn=document.querySelector('[data-province-upgrade="'+type+'"]'),cost=provinceUpgradeCost(type);if(!btn)return;const level=dev[type]||0,small=btn.querySelector("small");if(small)small.textContent=level>=d.max?"МАКС. УРОВЕНЬ":"Ур. "+level+" · "+fmt(cost.credits)+" ₡ / "+fmt(cost.metal)+" ◆";btn.disabled=!owned||level>=d.max||state.credits<cost.credits||state.metal<cost.metal;});
    if($("provinceDevNote"))$("provinceDevNote").textContent=owned?"Дороги ускоряют марши, город повышает налоги и рост населения, оборона готовит регион к будущим войнам.":"Сначала получите контроль над провинцией.";
    document.querySelectorAll(".province-point").forEach(point=>{point.classList.toggle("owned",!!state.territories[point.dataset.region]);point.classList.toggle("selected",point.dataset.region===selectedRegion);});
  }
  function upgradeProvince(type){
    const d=provinceUpgradeCatalog[type],p=state.provinces[selectedRegion];if(!d||!p||!state.territories[selectedRegion]){toast("Улучшать можно только свою провинцию.");return;}
    const level=p.development?.[type]||0;if(level>=d.max){toast("Достигнут максимальный уровень.");return;}
    const cost=provinceUpgradeCost(type);if(state.credits<cost.credits||state.metal<cost.metal){toast("Не хватает кредитов или металла.");return;}
    state.credits-=cost.credits;state.metal-=cost.metal;p.development[type]=level+1;if(type==="road")p.infrastructure=(p.infrastructure||1)+1;state.xp+=35+level*10;
    addLog("Улучшена провинция: "+d.name,regionInfo[selectedRegion].name+" · уровень "+(level+1)+".");render();selectRegion(selectedRegion);toast(d.name+" улучшены.");
  }
  document.querySelector(".province-dev-grid")?.addEventListener("click",event=>{const b=event.target.closest("[data-province-upgrade]");if(b&&!b.disabled)upgradeProvince(b.dataset.provinceUpgrade);});
  function selectRegion(key){
    const info=regionInfo[key];if(!info)return;
    selectedRegion=key;
    document.querySelectorAll(".map-regions [data-region]").forEach(p=>{p.classList.toggle("selected",p.dataset.region===key);p.classList.toggle("owned",!!state.territories[p.dataset.region]);});
    $("regionName").textContent=info.name;$("regionDescription").textContent=info.description;
    $("regionPopulation").textContent=state.provinces[key]?.population?fmt(state.provinces[key].population):info.population;$("regionFeature").textContent=info.feature;
    if($("provinceResources"))$("provinceResources").textContent=info.resources;
    if($("provinceInfrastructure"))$("provinceInfrastructure").textContent=info.infrastructure;
    if($("provinceBuildings"))$("provinceBuildings").textContent=Object.values(provinceBuildings(key)).reduce((a,b)=>a+b,0)+" уровней зданий";
    const owned=!!state.territories[key],surveyed=!!state.surveyed[key];
    $("regionControl").textContent=owned?state.nation:(surveyed?"Свободная территория · изучена":"Неизвестная территория");
    $("regionPrimaryAction").textContent=owned?"Открыть управление":"Присоединить регион";
    $("regionPrimaryAction").disabled=!owned&&(!surveyed||key==="capital");
    $("regionSecondaryAction").textContent=surveyed?"Разведка завершена":"Провести разведку";
    $("regionSecondaryAction").disabled=owned||surveyed;
    $("mapActionNote").textContent=owned?"Регион под вашим контролем. Стройте предприятия именно здесь.":surveyed?"Регион изучен. Можно оплатить присоединение.":"Разведка откроет сведения и позволит претендовать на регион.";
    renderBuildings();renderArmy();renderProvinceManagement();
  }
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
    if(state.territories[key]){
      $("mapActionNote").textContent="Вы управляете провинцией. Ниже доступны местные предприятия и военный набор.";
      const panel=document.querySelector(".buildings-panel");
      if(panel){panel.scrollIntoView({behavior:"smooth",block:"start"});panel.classList.add("map-focus");setTimeout(()=>panel.classList.remove("map-focus"),1800);}
      toast("Открыто управление провинцией.");return;
    }
    if(!state.surveyed[key]){toast("Сначала проведите разведку.");return;}
    const cost=regionCosts[key]||{credits:Math.floor(1300+(Object.keys(regionInfo).indexOf(key)*95)),metal:Math.floor(180+(Object.keys(regionInfo).indexOf(key)*12))};
    if(state.credits<cost.credits||state.metal<cost.metal){toast("Недостаточно ресурсов для присоединения региона.");return;}
    state.credits-=cost.credits;state.metal-=cost.metal;state.territories[key]=true;
    if(!state.provinces[key])state.provinces[key]={buildings:{...initial.buildings},population:Number(String(regionInfo[key].population).replace(/\s/g,""))||500,infrastructure:1,development:{road:0,urban:0,fort:0}};
    state.provinces[key].development={road:0,urban:0,fort:0,...(state.provinces[key].development||{})};state.xp+=120;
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
  const mapSvg=document.querySelector(".map-svg");
  function setMapZoom(value){
    mapZoom=Math.max(.55,Math.min(2,Number(value)||1));
    mapSvg.style.width=(100*mapZoom)+"%";mapSvg.style.minWidth=(100*mapZoom)+"%";mapSvg.style.height="auto";mapSvg.style.aspectRatio="1160 / 720";
    $("mapScale").textContent="100 ПРОВИНЦИЙ · "+Math.round(mapZoom*100)+"%";
    const slider=$("mapZoomSlider");if(slider)slider.value=Math.round(mapZoom*100);
  }
  $("mapPlus").addEventListener("click",()=>setMapZoom(mapZoom+.1));
  $("mapMinus").addEventListener("click",()=>setMapZoom(mapZoom-.1));
  $("mapReset")?.addEventListener("click",()=>setMapZoom(1));
  $("mapZoomSlider")?.addEventListener("input",event=>setMapZoom(Number(event.target.value)/100));
  const mapTouch=$("worldMap");let lastMapTap=0;mapTouch.addEventListener("touchend",event=>{const now=Date.now();if(now-lastMapTap<280)event.preventDefault();lastMapTap=now;},{passive:false});
  let activeLayer="political";
  document.querySelectorAll("[data-map-layer]").forEach(button=>button.addEventListener("click",()=>{
    activeLayer=button.dataset.mapLayer;
    document.querySelectorAll("[data-map-layer]").forEach(item=>item.classList.toggle("active",item===button));
    $("worldMap").dataset.layer=activeLayer;
    const labels={political:"Политическая карта: границы и контроль территорий.",resources:"Ресурсная карта: месторождения и специализация провинций.",economy:"Экономическая карта: города, дороги и инфраструктура.",military:"Военная карта: гарнизоны и стратегические направления.",terrain:"Физическая карта: горные цепи, леса, реки, озёра и рельеф."};
    $("mapActionNote").textContent=labels[activeLayer];
  }));
  let armyDragOrder=null;
  mapSvg.addEventListener("pointerdown",event=>{
    const marker=event.target.closest?.(".army-map-marker");
    if(!marker)return;
    const source=marker.dataset.region;
    if(!source||(state.army.garrisons[source]||0)<1)return;
    event.preventDefault();armyDragOrder={source};
  });
  document.addEventListener("pointerup",event=>{
    if(!armyDragOrder)return;
    const source=armyDragOrder.source;armyDragOrder=null;
    const targetNode=document.elementFromPoint(event.clientX,event.clientY)?.closest?.("[data-region]");
    const target=targetNode?.dataset.region;
    if(!target||target===source||!state.territories[target]){toast("Перетащите отряд на другую подконтрольную провинцию.");return;}
    const sourceSelect=$("armyMoveSource");if(sourceSelect)sourceSelect.value=source;
    selectRegion(target);
    const count=$("armyMoveCount");if(count)count.value=state.army.garrisons[source]||1;
    renderArmy();startArmyMovement();
  });

  // Main application sections are real tabs, not long scrolling anchors.
  const tabLinks=[...document.querySelectorAll("[data-tab-target]")];
  const tabPages=[...document.querySelectorAll("[data-tab-page]")];
  function activateTab(name){
    tabPages.forEach(page=>page.classList.toggle("active",page.dataset.tabPage===name));
    tabLinks.forEach(link=>{
      const active=link.dataset.tabTarget===name;
      link.classList.toggle("active",active);
      if(active)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
    });
    try{history.replaceState(null,"","#tab-"+name);}catch(e){}
    window.scrollTo({top:0,behavior:"instant"});
    if(name==="map"){requestAnimationFrame(()=>{if(typeof setMapZoom==="function")setMapZoom(mapZoom);});}
  }
  tabLinks.forEach(link=>link.addEventListener("click",event=>{
    event.preventDefault();activateTab(link.dataset.tabTarget);
  }));
  const requestedTab=location.hash.startsWith("#tab-")?location.hash.slice(5):"settlement";
  activateTab(tabPages.some(p=>p.dataset.tabPage===requestedTab)?requestedTab:"settlement");

  selectRegion("capital");

  applyElapsed();render();
  setInterval(()=>{applyElapsed();render();},10000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){applyElapsed();render();}});
})();
;(() => {
 const canvas=document.getElementById("battleCanvas");if(!canvas)return;
 const ctx=canvas.getContext("2d"),$=id=>document.getElementById(id),ys=[105,210,315],names=["A","B","C"],center=450;
 let active=false,ended=false,seconds=180,player=0,bot=0,cp=6,units=[],towers=[],lastBot=0,lastCP=0,lastTick=0,lane=1,raf=0;
 function reset(){active=false;ended=false;seconds=180;player=0;bot=0;cp=6;units=[];towers=ys.map((y,i)=>({lane:i,owner:0,progress:0}));lastBot=0;lastCP=0;lastTick=performance.now();hud();draw();$("battleMessage").textContent="Полигон готов. Нажмите «Начать бой», затем отправляйте отряды к башням.";$("battleStart").textContent="Начать бой";}
 function hud(){$("battlePlayerScore").textContent=Math.floor(player);$("battleBotScore").textContent=Math.floor(bot);$("battleClock").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(Math.floor(seconds%60)).padStart(2,"0");$("battleCommandPoints").textContent=cp;$("battleInfantry").disabled=!active||ended||cp<1;$("battleArmor").disabled=!active||ended||cp<3;$("battleTowerStatus").innerHTML=towers.map(t=>"<span>Башня "+names[t.lane]+" · "+(t.owner===1?"ВАША":t.owner===-1?"БОТ":"нейтральная")+"</span>").join("");}
 function spawn(side,l,type){let tank=type==="armor";units.push({side,lane:l,x:side===1?82:818,hp:tank?190:100,max:tank?190:100,speed:tank?1.15:1.55,damage:tank?17:10,type,shot:0});}
 function deploy(type){let cost=type==="armor"?3:1;if(!active||ended||cp<cost)return;cp-=cost;spawn(1,lane,type);$("battleMessage").textContent=(type==="armor"?"Бронетехника":"Пехота")+" выдвигается к башне "+names[lane]+".";hud();}
 function think(now){if(now-lastBot<4800)return;lastBot=now;let target=towers.slice().sort((a,b)=>units.filter(u=>u.side===1&&u.lane===a.lane).length-units.filter(u=>u.side===1&&u.lane===b.lane).length)[0].lane;spawn(-1,target,Math.random()<.2?"armor":"infantry");}
 function draw(){ctx.clearRect(0,0,900,420);let grad=ctx.createLinearGradient(0,0,900,420);grad.addColorStop(0,"#172c3a");grad.addColorStop(1,"#273c34");ctx.fillStyle=grad;ctx.fillRect(0,0,900,420);ys.forEach((y,i)=>{ctx.fillStyle=i%2?"#ffffff08":"#00000012";ctx.fillRect(25,y-38,850,76);ctx.strokeStyle="#c7d1b533";ctx.setLineDash([8,9]);ctx.beginPath();ctx.moveTo(25,y);ctx.lineTo(875,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#b8c5b7";ctx.font="12px Inter";ctx.fillText("СЕКТОР "+names[i],35,y-24);let t=towers[i];ctx.fillStyle=t.owner===1?"#3bbf91":t.owner===-1?"#dc6658":"#d4b96c";ctx.beginPath();ctx.arc(center,y,24,0,Math.PI*2);ctx.fill();ctx.fillStyle="#10202b";ctx.fillRect(center-5,y-20,10,40);ctx.fillStyle="#eaf1e9";ctx.font="bold 13px Inter";ctx.textAlign="center";ctx.fillText(names[i],center,y+5);ctx.textAlign="left";ctx.fillStyle="#0a1520";ctx.fillRect(center-45,y+30,90,5);ctx.fillStyle=t.progress>=0?"#4fd0a2":"#e36e60";ctx.fillRect(center-45,y+30,90*Math.abs(t.progress)/100,5);});units.forEach(u=>{ctx.fillStyle=u.side===1?"#63c9a5":"#e46d60";ctx.beginPath();ctx.arc(u.x,ys[u.lane],u.type==="armor"?13:9,0,Math.PI*2);ctx.fill();if(u.type==="armor"){ctx.strokeStyle="#f2d18a";ctx.lineWidth=3;ctx.stroke();}ctx.fillStyle="#09131d";ctx.fillRect(u.x-13,ys[u.lane]-21,26,4);ctx.fillStyle=u.side===1?"#76e0b6":"#ff8b7d";ctx.fillRect(u.x-13,ys[u.lane]-21,26*Math.max(0,u.hp/u.max));});ctx.fillStyle="#d8e2d7";ctx.font="11px Inter";ctx.fillText("ВАШ ШТАБ",55,385);ctx.fillText("ШТАБ БОТА",790,385);}
 function step(now){if(!active||ended)return;let dt=Math.min(2,(now-lastTick)/1000||.5);lastTick=now;seconds=Math.max(0,seconds-dt);if(now-lastCP>2800&&cp<6){cp++;lastCP=now;}think(now);units.forEach(u=>{let enemies=units.filter(v=>v.side!==u.side&&v.lane===u.lane&&Math.abs(v.x-u.x)<(u.type==="armor"?64:44));if(enemies.length){if(now-u.shot>650){enemies.sort((a,b)=>Math.abs(a.x-u.x)-Math.abs(b.x-u.x))[0].hp-=u.damage;u.shot=now;}}else if(Math.abs(u.x-center)>26)u.x+=(u.side===1?1:-1)*u.speed*dt*30;});units=units.filter(u=>u.hp>0);towers.forEach(t=>{let p=units.filter(u=>u.side===1&&u.lane===t.lane&&Math.abs(u.x-center)<58).length,b=units.filter(u=>u.side===-1&&u.lane===t.lane&&Math.abs(u.x-center)<58).length;if(p!==b){let d=p>b?1:-1;t.progress=Math.max(-100,Math.min(100,t.progress+d*dt*13));if(t.progress>=100)t.owner=1;if(t.progress<=-100)t.owner=-1;}});towers.forEach(t=>{if(t.owner===1)player+=dt*1.1;if(t.owner===-1)bot+=dt*1.1;});if(player>=100||bot>=100||seconds<=0){ended=true;active=false;$("battleMessage").textContent=player===bot?"Ничья. Контроль разделён.":player>bot?"ПОБЕДА! Вы удержали больше контрольных точек.":"ПОРАЖЕНИЕ. Бот перехватил инициативу.";$("battleStart").textContent="Сыграть ещё раз";}hud();draw();if(active)raf=requestAnimationFrame(step);}
 $("battleStart").addEventListener("click",()=>{cancelAnimationFrame(raf);reset();active=true;lastTick=performance.now();$("battleMessage").textContent="Бой начался. Захватывайте башни и не отдавайте боту центр!";$("battleStart").textContent="Бой идёт…";hud();raf=requestAnimationFrame(step);});
 $("battleInfantry").addEventListener("click",()=>deploy("infantry"));$("battleArmor").addEventListener("click",()=>deploy("armor"));
 document.querySelectorAll("[data-battle-lane]").forEach(b=>b.addEventListener("click",()=>{lane=Number(b.dataset.battleLane);$("battleMessage").textContent="Выбрана башня "+names[lane]+". Отправляйте туда отряд." ;document.querySelectorAll("[data-battle-lane]").forEach(x=>x.classList.toggle("selected",x===b));}));
 canvas.addEventListener("pointerdown",e=>{let r=canvas.getBoundingClientRect(),y=(e.clientY-r.top)*420/r.height;lane=ys.reduce((best,v,i)=>Math.abs(v-y)<Math.abs(ys[best]-y)?i:best,0);$("battleMessage").textContent="Выбрана башня "+names[lane]+". Отправляйте туда отряд.";});
 reset();
})();