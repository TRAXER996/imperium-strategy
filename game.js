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
  const initial = {nation:"Новая Республика",credits:2500,energy:850,metal:420,food:4500,coal:500,oil:0,wood:250,science:120,xp:120,stability:94,taxPolicy:"normal",army:{infantry:0,armor:0,artillery:0,garrisons:{}},buildings:{factory:0,power:0,farm:0,lab:0,trade:0,coalMine:0,oilRig:0,sawmill:0},research:{production:false},lastTick:Date.now(),log:[{title:"Государство основано",detail:"Вы заняли место на карте мира.",time:"СЕЙЧАС"}],territories:{capital:true},surveyed:{}};
  let state = load();
  const $ = id => document.getElementById(id);
  function freshProvinces(){
    const populations={north:2180,capital:12450,east:3760,south:1940,west:860};
    const out={};Object.keys(populations).forEach(k=>out[k]={buildings:{...initial.buildings},population:populations[k],infrastructure:k==="capital"?3:1});return out;
  }
  function load(){
    try {
      const saved=JSON.parse(localStorage.getItem(KEY));
      if(!saved){const fresh=structuredClone(initial);fresh.provinces=freshProvinces();return fresh;}
      const merged={...initial,...saved,buildings:{...initial.buildings,...(saved.buildings||{})},research:{...initial.research,...(saved.research||{})}};
      merged.provinces={...freshProvinces(),...(saved.provinces||{})};
      Object.keys(merged.provinces).forEach(k=>{
        const defaults=freshProvinces()[k];
        merged.provinces[k]={...defaults,...merged.provinces[k],buildings:{...initial.buildings,...(merged.provinces[k]?.buildings||{})}};
      });
      merged.food=Number.isFinite(merged.food)?merged.food:4500;
      merged.stability=Number.isFinite(merged.stability)?merged.stability:94;
      merged.taxPolicy=merged.taxPolicy||"normal";
      merged.army={infantry:0,armor:0,artillery:0,garrisons:{},...(saved.army||{})};
      merged.army.garrisons={...(saved.army?.garrisons||{})};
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
      total.maintenance+=levels*.75;total.workers+=levels*85;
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
    const now=Date.now(),seconds=Math.max(0,Math.min((now-(state.lastTick||now))/1000,60*60*24*30));
    let remaining=seconds;
    while(remaining>0){
      const step=Math.min(remaining,3600),hours=step/3600,flow=economyFlow();
      ["credits","energy","metal","food","coal","oil","wood","science"].forEach(key=>{state[key]=Math.max(0,(state[key]||0)+(flow[key]||0)*hours);});
      if(state.food<=0||state.energy<=0||state.taxPolicy==="high")state.stability=Math.max(0,state.stability-(state.food<=0?1.8:state.energy<=0?.7:.025)*hours);
      else state.stability=Math.min(100,state.stability+.08*hours);
      if(state.food>0&&state.stability>65){
        Object.entries(state.provinces).forEach(([key,p])=>{if(state.territories[key])p.population=Math.max(0,(p.population||0)+.002*hours);});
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
    renderBuildings();renderArmy();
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
  Object.entries(regionInfo).forEach(([key,info])=>{
    if(!state.provinces[key])state.provinces[key]={buildings:{...initial.buildings},population:Number(String(info.population).replace(/\s/g,""))||500,infrastructure:1};
    if(state.territories[key]===undefined)state.territories[key]=false;
  });
  let selectedRegion="capital";
  const regionCosts={north:{credits:1800,metal:250},east:{credits:2400,metal:320},south:{credits:1500,metal:220},west:{credits:2100,metal:300}};
  function selectRegion(key){
    const info=regionInfo[key];if(!info)return;
    selectedRegion=key;
    document.querySelectorAll(".map-regions path").forEach(p=>{p.classList.toggle("selected",p.dataset.region===key);p.classList.toggle("owned",!!state.territories[p.dataset.region]);});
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
    renderBuildings();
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
    if(state.territories[key]){
      $("mapActionNote").textContent="Вы управляете провинцией. Ниже доступны местные предприятия и военный набор.";
      const panel=document.querySelector(".buildings-panel");
      if(panel){panel.scrollIntoView({behavior:"smooth",block:"start"});panel.classList.add("map-focus");setTimeout(()=>panel.classList.remove("map-focus"),1800);}
      toast("Открыто управление провинцией.");return;
    }
    if(!state.surveyed[key]){toast("Сначала проведите разведку.");return;}
    const cost=regionCosts[key]||{credits:Math.floor(1300+(Object.keys(regionInfo).indexOf(key)*95)),metal:Math.floor(180+(Object.keys(regionInfo).indexOf(key)*12))};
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
  const mapSvg=document.querySelector(".map-svg");
  function setMapZoom(value){
    mapZoom=Math.max(.75,Math.min(1.6,value));
    mapSvg.style.width=(100*mapZoom)+"%";
    mapSvg.style.minWidth=(980*mapZoom)+"px";
    $("mapScale").textContent="20 ПРОВИНЦИЙ · МАСШТАБ "+Math.round(mapZoom*100)+"%";
  }
  $("mapPlus").addEventListener("click",()=>setMapZoom(mapZoom+.1));
  $("mapMinus").addEventListener("click",()=>setMapZoom(mapZoom-.1));
  let activeLayer="political";
  document.querySelectorAll("[data-map-layer]").forEach(button=>button.addEventListener("click",()=>{
    activeLayer=button.dataset.mapLayer;
    document.querySelectorAll("[data-map-layer]").forEach(item=>item.classList.toggle("active",item===button));
    $("worldMap").dataset.layer=activeLayer;
    const labels={political:"Политическая карта: границы и контроль территорий.",resources:"Ресурсная карта: месторождения и специализация провинций.",economy:"Экономическая карта: города, дороги и инфраструктура.",military:"Военная карта: гарнизоны и стратегические направления.",terrain:"Физическая карта: горные цепи, леса, реки, озёра и рельеф."};
    $("mapActionNote").textContent=labels[activeLayer];
  }));
  selectRegion("capital");

  applyElapsed();render();
  setInterval(()=>{applyElapsed();render();},10000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){applyElapsed();render();}});
})();