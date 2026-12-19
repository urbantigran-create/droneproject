let scene,camera,renderer,clock,droneGroup=null,ghostGroup=null;
let propellers=[],motorGlows=[],motorBells=[];
let physics,controller,params,windModel;
let currentScene=null,currentMission=0,missionTimer=0;
let missionDone=false,cameraMode=0,gameRunning=false,accumulator=0;
let wasKeyCDown=false,wasKeyFDown=false,wasKeyTDown=false,wasKeyVDown=false,wasKeyGDown=false,wasKeyHDown=false,wasKeyPDown=false,wasKeyBDown=false,wasKeyMDown=false,wasKeyXDown=false;
let wasKey1=false,wasKey2=false,wasKey3=false,wasKey4=false,wasKey5=false,wasKey0=false;
let wasKeyZDown=false,wasKeyNDown=false,wasKeyIDown=false,wasKeyLDown=false,wasKeyKDown=false,wasKeyJDown=false,wasKeyUDown=false,wasKeyYDown=false;
let wasKeyS0=false,wasKeyS1=false,wasKeyS2=false,wasKeyS3=false,wasKeyS4=false;
let showForces=true,showTelemetry=false,showPhysics=false,showPerf=false;
let forceArrows={},velocityArrow=null,windArrow=null,groundEffectRing=null;
let trailLine=null;let trailMaxPoints=100;let trailHeadIndex=0,trailTimer=0;
let telAlt=[],telPitch=[],telThrottle=[],telForce=[],telBattery=[];const telMaxLen=80;
let frameCounter=0;const PI=Math.PI;
let dustPoints=null,dustVelocities=[],dustSpawnTimer=0;let DUST_COUNT=60;
let sparkPoints=null,sparkData=[];
let propWashGroup=null;
let ghostRecording=[],ghostRecordingQuat=[],ghostRecordingThrottle=[];
let ghostPlaybackIndex=0,isRecording=false,isReplaying=false;const ghostMaxFrames=1500;
let obstacles=[],crashState=0;
var solidPhysics=null;
let solidImpactPending=0;
let audioCtx=null,motorOscs=[],motorGains=[],soundEnabled=false;
let windNoise=null,windGain=null,propWashNoise=null,propWashGain=null;
let isMobile=false;
let isLowEnd=false;
let inputMode='desktop';   


const DEV={

  pixelRatio:1.5,         
  antialias:true,
  shadows:true,
  shadowMapSize:2048,
  rimLight:true,
  
  godRayCount:6,
  heavyEffects:true,       
  
  dustCount:60,
  sparkCount:40,
  trailPoints:100,
  
  worldScale:1.0,          
  particleScale:1.0,       
  ambientScale:1.0,        
  
  targetFps:40,
  hudEvery:3,
  minimapEvery:3,
  shadowEvery:3,
  compassEvery:4,
  physicsPanelEvery:3,
  
  isMobile:false,
  isLowEnd:false
};
let joyLeft={x:0,y:0,active:false,id:null},joyRight={x:0,y:0,active:false,id:null};
let hoverMode=false,hoverTargetY=5.0;


const CONTROL_SCHEMES={



  mode2:    {name:'Классика', sub:'W/S·↑/↓ — тангаж, Q/E·←/→ — крен, A/D — yaw', desc:'Стандарт FPV'},
  mode1:    {name:'Mode 2 · Газ',sub:'W/S — газ, A/D — yaw, ↑/↓ — тангаж, ←/→ — крен', desc:'Стандарт реальных дронов'},
  shooter:  {name:'Shooter', sub:'WASD как в FPS', desc:'Классика гейминга'},
  custom:   {name:'Custom',  sub:'Настроить самому', desc:'Для профи'}
};
let controlScheme='mode2';   

const RATES_DEFAULT={
  throttle: {deadzone:0.05, expo:0.00, superRate:0.00, max:1.20},
  yaw:      {deadzone:0.08, expo:0.15, superRate:0.40, max:2.00},
  pitch:    {deadzone:0.08, expo:0.20, superRate:0.50, max:0.30},
  roll:     {deadzone:0.08, expo:0.20, superRate:0.50, max:0.30}
};
let inputRates={
  throttle: Object.assign({},RATES_DEFAULT.throttle),
  yaw:      Object.assign({},RATES_DEFAULT.yaw),
  pitch:    Object.assign({},RATES_DEFAULT.pitch),
  roll:     Object.assign({},RATES_DEFAULT.roll)
};
let inputSensitivity={throttle:1.0,yaw:1.0,pitch:1.0,roll:1.0};
let inputExpo=0.20;
let inputDeadzone=0.08;

let gamepadIndex=-1;          
let gamepadState={
  axes:[0,0,0,0],             
  buttons:{},                 
  connected:false,
  name:''
};
let gamepadStickL={x:0,y:0};  
let gamepadStickR={x:0,y:0};

let gamepadSeenOnce=false;


let gamepadType='generic';       
let gamepadTypeName='Геймпад';
let gamepadRumbleSupported=false; 

function detectGamepadType(id){
  const s=(id||'').toLowerCase();
  if(s.includes('xbox')||s.includes('xinput')||s.includes('045e'))return 'xbox';
  if(s.includes('dualsense')||s.includes('ps5')||s.includes('0ce6'))return 'dualsense';
  if(s.includes('dualshock')||s.includes('ps4')||s.includes('05c4')||s.includes('09cc'))return 'dualshock';
  if(s.includes('switch')||s.includes('pro controller')||s.includes('057e'))return 'switch';
  return 'generic';
}
function gamepadTypeLabel(t){
  return {xbox:'Xbox',dualsense:'DualSense (PS5)',dualshock:'DualShock (PS4)',switch:'Switch Pro',generic:'Геймпад'}[t]||'Геймпад';
}

const CONTROL_KEY='skyforge_control_v1';
let autopilotMode=false,autopilotTarget={x:0,y:5,z:0},autopilotCtrl=null,autopilotLanding=false;
let minimapCtx=null;
let quizModalOpen=false;
let quizTheoryTimer=0,quizTheoryIdx=0,quizTheoryShown=false;
let quizSessionCorrect=0,quizSessionTotal=0,quizSessionStreak=0,quizBestStreak=0;
let quizAllCorrect=0,quizAllTotal=0;let quizCurrentQuestion=null;let currentQuizClass='all';
let totalFlightDistance=0,usedModels={},locationsVisited={},unlockedAch={};
let deliveryPoints=[],deliveryIdx=0,deliveryDelivered=0;
let rescueTarget=null,rescueFound=false;
let followTarget=null,followTimer=0;
let currentTheorySection='kinematics';
let fpsFrames=0,fpsTime=0,fpsValue=0;
let infMode=false,infLevel='easy',infDifficulty=1.0,infQNum=0,infStreak=0,infBest=0,infCorrect=0,infTotal=0,infRings=[],infNextZ=-40,infActivePool=null,lastPhysicsPosZ=0;
const INF_RING_SPACING=45,INF_RING_BUFFER=20,INF_TRACK_X=18,INF_TRACK_Y=8;
let dayTime=0.5,dayCycleSpeed=1/360,dayNightEnabled=true;
let ringsPassed=0,maxSpeed=0,maxAltitude=0,totalFlightTime=0,maxGForce=0;
let motorFailureIndex=-1,motorFailureTimer=0;
let imuNoiseLevel=0.004;

window.vrsDisabled=true;


let mixerPanelOpen=false;
let muteByTabEnabled=true;
let uiClickSfxEnabled=true;
let levelAnalysers={};          
let levelData={};               
let _wasMutedByTab=false;
let _mixerRafId=null;

const MIXER_KEY='aether_mixer_v27';

let biomeAmbient={active:false,current:'',nodes:[],gain:null};
let weatherAmbient={rain:null,snow:null,wind:null};
let proximityNodes={fire:null,train:null,birds:null,crowd:null};
let _lastProxCheck=0;


const WORLD_TO_BIOME={
  neon:'urban',industrial:'urban',track:'urban',
  islands:'nature',bamboo:'nature',canyon:'nature',ruins:'nature',
  arctic:'arctic',
  volcano:'volcano',
  ocean:'ocean',coast:'ocean',
  orbit:'space',
  arena:'arena',
  tutorial:'nature',physicsLab:'urban',ghost:'urban',physicsQuiz:'urban'
};


const BIOME_PRESETS={
  urban:   {vol:0.16,fLow:80, fHigh:900, q:0.7, style:'hum'},
  nature:  {vol:0.14,fLow:200,fHigh:2200,q:0.6, style:'wind'},
  arctic:  {vol:0.20,fLow:150,fHigh:1400,q:0.4, style:'whistle'},
  volcano: {vol:0.22,fLow:40, fHigh:350, q:0.9, style:'rumble'},
  ocean:   {vol:0.16,fLow:100,fHigh:1200,q:0.5, style:'waves'},
  space:   {vol:0.05,fLow:60, fHigh:200, q:1.2, style:'hum'},
  arena:   {vol:0.10,fLow:200,fHigh:3000,q:2.5, style:'pulse'}
};

let musicEnabled=true;
let musicTheme='summer';        
let musicPlaying=false;
let musicGainNode=null;          
let musicSchedulerId=null;
let musicNextNoteTime=0;
let musicChordIdx=0;
let musicBeatIdx=0;
let _musicUserStarted=false;


const MUSIC_THEMES={
  spring:{
    bpm:84,root:60,wave:'triangle',padVol:0.32,arpVol:0.28,bassVol:0.22,
    chords:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]], 
    arp:true,bassEvery:[0,2]
  },
  summer:{
    bpm:104,root:60,wave:'sawtooth',padVol:0.22,arpVol:0.32,bassVol:0.24,
    chords:[[0,4,7],[5,9,12],[7,11,14],[9,12,16]],  
    arp:true,bassEvery:[0,1,2,3]
  },
  autumn:{
    bpm:74,root:57,wave:'triangle',padVol:0.36,arpVol:0.20,bassVol:0.20,
    chords:[[9,12,16],[5,9,12],[0,4,7],[7,11,14]],  
    arp:true,bassEvery:[0,2]
  },
  winter:{
    bpm:58,root:57,wave:'sine',padVol:0.48,arpVol:0.14,bassVol:0.26,
    chords:[[9,12,16],[7,11,14],[5,9,12],[4,7,11]],  
    arp:false,bassEvery:[0]
  }
};
const MUSIC_KEY='aether_music_v27';

let voiceEnabled=true;
let voiceLang='ru-RU';
let voiceRate=1.0;
let voicePitch=1.0;
let voiceVolume=0.9;
let voiceSelectedURI='';   
let voiceReady=false;
let voiceLoadTimer=null;
const VOICE_KEY='aether_voice_v27';

const VOICE_THROTTLE={critical:0,high:5000,normal:8000,low:15000};
let lastSaidAt={};
let wasKeyVoiceDown=false;

let audioMaster=null;         
let audioSub={};               
const AUDIO_VOL_DEFAULT={master:0.7,motors:0.5,wind:0.6,sfx:0.8,voice:0.85,music:0.35,ambient:0.4};
let audioVol=Object.assign({},AUDIO_VOL_DEFAULT);
let audioInitialized=false;
let windowFocused=true;
let lastSpokenAt={};          
let lastSfxAt={};              
const AUDIO_VOL_KEY='aether_audio_v27';

let recMediaRecorder=null;
let recChunks=[];
let recActive=false;
let recStartTime=0;
let recTimerAcc=0;
let recFps=30;
let recBitrate=6000000;
let recLastBlob=null;
let recLastUrl=null;
let recAutoStopSec=60;
let wasKeyGGDown=false;

let photoMode=false;
let photoCamPos=new THREE.Vector3();
let photoCamYaw=0,photoCamPitch=0;
let photoCamSpeed=8.0;
let photoFovTarget=60;
let photoMouseDown=false,photoLastX=0,photoLastY=0;
let photoHideHud=false;
let photoCapturePending=false;
let _savedCamPos=new THREE.Vector3();
let _savedCamQuat=new THREE.Quaternion();
let wasKeyPPDown=false;

const REPLAY_MAX_FRAMES=1200;   
const REPLAY_RATE=20;
let replayBuffer=[];
let replayAccum=0;
let replayMode=false;
let replayPlaying=false;
let replayPlayhead=0;  
let replaySpeed=1.0;
let replayLoop=true;
let wasKeyRRDown=false;
let _savedPos=new THREE.Vector3();
let _savedQuat=new THREE.Quaternion();


const WEATHER_STATES=['clear','cloudy','rain','storm','snow','fog'];
let currentWeather='clear';
const SEASON_STATES=['spring','summer','autumn','winter'];
const SEASON_LABELS={spring:{ico:'🌱',txt:'SPRING'},summer:{ico:'🌞',txt:'SUMMER'},autumn:{ico:'🍂',txt:'AUTUMN'},winter:{ico:'❄️',txt:'WINTER'}};
let currentSeason='summer';
let rainParticles=null,rainData=null,rainCount=0;
let snowParticles=null,snowData=null,snowCount=0;
let cloudMeshes=[];
let lightningTimer=0,lightningActive=false;
let ambientEnabled=false;
let ambientNodes=null;
let godRaysEnabled=true;
let groundFog=null;
let heatHazeEnabled=true;
let birds=[],birdGroup=null;
let cars=[],trainGroup=null;
let humans=[];
let otherDrones=[];
let campfireSmokes=[];
let puddles=[];
const SEASON_CACHE={
  spring:{grass:0x4a7a3a,fog:0xc8e0f0,sky:0x5aade0},
  summer:{grass:0x4a7a3a,fog:0x88aac0,sky:0x5aade0},
  autumn:{grass:0x7a5a2a,fog:0xd0a86a,sky:0x8a5030},
  winter:{grass:0xd8e8f0,fog:0xd0e8ff,sky:0xa8c8e8}
};





let calibrationActive=false;
let calibrationProgress=0;
let calibrationStartedAt=0;
let calibrationTimer=null;
const CALIBRATION_DURATION=3.0;


let compFilter={pitch:0,roll:0,yaw:0};
const COMP_ALPHA=0.98;

let ekf={
  pos:new THREE.Vector3(0,0,0),
  vel:new THREE.Vector3(0,0,0),
  posVariance:0.01,
  velVariance:0.05,
  confidence:1.0
};

let magFailure=false;
let baroFailure=false;
let accelFailure=false;
let gpsFailure=false;
let opticalFlowActive=false;
let imuTemperature=25;
const IMU_TEMP_COEF=0.0008;
let rawGyro={x:0,y:0,z:0};
let filteredGyro={x:0,y:0,z:0};
let positionSigma=0.02;
let gpsSatellites=12;
let gpsHdop=0.8;
let ofQuality=0;
let ofActive=false;
let magFailTimer=0;
let baroFailTimer=0;
let gpsFailTimer=0;


let baroDrift=0;


let imuFilterBuf=[];
const IMU_FILTER_SIZE=5;



let lessonTargetMesh=null;
let lessonTargetPos=new THREE.Vector3();
let lessonHintTimer=0;


let pidCustom={
  pitch:{kp:5.0,ki:0,kd:0.008},
  roll:{kp:5.0,ki:0,kd:0.008},
  yaw:{kp:6.5,ki:0,kd:0.010}
};
let pidDefault={
  pitch:{kp:5.0,ki:0,kd:0.008},
  roll:{kp:5.0,ki:0,kd:0.008},
  yaw:{kp:6.5,ki:0,kd:0.010}
};


const COURSES={
  basics:{name:'Основы БПЛА',desc:'Классификация, конструкция, компоненты',
    check:s=>s.missionsDone>=10},
  flight:{name:'Динамика полёта',desc:'Аэродинамика, стабилизация, ПИД',
    check:s=>s.totalFlightTime>=600&&s.maxAltitude>=50},
  pilot:{name:'Пилот AETHER',desc:'Полный курс — уроки 1-200 + достижения',
    check:s=>s.missionsDone>=100&&s.allCorrect>=100},
  master:{name:'Мастер полёта',desc:'Все уроки + 90% точность квиза + 500 колец',
    check:s=>s.missionsDone>=200&&s.allCorrect>=500&&s.ringsPassed>=100},
  expert:{name:'Эксперт-инженер',desc:'Полное освоение: все достижения и 1000+ верных ответов',
    check:s=>s.allCorrect>=1000&&Object.keys(unlockedAch).length>=25}
};

const FAILURES=[
  {id:'motor1',name:'Отказ мотора №1',desc:'Полная потеря тяги переднего левого мотора',action:()=>{motorFailureIndex=0;motorFailureTimer=99;}},
  {id:'motor2',name:'Отказ мотора №2',desc:'Полная потеря тяги переднего правого мотора',action:()=>{motorFailureIndex=1;motorFailureTimer=99;}},
  {id:'motor3',name:'Отказ мотора №3',desc:'Полная потеря тяги заднего левого мотора',action:()=>{motorFailureIndex=2;motorFailureTimer=99;}},
  {id:'motor4',name:'Отказ мотора №4',desc:'Полная потеря тяги заднего правого мотора',action:()=>{motorFailureIndex=3;motorFailureTimer=99;}},
  {id:'mag',name:'Отказ компаса',desc:'Дрон теряет курс, начинает крутить',action:()=>{toggleMagFailure();}},
  {id:'baro',name:'Отказ барометра',desc:'Высота становится нестабильной',action:()=>{toggleBaroFailure();}},
  {id:'gps',name:'Отказ GPS',desc:'Потеря позиционирования, RTH недоступен',action:()=>{toggleGpsFailure();}},
  {id:'accel',name:'Отказ акселерометра',desc:'Дрон теряет чувство горизонта',action:()=>{toggleAccelFailure();}},
  {id:'battery',name:'Критический разряд',desc:'Батарея 3% — режим возврата домой',action:()=>{physics.battery.charge=0.03;}},
  {id:'wind',name:'Сильный ветер 12 м/с',desc:'Экстремальные условия',action:()=>{windModel.enabled=true;windModel.base.set(8,0,8);}},
  {id:'fog',name:'Густой туман',desc:'Видимость < 20 метров',action:()=>{applyWeather('fog');}},
  {id:'storm',name:'Гроза',desc:'Молнии, турбулентность, помехи связи',action:()=>{applyWeather('storm');}}
];


const REGULATIONS=[
  {flag:'🇷🇺',name:'Россия',reg:'ФАП-108',limit:'120 м',weight:'>150 г регистрация',night:'Только с разрешения',rth:'Обязателен'},
  {flag:'🇺🇸',name:'США',reg:'FAA Part 107',limit:'122 м',weight:'>250 г регистрация',night:'С сертификатом',rth:'Рекомендован'},
  {flag:'🇪🇺',name:'Евросоюз',reg:'EASA Open',limit:'120 м',weight:'>250 г регистрация',night:'Только класс C2+',rth:'Обязателен'},
  {flag:'🇬🇧',name:'Великобритания',reg:'CAA',limit:'120 м',weight:'>250 г регистрация',night:'С разрешения',rth:'Рекомендован'},
  {flag:'🇨🇳',name:'Китай',reg:'CAAC',limit:'120 м',weight:'>250 г регистрация',night:'Только днём',rth:'Обязателен'},
  {flag:'🇯🇵',name:'Япония',reg:'JCAB',limit:'150 м',weight:'>200 г регистрация',night:'Запрещено',rth:'Рекомендован'},
  {flag:'🇦🇺',name:'Австралия',reg:'CASA',limit:'120 м',weight:'>250 г регистрация',night:'С разрешения',rth:'Обязателен'},
  {flag:'🇨🇦',name:'Канада',reg:'Transport Canada',limit:'122 м',weight:'>250 г регистрация',night:'С дроном C2+',rth:'Рекомендован'}
];


const CRASH_CASES=[
  {year:'2018',title:'Гавайи · Maui',desc:'Дрон потерял управление из-за магнитных помех вблизи ЛЭП. Урок: проверяйте компас и избегайте магнитных аномалий.'},
  {year:'2020',title:'Канада · Vancouver',desc:'VRS при быстром спуске с 40 м. Потеря тяги, крушение. Урок: избегайте вертикального спуска > 5 м/с.'},
  {year:'2019',title:'Германия · Frankfurt',desc:'Отказ GPS при полёте в ущелье. Дрон улетел от оператора. Урок: не влетайте в каньоны без визуальной ориентации.'},
  {year:'2021',title:'Австралия · Sydney',desc:'Разряд батареи в мороз — Li-Po теряет ёмкость. Урок: предварительный прогрев и запас хода 30%.'},
  {year:'2017',title:'Норвегия · Bergen',desc:'Отказ одного мотора у гексакоптера. Дрон сохранил устойчивость. Урок: гексакоптер выдерживает потерю 1 мотора.'},
  {year:'2022',title:'США · Arizona',desc:'Ground effect вызвал неожиданный подъём. Курс потерян. Урок: близко к земле тяга растёт — уменьшайте газ.'},
  {year:'2020',title:'Индия · Mumbai',desc:'Потеря связи 2.4 ГГц в городском каньоне. Failsafe сработал — дрон вернулся. Урок: всегда проверяйте RTH.'},
  {year:'2023',title:'Исландия · Reykjavik',desc:'Флаттер винтов на скорости 30 м/с. Винты разрушились. Урок: не превышайте скоростные лимиты.'}
];

let anatomyCtx=null;
let anatomyParts=[];
let anatomySelected=null;

function openAnatomy(){
  const panel=document.getElementById('anatomyPanel');
  if(!panel)return;
  panel.style.display='block';
  const cv=document.getElementById('anatomyCanvas');
  anatomyCtx=cv.getContext('2d');
  anatomyParts=[
    {id:'frame',name:'Рама',x:450,y:250,w:280,h:80,color:'#556',info:'Карбоновая X-рама',spec:{'Материал':'Карбон 3K','Толщина':'4 мм','Вес':'~90 г','Нагрузка':'до 5 кг'}},
    {id:'motor1',name:'Мотор 1 (перед. лев.)',x:230,y:150,w:60,h:60,color:'#4a4a4a',info:'BLDC-мотор',spec:{'KV':'1700 об/В','Обороты макс':'21000','Мощность':'250 Вт','Тяга':'~700 г'}},
    {id:'motor2',name:'Мотор 2 (перед. прав.)',x:610,y:150,w:60,h:60,color:'#4a4a4a',info:'BLDC-мотор',spec:{'KV':'1700 об/В','Обороты макс':'21000','Мощность':'250 Вт','Тяга':'~700 г'}},
    {id:'motor3',name:'Мотор 3 (задн. лев.)',x:230,y:350,w:60,h:60,color:'#4a4a4a',info:'BLDC-мотор',spec:{'KV':'1700 об/В','Обороты макс':'21000','Мощность':'250 Вт','Тяга':'~700 г'}},
    {id:'motor4',name:'Мотор 4 (задн. прав.)',x:610,y:350,w:60,h:60,color:'#4a4a4a',info:'BLDC-мотор',spec:{'KV':'1700 об/В','Обороты макс':'21000','Мощность':'250 Вт','Тяга':'~700 г'}},
    {id:'prop',name:'Пропеллеры',x:200,y:120,w:120,h:120,color:'#88ddff',info:'5" трёхлопастные',spec:{'Диаметр':'5 дюймов','Шаг':'4.5"','Лопасти':'3','Материал':'Поликарбонат'}},
    {id:'battery',name:'Батарея Li-Po',x:410,y:270,w:80,h:60,color:'#aa4444',info:'6S Li-Po',spec:{'Напряжение':'22.2 В','Ёмкость':'1500 мА·ч','C-rate':'75C','Вес':'~250 г'}},
    {id:'fc',name:'Полётный контроллер',x:430,y:210,w:60,h:40,color:'#4a88aa',info:'FC с IMU',spec:{'Процессор':'STM32 F7','Гироскоп':'ICM-42688','Частота':'8 кГц','Прошивка':'Betaflight'}},
    {id:'camera',name:'FPV-камера',x:440,y:320,w:50,h:40,color:'#333',info:'Камера FPV',spec:{'Разрешение':'1200 TVL','FOV':'120°','Задержка':'< 20 мс'}},
    {id:'vtx',name:'Видеопередатчик',x:490,y:320,w:50,h:40,color:'#666',info:'VTX 5.8 ГГц',spec:{'Мощность':'до 800 мВт','Каналов':'40','Задержка':'низкая'}},
    {id:'rx',name:'Приёмник RC',x:380,y:130,w:50,h:40,color:'#884488',info:'ELRS 2.4 ГГц',spec:{'Протокол':'CRSF','Задержка':'< 4 мс','Дальность':'до 10 км'}},
    {id:'landing',name:'Посадочные стойки',x:420,y:390,w:120,h:30,color:'#222',info:'Стойки',spec:{'Материал':'TPU','Высота':'~50 мм'}}
  ];
  drawAnatomy();
  cv.onclick=(e)=>{
    const r=cv.getBoundingClientRect();
    const mx=(e.clientX-r.left)*(cv.width/r.width);
    const my=(e.clientY-r.top)*(cv.height/r.height);
    for(let i=anatomyParts.length-1;i>=0;i--){
      const p=anatomyParts[i];
      if(mx>=p.x&&mx<=p.x+p.w&&my>=p.y&&my<=p.y+p.h){
        anatomySelected=p.id;
        showAnatomyInfo(p);
        drawAnatomy();
        break;
      }
    }
  };
}

function drawAnatomy(){
  if(!anatomyCtx)return;
  const ctx=anatomyCtx;
  ctx.fillStyle='#0a1428';
  ctx.fillRect(0,0,900,500);
  ctx.strokeStyle='rgba(0,229,255,0.06)';
  ctx.lineWidth=1;
  for(let x=0;x<900;x+=30){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,500);ctx.stroke();}
  for(let y=0;y<500;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke();}
  ctx.fillStyle=anatomySelected==='frame'?'#6a6a88':'#556';
  ctx.fillRect(310,210,280,80);
  ctx.strokeStyle=anatomySelected==='frame'?'#ffcc44':'#88a';
  ctx.lineWidth=2;
  ctx.strokeRect(310,210,280,80);
  for(let i=1;i<=4;i++){
    const m=anatomyParts.find(p=>p.id==='motor'+i);
    ctx.fillStyle=anatomySelected==='motor'+i?'#ffcc44':'#4a4a4a';
    ctx.beginPath();
    ctx.arc(m.x+30,m.y+30,30,0,PI*2);
    ctx.fill();
    ctx.strokeStyle=anatomySelected==='motor'+i?'#ffcc44':'#666';
    ctx.lineWidth=2;
    ctx.stroke();
    ctx.fillStyle='#fff';
    ctx.font='bold 16px Consolas';
    ctx.textAlign='center';
    ctx.fillText(i,m.x+30,m.y+36);
  }
  for(let i=1;i<=4;i++){
    const m=anatomyParts.find(p=>p.id==='motor'+i);
    ctx.strokeStyle=anatomySelected==='prop'?'#ffcc44':'rgba(136,221,255,0.5)';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.arc(m.x+30,m.y+30,55,0,PI*2);
    ctx.stroke();
    for(let b=0;b<3;b++){
      const a=b*PI*2/3;
      ctx.beginPath();
      ctx.moveTo(m.x+30,m.y+30);
      ctx.lineTo(m.x+30+Math.cos(a)*55,m.y+30+Math.sin(a)*55);
      ctx.stroke();
    }
  }
  const bat=anatomyParts.find(p=>p.id==='battery');
  ctx.fillStyle=anatomySelected==='battery'?'#ffcc44':'#aa4444';
  ctx.fillRect(bat.x,bat.y,bat.w,bat.h);
  ctx.strokeStyle=anatomySelected==='battery'?'#ffcc44':'#cc6666';
  ctx.strokeRect(bat.x,bat.y,bat.w,bat.h);
  const fc=anatomyParts.find(p=>p.id==='fc');
  ctx.fillStyle=anatomySelected==='fc'?'#ffcc44':'#4a88aa';
  ctx.fillRect(fc.x,fc.y,fc.w,fc.h);

  const cam=anatomyParts.find(p=>p.id==='camera');
  ctx.fillStyle=anatomySelected==='camera'?'#ffcc44':'#333';
  ctx.fillRect(cam.x,cam.y,cam.w,cam.h);
  ctx.strokeStyle=anatomySelected==='camera'?'#ffcc44':'#666';
  ctx.strokeRect(cam.x,cam.y,cam.w,cam.h);
  ctx.fillStyle='#00e5ff';
  ctx.beginPath();
  ctx.arc(cam.x+25,cam.y+20,6,0,PI*2);
  ctx.fill();
  const vtx=anatomyParts.find(p=>p.id==='vtx');
  ctx.fillStyle=anatomySelected==='vtx'?'#ffcc44':'#666';
  ctx.fillRect(vtx.x,vtx.y,vtx.w,vtx.h);
  ctx.strokeStyle=anatomySelected==='vtx'?'#ffcc44':'#888';
  ctx.strokeRect(vtx.x,vtx.y,vtx.w,vtx.h);
  const rx=anatomyParts.find(p=>p.id==='rx');
  ctx.fillStyle=anatomySelected==='rx'?'#ffcc44':'#884488';
  ctx.fillRect(rx.x,rx.y,rx.w,rx.h);
  ctx.strokeStyle=anatomySelected==='rx'?'#ffcc44':'#aa66aa';
  ctx.strokeRect(rx.x,rx.y,rx.w,rx.h);
  const lg=anatomyParts.find(p=>p.id==='landing');
  ctx.fillStyle=anatomySelected==='landing'?'#ffcc44':'#222';
  ctx.fillRect(lg.x,lg.y,lg.w,lg.h);
  ctx.strokeStyle=anatomySelected==='landing'?'#ffcc44':'#444';
  ctx.strokeRect(lg.x,lg.y,lg.w,lg.h);
  ctx.fillStyle='#88c8e0';
  ctx.font='11px Consolas';
  ctx.textAlign='center';
  for(let i=1;i<=4;i++){
    const m=anatomyParts.find(p=>p.id==='motor'+i);
    const labels=['ЛЕВ.ПЕР','ПРАВ.ПЕР','ЛЕВ.ЗАД','ПРАВ.ЗАД'];
    ctx.fillText(labels[i-1],m.x+30,m.y+75);
  }
}
function showAnatomyInfo(part){
  const el=document.getElementById('anatomyInfo');
  if(!el)return;
  let html='<h4>'+part.name+'</h4>';
  html+='<div style="color:#88c8e0;font-size:12px;margin-bottom:10px">'+part.info+'</div>';
  if(part.spec){
    Object.keys(part.spec).forEach(k=>{
      html+='<div class="spec"><b>'+k+':</b> '+part.spec[k]+'</div>';
    });
  }
  el.innerHTML=html;
}
function closeAnatomy(){
  const p=document.getElementById('anatomyPanel');
  if(p)p.style.display='none';
}
function openPidTuner(){
  const p=document.getElementById('pidTuner');
  if(!p)return;
  p.style.display='block';
  ['pitch','roll','yaw'].forEach(axis=>{
    ['kp','ki','kd'].forEach(k=>{
      const slider=p.querySelector(`input[oninput*="'${axis}','${k}'"]`);
      const valEl=document.getElementById('pt-'+k+'-'+axis);
      if(slider){
        let v;
        if(k==='kp')v=pidCustom[axis].kp*10;
        else if(k==='ki')v=pidCustom[axis].ki*100;
        else v=pidCustom[axis].kd*100;
        slider.value=Math.round(v);
      }
      updatePidLabel(axis,k);
    });
  });
}
function closePidTuner(){
  const p=document.getElementById('pidTuner');
  if(p)p.style.display='none';
}
function pidChange(axis,param,value){
  value=parseFloat(value);
  if(param==='kp')pidCustom[axis].kp=value/10;
  else if(param==='ki')pidCustom[axis].ki=value/100;
  else if(param==='kd')pidCustom[axis].kd=value/100;
  updatePidLabel(axis,param);
  applyPidToController();
  checkAchievements();
}
function updatePidLabel(axis,param){
  const el=document.getElementById('pt-'+param+'-'+axis);
  if(!el)return;
  const v=pidCustom[axis][param];
  el.textContent=param==='kp'?v.toFixed(1):v.toFixed(3);
}
function applyPidToController(){
  if(!controller)return;
  const s=params.pidScale;
  controller.attPitch.kp=pidCustom.pitch.kp*s;
  controller.attRoll.kp=pidCustom.roll.kp*s;
  controller.attYaw.kp=pidCustom.yaw.kp*s;
  controller.ratePitch.kd=pidCustom.pitch.kd*s;
  controller.rateRoll.kd=pidCustom.roll.kd*s;
  controller.rateYaw.kd=pidCustom.yaw.kd*s;
}
function pidApplyDefault(){
  Object.keys(pidDefault).forEach(a=>{
    pidCustom[a].kp=pidDefault[a].kp;
    pidCustom[a].ki=pidDefault[a].ki;
    pidCustom[a].kd=pidDefault[a].kd;
  });
  openPidTuner();
  applyPidToController();
  showToast('🎛 ПИД по умолчанию');
}
function pidSaveCustom(){
  try{
    localStorage.setItem('aether_pid_v23',JSON.stringify(pidCustom));
    showToast('💾 ПИД сохранён');
  }catch(e){}
}
function pidResetAll(){
  pidApplyDefault();
  showToast('⚠ ПИД сброшен');
}
function loadCustomPid(){
  try{
    const s=localStorage.getItem('aether_pid_v23');
    if(s)pidCustom=JSON.parse(s);
  }catch(e){}
}
function openFlightCalc(){
  const p=document.getElementById('flightCalc');
  if(p)p.style.display='block';
}
function closeFlightCalc(){
  const p=document.getElementById('flightCalc');
  if(p)p.style.display='none';
}
function flightCalcGo(){
  const cap=parseFloat(document.getElementById('fc-cap').value)||0;
  const amp=parseFloat(document.getElementById('fc-amp').value)||0;
  const res=parseFloat(document.getElementById('fc-res').value)||0;
  const spd=parseFloat(document.getElementById('fc-spd').value)||0;
  const cargo=parseFloat(document.getElementById('fc-cargo').value)||0;
  if(cap<=0||amp<=0){document.getElementById('calcResult').innerHTML='❌ Введи корректные значения';return;}
  const usableCap=cap*(1-res/100);
  const timeMin=(usableCap/1000)/amp*60;
  const timeHours=timeMin/60;
  const rangeM=timeMin*60*spd;
  const rangeKm=rangeM/1000;
  const cargoPenalty=1+cargo*0.1;
  const adjTimeMin=timeMin/cargoPenalty;
  const adjRangeKm=(adjTimeMin*60*spd)/1000;
  const html=
    '📊 <b>Результаты</b><br>'+
    '⏱ Время полёта: <b>'+timeMin.toFixed(1)+' мин</b> ('+(timeMin*60).toFixed(0)+' с)<br>'+
    '📍 Макс. радиус: <b>'+rangeKm.toFixed(2)+' км</b><br>'+
    '🔋 Используемо: <b>'+usableCap.toFixed(0)+' мА·ч</b> из '+cap+'<br>'+
    '⚡ Расход: <b>'+amp.toFixed(1)+' А</b> · '+res+'% резерв<br>'+
    '<hr style="border-color:rgba(179,102,255,0.3);margin:8px 0">'+
    (cargo>0?
      '⚖ С грузом <b>'+cargo.toFixed(1)+' кг</b>:<br>'+
      '⏱ Время: <b>'+adjTimeMin.toFixed(1)+' мин</b> (−'+((1-adjTimeMin/timeMin)*100).toFixed(0)+'%)<br>'+
      '📍 Радиус: <b>'+adjRangeKm.toFixed(2)+' км</b>' :
      '⚖ Груз не добавлен');

  document.getElementById('calcResult').innerHTML=html;
}
function flightCalcReset(){
  document.getElementById('fc-cap').value='1500';
  document.getElementById('fc-amp').value='15';
  document.getElementById('fc-res').value='20';
  document.getElementById('fc-spd').value='12';
  document.getElementById('fc-cargo').value='0';
  document.getElementById('calcResult').innerHTML='Нажми <b>«Рассчитать»</b> для оценки характеристик полёта';
}

function openFailureSim(){
  const p=document.getElementById('failureSim');
  if(!p)return;
  p.style.display='block';
  const grid=document.getElementById('failureGrid');
  grid.innerHTML='';
  FAILURES.forEach(f=>{
    const card=document.createElement('div');
    card.className='failure-card';
    card.onclick=()=>{runFailure(f.id);};
    card.innerHTML='<div class="fc-title">'+f.name+'</div><div class="fc-desc">'+f.desc+'</div>';
    grid.appendChild(card);
  });
}
function closeFailureSim(){
  const p=document.getElementById('failureSim');
  if(p)p.style.display='none';
}
function runFailure(id){
  const f=FAILURES.find(x=>x.id===id);
  if(!f)return;
  f.action();
  showToast('💥 '+f.name,true)
}
function failureReset(){
  motorFailureIndex=-1;
  motorFailureTimer=0;
  magFailure=false;baroFailure=false;accelFailure=false;gpsFailure=false;
  removeWarning('magfail');removeWarning('barofail');
  removeWarning('accelfail');removeWarning('gpsfail');
  const gd=document.getElementById('gpsDenied');if(gd)gd.style.display='none';
  if(physics)battery.charge=Math.max(physics.battery.charge,0.8);
  windModel.enabled=false;windModel.base.set(0,0,0);
  applyWeather('clear');
  updateSensorUI();
  showToast('⟲ Все системы восстановлены');
}
function openCrashCase(){
  const p=document.getElementById('crashCase');
  if(!p)return;
  p.style.display='block';
  const list=document.getElementById('crashCaseList');
  list.innerHTML='';
  CRASH_CASES.forEach(c=>{
    const card=document.createElement('div');
    card.className='crash-card';
    card.onclick=()=>showToast('📖 '+c.title);
    card.innerHTML='<div class="cc-year">'+c.year+'</div>'+
      '<div class="cc-title">'+c.title+'</div>'+
      '<div class="cc-desc">'+c.desc+'</div>';
    list.appendChild(card);
  });
}
function closeCrashCase(){
  const p=document.getElementById('crashCase');
  if(p)p.style.display='none';
}
function openCertificate(courseKey){
  const c=COURSES[courseKey];
  if(!c)return;
  const s=getStats();
  if(!c.check(s)){
    showToast('❌ Курс не завершён',true);
    return;
  }
  const p=document.getElementById('certificateModal');
  if(!p)return;
  p.style.display='block';
  document.getElementById('certCourse').textContent=c.name.toUpperCase();
  document.getElementById('certDesc').textContent=c.desc;
  const d=new Date();
  document.getElementById('certDate').textContent=d.toLocaleDateString('ru-RU');
 
  let allDone=true;
  Object.keys(COURSES).forEach(k=>{if(!COURSES[k].check(s))allDone=false;});
  if(allDone)document.getElementById('certName').textContent='МАСТЕР SKYFORGE';
  else document.getElementById('certName').textContent='ПИЛОТ';
}
function closeCertificate(){
  const p=document.getElementById('certificateModal');
  if(p)p.style.display='none';
}
function printCertificate(){
  window.print();
}
function downloadCertificate(){
  const c=document.getElementById('certCourse').textContent;
  const n=document.getElementById('certName').textContent;
  const d=document.getElementById('certDate').textContent;
  const text='SKYFORGE FLIGHT ACADEMY\n\nСЕРТИФИКАТ\n\n'+n+'\n\nуспешно завершил(а) курс:\n'+c+'\n\nДата: '+d+'\nSKYFORGE · MMXXVI\n';
  const blob=new Blob([text],{type:'text/plain'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='aether_certificate_'+c.replace(/\s/g,'_')+'.txt';
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥 Сертификат скачан');
}
function openRegulations(){
  const p=document.getElementById('regulations');
  if(!p)return;
  p.style.display='flex';
  const grid=document.getElementById('regionsGrid');
  grid.innerHTML='';
  REGULATIONS.forEach((r,i)=>{
    const card=document.createElement('div');
    card.className='region-card';
    card.innerHTML='<span class="rc-flag">'+r.flag+'</span>'+
      '<div class="rc-name">'+r.name+' · '+r.reg+'</div>'+
      '<div class="rc-row"><span class="rc-lbl">Лимит высоты:</span><span class="rc-val">'+r.limit+'</span></div>'+
      '<div class="rc-row"><span class="rc-lbl">Регистрация:</span><span class="rc-val">'+r.weight+'</span></div>'+
      '<div class="rc-row"><span class="rc-lbl">Ночью:</span><span class="rc-val">'+r.night+'</span></div>'+
      '<div class="rc-row"><span class="rc-lbl">RTH:</span><span class="rc-val">'+r.rth+'</span></div>';
    grid.appendChild(card);
  });
}
function closeRegulations(){
  const p=document.getElementById('regulations');
  if(p)p.style.display='none';
}
function updateLessonTarget(){
  if(currentScene!=='tutorial'||!LESSONS[currentMission]){
    if(lessonTargetMesh)lessonTargetMesh.visible=false;
    return;
  }
  const m=LESSONS[currentMission];
  if(!lessonTargetMesh){
    const geo=new THREE.RingGeometry(2.5,3,24);
    const mat=new THREE.MeshBasicMaterial({
      color:0xffcc44,transparent:true,opacity:0.6,
      side:THREE.DoubleSide,depthWrite:false
    });
    lessonTargetMesh=new THREE.Mesh(geo,mat);
    lessonTargetMesh.rotation.x=-PI/2;
    lessonTargetMesh.userData.worldObject=true;
    scene.add(lessonTargetMesh);
    const geo2=new THREE.ConeGeometry(0.8,1.5,8);
    const mat2=new THREE.MeshBasicMaterial({
      color:0xffcc44,transparent:true,opacity:0.9,
      depthWrite:false
    });
    const arrow=new THREE.Mesh(geo2,mat2);
    arrow.position.y=3;
    arrow.rotation.x=PI;
    lessonTargetMesh.add(arrow);
  }
  if(m.resetPos){
    lessonTargetMesh.position.set(m.resetPos.x,0.1,m.resetPos.z);
    lessonTargetMesh.visible=true;
    const pulse=1+Math.sin(frameCounter*0.1)*0.15;
    lessonTargetMesh.scale.set(pulse,pulse,1)
    const el=document.getElementById('lessonTarget');
    if(el){
      const screenPos=_v1.set(m.resetPos.x,m.resetPos.y,m.resetPos.z);
      screenPos.project(camera);
      if(screenPos.z<1){
        const x=(screenPos.x*0.5+0.5)*window.innerWidth;
        const y=(-screenPos.y*0.5+0.5)*window.innerHeight;
        el.style.display='block';
        el.style.left=(x-30)+'px';
        el.style.top=(y-30)+'px';
      }else{
        el.style.display='none';
      }
    }
  }else{
    if(lessonTargetMesh)lessonTargetMesh.visible=false;
    const el=document.getElementById('lessonTarget');
    if(el)el.style.display='none';
  }
}
function showLessonHint(text){
  const el=document.getElementById('lessonHint');
  if(!el)return;
  el.textContent=text;
  el.style.display='block';
  clearTimeout(window._lessonHintTimer);
  window._lessonHintTimer=setTimeout(()=>{el.style.display='none';},5000);
}
const MIXERS={
  quadX:{
    label:'X4',
    arms:[
      {a:Math.PI/4, rpmSign:1, yawSign:1},
      {a:-Math.PI/4, rpmSign:-1, yawSign:-1},
      {a:Math.PI*3/4, rpmSign:-1, yawSign:1},
      {a:-Math.PI*3/4, rpmSign:1, yawSign:-1}
    ]
  },
  hexaX:{
    label:'HEXA-X',
    arms:[
      {a:0, rpmSign:1, yawSign:1},
      {a:Math.PI/3, rpmSign:-1, yawSign:-1},
      {a:2*Math.PI/3, rpmSign:1, yawSign:1},
      {a:Math.PI, rpmSign:-1, yawSign:-1},
      {a:4*Math.PI/3, rpmSign:1, yawSign:1},
      {a:5*Math.PI/3, rpmSign:-1, yawSign:-1}
    ]
  },
  triY:{
    label:'TRI-Y',
    arms:[
      {a:0, rpmSign:1, yawSign:1},
      {a:2*Math.PI/3, rpmSign:-1, yawSign:-1},
      {a:4*Math.PI/3, rpmSign:-1, yawSign:-1}
    ]
  }
};
let propellerHealth=[1,1,1,1];
let propBrokenFlags=[false,false,false,false];
let cgOffset=new THREE.Vector3(0,0,0);
let cgOffsetTarget=new THREE.Vector3(0,0,0);
let bladeFlapAngle=0;
let pFactorValue=0;
let inducedFlowValue=0;
let precessionValue=0;
let reactiveTorqueValue=0
let machNumber=0;
let humidity=0.5;
let batteryInternalR=0;
let thermals=[];
let linkQuality=1.0;
let linkQualityTarget=1.0;
let gyroBiasVariance=0.000001;
let gyroWhiteNoise=0.0015;
let timeSinceArm=0;
let cargoAttached=false;
let cargoMass=0;
function getMixerForModel(modelKey){
  if(modelKey==='hexa'||modelKey==='cargo')return MIXERS.hexaX;
  if(modelKey==='tri')return MIXERS.triY;
  return MIXERS.quadX;
}
const CAMERA_LABELS=['ОРБИТА','FPV','СВЕРХУ','ПОГОНЯ','КАБИНА','ОЧКИ','КИНО','СВОБОДНАЯ'];
const CAMERA_COUNT=8;
let zoomLevel=1.0;        
let zoomTarget=1.0;         
let shakeEnabled=true;      
let shakeIntensity=0;       
let pipEnabled=false;      
let nightVisionOn=false;    
let thermalOn=false;       
let lensDirtOn=false;      
let motionBlurOn=false;    
let cinemaActive=false;     
let gogglesActive=false; 
let onboardingRec=false;   
let recTime=0;            
let pipCtx=null;           
let pipCamera=null;        
let _cinemaTime=0;         
function initCameraController(){
  const pipCv=document.getElementById('pipCanvas');
  if(pipCv)pipCtx=pipCv.getContext('2d');
  if(camera){
    pipCamera=camera.clone();
    pipCamera.fov=90; 
    pipCamera.updateProjectionMatrix();
  }
}
function updateCameraLabel(){
  const lbl=document.getElementById('camLabel');
  if(lbl)lbl.textContent=CAMERA_LABELS[cameraMode]||'ORBIT';
}
function prevCamera(){
  cameraMode=(cameraMode-1+CAMERA_COUNT)%CAMERA_COUNT;
  applyCameraMode();
}
function nextCamera(){
  cameraMode=(cameraMode+1)%CAMERA_COUNT;
  applyCameraMode();
}
function applyCameraMode(){
  cinemaActive=(cameraMode===6);
  gogglesActive=(cameraMode===5);
  const cbars=document.getElementById('cinemaBars');
  if(cbars)cbars.style.display=cinemaActive?'block':'none';
  const gog=document.getElementById('gogglesOverlay');
  if(gog)gog.style.display=gogglesActive?'block':'none';
  lookOffsetYaw=0;
  lookOffsetPitch=0;
  updateCameraLabel();
  showToast('📷 '+CAMERA_LABELS[cameraMode]);
}

function cycleCamera(){
  nextCamera();
}



let flightMode='angle';
const FLIGHT_MODE_LABEL={angle:'УГОЛ',horizon:'ГОРИЗОНТ',acro:'АКРО',alt:'ВЫСОТА',gps:'GPS'};
let homePos=new THREE.Vector3(0,0,0);
const WEATHER_LABELS={clear:{ico:'☀️',txt:'ЯСНО'},cloudy:{ico:'⛅',txt:'ОБЛАЧНО'},rain:{ico:'🌧',txt:'ДОЖДЬ'},storm:{ico:'⛈',txt:'ГРОЗА'},snow:{ico:'🌨',txt:'СНЕГ'},fog:{ico:'🌫',txt:'ТУМАН'}};
let homeSet=false;
let flightTimerValue=0;
let flightTimerRunning=false;
const GEOFENCE_RADIUS=280;
const GEOFENCE_MAX_ALT=200;
let gyroDrift={x:0,y:0,z:0};
let gyroDriftRate={x:0,y:0,z:0};
let accelBias={x:0,y:0,z:0};
let magInterference=0;
const MOTOR_THERMAL={temp:[25,25,25,25],ambient:25,heatPerWatt:0.0009,coolingK:0.06,maxTemp:120,efficiencyDrop:0.35};
let perlinSeed=Math.random()*1000;
function perlin1D(x){return Math.sin(x*1.7)*0.5+Math.sin(x*3.3)*0.3+Math.sin(x*5.9)*0.2;}
function perlin2D(x,y){return perlin1D(x+perlinSeed)*perlin1D(y+perlinSeed*2)*0.5+perlin1D(x*0.5+y*0.5)*0.5;}
let urbanGustVec=new THREE.Vector3();
let activeWarnings=[];
let blackboxLog=[];
let blackboxRecording=false;
const BLACKBOX_MAX=3000;
let compassCtx=null,attitudeCtx=null,homeArrowCtx=null;
let gpsFix=1.0;
let gpsFixTimer=0;
let rthActive=false;
let rthPhase='none';
let rthTargetAlt=0;

const SKY_COLORS={
  nightTop:new THREE.Color(0x02030a),nightMid:new THREE.Color(0x0a1030),nightBot:new THREE.Color(0x151835),
  duskTop:new THREE.Color(0x2a1a4a),duskMid:new THREE.Color(0x884466),duskBot:new THREE.Color(0xff8855),
  dayTop:new THREE.Color(0x0a4a8c),dayMid:new THREE.Color(0x5aade0),dayBot:new THREE.Color(0xa9c9df),
  topC:new THREE.Color(),midC:new THREE.Color(),botC:new THREE.Color()
};
const SAVE_KEY='aether_save_v23',QUIZ_STATS_KEY='aether_quiz_v23',ACH_KEY='aether_ach_v23',MODELS_USED_KEY='aether_models_v23',EXTRA_KEY='aether_extra_v23';
const DRONE_MODELS={
racing:{name:'🏁 Racing',desc:'Скоростной клин',mass:0.65,maxThrust:60,maxYawRate:15,motorTau:0.012,pidScale:1.5,dragAng:0.10,colorMain:0x8b1a1a,colorAccent:0xff2200,Ixx:0.005,Iyy:0.010,Izz:0.005,kv:2300,propDiameter:5.1,maxRPM:28000,batteryCells:4,batteryCapacity:1300,batteryC:75,escResistance:0.018,motorEfficiency:0.78,shape:'wedge',hasAntenna:true,hasCamera:true,hasStabilizers:true,hasLEDs:true,ledColors:[0xff2200,0x00ff44,0xff2200,0x00ff44],bodyW:0.32,bodyH:0.06,bodyD:0.70,armLength:0.30,armAngles:[42,-42,138,-138]},
freestyle:{name:'🤸 Freestyle',desc:'X-рама',mass:0.70,maxThrust:52,maxYawRate:12,motorTau:0.018,pidScale:1.1,dragAng:0.15,colorMain:0x2a2a2a,colorAccent:0x00d4ff,Ixx:0.008,Iyy:0.015,Izz:0.008,kv:1700,propDiameter:5,maxRPM:21000,batteryCells:6,batteryCapacity:1500,batteryC:75,escResistance:0.022,motorEfficiency:0.80,shape:'drone',hasAntenna:true,hasCamera:true,hasStabilizers:false,hasLEDs:true,ledColors:[0xff2200,0x00ff44,0x00ff44,0xff2200],bodyW:0.45,bodyH:0.10,bodyD:0.55,armLength:0.30,armAngles:[45,-45,135,-135]},
  cinematic:{name:'🎥 Cinematic',desc:'С подвесом',mass:1.6,maxThrust:24,maxYawRate:3,motorTau:0.13,pidScale:0.55,dragAng:0.22,colorMain:0x3a3a42,colorAccent:0x8a8aff,Ixx:0.028,Iyy:0.048,Izz:0.028,kv:900,propDiameter:9,maxRPM:11000,batteryCells:6,batteryCapacity:5000,batteryC:25,escResistance:0.030,motorEfficiency:0.82,shape:'saucer',hasAntenna:true,hasCamera:true,hasStabilizers:true,hasLEDs:true,ledColors:[0x8a8aff,0x8a8aff,0xffaa00,0xffaa00],bodyW:0.60,bodyH:0.14,bodyD:0.60,armLength:0.32,armAngles:[45,-45,135,-135]},
  heavy:{name:'🏗 Heavy',desc:'Широкая рама',mass:2.5,maxThrust:48,maxYawRate:2.2,motorTau:0.16,pidScale:0.45,dragAng:0.28,colorMain:0x6a4a2a,colorAccent:0xff8800,Ixx:0.060,Iyy:0.090,Izz:0.060,kv:400,propDiameter:15,maxRPM:6000,batteryCells:6,batteryCapacity:10000,batteryC:20,escResistance:0.045,motorEfficiency:0.80,shape:'hex',hasAntenna:true,hasCamera:false,hasStabilizers:true,hasLEDs:true,ledColors:[0xff6600,0xff6600,0xffaa00,0xffaa00],bodyW:0.72,bodyH:0.16,bodyD:0.72,armLength:0.40,armAngles:[45,-45,135,-135]},
  longrange:{name:'📡 Long Range',desc:'GPS-мачта',mass:1.8,maxThrust:30,maxYawRate:4,motorTau:0.10,pidScale:0.75,dragAng:0.18,colorMain:0x1a2a5a,colorAccent:0x00aaff,Ixx:0.024,Iyy:0.045,Izz:0.024,kv:1100,propDiameter:8,maxRPM:13000,batteryCells:6,batteryCapacity:6000,batteryC:30,escResistance:0.028,motorEfficiency:0.83,shape:'drone',hasAntenna:true,hasCamera:true,hasStabilizers:true,hasLEDs:true,ledColors:[0x00aaff,0x00ff88,0x00ff88,0x00aaff],bodyW:0.35,bodyH:0.10,bodyD:0.80,armLength:0.33,armAngles:[45,-45,135,-135]},
tiny:{name:'🐭 Tiny Whoop',desc:'Микро-дрон',mass:0.15,maxThrust:6,maxYawRate:16,motorTau:0.010,pidScale:1.6,dragAng:0.35,colorMain:0x8a4ac0,colorAccent:0xff66cc,Ixx:0.0008,Iyy:0.0015,Izz:0.0008,kv:19000,propDiameter:1.6,maxRPM:45000,batteryCells:1,batteryCapacity:450,batteryC:30,escResistance:0.15,motorEfficiency:0.65,shape:'saucer',hasAntenna:false,hasCamera:true,hasStabilizers:false,hasLEDs:true,ledColors:[0xff00ff,0x00ffff,0x00ffff,0xff00ff],bodyW:0.26,bodyH:0.06,bodyD:0.26,armLength:0.15,armAngles:[45,-45,135,-135],ducted:true},
  hexa:{name:'⬡ Hexacopter',desc:'6 лучей',mass:3.5,maxThrust:75,maxYawRate:2.5,motorTau:0.18,pidScale:0.5,dragAng:0.22,colorMain:0x2a6a2a,colorAccent:0x66ff66,Ixx:0.080,Iyy:0.120,Izz:0.080,kv:380,propDiameter:14,maxRPM:5800,batteryCells:6,batteryCapacity:12000,batteryC:25,escResistance:0.040,motorEfficiency:0.80,shape:'hex',hasAntenna:true,hasCamera:true,hasStabilizers:true,hasLEDs:true,ledColors:[0xff2200,0x00ff44,0x00ff44,0xff2200,0x00aaff,0x00aaff],bodyW:0.75,bodyH:0.15,bodyD:0.75,armLength:0.44,armAngles:[30,90,150,210,270,330]},
  tri:{name:'🔺 Tri-copter',desc:'Y-схема',mass:1.0,maxThrust:22,maxYawRate:7,motorTau:0.06,pidScale:1.2,dragAng:0.20,colorMain:0x8a4a00,colorAccent:0xffaa22,Ixx:0.018,Iyy:0.030,Izz:0.018,kv:1400,propDiameter:9,maxRPM:13000,batteryCells:4,batteryCapacity:2200,batteryC:45,escResistance:0.025,motorEfficiency:0.78,shape:'tri',hasAntenna:true,hasCamera:true,hasStabilizers:false,hasLEDs:true,ledColors:[0xff8800,0xffaa44,0xffaa44],bodyW:0.42,bodyH:0.10,bodyD:0.58,armLength:0.33,armAngles:[90,210,330]},
interceptor:{name:'⚡ Interceptor',desc:'Стрела',mass:0.55,maxThrust:65,maxYawRate:18,motorTau:0.009,pidScale:2.2,dragAng:0.08,colorMain:0x4a005a,colorAccent:0xff00ff,Ixx:0.004,Iyy:0.008,Izz:0.004,kv:2700,propDiameter:5.1,maxRPM:34000,batteryCells:6,batteryCapacity:1800,batteryC:100,escResistance:0.015,motorEfficiency:0.76,shape:'needle',hasAntenna:true,hasCamera:true,hasStabilizers:true,hasLEDs:true,ledColors:[0xff00ff,0x00ffff,0xff00ff,0x00ffff],bodyW:0.26,bodyH:0.06,bodyD:0.85,armLength:0.34,armAngles:[50,-50,130,-130]},
  cargo:{name:'📦 Cargo',desc:'Грузовой',mass:5.0,maxThrust:115,maxYawRate:1.8,motorTau:0.22,pidScale:0.35,dragAng:0.32,colorMain:0x8a8a1a,colorAccent:0xffdd00,Ixx:0.140,Iyy:0.200,Izz:0.140,kv:180,propDiameter:24,maxRPM:2800,batteryCells:12,batteryCapacity:22000,batteryC:15,escResistance:0.060,motorEfficiency:0.82,shape:'hex',hasAntenna:true,hasCamera:false,hasStabilizers:true,hasLEDs:true,ledColors:[0xffaa00,0xffaa00,0xff6600,0xff6600],bodyW:0.68,bodyH:0.18,bodyD:0.78,armLength:0.44,armAngles:[45,-45,135,-135]}
};
let currentDroneModel='freestyle';
const MODEL_ICONS={racing:{icon:'🏁',short:'Гоночный'},freestyle:{icon:'🤸',short:'Фристайл'},cinematic:{icon:'🎥',short:'Кино'},heavy:{icon:'🏗',short:'Тяжёлый'},longrange:{icon:'📡',short:'Дальний'},tiny:{icon:'🐭',short:'Крошка'},hexa:{icon:'⬡',short:'Гексакоптер'},tri:{icon:'🔺',short:'Трикоптер'},interceptor:{icon:'⚡',short:'Перехватчик'},cargo:{icon:'📦',short:'Грузовой'}};
Object.keys(MODEL_ICONS).forEach((key)=>{
  if(DRONE_MODELS[key])DRONE_MODELS[key].short=MODEL_ICONS[key].short;
});
const THEORY_SECTIONS={
  kinematics:{name:'🏃 Кинематика',facts:['<b>Равномерное:</b> x = x₀ + v·t.','<b>Равноускоренное:</b> v = v₀ + a·t; x = x₀ + v₀t + at²/2.','<b>Без времени:</b> v² = v₀² + 2a·Δx.','v_ср = путь / время.','a = Δv / Δt. Единица — м/с².','Свободное падение: v = gt; h = gt²/2.','ω = 2π/T = 2πf.','v = ω·r.','a_цс = v²/r = ω²r.','a = √(a_t² + a_n²).','Баллистика: L = v₀²·sin(2α)/g.']},
  dynamics:{name:'⚙ Динамика',facts:['<b>I закон:</b> при F=0 тело покоится или движется равномерно.','<b>II закон:</b> F = m·a.','<b>III закон:</b> F₁₂ = −F₂₁.','Масса — мера инертности.','p = m·v.','F·Δt = Δp.','Закон сохранения импульса.','F = mg.','Невесомость — свободное падение.','F = −kx (Гук).','F = μN.','Дрон: T = mg (висение).']},
  statics:{name:'🏛 Статика',facts:['ΣF = 0 и ΣM = 0.','M = F·d (момент).','F₁l₁ = F₂l₂ (рычаг).','Центр тяжести.','I = mL²/12.','I = mR²/2.','I = 2mR²/5.','Штейнер: I = I_ц + md².','L = I·ω.','Гироскопический эффект.']},
  fluids:{name:'🌊 Гидростатика',facts:['p = F/S.','p = ρgh.','Паскаль.','F_A = ρ_ж·g·V.','Условие плавания: F_A = mg.','1 атм ≈ 101 кПа.','На 5 км — ~54 кПа.','На 11 км — ~22 кПа.','Ground effect у поверхности.','ρ воды 1000.','ρ воздуха (0 м) 1.225.']},
  molecular:{name:'🔥 Молекулярная',facts:['Броуновское движение.','E = (3/2)kT.','pV = νRT.','k = 1.38·10⁻²³.','N_A = 6.02·10²³.','v = √(3kT/m).']},
  thermo:{name:'🌡 Термодинамика',facts:['Q = ΔU + A.','A = p·ΔV.','Изотерма, изобара, изохора, адиабата.','S = k·ln W.','ΔS ≥ 0.','Карно: η = 1 − T₂/T₁.','КПД < 100%.']},
  electro:{name:'⚡ Электростатика',facts:['F = kq₁q₂/r².','e = 1.6·10⁻¹⁹ Кл.','E = F/q.','φ = W/q.','U = φ₁ − φ₂.','C = q/U.','C = ε₀εS/d.','Гаусс: ∮E·dS = Q/ε₀.']},
  current:{name:'🔌 Постоянный ток',facts:['I = U/R (Ом).','R = ρL/S.','Медь 0.017 Ом·мм²/м.','P = UI = I²R.','Q = I²Rt.','ε = I(R+r).','Li-Ion: 3.7 В номинал.','4S = 14.8 В.','6S = 22.2 В.']},
  magnetic:{name:'🧲 Магнетизм',facts:['F = B·I·L·sinα.','F = qvB·sinα.','Правило левой руки.','ε = −dΦ/dt (Фарадей).','Правило Ленца.','W = LI²/2.','BLDC использует постоянные магниты.']},
  oscillations:{name:'〰 Колебания',facts:['x = A·sin(ωt+φ).','T = 1/f.','ω = 2πf.','T = 2π√(m/k).','T = 2π√(L/g).','Резонанс.','Флаттер опасен для дрона.','ПИД борется с колебаниями.']},
  waves:{name:'🌊 Волны',facts:['λ = v/f.','Звук в воздухе ~343 м/с.','Инфразвук < 20 Гц.','Ультразвук > 20 кГц.','Доплер.','Децибелы.','Сонар.']},
  optics:{name:'🔍 Оптика',facts:['c = 3·10⁸ м/с.','sinα/sinβ = n.','Полное внутреннее отражение.','1/F = 1/d + 1/f.','D = 1/F.','Дисперсия.','Спектр.','Интерференция.']},
  quantum:{name:'⚛ Квантовая',facts:['h = 6.63·10⁻³⁴.','E = hν.','λ = h/p (де Бройль).','Атом Бора.','Радиус Бора 0.529 Å.','Спин электрона.','Паули.','N = N₀·2^(−t/T).']},
  relativity:{name:'🌌 Относительность',facts:['c постоянна во всех ИСО.','γ = 1/√(1−v²/c²).','Δt = γ·Δt₀.','L = L₀/γ.','E = mc².','E² = (pc)² + (mc²)².','ОТО.','Чёрные дыры.']},
  astronomy:{name:'🪐 Астрономия',facts:['1 а.е. ≈ 150 млн км.','Луна 384 000 км.','1-я космическая 7.9 км/с.','2-я 11.2, 3-я 16.7.','Возраст 13.8 млрд лет.','v = H₀·d.','Тёмная материя 27%.','Тёмная энергия 68%.']},
  aero:{name:'🌪 Аэродинамика',facts:['Бернулли: p + ρv²/2 + ρgh = const.','L = ½ρv²SC_L.','K = C_L/C_x.','T = kω².','Срыв α > 15°.','Ground effect.','VRS — опасно.','Флаттер.','Идеальный винт: T = 2P/v.']},
  aggregate:{name:'💧 Агрегатные',facts:['Твёрдое, жидкое, газ.','Плазма — 4-е.','Аномалия воды 4°C.','Поверхностное натяжение.','Капилляры.','ЖК.','Круговорот воды.']},
  acoustic:{name:'🔊 Акустика',facts:['Звук — упругие волны.','20 Гц – 20 кГц.','Воздух 343 м/с.','Децибелы.','Обертоны.','Резонанс.','Эхо.','Доплер.']},
  electronics:{name:'🔋 Электроника',facts:['Si, Ge, GaAs.','p-n переход.','Диод.','LED.','Фотодиод.','MOSFET.','АЦП/ЦАП.','ШИМ.','ESC для BLDC.','DShot.']},
  flight:{name:'🚁 Динамика полёта',facts:['Тангаж, крен, рыскание.','Висение: T = mg.','30° → 0.87T.','4 винта — минимум.','ПИД.','Каскадный ПИД.','Анти-виндап.','Прецессия.','Реактивный момент.','VRS.','Авторотация.','IMU 8 кГц.']},
  navigation:{name:'🛰 Навигация',facts:['GPS: 24+ спутников.','2–5 м точность.','RTK 2 см.','Барометр ~10 см.','Гироскоп — ω.','Магнитометр — курс.','IMU 9-DoF.','Калман.','EKF.','Optical flow.','SLAM.','LiDAR мм.']},
  motors:{name:'🔩 Моторы и ESC',facts:['BLDC.','КПД до 90%.','KV — об/В.','Внешний ротор.','ESC через ШИМ.','DShot.','BLHeli.','Sensorless по ЭДС.','Крутящий момент.','Реактивный момент.','Тепловая защита.','RPM-модель: ω(t) = ω_target·(1 − e^(−t/τ)).']},
  batteries:{name:'🔋 Батареи',facts:['LiPo.','3.7 В / 4.2 В ячейка.','3S=11.1, 4S=14.8, 6S=22.2.','Не ниже 3 В.','C-rate.','1300×75C = 97.5 А.','Просадка V = V_oc − I·R.','Хранить 3.8 В.','Li-Ion — ёмкость.','BMS.','Твердотельные.']},
  pid:{name:'🎛 ПИД',facts:['ПИД = П+И+Д.','u = Kp·e + Ki·∫e + Kd·de/dt.','Kp — быстрота.','Ki — ошибка.','Kd — демпфирование.','Каскадный.','Ziegler-Nichols.','Анти-виндап.','Feedforward.','LQR.','MPC.','Устойчивость по Ляпунову.']},
  sensors:{name:'📡 Датчики',facts:['MEMS-гироскоп.','Акселерометр.','Магнитометр.','Барометр.','GNSS.','IMU 6-DoF, 9-DoF.','Ультразвук.','ИК-дальномер.','LiDAR.','ToF.','Калибровка.','Шум IMU.','Дрейф гироскопа.']},
  autonomy:{name:'🤖 Автономность',facts:['Автопилот.','Mission planner.','RTL.','Failsafe.','Geofence.','SLAM.','VIO.','A*, RRT.','Формации, рой.','POMDP.']},
  comm:{name:'📶 Связь',facts:['2.4 ГГц — RC.','5.8 ГГц — FPV.','433/868 — дальняя.','LoRa 15 км.','MAVLink.','SBUS, CRSF.','PWM, PPM.','OSD.','RSSI.','FHSS, DSSS.']},
  safety:{name:'🦺 Безопасность',facts:['Предполётная.','Не над людьми.','VLOS.','120 м РФ.','Регистрация > 150 г.','Не в грозу.','RTH.','Автопосадка.','Калибровка компаса.']},
  uavtypes:{name:'✈ Классификация',facts:['Микро < 250 г.','Малые 250–25 кг.','Тактические 25–150.','Стратегические > 150.','Мультироторные.','Самолётные.','VTOL.','FPV.','Agro.','Delivery.','Racing.','SAR.']},
  uavparts:{name:'🔧 Конструкция',facts:['Рама.','Карбон.','X, H.','Моторы.','ESC.','FC.','IMU.','GPS+компас.','RC.','Телеметрия.','VTX.','Подвес.','Пропеллеры.','XT30/60.','XT90.']},
  uavos:{name:'💻 ПО',facts:['Betaflight.','INAV.','ArduPilot.','PX4.','Mission Planner.','QGC.','MAVLink.','PID tuning.','Rates и Expo.','Angle, Horizon, Acro.','Failsafe.','Blackbox.','AutoTune.']}
};


const Q_SCHOOL79=[
  {q:"Формула скорости",a:"v = s/t",b:"v = s·t",correct:"a",fact:"Путь за единицу времени."},
  {q:"Плотность",a:"ρ = m/V",b:"ρ = V/m",correct:"a",fact:"Масса / объём."},
  {q:"Давление твёрдого",a:"p = F/S",b:"p = F·S",correct:"a",fact:"Сила / площадь."},
  {q:"Сила тяжести",a:"F = mg",b:"F = m/g",correct:"a",fact:"g ≈ 9.81."},
  {q:"Закон Ома",a:"I = U/R",b:"I = U·R",correct:"a",fact:"U, R, I."},
  {q:"Мощность тока",a:"P = U·I",b:"P = U/I",correct:"a",fact:"Ватт."},
  {q:"Сила Архимеда",a:"F = ρgV",b:"F = ρ/V",correct:"a",fact:"Выталкивающая."},
  {q:"Давление жидкости",a:"p = ρgh",b:"p = ρ/h",correct:"a",fact:"Гидростатическое."},
  {q:"Работа",a:"A = Fs",b:"A = F/s",correct:"a",fact:"Сила · путь."},
  {q:"Период и частота",a:"T = 1/f",b:"T = f",correct:"a",fact:"Обратные."},
  {q:"Сила упругости",a:"F = −kx",b:"F = k/x",correct:"a",fact:"Гук."},
  {q:"Трение",a:"F = μN",b:"F = μ/N",correct:"a",fact:"Коэф·нормаль."},
  {q:"Кинетическая E",a:"E = mv²/2",b:"E = mv",correct:"a",fact:"Движение."},
  {q:"Потенциальная E",a:"E = mgh",b:"E = mg/h",correct:"a",fact:"Высота."},
  {q:"Момент силы",a:"M = Fd",b:"M = F/d",correct:"a",fact:"Плечо."},
  {q:"g",a:"9.81 м/с²",b:"10.5 м/с²",correct:"a",fact:"Стандарт."},
  {q:"1 атм",a:"101325 Па",b:"1000 Па",correct:"a",fact:"Норма."},
  {q:"ρ воды",a:"1000 кг/м³",b:"100",correct:"a",fact:"При 4°C."},
  {q:"ρ воздуха",a:"1.225 кг/м³",b:"10",correct:"a",fact:"Н.у."},
  {q:"Ед. тока",a:"Ампер",b:"Вольт",correct:"a",fact:"Сила тока."},
  {q:"Ед. напряжения",a:"Вольт",b:"Ампер",correct:"a",fact:"U."},
  {q:"Ед. сопротивления",a:"Ом",b:"Ватт",correct:"a",fact:"R."},
  {q:"Скорость света",a:"3·10⁸ м/с",b:"3·10⁶",correct:"a",fact:"В вакууме."},
  {q:"Абсолютный ноль",a:"−273.15°C",b:"−100°C",correct:"a",fact:"0 К."},
  {q:"Ускорение на Луне",a:"1.6 м/с²",b:"9.81",correct:"a",fact:"В 6 раз меньше."}
];
const Q_SCHOOL1011=[
  {q:"2-й Ньютон",a:"F = ma",b:"F = m/a",correct:"a",fact:"Динамика."},
  {q:"3-й Ньютон",a:"F₁ = −F₂",b:"F₁ = F₂/2",correct:"a",fact:"Противодействие."},
  {q:"Центростремительное",a:"a = v²/r",b:"a = v/r",correct:"a",fact:"К центру."},
  {q:"Менделеев-Клапейрон",a:"pV = νRT",b:"pV = νR/T",correct:"a",fact:"Газ."},
  {q:"1-й ТД",a:"Q = ΔU + A",b:"Q = ΔU − A",correct:"a",fact:"Теплота."},
  {q:"Джоуль-Ленц",a:"Q = I²Rt",b:"Q = IR²t",correct:"a",fact:"Нагрев."},
  {q:"ЭДС индукции",a:"ε = −dΦ/dt",b:"ε = Φt",correct:"a",fact:"Фарадей."},
  {q:"Ёмкость",a:"C = q/U",b:"C = U/q",correct:"a",fact:"Фарад."},
  {q:"Томсон",a:"T = 2π√(LC)",b:"T = 2πLC",correct:"a",fact:"LC."},
  {q:"Тонкая линза",a:"1/F = 1/d + 1/f",b:"1/F = 1/d − 1/f",correct:"a",fact:"Оптика."},
  {q:"λ",a:"λ = vT",b:"λ = v/T",correct:"a",fact:"v·T."},
  {q:"Фотоэффект",a:"hν = A + E_k",b:"hν = A·E_k",correct:"a",fact:"Эйнштейн."},
  {q:"Пост. Планка",a:"6.63·10⁻³⁴",b:"6.63·10⁻²⁰",correct:"a",fact:"Дж·с."},
  {q:"Импульс сохр.",a:"Σp = const",b:"Σp = 0",correct:"a",fact:"Замкнутая."},
  {q:"L момент",a:"L = Iω",b:"L = I/ω",correct:"a",fact:"Импульс."},
  {q:"Работа газа",a:"A = pΔV",b:"A = p/V",correct:"a",fact:"p=const."},
  {q:"U одн.",a:"(3/2)νRT",b:"νRT",correct:"a",fact:"Внутренняя."},
  {q:"КПД Карно",a:"1 − T₂/T₁",b:"T₂/T₁",correct:"a",fact:"Максимум."},
  {q:"Кулон",a:"F = kq₁q₂/r²",b:"F = kq₁q₂r²",correct:"a",fact:"k=9e9."},
  {q:"C плоского конд.",a:"C = ε₀εS/d",b:"C = ε₀d/S",correct:"a",fact:"Ёмкость."},
  {q:"Самоиндукция",a:"ε = −LdI/dt",b:"ε = LI",correct:"a",fact:"Индуктивность."},
  {q:"n преломл.",a:"n = c/v",b:"n = v/c",correct:"a",fact:"Оптика."},
  {q:"Пружинный",a:"T = 2π√(m/k)",b:"T = 2π√(k/m)",correct:"a",fact:"От m и k."},
  {q:"Маятник",a:"T = 2π√(L/g)",b:"T = 2π√(g/L)",correct:"a",fact:"От L."},
  {q:"Гармоника",a:"x = A·sin(ωt+φ)",b:"x = Aωt",correct:"a",fact:"A — амплитуда."},
  {q:"C-14 период",a:"5730 лет",b:"500 лет",correct:"a",fact:"Археология."},
  {q:"Слышимый звук",a:"20 Гц – 20 кГц",b:"1–10 кГц",correct:"a",fact:"Человек."},
  {q:"Напряжение в розетке РФ",a:"220 В",b:"110 В",correct:"a",fact:"50 Гц."}
];
const Q_UNIVERSITY=[
  {q:"Бернулли",a:"p + ρv²/2 + ρgh = const",b:"p + ρv + ρgh = const",correct:"a",fact:"Давления."},
  {q:"Re",a:"ρvL/μ",b:"ρv/(Lμ)",correct:"a",fact:"Режим."},
  {q:"Эйлер",a:"e^(iπ) + 1 = 0",b:"e^iπ = 2",correct:"a",fact:"Константы."},
  {q:"(sin x)'",a:"cos x",b:"−cos x",correct:"a",fact:"Производная."},
  {q:"∫xⁿdx",a:"xⁿ⁺¹/(n+1) + C",b:"xⁿ⁻¹ + C",correct:"a",fact:"Интеграл."},
  {q:"Гаусс",a:"∮E·dS = Q/ε₀",b:"∮E·dS = Qε₀",correct:"a",fact:"Поток."},
  {q:"Шрёдингер",a:"iħ∂ψ/∂t = Ĥψ",b:"ħ∂ψ/∂t = Ĥψ",correct:"a",fact:"Кванты."},
  {q:"Гейзенберг",a:"Δx·Δp ≥ ħ/2",b:"≥ ħ",correct:"a",fact:"Фундамент."},
  {q:"E покоя",a:"E = mc²",b:"E = m/c²",correct:"a",fact:"Эйнштейн."},
  {q:"I диска",a:"mR²/2",b:"mR²",correct:"a",fact:"Однородный."},
  {q:"Навье-Стокс",a:"ρ(∂v/∂t + v·∇v) = −∇p + μ∇²v + f",b:"ρ∂v/∂t = −∇p",correct:"a",fact:"Вязкость."},
  {q:"Лаплас",a:"∇²φ = 0",b:"∇²φ = 1",correct:"a",fact:"Свободное."},
  {q:"Стокс",a:"F = 6πμrv",b:"F = πμrv",correct:"a",fact:"Сфера."},
  {q:"γ воздуха",a:"1.4",b:"1.0",correct:"a",fact:"Двухатомный."},
  {q:"Майер",a:"Cp − Cv = R",b:"Cp + Cv = R",correct:"a",fact:"Газ."},
  {q:"II ТД",a:"ΔS ≥ 0",b:"ΔS ≤ 0",correct:"a",fact:"Неубыв."},
  {q:"Ван-дер-Ваальс",a:"(p+a/V²)(V−b) = RT",b:"pV = RT",correct:"a",fact:"Реальные газы."},
  {q:"Бор радиус",a:"0.529 Å",b:"5.29 Å",correct:"a",fact:"Атом H."},
  {q:"Мах",a:"v/c",b:"c/v",correct:"a",fact:"Сверхзвук."},
  {q:"γ-фактор",a:"1/√(1−v²/c²)",b:"√(1−v²/c²)",correct:"a",fact:"Лоренц."},
  {q:"E-p",a:"E² = (pc)²+(mc²)²",b:"E = pc+mc²",correct:"a",fact:"Инвариант."},
  {q:"Хаббл",a:"v = H₀·d",b:"v = d/H₀",correct:"a",fact:"Расширение."},
  {q:"I сферы",a:"2mR²/5",b:"mR²",correct:"a",fact:"Полый шар."},
  {q:"Штейнер",a:"I_c + md²",b:"I_c − md²",correct:"a",fact:"Теорема."},
  {q:"Циолковский",a:"I·ln(m₀/m)",b:"I·(m₀−m)",correct:"a",fact:"Ракета."}
];
const Q_UAV_BASIC=[
  {q:"БПЛА?",a:"Беспилотный ЛА",b:"Пилотируемый",correct:"a",fact:"Дистанционно."},
  {q:"Винтов у квадро",a:"4",b:"2",correct:"a",fact:"Квадро."},
  {q:"Микро-дрон",a:"< 250 г",b:"500 г–1 кг",correct:"a",fact:"Регистрация."},
  {q:"FPV",a:"First Person View",b:"Flying Pilot",correct:"a",fact:"Вид от 1-го."},
  {q:"Рама",a:"Карбон",b:"Сталь",correct:"a",fact:"Лёгкий."},
  {q:"VTOL",a:"Vertical Take-Off Landing",b:"Very Tall",correct:"a",fact:"Верт. взлёт."},
  {q:"Трикоптер",a:"3 винта",b:"Самолёт",correct:"a",fact:"Y-схема."},
  {q:"Гексакоптер",a:"6",b:"8",correct:"a",fact:"Гекса."},
  {q:"Октокоптер",a:"8",b:"6",correct:"a",fact:"Окто."},
  {q:"Регистрация РФ",a:"150 г",b:"1 кг",correct:"a",fact:"От 150 г."},
  {q:"Максимум РФ",a:"120 м",b:"500 м",correct:"a",fact:"Без спец."},
  {q:"Барометр",a:"Высоту",b:"Скорость",correct:"a",fact:"По давлению."},
  {q:"KV мотора",a:"Обороты/вольт",b:"Ток",correct:"a",fact:"2300KV быстрый."},
  {q:"Телеметрия",a:"Данные на землю",b:"Радиоуправление",correct:"a",fact:"Высота, батарея."},
  {q:"ESC",a:"Регулятор скорости",b:"Камера",correct:"a",fact:"Мотор."},
  {q:"Пропеллер",a:"Воздушный винт",b:"Корпус",correct:"a",fact:"Тяга."},
  {q:"GPS-модуль",a:"Позиционирование",b:"Карта",correct:"a",fact:"Координаты."}
];
const Q_UAV_FLIGHT=[
  {q:"Тангаж",a:"Нос вверх/вниз",b:"Влево/вправо",correct:"a",fact:"Pitch."},
  {q:"Крен",a:"Влево/вправо",b:"Вверх/вниз",correct:"a",fact:"Roll."},
  {q:"Рыскание",a:"Вокруг вертикали",b:"Наклон",correct:"a",fact:"Yaw."},
  {q:"Висение",a:"T = mg",b:"T > mg",correct:"a",fact:"Равновесие."},
  {q:"30° тяга",a:"0.87T",b:"0.5T",correct:"a",fact:"cos30°."},
  {q:"ПИД",a:"П+И+Д",b:"Пилот-Инерция",correct:"a",fact:"Регулятор."},
  {q:"Интегратор",a:"Убирает ошибку",b:"Гасит инерцию",correct:"a",fact:"Ki."},
  {q:"Дифференциатор",a:"Гасит инерцию",b:"Убирает ошибку",correct:"a",fact:"Kd."},
  {q:"Ground effect",a:"Рост подъёма",b:"Падение",correct:"a",fact:"10–30%."},
  {q:"VRS",a:"Опасно",b:"Полезно",correct:"a",fact:"Падение."},
  {q:"Угол атаки",a:"Хорда-поток",b:"Винт-корпус",correct:"a",fact:"Аэро."},
  {q:"Срыв",a:"~15°",b:"~45°",correct:"a",fact:"Критический."},
  {q:"Anti-windup",a:"Интегратор",b:"Дифф.",correct:"a",fact:"От раздувания."},
  {q:"Hover throttle",a:"Газ для висения",b:"Максимум",correct:"a",fact:"T=mg."},
  {q:"Idle throttle",a:"Минимальный газ",b:"Максимум",correct:"a",fact:"Крутятся в покое."}
];
const Q_UAV_NAV=[
  {q:"Спутников GPS",a:"4",b:"2",correct:"a",fact:"Трилатерация."},
  {q:"GPS точность",a:"2–5 м",b:"2 см",correct:"a",fact:"Обычный."},
  {q:"RTK",a:"2 см",b:"5 м",correct:"a",fact:"Коррекция."},
  {q:"ГЛОНАСС",a:"Россия",b:"США",correct:"a",fact:"Отечеств."},
  {q:"Galileo",a:"Европа",b:"Китай",correct:"a",fact:"ЕС."},
  {q:"Барометр",a:"Высоту по p",b:"Скорость",correct:"a",fact:"~10 см."},
  {q:"Гироскоп",a:"Угловую скорость",b:"Линейную",correct:"a",fact:"ω."},
  {q:"Акселерометр",a:"Ускорение",b:"Угол",correct:"a",fact:"a."},
  {q:"Магнитометр",a:"Курс",b:"Высота",correct:"a",fact:"Магн. поле."},
  {q:"IMU",a:"A+Г",b:"Только A",correct:"a",fact:"9-DoF."},
  {q:"Калман",a:"Слияние данных",b:"Дальность",correct:"a",fact:"Оценка."},
  {q:"2.4 ГГц",a:"RC",b:"Видео",correct:"a",fact:"Управление."},
  {q:"5.8 ГГц",a:"FPV видео",b:"RC",correct:"a",fact:"Полоса."},
  {q:"RTL",a:"Return To Launch",b:"Real Time Log",correct:"a",fact:"Возврат."},
  {q:"Failsafe",a:"При потере связи",b:"Батарея",correct:"a",fact:"Аварийный."}
];
const Q_UAV_OPS=[
  {q:"LiPo ячейка",a:"3.7 В",b:"1.5 В",correct:"a",fact:"Макс 4.2."},
  {q:"4S",a:"14.8 В",b:"7.4 В",correct:"a",fact:"4×3.7."},
  {q:"Ниже",a:"3.0 В",b:"2.0 В",correct:"a",fact:"Потеря."},
  {q:"C-rate",a:"Макс ток",b:"Ёмкость",correct:"a",fact:"×ёмкость."},
  {q:"Хранить",a:"3.8 В",b:"4.2 В",correct:"a",fact:"Storage."},
  {q:"Вздутая",a:"Утиль",b:"Можно",correct:"a",fact:"Возгорание."},
  {q:"1C",a:"Ёмкость × 1",b:"Ёмкость / 2",correct:"a",fact:"Стандарт."},
  {q:"Чек-лист",a:"Батарея и винты",b:"Только GPS",correct:"a",fact:"Обязат."},
  {q:"Макс. РФ",a:"120 м",b:"300 м",correct:"a",fact:"От точки."},
  {q:"Над людьми",a:"Запрещён",b:"Разрешён",correct:"a",fact:"Безопасность."},
  {q:"При <20%",a:"Автопосадка",b:"Продолжать",correct:"a",fact:"Защита."},
  {q:"Калибровка компаса",a:"Вдали от металла",b:"В гараже",correct:"a",fact:"Помехи."},
  {q:"Холод",a:"Ёмкость↓",b:"Ёмкость↑",correct:"a",fact:"Химия."},
  {q:"Аварийная",a:"Авторотация",b:"Падение",correct:"a",fact:"Навык."},
  {q:"LiHV ячейка",a:"4.35 В",b:"3.7 В",correct:"a",fact:"High-voltage."}
];
const UAV_ALL=[...Q_UAV_BASIC,...Q_UAV_FLIGHT,...Q_UAV_NAV,...Q_UAV_OPS];
const PHYSICS_QUESTIONS=[...Q_SCHOOL79,...Q_SCHOOL1011,...Q_UNIVERSITY];
function getQuestionPool(cls){
  if(cls==='school79')return Q_SCHOOL79;
  if(cls==='school1011')return Q_SCHOOL1011;
  if(cls==='university')return Q_UNIVERSITY;
  if(cls==='basic')return Q_UAV_BASIC;
  if(cls==='flight')return Q_UAV_FLIGHT;
  if(cls==='nav')return Q_UAV_NAV;
  if(cls==='ops')return Q_UAV_OPS;
  if(cls==='uav')return UAV_ALL;
  return PHYSICS_QUESTIONS;
}


const ACHIEVEMENTS={
  first_steps:{name:'🥇 Первые шаги',desc:'1 правильный',check:s=>s.allCorrect>=1,prog:s=>s.allCorrect+'/1'},
  student:{name:'📗 Ученик',desc:'50',check:s=>s.allCorrect>=50,prog:s=>s.allCorrect+'/50'},
  expert:{name:'🎓 Знаток',desc:'200',check:s=>s.allCorrect>=200,prog:s=>s.allCorrect+'/200'},
  scientist:{name:'🔬 Учёный',desc:'300',check:s=>s.allCorrect>=300,prog:s=>s.allCorrect+'/300'},
  master:{name:'🧠 Мастер',desc:'500',check:s=>s.allCorrect>=500,prog:s=>s.allCorrect+'/500'},
  legend:{name:'👑 Легенда',desc:'1000',check:s=>s.allCorrect>=1000,prog:s=>s.allCorrect+'/1000'},
  sniper:{name:'🎯 Снайпер',desc:'90%',check:s=>s.allTotal>=50&&s.allCorrect/s.allTotal>=0.9,prog:s=>s.allTotal>=50?Math.round(s.allCorrect/s.allTotal*100)+'%':'—'},
  streak10:{name:'🔥 Серия 10',desc:'10 подряд',check:s=>s.bestStreak>=10,prog:s=>s.bestStreak+'/10'},
  streak25:{name:'⚡ Серия 25',desc:'25 подряд',check:s=>s.bestStreak>=25,prog:s=>s.bestStreak+'/25'},
  streak50:{name:'🌟 Серия 50',desc:'50 подряд',check:s=>s.bestStreak>=50,prog:s=>s.bestStreak+'/50'},
  aviator:{name:'✈ Лётчик',desc:'5 000 м',check:s=>s.totalDistance>=5000,prog:s=>Math.round(s.totalDistance)+'/5000'},
  captain:{name:'🚀 Капитан',desc:'50 000 м',check:s=>s.totalDistance>=50000,prog:s=>Math.round(s.totalDistance)+'/50000'},
  speedmaster:{name:'💨 Скоростной',desc:'30 м/с',check:s=>s.maxSpeed>=30,prog:s=>s.maxSpeed.toFixed(1)+'/30'},
  altmaster:{name:'🌤 Высотник',desc:'150 м',check:s=>s.maxAltitude>=150,prog:s=>Math.round(s.maxAltitude)+'/150'},
  timekeeper:{name:'⏱ Хронометр',desc:'30 мин',check:s=>s.totalFlightTime>=1800,prog:s=>Math.floor(s.totalFlightTime/60)+'/30'},
  rings100:{name:'🎯 100 колец',desc:'Пройти 100',check:s=>s.ringsPassed>=100,prog:s=>s.ringsPassed+'/100'},
  lessons10:{name:'📖 10 уроков',desc:'Первая десятка',check:s=>s.missionsDone>=10,prog:s=>s.missionsDone+'/10'},
  lessons50:{name:'📚 50 уроков',desc:'Половина',check:s=>s.missionsDone>=50,prog:s=>s.missionsDone+'/50'},
  pilot:{name:'🎖 Пилот-ас',desc:'100 уроков',check:s=>s.missionsDone>=100,prog:s=>s.missionsDone+'/100'},
  collector:{name:'🎨 Коллекционер',desc:'10 моделей',check:s=>s.modelsUsedCount>=10,prog:s=>s.modelsUsedCount+'/10'},
  explorer:{name:'🧭 Исследователь',desc:'8 локаций',check:s=>s.locationsVisited>=8,prog:s=>s.locationsVisited+'/8'},
  worldmaster:{name:'🌐 Покоритель',desc:'12 локаций',check:s=>s.locationsVisited>=12,prog:s=>s.locationsVisited+'/12'},
  battery_low:{name:'🔋 Экономист',desc:'5% батарея',check:s=>s.batterySaves>=1,prog:s=>s.batterySaves+'/1'},
  vrs_survivor:{name:'🌀 VRS',desc:'Выжить',check:s=>s.vrsSurvives>=1,prog:s=>s.vrsSurvives+'/1'},
  high_alt:{name:'🛰 Стратосфера',desc:'500 м',check:s=>s.maxAltitude>=500,prog:s=>Math.round(s.maxAltitude)+'/500'},
  gforce:{name:'💥 Перегрузка',desc:'G > 3g',check:s=>s.maxGForce>=3,prog:s=>s.maxGForce.toFixed(1)+'/3'},
  aether_pilot:{name:'🏅 Пилот SKYFORGE',desc:'200 уроков',check:s=>s.missionsDone>=200,prog:s=>s.missionsDone+'/200'},
  rth_master:{name:'🏠 RTH-мастер',desc:'10 RTH',check:s=>(s.rthUsed||0)>=10,prog:s=>(s.rthUsed||0)+'/10'},
  acro_ace:{name:'🎪 Acro-ас',desc:'5 мин в Acro',check:s=>(s.acroTime||0)>=300,prog:s=>Math.floor(s.acroTime||0)+'/300 сек'},
  thermal_surv:{name:'🔥 Термо-выживание',desc:'Моторы <120°',check:s=>(s.thermalSurvived||0)>=1,prog:s=>(s.thermalSurvived||0)+'/1'},
  weather_master:{name:'🌦 Метеоролог',desc:'Полетать во всех 6 погодах',check:s=>(s.weatherTried||0)>=6,prog:s=>(s.weatherTried||0)+'/6'},
  season_master:{name:'🍂 Всесезонный',desc:'Все 4 сезона',check:s=>(s.seasonsTried||0)>=4,prog:s=>(s.seasonsTried||0)+'/4'}
};


function saveAllProgress(){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({mission:currentMission}));
    localStorage.setItem(QUIZ_STATS_KEY,JSON.stringify({allCorrect:quizAllCorrect,allTotal:quizAllTotal,bestStreak:quizBestStreak}));
    localStorage.setItem(ACH_KEY,JSON.stringify(unlockedAch));
    localStorage.setItem(MODELS_USED_KEY,JSON.stringify(usedModels));
    localStorage.setItem(EXTRA_KEY,JSON.stringify({ringsPassed,maxSpeed,maxAltitude,totalFlightTime,totalFlightDistance,maxGForce}));
  }catch(e){}
}

function initUiSfx(){
  document.addEventListener('click',e=>{
    if(!uiClickSfxEnabled)return;
    const t=e.target.closest('button,.env-btn,#topright button,.edu-menu-btn,.modal-close,.mode-card,.world-card,.model-chip,.cls-btn,.uav-btn,.lvl-btn,.pm-item,.failure-card,.crash-card,.region-card');
    if(!t)return;
    if(t.id==='soundBtn'||t.id==='voiceBtn'||t.id==='musicBtn')return;
    if(t.closest('#mixerPanel'))return;
    if(!soundEnabled)return;
    playSfxClick();
  },true);
}


function toggleCamPanel(){
  togglePanelByName('cam', true);
  const b=document.getElementById('camPanelBtn');
  if(b)b.classList.toggle('active',PANEL_STATE.cam);
  showToast(PANEL_STATE.cam?'📷 Панель камеры вкл':'📷 Панель камеры выкл');
}
function toggleMixerPanel(){
  const p=document.getElementById('mixerPanel');
  if(!p)return;
  const open=p.style.display==='block';
  p.style.display=open?'none':'block';
  mixerPanelOpen=!open;
  if(mixerPanelOpen){
    mxSync();
    refreshMxVoiceSelect();
    _startMixerRaf();
  }else{
    _stopMixerRaf();
  }
}
function mxSync(){
  const map={master:'mx-master',motors:'mx-motors',wind:'mx-wind',sfx:'mx-sfx',voice:'mx-voice',music:'mx-music',ambient:'mx-ambient'};
  Object.keys(map).forEach(k=>{
    const el=document.getElementById(map[k]);
    const val=document.getElementById(map[k]+'-v');
    const v=audioVol[k];
    if(el&&document.activeElement!==el)el.value=v;
    if(val)val.textContent=Math.round(v*100)+'%';
  });

  const ru=document.getElementById('mxLangRu');
  const en=document.getElementById('mxLangEn');
  if(ru)ru.classList.toggle('active',voiceLang.startsWith('ru'));
  if(en)en.classList.toggle('active',voiceLang.startsWith('en'));
  const vt=document.getElementById('mxVoiceToggle');
  if(vt){vt.textContent=voiceEnabled?'🗣 Вкл':'🤐 Выкл';vt.classList.toggle('active',voiceEnabled);}
  const r=document.getElementById('mxRate');
  const rv=document.getElementById('mxRateV');
  if(r&&document.activeElement!==r)r.value=voiceRate;
  if(rv)rv.textContent=voiceRate.toFixed(2)+'×';
  const p=document.getElementById('mxPitch');
  const pv=document.getElementById('mxPitchV');
  if(p&&document.activeElement!==p)p.value=voicePitch;
  if(pv)pv.textContent=voicePitch.toFixed(2);

  document.querySelectorAll('#mixerPanel .mx-theme').forEach(b=>{
    b.classList.toggle('active',b.dataset.theme===musicTheme);
  });

  const mt=document.getElementById('mxMuteTab');
  if(mt)mt.checked=muteByTabEnabled;
  const cs=document.getElementById('mxClickSfx');
  if(cs)cs.checked=uiClickSfxEnabled;
  const ma=document.getElementById('mxMusicAuto');
  if(ma)ma.checked=musicEnabled;
}
function mxSetTheme(t){
  setMusicTheme(t);
  mxSync();
}
function mxToggleMuteTab(v){
  muteByTabEnabled=v;
  saveMixerSettings();
  if(!muteByTabEnabled&&_wasMutedByTab){
    _wasMutedByTab=false;
    document.body.classList.remove('muted-by-tab');
    applyAudioVolumes();
  }
  showToast(muteByTabEnabled?'🔇 Mute-by-tab вкл':'🔊 Mute-by-tab выкл');
}
function mxToggleClickSfx(v){
  uiClickSfxEnabled=v;
  saveMixerSettings();
}
function mxResetAll(){
  Object.keys(AUDIO_VOL_DEFAULT).forEach(k=>{audioVol[k]=AUDIO_VOL_DEFAULT[k];});
  voiceRate=1.0;voicePitch=1.0;voiceVolume=0.9;
  setVoiceLang('ru-RU');
  saveAudioSettings();saveVoiceSettings();
  applyAudioVolumes();
  mxSync();
  refreshMxVoiceSelect();
  showToast('↺ Настройки звука сброшены');
}
function onMxVoiceSelectChange(){
  const sel=document.getElementById('mxVoiceSelect');
  if(!sel)return;
  voiceSelectedURI=sel.value;
  saveVoiceSettings();
  say(voiceLang.startsWith('ru')?'Голос выбран':'Voice selected',{prio:'critical',key:'_mxv'});
}
function refreshMxVoiceSelect(){
  const sel=document.getElementById('mxVoiceSelect');
  if(!sel)return;
  if(!('speechSynthesis'in window)){sel.innerHTML='<option>Голос не поддерживается</option>';return;}
  const voices=window.speechSynthesis.getVoices();
  const prefix=voiceLang.split('-')[0];
  const sorted=voices.slice().sort((a,b)=>{
    const aM=a.lang&&a.lang.startsWith(prefix)?0:1;
    const bM=b.lang&&b.lang.startsWith(prefix)?0:1;
    if(aM!==bM)return aM-bM;
    return (a.name||'').localeCompare(b.name||'');
  });
  sel.innerHTML='<option value="">— Авто ('+voiceLang+') —</option>'+
    sorted.map(v=>{
      const selAttr=voiceSelectedURI===v.voiceURI?' selected':'';
      return '<option value="'+v.voiceURI+'"'+selAttr+'>'+v.name+' · '+(v.lang||'')+'</option>';
    }).join('');
}


function _startMixerRaf(){
  _stopMixerRaf();
  const loop=()=>{
    if(!mixerPanelOpen)return;
    updateLevelMeters();
    _mixerRafId=requestAnimationFrame(loop);
  };
  _mixerRafId=requestAnimationFrame(loop);
}
function _stopMixerRaf(){
  if(_mixerRafId){cancelAnimationFrame(_mixerRafId);_mixerRafId=null;}
  Object.keys(levelData).forEach(k=>{
    const el=document.getElementById('mx-'+k+'-m');
    if(el)el.style.width='0%';
  });
}
function updateLevelMeters(){
  if(!audioCtx)return;
  Object.keys(levelAnalysers).forEach(k=>{
    const an=levelAnalysers[k];
    const buf=levelData[k];
    if(!an||!buf)return;
    try{
      an.getByteTimeDomainData(buf);
      let peak=0;
      for(let i=0;i<buf.length;i++){
        const v=Math.abs(buf[i]-128)/128;
        if(v>peak)peak=v;
      }
      const el=document.getElementById('mx-'+k+'-m');
      if(el)el.style.width=Math.min(100,peak*180)+'%';
    }catch(e){}
  });
}


function applyMuteByTab(){
  if(!audioCtx)return;
  const shouldMute=muteByTabEnabled&&document.hidden;
  if(shouldMute&&!_wasMutedByTab){
    _wasMutedByTab=true;
    document.body.classList.add('muted-by-tab');
    try{audioMaster.gain.setTargetAtTime(0,audioCtx.currentTime,0.15);}catch(e){}
    try{if(window.speechSynthesis)window.speechSynthesis.pause();}catch(e){}
  }else if(!shouldMute&&_wasMutedByTab){
    _wasMutedByTab=false;
    document.body.classList.remove('muted-by-tab');
    try{audioMaster.gain.setTargetAtTime(audioVol.master,audioCtx.currentTime,0.15);}catch(e){}
    try{if(window.speechSynthesis)window.speechSynthesis.resume();}catch(e){}
  }
}

function loadMixerSettings(){
  try{
    const raw=localStorage.getItem(MIXER_KEY);
    if(raw){
      const p=JSON.parse(raw);
      if(typeof p.muteByTab==='boolean')muteByTabEnabled=p.muteByTab;
      if(typeof p.uiClickSfx==='boolean')uiClickSfxEnabled=p.uiClickSfx;
    }
  }catch(e){}
}
function saveMixerSettings(){
  try{localStorage.setItem(MIXER_KEY,JSON.stringify({
    muteByTab:muteByTabEnabled,
    uiClickSfx:uiClickSfxEnabled
  }));}catch(e){}
}

function loadMusicSettings(){
  try{
    const raw=localStorage.getItem(MUSIC_KEY);
    if(raw){
      const p=JSON.parse(raw);
      if(typeof p.enabled==='boolean')musicEnabled=p.enabled;
      if(p.theme&&MUSIC_THEMES[p.theme])musicTheme=p.theme;
    }
  }catch(e){}
}
function saveMusicSettings(){
  try{localStorage.setItem(MUSIC_KEY,JSON.stringify({enabled:musicEnabled,theme:musicTheme}));}catch(e){}
}

function loadVoiceSettings(){
  try{
    const raw=localStorage.getItem(VOICE_KEY);
    if(raw){
      const p=JSON.parse(raw);
      if(typeof p.enabled==='boolean')voiceEnabled=p.enabled;
      if(p.lang)voiceLang=p.lang;
      if(typeof p.rate==='number')voiceRate=Math.max(0.5,Math.min(2,p.rate));
      if(typeof p.pitch==='number')voicePitch=Math.max(0.5,Math.min(2,p.pitch));
      if(typeof p.volume==='number')voiceVolume=Math.max(0,Math.min(1,p.volume));
      if(p.uri)voiceSelectedURI=p.uri;
    }
  }catch(e){}
}
function saveVoiceSettings(){
  try{localStorage.setItem(VOICE_KEY,JSON.stringify({
    enabled:voiceEnabled,lang:voiceLang,rate:voiceRate,
    pitch:voicePitch,volume:voiceVolume,uri:voiceSelectedURI
  }));}catch(e){}
}


function initVoice(){
  if(!('speechSynthesis'in window)){voiceEnabled=false;return;}
  const tryLoad=()=>{
    const voices=window.speechSynthesis.getVoices();
    if(voices.length>0){
      voiceReady=true;
      if(voiceLoadTimer){clearInterval(voiceLoadTimer);voiceLoadTimer=null;}
    }
  };
  tryLoad();
  if(!voiceReady){
    window.speechSynthesis.onvoiceschanged=tryLoad;

    voiceLoadTimer=setInterval(tryLoad,300);
    setTimeout(()=>{if(voiceLoadTimer){clearInterval(voiceLoadTimer);voiceLoadTimer=null;}},5000);
  }
}

function _pickVoice(){
  if(!('speechSynthesis'in window))return null;
  const voices=window.speechSynthesis.getVoices();
  if(!voices.length)return null;
  if(voiceSelectedURI){
    const v=voices.find(x=>x.voiceURI===voiceSelectedURI);
    if(v)return v;
  }

  let v=voices.find(x=>x.lang===voiceLang);
  if(v)return v;

  const prefix=voiceLang.split('-')[0];
  v=voices.find(x=>x.lang&&x.lang.startsWith(prefix));
  if(v)return v;

  return voices[0];
}

function loadAudioSettings(){
  try{
    const raw=localStorage.getItem(AUDIO_VOL_KEY);
    if(raw){
      const parsed=JSON.parse(raw);
      Object.keys(AUDIO_VOL_DEFAULT).forEach(k=>{
        if(typeof parsed[k]==='number')audioVol[k]=Math.max(0,Math.min(1,parsed[k]));
      });
    }
  }catch(e){}
}
function saveAudioSettings(){
  try{localStorage.setItem(AUDIO_VOL_KEY,JSON.stringify(audioVol));}catch(e){}
}
function loadAllProgress(){
  try{
    const s=localStorage.getItem(SAVE_KEY);
    if(s){const d=JSON.parse(s);const el=document.getElementById('saveInfo');if(el)el.textContent='урок '+(d.mission+1)+' из 200';}
    const q=localStorage.getItem(QUIZ_STATS_KEY);
    if(q){const d=JSON.parse(q);quizAllCorrect=d.allCorrect||0;quizAllTotal=d.allTotal||0;quizBestStreak=d.bestStreak||0;}
    const a=localStorage.getItem(ACH_KEY);if(a)unlockedAch=JSON.parse(a);
    const m=localStorage.getItem(MODELS_USED_KEY);if(m)usedModels=JSON.parse(m);
    const ex=localStorage.getItem(EXTRA_KEY);
    if(ex){const d=JSON.parse(ex);ringsPassed=d.ringsPassed||0;maxSpeed=d.maxSpeed||0;maxAltitude=d.maxAltitude||0;totalFlightTime=d.totalFlightTime||0;totalFlightDistance=d.totalFlightDistance||0;maxGForce=d.maxGForce||0;}
  }catch(e){}
  updateQuizStatsLabel();updateAchLabel();
}
function updateQuizStatsLabel(){
  const el=document.getElementById('quizInfo');
  if(el){const pct=quizAllTotal>0?Math.round(quizAllCorrect/quizAllTotal*100):0;el.textContent=quizAllCorrect+' / '+quizAllTotal+' ('+pct+'%)';}
}
function updateAchLabel(){
  const el=document.getElementById('achInfo');
  if(el)el.textContent=Object.keys(unlockedAch).length+' / '+Object.keys(ACHIEVEMENTS).length;
}
function getStats(){
  return{
    allCorrect:quizAllCorrect,allTotal:quizAllTotal,bestStreak:quizBestStreak,
    totalDistance:totalFlightDistance,modelsUsedCount:Object.keys(usedModels).length,
    locationsVisited:Object.keys(locationsVisited).length,missionsDone:currentMission||0,
    maxSpeed,maxAltitude,totalFlightTime,ringsPassed,maxGForce,
    batterySaves:unlockedAch.battery_low?1:0,
    vrsSurvives:unlockedAch.vrs_survivor?1:0,
    rthUsed:unlockedAch.rth_master?10:0,
    acroTime:0,thermalSurvived:0,
    weatherTried:(function(){let n=0;WEATHER_STATES.forEach(w=>{if(unlockedAch['weather_'+w])n++;});return n;})(),
    seasonsTried:(function(){let n=0;SEASON_STATES.forEach(s=>{if(unlockedAch['season_'+s])n++;});return n;})()
  };
}
function checkAchievements(){
  const s=getStats();
  Object.keys(ACHIEVEMENTS).forEach(k=>{
    if(!unlockedAch[k]&&ACHIEVEMENTS[k].check(s)){
      unlockedAch[k]=Date.now();
      showAchievementPopup(ACHIEVEMENTS[k]);
      saveAllProgress();
    }
  });
  updateAchLabel();
}
function showAchievementPopup(a){
  document.getElementById('achPopName').textContent=a.name;
  document.getElementById('achPopDesc').textContent=a.desc;
  const el=document.getElementById('achievementPopup');
  el.style.display='block';
  setTimeout(()=>{el.style.display='none';},3500);
}
function openAchievements(){
  const grid=document.getElementById('achGrid');grid.innerHTML='';
  const s=getStats();
  Object.keys(ACHIEVEMENTS).forEach(k=>{
    const a=ACHIEVEMENTS[k];
    const unlocked=!!unlockedAch[k];
    const div=document.createElement('div');
    div.className='ach-item '+(unlocked?'unlocked':'locked');
    div.innerHTML='<div class="name">'+a.name+' '+(unlocked?'✅':'🔒')+'</div>'+
      '<div class="desc">'+a.desc+'</div>'+
      '<div class="prog">'+a.prog(s)+'</div>';
    grid.appendChild(div);
  });
  document.getElementById('achBrowser').style.display='flex';
}
function closeAchievements(){document.getElementById('achBrowser').style.display='none';}


function initAudio(){
  if(audioCtx)return;
  try{
    audioCtx=new(window.AudioContext||window.webkitAudioContext)();
    
    if(!audioInitialized){
      audioMaster=audioCtx.createGain();
      audioMaster.gain.value=audioVol.master;
      audioMaster.connect(audioCtx.destination);
      Object.keys(AUDIO_VOL_DEFAULT).forEach(k=>{
        if(k==='master')return;
        const g=audioCtx.createGain();
        g.gain.value=audioVol[k];
        g.connect(audioMaster);
        audioSub[k]=g;
      
        try{
          const an=audioCtx.createAnalyser();
          an.fftSize=256;
          an.smoothingTimeConstant=0.55;
          g.connect(an);
          levelAnalysers[k]=an;
          levelData[k]=new Uint8Array(an.frequencyBinCount);
        }catch(e){}
      });
  
      try{
        const mAn=audioCtx.createAnalyser();
        mAn.fftSize=256;
        mAn.smoothingTimeConstant=0.55;
        audioMaster.connect(mAn);
        levelAnalysers.master=mAn;
        levelData.master=new Uint8Array(mAn.frequencyBinCount);
      }catch(e){}
      audioInitialized=true;
      windowFocused=document.hasFocus();
      document.addEventListener('visibilitychange',()=>{windowFocused=!document.hidden;});
      window.addEventListener('focus',()=>{windowFocused=true;});
      window.addEventListener('blur',()=>{windowFocused=false;});
    }
    const _routeTo=(node,sub)=>{ node.connect(audioSub[sub]||audioMaster); };
    for(let i=0;i<4;i++){
      const o=audioCtx.createOscillator();o.type='sawtooth';o.frequency.value=80;
      const f=audioCtx.createBiquadFilter();f.type='lowpass';f.frequency.value=800;f.Q.value=2;
      const g=audioCtx.createGain();g.gain.value=0;
      o.connect(f);f.connect(g);_routeTo(g,'motors');
      o.start();motorOscs.push(o);motorGains.push(g);
    }
    const bufSize=audioCtx.sampleRate*2;
    const buffer=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<bufSize;i++)data[i]=Math.random()*2-1;
    windNoise=audioCtx.createBufferSource();
    windNoise.buffer=buffer;windNoise.loop=true;
    const windFilter=audioCtx.createBiquadFilter();
    windFilter.type='bandpass';windFilter.frequency.value=600;windFilter.Q.value=0.7;
    windGain=audioCtx.createGain();windGain.gain.value=0;
    windNoise.connect(windFilter);windFilter.connect(windGain);
    windGain.connect(audioSub.wind||audioMaster);
    windNoise.start();
    propWashNoise=audioCtx.createBufferSource();
    propWashNoise.buffer=buffer;propWashNoise.loop=true;
    const pwFilter=audioCtx.createBiquadFilter();
    pwFilter.type='lowpass';pwFilter.frequency.value=200;
    propWashGain=audioCtx.createGain();propWashGain.gain.value=0;
    propWashNoise.connect(pwFilter);pwFilter.connect(propWashGain);
    propWashGain.connect(audioSub.wind||audioMaster);
    propWashNoise.start();
  }catch(e){}
}
function toggleSound(){
  soundEnabled=!soundEnabled;
  const b=document.getElementById('soundBtn');
  if(window.sfSetFlightIcon)window.sfSetFlightIcon('soundBtn',soundEnabled);
  b.classList.toggle('active',soundEnabled);
  b.setAttribute('aria-pressed',String(soundEnabled));
  b.title=soundEnabled?'Звук: вкл':'Звук: выкл';
  b.setAttribute('aria-label',b.title);
  if(soundEnabled){
    initAudio();
    if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();
    if(!b.querySelector('svg'))b.textContent='🔊';b.classList.add('active');
    playSfxToggle(true);
    applyAudioVolumes();
    
    if(gameRunning&&currentScene){
      const _b=WORLD_TO_BIOME[resolveScene(currentScene)]||'nature';
      startBiomeAmbient(_b);
      updateWeatherAmbient(currentWeather);
    }
  }else{
    if(!b.querySelector('svg'))b.textContent='🔇';b.classList.remove('active');
    if(audioCtx){
      const t=audioCtx.currentTime;
      Object.values(audioSub).forEach(g=>{try{g.gain.setTargetAtTime(0,t,0.05);}catch(e){}});
    }
    
    stopBiomeAmbient(0.4);
    updateWeatherAmbient('clear');
    
    Object.keys(proximityNodes).forEach(k=>{
      const n=proximityNodes[k];
      if(!n)return;
      try{if(n.stop)n.stop();else if(n.src){n.src.stop();}}catch(e){}
      proximityNodes[k]=null;
    });
  }
}


function setAudioVolume(sub,val){
  val=Math.max(0,Math.min(1,val));
  audioVol[sub]=val;
  if(!audioCtx||!soundEnabled)return;
  const t=audioCtx.currentTime;
  if(sub==='master'){if(audioMaster)audioMaster.gain.setTargetAtTime(val,t,0.05);}
  else if(audioSub[sub]){audioSub[sub].gain.setTargetAtTime(val,t,0.05);}
  saveAudioSettings();
}
function applyAudioVolumes(){
  if(!audioCtx)return;
  const t=audioCtx.currentTime;
  if(audioMaster)audioMaster.gain.setTargetAtTime(audioVol.master,t,0.05);
  Object.keys(audioSub).forEach(k=>{
    try{audioSub[k].gain.setTargetAtTime(audioVol[k],t,0.05);}catch(e){}
  });
}
function getAudioVolume(sub){return audioVol[sub]||0;}
function togglePerf(){
  showPerf=!showPerf;
  document.getElementById('perfIndicator').style.display=showPerf?'block':'none';
  const b=document.getElementById('perfBtn');
  b.classList.toggle('active',showPerf);
  b.setAttribute('aria-pressed',String(showPerf));
}
function updateSound(){
  if(!soundEnabled||!audioCtx||!physics||!params)return;
  for(let i=0;i<4;i++){
    const rpm=physics.motorRPMs[i];
    const rpmNorm=Math.min(1,rpm/Math.max(1,params.maxRPM));
    const freq=80+rpmNorm*rpmNorm*540+rpmNorm*180;
    const vol=Math.pow(rpmNorm,1.3)*0.035;
    motorOscs[i].frequency.setTargetAtTime(freq,audioCtx.currentTime,0.05);
    motorGains[i].gain.setTargetAtTime(vol,audioCtx.currentTime,0.04);
  }
  if(windGain){const windVol=Math.min(0.06,physics.vel.length()*0.0018);windGain.gain.setTargetAtTime(windVol,audioCtx.currentTime,0.15);}
  if(propWashGain){const pwVol=physics.vrsIntensity*0.12;propWashGain.gain.setTargetAtTime(pwVol,audioCtx.currentTime,0.1);}
}
function initAmbientAudio(){
  if(!audioCtx||ambientNodes)return;
  ambientNodes={};
  const bufSize=audioCtx.sampleRate*2;
  const buffer=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<bufSize;i++)data[i]=Math.random()*2-1;

  const windSrc=audioCtx.createBufferSource();windSrc.buffer=buffer;windSrc.loop=true;
  const windF=audioCtx.createBiquadFilter();windF.type='bandpass';windF.frequency.value=400;windF.Q.value=0.6;
  const windG=audioCtx.createGain();windG.gain.value=0;
  windSrc.connect(windF);windF.connect(windG);windG.connect(audioCtx.destination);windSrc.start();
  ambientNodes.windSrc=windSrc;ambientNodes.windGain=windG;

  const rainSrc=audioCtx.createBufferSource();rainSrc.buffer=buffer;rainSrc.loop=true;
  const rainF=audioCtx.createBiquadFilter();rainF.type='highpass';rainF.frequency.value=2000;
  const rainG=audioCtx.createGain();rainG.gain.value=0;
  rainSrc.connect(rainF);rainF.connect(rainG);rainG.connect(audioCtx.destination);rainSrc.start();
  ambientNodes.rainSrc=rainSrc;ambientNodes.rainGain=rainG;
}
function toggleAmbient(){
  ambientEnabled=!ambientEnabled;
  const btn=document.getElementById('envAmbientBtn');
  if(ambientEnabled){
    initAudio();initAmbientAudio();
    if(audioCtx.state==='suspended')audioCtx.resume();
    if(btn){btn.classList.add('active');btn.querySelector('.ico').textContent='🔊';}
    playSfxToggle(true);
    showToast('🔊 Ambient вкл');
  }else{
    if(ambientNodes&&audioCtx){
      ambientNodes.windGain.gain.setTargetAtTime(0,audioCtx.currentTime,0.3);
      ambientNodes.rainGain.gain.setTargetAtTime(0,audioCtx.currentTime,0.3);
    }
    if(btn){btn.classList.remove('active');btn.querySelector('.ico').textContent='🔈';}
    playSfxToggle(false);
    showToast('🔈 Ambient выкл');
  }
}
function updateAmbientAudio(dt){
  if(!ambientEnabled||!ambientNodes||!audioCtx)return;
  const windVol=Math.min(0.12,physics.vel.length()*0.003);
  ambientNodes.windGain.gain.setTargetAtTime(windVol,audioCtx.currentTime,0.4);
  const rainVol=(currentWeather==='rain')?0.08:(currentWeather==='storm'?0.14:0);
  ambientNodes.rainGain.gain.setTargetAtTime(rainVol,audioCtx.currentTime,0.5);
}

function updateVoiceMonitors(){
  if(!voiceEnabled||!physics)return;
  if(!window._vMonState)window._vMonState={batLow:false,batCrit:false,gpsWeak:false,gpsFail:false,vrs:false,linkLost:false};
  const s=window._vMonState;
  const bat=physics.battery.charge;
  
  if(bat<0.20&&!s.batLow){s.batLow=true;sayBatteryLow();playSfxWarning();
    gamepadRumble(0.4,0.2,150);
  }
  if(bat>=0.25)s.batLow=false;
  if(bat<0.08&&!s.batCrit){s.batCrit=true;sayBatteryCritical();playSfxWarning();}
  if(bat>=0.12)s.batCrit=false;
  const gpsBad=gpsFailure||gpsFix<0.4;
  if(gpsBad&&!s.gpsFail){s.gpsFail=true;sayGPSLost();}
  if(!gpsBad&&s.gpsFail){s.gpsFail=false;sayGPSOk();}
  const vrsReal=physics.vrsIntensity>0.7&&physics.pos.y>5;
  if(vrsReal&&!s.vrs){s.vrs=true;sayVRS();
    gamepadRumble(0.7,0.5,300);  
  }
  if(!vrsReal&&s.vrs){s.vrs=false;}
  const linkBad=linkQuality<0.15;
  if(linkBad&&!s.linkLost){s.linkLost=true;sayLinkLost();}
  if(!linkBad&&s.linkLost){s.linkLost=false;sayLinkOk();}
}

function _makeNoiseBuffer(seconds){
  const len=Math.floor(audioCtx.sampleRate*(seconds||2));
  const buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  return buf;
}


function _startAmbientLayer(preset,vol,dest){
  const buf=_makeNoiseBuffer(3);
  const src=audioCtx.createBufferSource();
  src.buffer=buf;src.loop=true;
  const f=audioCtx.createBiquadFilter();
  f.type=(preset.style==='whistle'||preset.style==='pulse')?'bandpass':'lowpass';
  f.frequency.value=(preset.fLow+preset.fHigh)/2;
  f.Q.value=preset.q;
  const g=audioCtx.createGain();
  g.gain.value=0;
  src.connect(f);f.connect(g);g.connect(dest);
  src.start();

  g.gain.setTargetAtTime(vol,audioCtx.currentTime,0.9);
  return {src,filter:f,gain:g};
}


function _modulateAmbient(){
  if(!biomeAmbient.active||!audioCtx)return;
  const preset=BIOME_PRESETS[biomeAmbient.current];
  if(!preset)return;
  const t=audioCtx.currentTime;
  const t2=performance.now()*0.001;
  biomeAmbient.nodes.forEach(n=>{
    if(!n.filter)return;
    const lfo=Math.sin(t2*0.4+n._phase)*0.3+Math.sin(t2*1.1+n._phase*1.7)*0.15;
    const mid=(preset.fLow+preset.fHigh)/2;
    const range=(preset.fHigh-preset.fLow)/2;
    n.filter.frequency.setTargetAtTime(mid+lfo*range,t,0.4);
  });
}

function startBiomeAmbient(biome){
  if(!audioCtx||!soundEnabled)return;
  if(biomeAmbient.active&&biomeAmbient.current===biome)return;

  stopBiomeAmbient(0.6);
  const preset=BIOME_PRESETS[biome];
  if(!preset)return;

  biomeAmbient.gain=audioCtx.createGain();
  biomeAmbient.gain.gain.value=1;
  biomeAmbient.gain.connect(audioSub.ambient||audioMaster);
  biomeAmbient.nodes=[];

  const base=_startAmbientLayer(preset,preset.vol,biomeAmbient.gain);
  base._phase=Math.random()*PI*2;
  biomeAmbient.nodes.push(base);

  if(biome==='ocean'||biome==='nature'||biome==='arctic'){
    const p2=Object.assign({},preset);
    p2.fLow=preset.fHigh*0.8;p2.fHigh=preset.fHigh*1.6;p2.vol=preset.vol*0.5;
    const n2=_startAmbientLayer(p2,preset.vol*0.5,biomeAmbient.gain);
    n2._phase=Math.random()*PI*2+1.3;
    biomeAmbient.nodes.push(n2);
  }

  if(biome==='space'||biome==='arena'){
    try{
      const o=audioCtx.createOscillator();
      o.type='sine';o.frequency.value=(biome==='space'?60:220);
      const g=audioCtx.createGain();g.gain.value=0;
      const detune=biome==='arena'?audioCtx.createOscillator():null;
      o.connect(g);g.connect(biomeAmbient.gain);
      o.start();
      g.gain.setTargetAtTime(0.04,audioCtx.currentTime,1.0);
      if(detune){
        detune.type='sine';detune.frequency.value=0.3;
        const lg=audioCtx.createGain();lg.gain.value=6;
        detune.connect(lg);lg.connect(o.detune);detune.start();
        biomeAmbient.nodes.push({src:detune,filter:null,gain:lg});
      }
      biomeAmbient.nodes.push({src:o,filter:null,gain:g});
    }catch(e){}
  }
  biomeAmbient.active=true;
  biomeAmbient.current=biome;
}

function stopBiomeAmbient(fadeSec){
  if(!biomeAmbient.active)return;
  fadeSec=fadeSec===undefined?0.8:fadeSec;
  const nodes=biomeAmbient.nodes;
  const gainNode=biomeAmbient.gain;
  if(gainNode&&audioCtx){
    const t=audioCtx.currentTime;
    gainNode.gain.cancelScheduledValues(t);
    gainNode.gain.setValueAtTime(Math.max(0.0001,gainNode.gain.value),t);
    gainNode.gain.setTargetAtTime(0,t,fadeSec*0.4);
  }
  setTimeout(()=>{
    nodes.forEach(n=>{
      try{n.src.stop();}catch(e){}
      try{n.src.disconnect&&n.src.disconnect();}catch(e){}
      try{n.filter&&n.filter.disconnect();}catch(e){}
      try{n.gain&&n.gain.disconnect();}catch(e){}
    });
    try{gainNode&&gainNode.disconnect();}catch(e){}
  },fadeSec*1000+200);
  biomeAmbient.nodes=[];
  biomeAmbient.gain=null;
  biomeAmbient.active=false;
  biomeAmbient.current='';
}

function updateWeatherAmbient(state){
  if(!audioCtx||!soundEnabled)return;
  const dest=audioSub.ambient||audioMaster;

  const rainVol=(state==='rain')?0.10:(state==='storm'?0.18:0);
  if(!weatherAmbient.rain&&rainVol>0){
    const buf=_makeNoiseBuffer(2);
    const src=audioCtx.createBufferSource();src.buffer=buf;src.loop=true;
    const f=audioCtx.createBiquadFilter();f.type='highpass';f.frequency.value=1200;
    const g=audioCtx.createGain();g.gain.value=0;
    src.connect(f);f.connect(g);g.connect(dest);src.start();
    g.gain.setTargetAtTime(rainVol,audioCtx.currentTime,0.5);
    weatherAmbient.rain={src,filter:f,gain:g};
  }else if(weatherAmbient.rain){
    const g=weatherAmbient.rain.gain;
    g.gain.setTargetAtTime(rainVol,audioCtx.currentTime,0.5);
    if(rainVol===0){
      const node=weatherAmbient.rain;
      weatherAmbient.rain=null;
      setTimeout(()=>{try{node.src.stop();}catch(e){};try{node.src.disconnect();node.filter.disconnect();node.gain.disconnect();}catch(e){}},1200);
    }
  }

  const windVol=(state==='storm')?0.14:(state==='rain'?0.06:0);
  if(!weatherAmbient.wind&&windVol>0){
    const buf=_makeNoiseBuffer(3);
    const src=audioCtx.createBufferSource();src.buffer=buf;src.loop=true;
    const f=audioCtx.createBiquadFilter();f.type='bandpass';f.frequency.value=380;f.Q.value=0.6;
    const g=audioCtx.createGain();g.gain.value=0;
    src.connect(f);f.connect(g);g.connect(dest);src.start();
    g.gain.setTargetAtTime(windVol,audioCtx.currentTime,0.6);
    weatherAmbient.wind={src,filter:f,gain:g};
  }else if(weatherAmbient.wind){
    weatherAmbient.wind.gain.gain.setTargetAtTime(windVol,audioCtx.currentTime,0.6);
    if(windVol===0){
      const node=weatherAmbient.wind;
      weatherAmbient.wind=null;
      setTimeout(()=>{try{node.src.stop();}catch(e){};try{node.src.disconnect();node.filter.disconnect();node.gain.disconnect();}catch(e){}},1500);
    }
  }
}

function _musicNoteToFreq(n){return 440*Math.pow(2,(n-69)/12);}


function _musicVoice(note,time,wave,vol,dur,role){
  try{
    const f=_musicNoteToFreq(note);
    const o=audioCtx.createOscillator();
    o.type=wave;o.frequency.value=f;
    const g=audioCtx.createGain();
    const atk=role==='pad'?0.35:(role==='bass'?0.015:0.012);
    const rel=Math.min(dur*0.5,0.6);
    g.gain.setValueAtTime(0.0001,time);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),time+atk);
    g.gain.setValueAtTime(Math.max(0.0002,vol),time+dur-rel);
    g.gain.exponentialRampToValueAtTime(0.0001,time+dur);
    
    if(role==='pad'){
      const f2=audioCtx.createBiquadFilter();
      f2.type='lowpass';f2.frequency.value=1600;f2.Q.value=0.7;
      o.connect(f2);f2.connect(g);
    }else{
      o.connect(g);
    }
    g.connect(musicGainNode);
    o.start(time);o.stop(time+dur+0.15);
  }catch(e){}
}


function _musicPlayBeat(time,theme){
  const chord=theme.chords[musicChordIdx];
  const root=theme.root;

  if(musicBeatIdx===0){
    const beatDur=60/theme.bpm;
    chord.forEach((n,i)=>{
      _musicVoice(root+n,time+i*0.012,theme.wave,theme.padVol*(1-i*0.08),beatDur*3.4,'pad');
    });

  if(theme.bassEvery&&theme.bassEvery.indexOf(musicBeatIdx)>=0){
    _musicVoice(root-12+chord[0],time,'sine',theme.bassVol,0.85,'bass');
  }

  if(theme.arp){
    const idx=musicBeatIdx%chord.length;
    const oct=Math.random()<0.4?24:12;
    _musicVoice(root+chord[idx]+oct,time,'triangle',theme.arpVol,0.42,'arp');
  }

  if(Math.random()<0.08){
    _musicVoice(root+chord[Math.floor(Math.random()*chord.length)]+24,time,'sine',0.10,1.2,'spark');
   }
  }
}


function _musicSchedule(){
  if(!audioCtx||!musicPlaying||!musicEnabled)return;
  if(window.speechSynthesis&&window.speechSynthesis.speaking){

  }
  const theme=MUSIC_THEMES[musicTheme];
  const beatSec=60/theme.bpm;
  const lookahead=0.35;
  while(musicNextNoteTime<audioCtx.currentTime+lookahead){
    _musicPlayBeat(musicNextNoteTime,theme);
    musicNextNoteTime+=beatSec;
    musicBeatIdx++;
    if(musicBeatIdx>=4){musicBeatIdx=0;musicChordIdx=(musicChordIdx+1)%theme.chords.length;}
  }
}


function _proxDistanceSq(x1,z1,x2,z2){const dx=x1-x2,dz=z1-z2;return dx*dx+dz*dz;}
function updateProximityAmbient(){
  if(!audioCtx||!soundEnabled||!physics)return;
  const now=performance.now();
  if(now-_lastProxCheck<400)return;
  _lastProxCheck=now;
  const dest=audioSub.ambient||audioMaster;
  const px=physics.pos.x,pz=physics.pos.z;

  let nearFire=false;
  for(let i=0;i<campfireSmokes.length;i++){
    const cf=campfireSmokes[i];
    if(!cf.fire)continue;
    const d2=_proxDistanceSq(px,pz,cf.fire.position.x,cf.fire.position.z);
    if(d2<225){nearFire=true;break;} 
  }
  if(nearFire&&!proximityNodes.fire){
    const buf=_makeNoiseBuffer(1.5);
    const src=audioCtx.createBufferSource();src.buffer=buf;src.loop=true;
    
    const f=audioCtx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=1.2;
    const g=audioCtx.createGain();g.gain.value=0;
    const lfo=audioCtx.createOscillator();lfo.type='square';lfo.frequency.value=7;
    const lfoG=audioCtx.createGain();lfoG.gain.value=0.08;
    lfo.connect(lfoG);lfoG.connect(g.gain);
    src.connect(f);f.connect(g);g.connect(dest);src.start();lfo.start();
    g.gain.setTargetAtTime(0.09,audioCtx.currentTime,0.4);
    proximityNodes.fire={src,filter:f,gain:g,lfo,lfoG};
  }else if(!nearFire&&proximityNodes.fire){
    const node=proximityNodes.fire;
    node.gain.gain.setTargetAtTime(0,audioCtx.currentTime,0.6);
    proximityNodes.fire=null;
    setTimeout(()=>{try{node.src.stop();node.lfo.stop();node.src.disconnect();node.lfo.disconnect();node.filter.disconnect();node.gain.disconnect();node.lfoG.disconnect();}catch(e){}},900);
  }

  if(trainGroup){
    const d2=_proxDistanceSq(px,pz,trainGroup.position.x,trainGroup.position.z);
    if(d2<2500&&!_lastTrainHornAt||(now-(_lastTrainHornAt||0)>30000)){
      if(d2<2500&&(!_lastTrainHornAt||now-_lastTrainHornAt>30000)){
        _lastTrainHornAt=now;
        _playTrainHorn();
      }
    }
  }

  let nearBird=false;
  if(birds&&birds.length){
    for(let i=0;i<birds.length;i++){
      const b=birds[i];
      if(!b.position)continue;
      const d2=_proxDistanceSq(px,pz,b.position.x,b.position.z);
      if(d2<100){nearBird=true;break;}
    }
  }
  if(nearBird&&!proximityNodes.birds){
   
    const chirp=()=>{
      if(!soundEnabled||!audioCtx)return;
      const t=audioCtx.currentTime;
      const o=audioCtx.createOscillator();o.type='sine';
      o.frequency.setValueAtTime(2400+Math.random()*600,t);
      o.frequency.exponentialRampToValueAtTime(3200+Math.random()*400,t+0.06);
      const g=audioCtx.createGain();
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(0.035,t+0.01);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.14);
      o.connect(g);g.connect(dest);
      o.start(t);o.stop(t+0.18);
    };
    const id=setInterval(chirp,1800+Math.random()*900);
    proximityNodes.birds={id,stop:()=>clearInterval(id)};
  }else if(!nearBird&&proximityNodes.birds){
    proximityNodes.birds.stop();
    proximityNodes.birds=null;
  }
}

function _playTrainHorn(){
  if(!audioCtx||!soundEnabled)return;
  try{
    const t=audioCtx.currentTime;
    const o1=audioCtx.createOscillator();o1.type='sawtooth';o1.frequency.value=311;
    const o2=audioCtx.createOscillator();o2.type='sawtooth';o2.frequency.value=415;
    const o3=audioCtx.createOscillator();o3.type='sine';o3.frequency.value=622;
    const g=audioCtx.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(0.12,t+0.15);
    g.gain.setValueAtTime(0.12,t+0.9);
    g.gain.exponentialRampToValueAtTime(0.0001,t+1.4);
    o1.connect(g);o2.connect(g);o3.connect(g);
    g.connect(audioSub.ambient||audioMaster);
    o1.start(t);o1.stop(t+1.45);
    o2.start(t);o2.stop(t+1.45);
    o3.start(t);o3.stop(t+1.45);
  }catch(e){}
}


function playSfxBladeStrike(){
  if(!audioCtx||!soundEnabled)return;
  try{
    const t=audioCtx.currentTime;
    const bufSize=audioCtx.sampleRate*0.08;
    const buf=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
    const data=buf.getChannelData(0);
    for(let i=0;i<bufSize;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(bufSize*0.15));
    const src=audioCtx.createBufferSource();src.buffer=buf;
    const f=audioCtx.createBiquadFilter();f.type='bandpass';f.frequency.value=2500;f.Q.value=3;
    const g=audioCtx.createGain();g.gain.value=0.20;
    src.connect(f);f.connect(g);g.connect(audioSub.sfx||audioMaster);
    src.start(t);
  }catch(e){}
}

function startMusic(fadeSec){
  if(!audioCtx||!musicEnabled)return;
  fadeSec=fadeSec===undefined?0.6:fadeSec;
  if(!musicGainNode){
    musicGainNode=audioCtx.createGain();
    musicGainNode.gain.value=0;
    musicGainNode.connect(audioSub.music||audioMaster);
  }
  if(musicPlaying){
    musicGainNode.gain.setTargetAtTime(1,audioCtx.currentTime,fadeSec*0.4);
    return;
  }
  musicPlaying=true;
  musicNextNoteTime=audioCtx.currentTime+0.08;
  musicChordIdx=0;musicBeatIdx=0;
  musicGainNode.gain.cancelScheduledValues(audioCtx.currentTime);
  musicGainNode.gain.setValueAtTime(Math.max(0.0001,musicGainNode.gain.value),audioCtx.currentTime);
  musicGainNode.gain.setTargetAtTime(1,audioCtx.currentTime,fadeSec*0.4);
  if(!musicSchedulerId)musicSchedulerId=setInterval(_musicSchedule,90);
}
function stopMusic(fadeSec){
  fadeSec=fadeSec===undefined?0.8:fadeSec;
  if(!musicPlaying)return;
  musicPlaying=false;
  if(musicGainNode&&audioCtx){
    const t=audioCtx.currentTime;
    musicGainNode.gain.cancelScheduledValues(t);
    musicGainNode.gain.setValueAtTime(Math.max(0.0001,musicGainNode.gain.value),t);
    musicGainNode.gain.setTargetAtTime(0,t,fadeSec*0.4);
  }
  const id=musicSchedulerId;
  setTimeout(()=>{
    if(musicSchedulerId===id&&!musicPlaying){clearInterval(musicSchedulerId);musicSchedulerId=null;}
  },fadeSec*1000+300);
}
function setMusicTheme(t){
  if(!MUSIC_THEMES[t])return;
  if(musicTheme===t)return;
  musicTheme=t;
  saveMusicSettings();
  
  if(musicPlaying&&audioCtx){

    const t0=audioCtx.currentTime;
    musicGainNode.gain.cancelScheduledValues(t0);
    musicGainNode.gain.setValueAtTime(Math.max(0.0001,musicGainNode.gain.value),t0);
    musicGainNode.gain.linearRampToValueAtTime(0.0001,t0+0.35);
    musicGainNode.gain.linearRampToValueAtTime(1,t0+1.1);
    musicChordIdx=0;musicBeatIdx=0;
    musicNextNoteTime=t0+0.35;
  }
}
function toggleMusic(){
  musicEnabled=!musicEnabled;
  saveMusicSettings();
  if(musicEnabled){
    if(!audioCtx)initAudio();
    if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();
    if(!gameRunning)startMusic();
    playSfxToggle(true);
    showToast('🎵 Музыка вкл · '+musicTheme);
  }else{
    stopMusic(0.4);
    playSfxToggle(false);
    showToast('🎵 Музыка выкл');
  }
  _updateMusicBtn();
}

function _updateMusicBtn(){
  const b=document.getElementById('musicBtn');
  if(!b)return;
  if(window.sfSetFlightIcon)window.sfSetFlightIcon('musicBtn',musicEnabled);
  if(!b.querySelector('svg'))b.textContent=musicEnabled?'🎵':'🔕';
  b.classList.toggle('active',musicEnabled&&musicPlaying);
  b.setAttribute('aria-pressed',String(musicEnabled&&musicPlaying));
  b.title='Музыка: '+(musicEnabled?(musicPlaying?'играет':'пауза'):'выкл')+' · тема: '+musicTheme;
  b.setAttribute('aria-label',b.title);
}


function updateMusicDucking(){
  if(!musicGainNode||!audioCtx||!musicPlaying)return;
  const speaking=window.speechSynthesis&&(window.speechSynthesis.speaking||window.speechSynthesis.pending);
  const target=speaking?0.55:1.0;
  const cur=musicGainNode.gain.value;
  if(Math.abs(cur-target)>0.03){
    musicGainNode.gain.setTargetAtTime(target,audioCtx.currentTime,0.25);
  }
}


function _armMusicAutoStart(){
  const kick=()=>{
    if(_musicUserStarted)return;
    _musicUserStarted=true;
    if(!audioCtx)initAudio();
    if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();
    if(musicEnabled&&!gameRunning){
      startMusic(0.9);
      _updateMusicBtn();
    }
  };
  window.addEventListener('pointerdown',kick,{once:true,capture:true});
  window.addEventListener('keydown',kick,{once:true,capture:true});
  
  document.addEventListener('visibilitychange',applyMuteByTab);
  window.addEventListener('blur',()=>{setTimeout(applyMuteByTab,80);});
  window.addEventListener('focus',()=>{setTimeout(applyMuteByTab,80);});
}


function say(text,opts){
  if(!voiceEnabled||!text)return;
  if(!('speechSynthesis'in window))return;
  opts=opts||{};
  const prio=opts.prio||'normal';
  const key=opts.key||text;
  const now=performance.now();
  const throttle=VOICE_THROTTLE[prio]!==undefined?VOICE_THROTTLE[prio]:8000;
  
  if(lastSaidAt[key]&&(now-lastSaidAt[key])<throttle)return;
  lastSaidAt[key]=now;
  
  try{
    if(prio==='critical'){
      window.speechSynthesis.cancel();
    }else if(prio==='high'){
      
      if(window.speechSynthesis.speaking||window.speechSynthesis.pending){
        
        window.speechSynthesis.cancel();
      }
    }else if(prio==='low'){
      
      if(window.speechSynthesis.speaking||window.speechSynthesis.pending)return;
    }
    const u=new SpeechSynthesisUtterance(text);
    const lang=opts.lang||voiceLang;
    u.lang=lang;
    u.rate=opts.rate!==undefined?opts.rate:voiceRate;
    u.pitch=voicePitch;
    u.volume=Math.max(0,Math.min(1,voiceVolume*(audioVol.voice||1)));
    const v=_pickVoice();
    if(v)u.voice=v;
    u.onerror=(e)=>{/* тихо игнорируем cancel-ошибки */};
    window.speechSynthesis.speak(u);
  }catch(e){}
}

function toggleVoice(){
  voiceEnabled=!voiceEnabled;
  if(voiceEnabled){
    if(!('speechSynthesis'in window)){voiceEnabled=false;showToast('❌ Голос не поддерживается',true);return;}
    initVoice();

    setTimeout(()=>say(voiceLang.startsWith('ru')?'Голос включён':'Voice enabled',{prio:'critical',key:'_test'}),50);
    showToast('🗣 Голос вкл');
  }else{
    try{window.speechSynthesis.cancel();}catch(e){}
    showToast('🗣 Голос выкл');
  }
  saveVoiceSettings();
  _updateVoiceBtn();
}

function setVoiceLang(lang){
  voiceLang=lang;saveVoiceSettings();
  _updateVoiceBtn();
  say(lang.startsWith('ru')?'Русский голос активирован':'English voice active',{prio:'critical',key:'_lang'});
}
function setVoiceRate(r){voiceRate=Math.max(0.5,Math.min(2,r));saveVoiceSettings();}
function setVoicePitch(p){voicePitch=Math.max(0.5,Math.min(2,p));saveVoiceSettings();}
function setVoiceVolume(v){voiceVolume=Math.max(0,Math.min(1,v));saveVoiceSettings();}
function setVoiceURI(uri){voiceSelectedURI=uri;saveVoiceSettings();}

function _updateVoiceBtn(){
  const b=document.getElementById('voiceBtn');
  if(!b)return;
  if(window.sfSetFlightIcon)window.sfSetFlightIcon('voiceBtn',voiceEnabled);
  if(!b.querySelector('svg'))b.textContent=voiceEnabled?'🗣':'🤐';
  b.classList.toggle('active',voiceEnabled);
  b.setAttribute('aria-pressed',String(voiceEnabled));
  b.title=voiceEnabled?'Голос: вкл (Shift+V)':'Голос: выкл (Shift+V)';
  b.setAttribute('aria-label',b.title);
  
  const r=document.getElementById('vpLangRu');
  const e=document.getElementById('vpLangEn');
  if(r&&e){
    r.classList.toggle('active',voiceLang.startsWith('ru'));
    e.classList.toggle('active',voiceLang.startsWith('en'));
  }
}

function toggleVoicePanel(){
  const p=document.getElementById('voicePanel');
  if(!p)return;
  const open=p.style.display==='block';
  p.style.display=open?'none':'block';
  if(!open)refreshVoiceSelect();
}

function refreshVoiceSelect(){
  const sel=document.getElementById('voiceSelect');
  if(!sel)return;
  const voices=('speechSynthesis'in window)?window.speechSynthesis.getVoices():[];
  
  const prefix=voiceLang.split('-')[0];
  const sorted=voices.slice().sort((a,b)=>{
    const aM=a.lang&&a.lang.startsWith(prefix)?0:1;
    const bM=b.lang&&b.lang.startsWith(prefix)?0:1;
    if(aM!==bM)return aM-bM;
    return (a.name||'').localeCompare(b.name||'');
  });
  sel.innerHTML='<option value="">— Авто ('+voiceLang+') —</option>'+
    sorted.map(v=>{
      const tag=(v.lang||'')+((v.localService===false)?' · online':'');
      const sel=voiceSelectedURI===v.voiceURI?' selected':'';
      return '<option value="'+v.voiceURI+'"'+sel+'>'+v.name+' · '+tag+'</option>';
    }).join('');
}
function onVoiceSelectChange(){
  const sel=document.getElementById('voiceSelect');
  if(!sel)return;
  voiceSelectedURI=sel.value;
  saveVoiceSettings();
  say(voiceLang.startsWith('ru')?'Голос выбран':'Voice selected',{prio:'critical',key:'_test3'});
}


function _vRu(t){return voiceLang.startsWith('ru')?t:null;}
function sayBatteryLow(){say(_vRu('Батарея разряжена. Двадцать процентов.')||'Battery low. Twenty percent.',{prio:'high',key:'bat_low'});}
function sayBatteryCritical(){say(_vRu('Критический заряд. Немедленная посадка!')||'Battery critical. Land immediately!',{prio:'critical',key:'bat_crit'});}
function sayAirborne(){say(_vRu('Взлёт')||'Airborne',{prio:'low',key:'airborne',rate:voiceRate*1.1});}
function sayLanded(){say(_vRu('Посадка')||'Landed',{prio:'low',key:'landed'});}
function sayRTHStart(){say(_vRu('Возврат домой запущен')||'Returning home',{prio:'high',key:'rth_start'});}
function sayRTHDone(){say(_vRu('Возврат домой завершён')||'Return home complete',{prio:'high',key:'rth_done'});}
function sayCrash(){say(_vRu('Столкновение!')||'Crash detected!',{prio:'critical',key:'crash'});}
function sayMotorFail(n){say((_vRu('Отказ мотора ')||'Motor failure ') + n,{prio:'critical',key:'motor_fail'});}
function sayGPSLost(){say(_vRu('Потеря GPS')||'GPS signal lost',{prio:'high',key:'gps_lost'});}
function sayGPSOk(){say(_vRu('GPS восстановлен')||'GPS acquired',{prio:'normal',key:'gps_ok'});}
function sayGPSWeak(){say(_vRu('GPS нестабилен')||'GPS weak',{prio:'normal',key:'gps_weak'});}
function sayVRS(){say(_vRu('Вихревое кольцо! Опустите нос!')||'Vortex ring state! Lower the nose!',{prio:'critical',key:'vrs'});}
function sayLinkLost(){say(_vRu('Потеря связи')||'Link lost',{prio:'critical',key:'link_lost'});}
function sayLinkOk(){say(_vRu('Связь восстановлена')||'Link restored',{prio:'normal',key:'link_ok'});}
function sayMagFail(){say(_vRu('Отказ компаса')||'Compass failure',{prio:'high',key:'mag_fail'});}
function sayBaroFail(){say(_vRu('Отказ барометра')||'Barometer failure',{prio:'high',key:'baro_fail'});}
function sayAccelFail(){say(_vRu('Отказ акселерометра')||'Accelerometer failure',{prio:'high',key:'accel_fail'});}
function sayCalibStart(){say(_vRu('Калибровка гироскопа. Не двигайте дрон.')||'Calibrating gyroscope. Do not move.',{prio:'normal',key:'calib_start'});}
function sayCalibDone(){say(_vRu('Калибровка завершена')||'Calibration complete',{prio:'normal',key:'calib_done'});}
function sayLessonComplete(n){say((_vRu('Урок ')||'Lesson ')+n+(_vRu(' завершён')||' complete'),{prio:'normal',key:'lesson_'+n});}
function sayCargoAttached(){say(_vRu('Груз закреплён')||'Cargo attached',{prio:'low',key:'cargo_on'});}
function sayCargoDetached(){say(_vRu('Груз откреплён')||'Cargo released',{prio:'low',key:'cargo_off'});}
function sayWelcome(){say(_vRu('Система Aether готова')||'Aether system ready',{prio:'normal',key:'welcome'});}

function _throttleSfx(key,minMs){
  const now=performance.now();
  if(lastSfxAt[key]&&(now-lastSfxAt[key])<minMs)return false;
  lastSfxAt[key]=now;
  return true;
}
function playSfxClick(){
  if(!audioCtx||!soundEnabled)return;
  if(!_throttleSfx('click',50))return;
  try{
    const o=audioCtx.createOscillator();o.type='square';
    const g=audioCtx.createGain();
    const t=audioCtx.currentTime;
    o.frequency.setValueAtTime(1400,t);
    o.frequency.exponentialRampToValueAtTime(700,t+0.03);
    g.gain.setValueAtTime(0.08,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
    o.connect(g);g.connect(audioSub.sfx||audioMaster);
    o.start(t);o.stop(t+0.06);
  }catch(e){}
}
function playSfxToggle(on){
  if(!audioCtx||!soundEnabled)return;
  if(!_throttleSfx('toggle',60))return;
  try{
    const o=audioCtx.createOscillator();o.type='sine';
    const g=audioCtx.createGain();
    const t=audioCtx.currentTime;
    const f1=on?520:420,f2=on?780:280;
    o.frequency.setValueAtTime(f1,t);
    o.frequency.exponentialRampToValueAtTime(f2,t+0.07);
    g.gain.setValueAtTime(0.10,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.09);
    o.connect(g);g.connect(audioSub.sfx||audioMaster);
    o.start(t);o.stop(t+0.10);
  }catch(e){}
}
function playSfxImpact(intensity){
  if(!audioCtx||!soundEnabled)return;
  if(!_throttleSfx('impact',120))return;
  intensity=Math.max(0.2,Math.min(1.5,intensity||1));
  try{
    const t=audioCtx.currentTime;
    
    const o=audioCtx.createOscillator();o.type='sine';
    const g=audioCtx.createGain();
    o.frequency.setValueAtTime(140*intensity,t);
    o.frequency.exponentialRampToValueAtTime(40,t+0.18);
    g.gain.setValueAtTime(0.22*intensity,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.22);
    o.connect(g);g.connect(audioSub.sfx||audioMaster);
    o.start(t);o.stop(t+0.25);
    
    const bufSize=audioCtx.sampleRate*0.15;
    const buf=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
    const data=buf.getChannelData(0);
    for(let i=0;i<bufSize;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(bufSize*0.2));
    const src=audioCtx.createBufferSource();src.buffer=buf;
    const f=audioCtx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;
    const ng=audioCtx.createGain();ng.gain.value=0.28*intensity;
    src.connect(f);f.connect(ng);ng.connect(audioSub.sfx||audioMaster);
    src.start(t);
  }catch(e){}
}
function playSfxExplosion(){
  if(!audioCtx||!soundEnabled)return;
  try{
    const t=audioCtx.currentTime;
    const bufSize=audioCtx.sampleRate*0.8;
    const buf=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
    const data=buf.getChannelData(0);
    for(let i=0;i<bufSize;i++){
      const env=Math.exp(-i/(bufSize*0.25));
      data[i]=(Math.random()*2-1)*env;
    }
    const src=audioCtx.createBufferSource();src.buffer=buf;
    const f=audioCtx.createBiquadFilter();f.type='lowpass';
    f.frequency.setValueAtTime(1800,t);
    f.frequency.exponentialRampToValueAtTime(150,t+0.6);
    const g=audioCtx.createGain();g.gain.value=0.4;
    src.connect(f);f.connect(g);g.connect(audioSub.sfx||audioMaster);
    src.start(t);
  }catch(e){}
}
function playSfxWarning(){
  if(!audioCtx||!soundEnabled)return;
  if(!_throttleSfx('warning',800))return;
  try{
    const t=audioCtx.currentTime;
    const o1=audioCtx.createOscillator();o1.type='square';o1.frequency.value=880;
    const o2=audioCtx.createOscillator();o2.type='square';o2.frequency.value=660;
    const g=audioCtx.createGain();
    g.gain.setValueAtTime(0.10,t);
    g.gain.setValueAtTime(0.0001,t+0.10);
    g.gain.setValueAtTime(0.10,t+0.13);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.28);
    o1.connect(g);o2.connect(g);g.connect(audioSub.sfx||audioMaster);
    o1.start(t);o1.stop(t+0.3);
    o2.start(t);o2.stop(t+0.3);
  }catch(e){}
}
function playSfxSuccess(){
  if(!audioCtx||!soundEnabled)return;
  try{
    const t=audioCtx.currentTime;
    const freqs=[523.25,659.25,783.99,1046.5];
    freqs.forEach((f,i)=>{
      const o=audioCtx.createOscillator();o.type='sine';o.frequency.value=f;
      const g=audioCtx.createGain();
      const start=t+i*0.07;
      g.gain.setValueAtTime(0.0001,start);
      g.gain.exponentialRampToValueAtTime(0.14,start+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,start+0.22);
      o.connect(g);g.connect(audioSub.sfx||audioMaster);
      o.start(start);o.stop(start+0.25);
    });
  }catch(e){}
}
function playThunder(){
  if(!audioCtx)return;
  const bufSize=audioCtx.sampleRate*1.5;
  const buffer=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<bufSize;i++){
    const env=Math.exp(-i/(bufSize*0.3));
    data[i]=(Math.random()*2-1)*env;
  }
  const src=audioCtx.createBufferSource();src.buffer=buffer;
  const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=400;
  const gain=audioCtx.createGain();gain.gain.value=0.25;
  src.connect(filter);filter.connect(gain);
  gain.connect(audioSub.sfx||audioMaster);
  src.start();
}

function disposeObject3D(obj){
  if(!obj)return;
  const seenGeo=new Set();
  const seenMat=new Set();
  obj.traverse(o=>{

    if(o.geometry&&!seenGeo.has(o.geometry)){
      seenGeo.add(o.geometry);
      o.geometry.dispose();
    }
    if(o.material){
      const mats=Array.isArray(o.material)?o.material:[o.material];
      mats.forEach(m=>{
        if(!m||seenMat.has(m))return;
        seenMat.add(m);
        for(const k in m){
          const v=m[k];
          if(v&&v.isTexture)v.dispose();
        }
        m.dispose();
      });
    }
  });
}


const Atmosphere={
  density(h,tempDelta){
    tempDelta=tempDelta||0;
    const T0=288.15,L=0.0065;
    if(h<11000){
      const T=T0-L*h+tempDelta;
      const p0=101325,g=9.80665,R=287.05;
      const p=p0*Math.pow(T/T0,g/(L*R));
      return p/(R*T);
    }else{
      const rho11=this.density(11000,tempDelta);
      return rho11*Math.exp(-(h-11000)/6340);
    }
  },
  densityRatio(h,tempDelta){return this.density(h,tempDelta)/1.225;}
};


class Battery{
  constructor(p){this.p=p;this.cells=p.batteryCells;this.capacityAh=p.batteryCapacityAh;this.maxC=p.batteryC;this.internalR=p.escResistance;this.charge=1.0;this.voltage=this.cells*3.7;this.currentDraw=0;this.temperature=25;this.peakSag=0;}
  nominalV(){return this.cells*3.7;}
  maxV(){return this.cells*4.2;}
  minV(){return this.cells*3.0;}
  voltageUnderLoad(currentA){
    const soc=Math.max(0,Math.min(1,this.charge));
    const ocPerCell=3.0+1.2*Math.pow(soc,0.6);
    const oc=this.cells*ocPerCell;
    const maxA=this.capacityAh*this.maxC;
    const over=Math.max(0,currentA/Math.max(1,maxA)-1);
    const rMult=1+(1-soc)*1.5;
    const R=this.internalR*rMult;
    return Math.max(this.minV(),oc-currentA*R);
  }
  update(currentA,dt){
    this.currentDraw=currentA;
    const usedAh=currentA*dt/3600;
    this.charge-=usedAh/this.capacityAh;
    if(this.charge<0)this.charge=0;
    this.voltage=this.voltageUnderLoad(currentA);
    const heat=(currentA*currentA*this.internalR)*0.0008;
    const cooling=(this.temperature-25)*0.05;
    this.temperature+=(heat-cooling)*dt;
    const sag=this.maxV()-this.voltage;
    if(sag>this.peakSag)this.peakSag=sag;
  }
  powerFactor(){
    const vNorm=(this.voltage-this.minV())/(this.maxV()-this.minV());
    if(vNorm>0.3)return 1;
    if(vNorm<0.1)return 0.2;
    return 0.4+0.6*((vNorm-0.1)/0.2);
  }
  isLow(){return this.charge<0.2;}
  isCritical(){return this.charge<0.08;}
}


class DroneParams{
  constructor(mk){
    const m=DRONE_MODELS[mk||currentDroneModel];
    this.modelKey=mk||currentDroneModel;
    this.mass=m.mass;this.gravity=9.81;this.dragLin=0.25;this.dragAng=m.dragAng;
    this.maxThrust=m.maxThrust;this.Ixx=m.Ixx||0.02;this.Iyy=m.Iyy||0.06;this.Izz=m.Izz||0.02;
    this.dt=1/200;this.maxYawRate=m.maxYawRate;this.throttleRate=3.0;this.groundEffect=1.20;
    this.motorTau=m.motorTau;this.propRadius=m.propDiameter*0.0254/2;this.kT=1.5e-5;
    this.pidScale=m.pidScale;this.batteryCells=m.batteryCells;this.batteryCapacityAh=m.batteryCapacity/1000;
    this.batteryC=m.batteryC;this.escResistance=m.escResistance;this.kv=m.kv;this.maxRPM=m.maxRPM;
    this.motorEfficiency=m.motorEfficiency||0.78;this.airDensity0=1.225;
    this.propDiscArea=PI*this.propRadius*this.propRadius;this.numProps=4;
  }
}


class PID{
  constructor(kp,ki,kd,dt,om,oM){
    this.kp=kp;this.ki=ki;this.kd=kd;this.dt=dt;
    this.outMin=om===undefined?-1e9:om;this.outMax=oM===undefined?1e9:oM;
    this.integral=0;this.prevError=0;this.dFiltered=0;
  }
  reset(){this.integral=0;this.prevError=0;this.dFiltered=0;}
  update(t,c){return this.updateError(t-c);}
  updateError(e){
    const p=this.kp*e;
    this.integral+=e*this.dt;this.integral=Math.max(-10,Math.min(10,this.integral));
    const i=this.ki*this.integral;
    const dR=(e-this.prevError)/this.dt;
    this.dFiltered=0.75*this.dFiltered+0.25*dR;
    const d=this.kd*this.dFiltered;
    const raw=p+i+d;
    const out=Math.max(this.outMin,Math.min(this.outMax,raw));
    if(raw>this.outMax&&e>0)this.integral-=e*this.dt;
    else if(raw<this.outMin&&e<0)this.integral-=e*this.dt;
    this.prevError=e;
    return out;
  }
}


function propThrustFactor(axialSpeed){
  const v=Math.abs(axialSpeed);
  if(v<0.5)return 1;
  const loss=Math.min(0.25,v/160);
  return 1-loss;
}
class DronePhysics{
  constructor(p){this.p=p;this.battery=new Battery(p);this.reset();}
  reset(pos){
    pos=pos||{x:0,y:0.5,z:0};
    this.pos=new THREE.Vector3(pos.x,pos.y,pos.z);
    this.vel=new THREE.Vector3();
    this.quat=new THREE.Quaternion();
    this.omega=new THREE.Vector3();
    this.euler=new THREE.Euler(0,0,0,'YXZ');
    this.thrust=0;
    this.motorThrusts=[0,0,0,0];this.motorRPMs=[0,0,0,0];this.motorRPMsTarget=[0,0,0,0];
    this.forceThrust=new THREE.Vector3();this.forceGravity=new THREE.Vector3();
    this.forceDrag=new THREE.Vector3();this.forceNet=new THREE.Vector3();
    this.powerDraw=0;this.currentDraw=0;this.groundEffectFactor=1;this._landed=false;
    
    this.thrustFiltered=0;this.momentsFiltered={x:0,y:0,z:0};this.vrsIntensity=0;
    if(window._vMonState)window._vMonState.vrs=false;
    this.gyroMoment=new THREE.Vector3();this.airDensity=this.p.airDensity0;this.densityRatio=1;
    this.gForce=1;this.prevVel=new THREE.Vector3();
    this._tmpThrustVec=new THREE.Vector3();this._tmpF=new THREE.Vector3();this._tmpVR=new THREE.Vector3();
    this.currentAoA=0;
    this.currentStall=1.0;
    this.currentAsymmetry=1.0;
    this.vibrationLevel=0;
  }
  step(thrust,moments,wind,dt){
    dt=dt||this.p.dt;
    const p=this.p;
    
    this.airDensity=Atmosphere.density(this.pos.y,0)*(1-humidity*0.02);
    this.densityRatio=this.airDensity/p.airDensity0;

    if(this.battery){
      const tempFactor=1+(25-this.battery.temperature)*0.004;
      const currentFactor=1+Math.pow(this.currentDraw/100,2)*0.5;  
      batteryInternalR=this.battery.internalR*tempFactor*currentFactor;
      
      this.battery.internalR=batteryInternalR;
    }
    this.battery.update(this.currentDraw,dt);
    updateMotorThermal(dt,this.motorThrusts,p.maxThrust);
    const thermalPenalty=getThermalEfficiency();
    const vFactor=this.battery.powerFactor()*thermalPenalty;
    this.updateVRS(dt);
    const airFactor=Math.sqrt(this.densityRatio);
    thrust*=vFactor*airFactor;
    const maxT=p.maxThrust*vFactor*airFactor;
    thrust=Math.min(thrust,maxT);

    thrust*=(1-this.vrsIntensity*0.5);
    thrust*=propThrustFactor(Math.sqrt(this.vel.x*this.vel.x+this.vel.z*this.vel.z));
    const alpha=Math.min(1,1-Math.exp(-dt/Math.max(0.004,p.motorTau)));
    this.thrustFiltered+=(thrust-this.thrustFiltered)*alpha;
    this.momentsFiltered.x+=(moments.x-this.momentsFiltered.x)*alpha;
    this.momentsFiltered.y+=(moments.y-this.momentsFiltered.y)*alpha;
    this.momentsFiltered.z+=(moments.z-this.momentsFiltered.z)*alpha;
    thrust=this.thrustFiltered;
    moments={x:this.momentsFiltered.x,y:this.momentsFiltered.y,z:this.momentsFiltered.z};
    const ge=this.computeGroundEffect();
    this.groundEffectFactor=ge.vertical;
    this.thrust=thrust;
    const thrustVec=this._tmpThrustVec.set(0,thrust*ge.vertical,0).applyQuaternion(this.quat);
    this.forceThrust.copy(thrustVec);
    this.forceGravity.set(0,-p.mass*p.gravity,0);
    const vr=this._tmpVR.copy(this.vel).sub(wind);
    const speed=vr.length();
    
    const speedFactor=p.dragLin*(1+speed*0.02);
    machNumber=speed/343;
    const compressibility=machNumber>0.08?1+machNumber*0.5:1;
    this.forceDrag.copy(vr).multiplyScalar(-speedFactor*this.densityRatio*compressibility);
    const f=this._tmpF.set(0,0,0);
    f.add(thrustVec);f.add(this.forceGravity);f.add(this.forceDrag);



    const _windOn=windModel&&windModel.enabled;
    const _turbBase=_windOn?0.05:0.0;
    const _turbMassScale=Math.min(1,1.2/p.mass);   
    const _turbAmp=_turbBase*_turbMassScale*Math.min(1,this.pos.y/15+0.15);
    if(_turbAmp>0.001){
      const t=performance.now()*0.001;
      f.x+=perlin2D(t*1.3,this.pos.x*0.05+_turbAmp)*_turbAmp;
      f.y+=perlin2D(t*0.9,this.pos.y*0.05+_turbAmp)*_turbAmp*0.4;
      f.z+=perlin2D(t*1.1,this.pos.z*0.05+_turbAmp)*_turbAmp;
    }
    this.forceNet.copy(f);

    const fwdSpeed=Math.abs(this.vel.z);
    bladeFlapAngle=Math.min(15,fwdSpeed*0.8)*(1+p.pidScale*0.2);

    
    const pitchAngleRaw=Math.abs(this.euler.x);
    const lateralSpeed=Math.abs(this.vel.x);
    const totalHorizSpeed=Math.sqrt(this.vel.x*this.vel.x+this.vel.z*this.vel.z);
    const aoaDeg = totalHorizSpeed*1.8 + pitchAngleRaw*40 + lateralSpeed*0.9;

    
    let stallFactor=1.0;
    if(aoaDeg > 14){
      const over=(aoaDeg-14)/14;              
      stallFactor = Math.max(0.35, 1.0 - Math.min(1,over)*0.65);
      
      if(aoaDeg > 22) stallFactor *= 0.75;
    }
    
    thrust *= stallFactor;
  
    this.currentAoA = aoaDeg;
    this.currentStall = stallFactor;

    
    const pitchAngle=this.euler.x;
    pFactorValue=Math.min(0.15,Math.abs(pitchAngle)*0.6);

    
    const trNow=thrust/Math.max(0.01,p.mass*p.gravity);
    const indBase=(p.modelKey==='hexa'||p.modelKey==='cargo')?0.05:0.025;
    inducedFlowValue=indBase*Math.min(2.0,trNow);
    const indFactor=1-inducedFlowValue;    
    const avgRPM2=(this.motorRPMs[0]+this.motorRPMs[1]+this.motorRPMs[2]+this.motorRPMs[3])/4;
    const dRPM=(avgRPM2-(this._lastAvgRPM||avgRPM2));
    this._lastAvgRPM=avgRPM2;
    precessionValue=Math.min(0.1,Math.abs(dRPM)*0.00001);    
    reactiveTorqueValue=Math.min(0.05,Math.abs(dRPM)*0.000005);
  
    moments.y+=reactiveTorqueValue*Math.sign(-dRPM);

    
    if(Math.abs(pFactorValue)>0.001){
      moments.z+=pFactorValue*Math.sign(pitchAngle)*0.5;
    }

    thrust*=indFactor;
      
    const rollRad=this.euler.z;
    const asymFactor=1 - Math.abs(Math.sin(rollRad))*0.10;
    thrust *= asymFactor;
    this.currentAsymmetry = asymFactor;
  
    thrust*=1-Math.min(0.12,bladeFlapAngle/150);

  
    if(precessionValue>0.001){
      moments.x+=precessionValue*Math.sign(this.omega.z);
      moments.z-=precessionValue*Math.sign(this.omega.x);
    }


    const accel=f.length()/p.mass;
    this.gForce=accel/p.gravity;
    
    const _prevVelY=this.vel.y;

    this.vel.addScaledVector(f,dt/p.mass);
    this.pos.addScaledVector(this.vel,dt);

    if(this.pos.y<0.16&&_prevVelY<-5&&!this._landed){
      this._landed=true;
      const impactSpeed=Math.abs(_prevVelY);
    
      const dmgCount=impactSpeed>15?3:(impactSpeed>10?2:1);
      for(let _d=0;_d<dmgCount;_d++){
        const _idx=Math.floor(Math.random()*4);
        const _dmg=0.15+Math.min(0.5,impactSpeed/40);
        propellerHealth[_idx]=Math.max(0.1,propellerHealth[_idx]-_dmg);
        if(propellerHealth[_idx]<0.3)propBrokenFlags[_idx]=true;
      }
      
      if(typeof crash==='function'&&crashState<=0){
        crash();
      }
    }

    if(this.pos.y<=0.15){
      this.pos.y=0.15;
      if(this.vel.y<0)this.vel.y=0;
      // Ground contact removes sliding and rotational energy instead of
      // letting the drone glide indefinitely across the landing pad.
      const contactDamp=Math.exp(-dt*4);
      this.vel.x*=contactDamp;this.vel.z*=contactDamp;
      this.omega.x*=contactDamp;this.omega.y*=contactDamp;this.omega.z*=contactDamp;
    }
    
    if(this.pos.y>0.5)this._landed=false;
    const wx=this.omega.x,wy=this.omega.y,wz=this.omega.z;
    const gx=wy*p.Izz*wz-wz*p.Iyy*wy;
    const gy=wz*p.Ixx*wx-wx*p.Izz*wz;
    const gz=wx*p.Iyy*wy-wy*p.Ixx*wx;
    const avgRPM=(this.motorRPMs[0]+this.motorRPMs[1]+this.motorRPMs[2]+this.motorRPMs[3])/4;
    const rpmFactor=avgRPM/Math.max(1,p.maxRPM);
    const damping=p.dragAng*(0.5+rpmFactor*0.5);
    this.omega.x+=(moments.x-gx-damping*wx-this.gyroMoment.x)/p.Ixx*dt;
    this.omega.y+=(moments.y-gy-damping*wy-this.gyroMoment.y)/p.Iyy*dt;
    this.omega.z+=(moments.z-gz-damping*wz-this.gyroMoment.z)/p.Izz*dt;
    const q=this.quat,h=0.5*dt;
    const nw=q.w+h*(-q.x*wx-q.y*wy-q.z*wz);
    const nx=q.x+h*(q.w*wx+q.y*wz-q.z*wy);
    const ny=q.y+h*(q.w*wy-q.x*wz+q.z*wx);
    const nz=q.z+h*(q.w*wz+q.x*wy-q.y*wx);
    q.set(nx,ny,nz,nw).normalize();
    this.euler.setFromQuaternion(q,'YXZ');
    
    const mixer=getMixerForModel(p.modelKey);
    const numMotors=mixer.arms.length;
    const base=thrust/numMotors;
    
    if(numMotors===4){
      
      this.motorThrusts[0]=Math.max(0,base-moments.z+moments.x+moments.y);
      this.motorThrusts[1]=Math.max(0,base+moments.z+moments.x-moments.y);
      this.motorThrusts[2]=Math.max(0,base-moments.z-moments.x-moments.y);
      this.motorThrusts[3]=Math.max(0,base+moments.z-moments.x+moments.y);
    }else{
      
      this.motorThrusts=[0,0,0,0];
      for(let i=0;i<numMotors;i++){
        const arm=mixer.arms[i];
        const armX=Math.sin(arm.a);
        const armZ=-Math.cos(arm.a);
        
        const rollM=armX*moments.z*arm.rpmSign;
        const pitchM=armZ*moments.x*arm.rpmSign;
        const yawM=moments.y*arm.yawSign;
        const t=Math.max(0,base+rollM+pitchM+yawM);
        this.motorThrusts[i]=t;
        if(i<4)this.motorThrusts[i]=t;
      }
    }
    
    if(motorFailureIndex>=0&&motorFailureIndex<4)this.motorThrusts[motorFailureIndex]=0;

    
    for(let i=0;i<4;i++){
      const health=propellerHealth[i]||1;
      
      let T=this.motorThrusts[i]*health;
      
      if(propBrokenFlags[i])T*=0.15;
      
      T=Math.pow(T,1.04);
      this.motorThrusts[i]=T;
      this.motorRPMsTarget[i]=T>0.01?Math.sqrt(T/(p.kT*Math.max(0.01,this.densityRatio)))*60/(2*PI):0;
      
      const motorTempFactor=1+(MOTOR_THERMAL.temp[i]-25)/200;
      const tau=Math.max(0.004,p.motorTau*motorTempFactor);
      const inertia=Math.exp(-dt/tau);
      this.motorRPMs[i]=this.motorRPMs[i]*inertia+this.motorRPMsTarget[i]*(1-inertia);
      if(this.motorRPMs[i]>p.maxRPM)this.motorRPMs[i]=p.maxRPM;
    }
    const Irot=avgRPM>0?avgRPM*1e-7:0;
    let omNet=0;
    for(let mi=0;mi<4;mi++){
      const sgn=(mi===0||mi===3)?1:-1;
      omNet+=sgn*this.motorRPMs[mi]*2*PI/60;
    }
    this.gyroMoment.set(-Irot*wy*avgRPM*1e-4,Irot*wx*avgRPM*1e-4,0);
    let tp=0;
    for(let i=0;i<4;i++){
      const T=this.motorThrusts[i];
      if(T>0.01){
        const v_ind=Math.sqrt(T/(2*Math.max(0.01,this.airDensity)*p.propDiscArea));
        tp+=T*v_ind/p.motorEfficiency;
      }
    }
    tp+=Math.abs(p.dragLin*vr.length())*this.vel.length();
    this.powerDraw=tp;
    this.currentDraw=this.battery.voltage>1?tp/this.battery.voltage:0;
    if(this.currentDraw<0)this.currentDraw=0;
  }
  updateVRS(dt){

    

    if(window.vrsDisabled){this.vrsIntensity=0;return;}
    const p=this.p;
    const thrustRatio=this.thrust/Math.max(0.01,p.mass*p.gravity);

    
    if(thrustRatio>0.9){
      this.vrsIntensity=Math.max(0,this.vrsIntensity-dt*10);
      return;
    }

    
    if(this.pos.y<10){this.vrsIntensity=0;return;}

    const descentRate=-this.vel.y;
    
    const inVRS=descentRate>7&&descentRate<14&&
                thrustRatio>0.7&&thrustRatio<0.9&&
                this.pos.y>12;
    if(inVRS)this.vrsIntensity=Math.min(1,this.vrsIntensity+dt*0.6);
    else this.vrsIntensity=Math.max(0,this.vrsIntensity-dt*10);
  }
  computeGroundEffect(){
    const p=this.p,h=this.pos.y;
    if(h>2.5)return{vertical:1,lateral:1};
    const geMax=p.groundEffect-1;
    const vertical=1+geMax*Math.max(0,1-h/2.5);
    return{vertical,lateral:vertical};
  }
}


function updateMotorThermal(dt,motorThrusts,maxThrust){
  const M=MOTOR_THERMAL;
  const airFactor=Math.max(0.5,Math.min(1.3,physics.airDensity/1.225));
  for(let i=0;i<4;i++){
    const load=motorThrusts[i]/maxThrust;
    const heat=load*load*Math.abs(load)*M.heatPerWatt*220*dt;
    const cooling=(M.temp[i]-M.ambient)*M.coolingK*airFactor*dt;
    M.temp[i]+=heat-cooling;
    if(M.temp[i]>M.maxTemp)M.temp[i]=M.maxTemp;
    if(M.temp[i]<M.ambient)M.temp[i]=M.ambient;
  }
}
function getThermalEfficiency(){
  const M=MOTOR_THERMAL;
  let avgT=0;for(let i=0;i<4;i++)avgT+=M.temp[i];
  avgT/=4;
  const overload=Math.max(0,(avgT-70)/50);
  return 1-overload*M.efficiencyDrop;
}
function getAverageMotorTemp(){let s=0;for(let i=0;i<4;i++)s+=MOTOR_THERMAL.temp[i];return s/4;}

class CascadeController{
  constructor(p){
    this.p=p;this.mg=p.mass*p.gravity;
    const s=p.pidScale;
    this.attPitch=new PID(5.0*s,0,0,p.dt,-6,6);
    this.attRoll=new PID(5.0*s,0,0,p.dt,-6,6);
    this.attYaw=new PID(6.5*s,0,0,p.dt,-7,7);
    this.ratePitch=new PID(0.07*s,0,0.008*s,p.dt,-1.5,1.5);
    this.rateRoll=new PID(0.07*s,0,0.008*s,p.dt,-1.5,1.5);
    this.rateYaw=new PID(0.10*s,0,0.010*s,p.dt,-1.8,1.8);
    this.smoothedThrottle=0;this.smoothedYaw=0;
    this.noisePitch=0;this.noiseRoll=0;this.noiseYaw=0;
    this._pR=0;this._rR=0;
    this._cmdQueue=[];
  }
  reset(){
    [this.attPitch,this.attRoll,this.attYaw,this.ratePitch,this.rateRoll,this.rateYaw].forEach(c=>c.reset());
    this.smoothedThrottle=0;this.smoothedYaw=0;
    this._cmdQueue=[];
  }
  update(cmd,ph,dt){
    this._cmdQueue.push({pitch:cmd.pitch,roll:cmd.roll,yawRate:cmd.yawRate,throttle:cmd.throttle});
    while(this._cmdQueue.length>3)this._cmdQueue.shift();
    if(this._cmdQueue.length>=3)cmd=this._cmdQueue[0];
    const dr=Math.max(dt,1/240);
    const mD=this.p.throttleRate*dr;
    const tg=cmd.throttle;
    if(Math.abs(tg-this.smoothedThrottle)<mD)this.smoothedThrottle=tg;
    else this.smoothedThrottle+=Math.sign(tg-this.smoothedThrottle)*mD;
    const yT=Math.max(-this.p.maxYawRate,Math.min(this.p.maxYawRate,cmd.yawRate));
    const yS=8.0*dr;
    if(Math.abs(yT-this.smoothedYaw)<yS)this.smoothedYaw=yT;
    else this.smoothedYaw+=Math.sign(yT-this.smoothedYaw)*yS;
    const noise=imuNoiseLevel;
    this.noisePitch=(Math.random()-0.5)*noise;
    this.noiseRoll=(Math.random()-0.5)*noise;
    this.noiseYaw=(Math.random()-0.5)*noise;
    const e=ph.euler;
    if(flightMode==='angle'||flightMode==='alt'||flightMode==='gps'){
      const maxAngle=35*PI/180;
      const targetPitch=-cmd.pitch*3*maxAngle;
      const targetRoll=-cmd.roll*3*maxAngle;
      const errPitch=targetPitch-(e.x+this.noisePitch+gyroDrift.x*0.2);
      const errRoll=targetRoll-(e.z+this.noiseRoll+gyroDrift.z*0.2);
      this._pR=Math.max(-3,Math.min(3,errPitch*5));
      this._rR=Math.max(-3,Math.min(3,errRoll*5));
    }else if(flightMode==='horizon'){
      const t=(Math.abs(cmd.pitch)+Math.abs(cmd.roll))/0.3;
      if(t<0.5){
        const maxAngle=35*PI/180;
        const errP=-cmd.pitch*3*maxAngle-(e.x+this.noisePitch);
        const errR=-cmd.roll*3*maxAngle-(e.z+this.noiseRoll);
        this._pR=Math.max(-3,Math.min(3,errP*5));
        this._rR=Math.max(-3,Math.min(3,errR*5));
      }else{
        this._pR=cmd.pitch*3;this._rR=cmd.roll*3;
      }
    }else{
      this._pR=cmd.pitch*3;this._rR=cmd.roll*3;
    }
    const pR=this.attPitch.update(this._pR,e.x+this.noisePitch+gyroDrift.x*0.3);
    const rR=this.attRoll.update(this._rR,e.z+this.noiseRoll+gyroDrift.z*0.3);
    const yR=this.smoothedYaw+this.noiseYaw+gyroDrift.y*0.5;
    const Mx=this.ratePitch.update(pR,ph.omega.x);
    const My=this.rateYaw.update(yR,ph.omega.y);
    const Mz=this.rateRoll.update(rR,ph.omega.z);
    let thrustBase=this.mg;
    if(flightMode==='alt'||flightMode==='gps'){
      const altErr=(hoverMode?hoverTargetY:(physics._altHoldTarget||physics.pos.y))-physics.pos.y;
      const vyFF=-physics.vel.y*0.5;
      thrustBase+=Math.max(-3,Math.min(3,altErr*1.5+vyFF))*4;
    }
    const thrust=Math.max(0,Math.min(this.p.maxThrust,thrustBase+this.smoothedThrottle*this.p.maxThrust*0.60));
    return{thrust,moments:{x:Mx,y:My,z:Mz}};
  }
}


class AutopilotController{
  constructor(p){
    this.p=p;
    this.posX=new PID(0.6,0,0.15,p.dt,-6,6);
    this.posZ=new PID(0.6,0,0.15,p.dt,-6,6);
    this.posY=new PID(1.2,0,0.4,p.dt,-3,3);
    this.velX=new PID(0.28,0,0.04,p.dt,-0.35,0.35);
    this.velZ=new PID(0.28,0,0.04,p.dt,-0.35,0.35);
    this.velY=new PID(1.0,0,0.25,p.dt,-1.2,1.2);
    this.yaw=new PID(0.9,0,0.15,p.dt,-1.8,1.8);
    this.holdYawTarget=0;this.distThreshold=1.5;
  }
  reset(){[this.posX,this.posZ,this.posY,this.velX,this.velZ,this.velY,this.yaw].forEach(c=>c.reset());}
  update(target,ph){
    const vxT=this.posX.update(target.x,ph.pos.x);
    const vzT=this.posZ.update(target.z,ph.pos.z);
    const vyT=this.posY.update(target.y,ph.pos.y);
    const roll=-this.velX.update(vxT,ph.vel.x);
    const pitch=this.velZ.update(vzT,ph.vel.z);
    const throttle=this.velY.update(vyT,ph.vel.y);
    let yawRate=0;
    const dx=target.x-ph.pos.x,dz=target.z-ph.pos.z;
    const dist=Math.sqrt(dx*dx+dz*dz);
    if(dist>this.distThreshold){
      const desiredYaw=Math.atan2(-dx,-dz);
      const err=Math.atan2(Math.sin(desiredYaw-ph.euler.y),Math.cos(desiredYaw-ph.euler.y));
      yawRate=this.yaw.updateError(err);
      this.holdYawTarget=ph.euler.y;
    }else{
      const err=Math.atan2(Math.sin(this.holdYawTarget-ph.euler.y),Math.cos(this.holdYawTarget-ph.euler.y));
      yawRate=this.yaw.updateError(err);
    }
    return{
      pitch:Math.max(-0.4,Math.min(0.4,pitch)),
      roll:Math.max(-0.4,Math.min(0.4,roll)),
      throttle:Math.max(-1.2,Math.min(1.2,throttle)),
      yawRate:Math.max(-1.8,Math.min(1.8,yawRate))
    };
  }
}


class WindModel{
  constructor(){
    this.base=new THREE.Vector3();
    this.gust=new THREE.Vector3();
    this.turb=new THREE.Vector3();
    this.enabled=false;this.time=0;
    this.current=new THREE.Vector3();
    this._gustTarget=new THREE.Vector3();
    this._turbTarget=new THREE.Vector3();
    this.shearGradient=0.08;
  }
  update(dt,alt){
    alt=alt||0;
    if(!this.enabled){
      this.current.set(0,0,0);
      this.gust.set(0,0,0);
      this.turb.set(0,0,0);
      return this.current;
    }
    // Advance time once per physics step. Smooth targets avoid frame-rate
    // dependent random jolts while retaining gusts and altitude shear.
    this.time+=dt;
    const altF=Math.min(2.0,1+alt*0.02);
    this._gustTarget.set(
      Math.sin(this.time*0.7)*0.8+Math.sin(this.time*1.9)*0.18,
      0,
      Math.cos(this.time*0.5)*0.6+Math.sin(this.time*1.3)*0.15
    );
    this.gust.lerp(this._gustTarget,1-Math.exp(-dt*3.0));
    this._turbTarget.set(
      Math.sin(this.time*1.7)*0.22*altF,
      0,
      Math.cos(this.time*1.3)*0.22*altF
    );
    this.turb.lerp(this._turbTarget,1-Math.exp(-dt*1.8));
    const shear=1+this.shearGradient*Math.max(0,alt)/10;
    this.current.copy(this.base).multiplyScalar(shear).add(this.gust).add(this.turb);
    this.current.add(urbanGustVec);
    return this.current;
  }
}


let toastTimer=null;
function showToast(t,w){
  const el=document.getElementById('toast');
  const clean=String(t)
    .replace(/✅/g,'✓').replace(/⚠/g,'!')
    .replace(/📷/g,'CAM').replace(/✈/g,'MODE')
    .replace(/🌙/g,'NIGHT').replace(/🏠/g,'RTH');
  el.textContent=clean;
  el.className=w?'warn':'';
  el.style.display='block';
  el.style.animation='toastIn 0.3s';
  if(toastTimer)clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{el.style.display='none';toastTimer=null;},1800);
}
function showTheory(text){
  const p=document.getElementById('theoryPanel');
  document.getElementById('theoryText').innerHTML=text;
  p.style.display='block';
  p.style.animation='none';
  setTimeout(()=>{p.style.animation='theorySlide 0.5s';},10);
  clearTimeout(window._theoryTimeout);
  window._theoryTimeout=setTimeout(()=>{p.style.display='none';},7000);
}


function syncFlightControlButtons(){
  const hoverBtn=document.getElementById('mbHover');
  if(hoverBtn){
    hoverBtn.classList.toggle('active',hoverMode);
    hoverBtn.setAttribute('aria-pressed',String(!!hoverMode));
    hoverBtn.title=hoverMode?'Hover включён · нажми, чтобы выключить':'Hover · удержание высоты';
    hoverBtn.setAttribute('aria-label',hoverBtn.title);
  }
  const modeBtn=document.getElementById('mbMode');
  if(modeBtn){
    const label=FLIGHT_MODE_LABEL[flightMode]||'ANGLE';
    modeBtn.dataset.mode=flightMode;
    modeBtn.title='Режим полёта: '+label;
    modeBtn.setAttribute('aria-label',modeBtn.title);
  }
}
function updateFlightModeUI(){
  syncFlightControlButtons();
  const el=document.getElementById('flightMode');
  if(!el)return;
  el.textContent=FLIGHT_MODE_LABEL[flightMode]||'ANGLE';
  el.className='';
  if(flightMode==='acro')el.classList.add('acro');
  if(flightMode==='gps')el.classList.add('gps');
  if(flightMode==='alt')el.classList.add('alt');
}
function toggleRTH(){
  if(rthActive){
    rthActive=false;rthPhase='none';
    autopilotMode=false;autopilotLanding=false;
    document.getElementById('autopilotInd').style.display='none';
    showToast('🏠 RTH отключён');
    return;
  }
  if(!homeSet){showToast('❌ Home не установлен',true);return;}
  rthActive=true;rthPhase='climbing';
  hoverMode=false;syncFlightControlButtons();
  rthTargetAlt=Math.max(30,physics.pos.y);
  autopilotMode=true;autopilotLanding=false;
  autopilotTarget={x:homePos.x,y:rthTargetAlt,z:homePos.z};
  if(autopilotCtrl){autopilotCtrl.reset();autopilotCtrl.holdYawTarget=physics.euler.y;}
  document.getElementById('autopilotInd').style.display='block';
  document.getElementById('autopilotInd').textContent='🏠 RTH → HOME';
  showToast('🏠 Возврат домой');
  sayRTHStart();
  unlockedAch.rth_master=unlockedAch.rth_master||0;
  unlockedAch.rth_master++;
}
function updateRTH(dt){
  if(!rthActive)return;
  const dx=homePos.x-physics.pos.x;
  const dz=homePos.z-physics.pos.z;
  const distH=Math.sqrt(dx*dx+dz*dz);
  if(rthPhase==='climbing'){
    if(physics.pos.y>=rthTargetAlt-1){
      rthPhase='cruising';
      autopilotTarget.y=rthTargetAlt;
      autopilotTarget.x=homePos.x;autopilotTarget.z=homePos.z;
    }
  }else if(rthPhase==='cruising'){
    if(distH<3){
      rthPhase='descending';
      autopilotTarget.x=homePos.x;autopilotTarget.z=homePos.z;autopilotTarget.y=1.0;
      autopilotLanding=true;
    }
  }else if(rthPhase==='descending'){
    if(physics.pos.y<0.6&&distH<1.5){
      rthActive=false;rthPhase='none';
      autopilotMode=false;autopilotLanding=false;
      document.getElementById('autopilotInd').style.display='none';
      showToast('✅ RTH завершён');
      sayRTHDone();     
    }
  }
}
function updateGeofence(){
  if(currentScene==='physicsQuiz'||currentScene==='track'){
    const el=document.getElementById('geofenceUI');
    if(el) el.style.display='none';
    return;
  }
  const d=Math.sqrt(physics.pos.x*physics.pos.x+physics.pos.z*physics.pos.z);
  const alt=physics.pos.y;
  const el=document.getElementById('geofenceUI');
  if(!el)return;
  document.getElementById('gfDist').textContent=Math.round(d)+'/'+GEOFENCE_RADIUS+' м';
  if(d>GEOFENCE_RADIUS*0.9||alt>GEOFENCE_MAX_ALT*0.9)el.classList.add('warn');
  else el.classList.remove('warn');
  if(d>GEOFENCE_RADIUS){
    physics.pos.x*=(GEOFENCE_RADIUS/d);
    physics.pos.z*=(GEOFENCE_RADIUS/d);
    if(physics.vel.length()>2)showToast('⚠ ГРАНИЦА ГЕОЗОНЫ',true);
  }
  if(alt>GEOFENCE_MAX_ALT){
    physics.pos.y=GEOFENCE_MAX_ALT;
    if(physics.vel.y>0)physics.vel.y=0;
    showToast('⚠ МАКСИМУМ ВЫСОТЫ',true);
  }
}
function addWarning(id,text,type){
  if(activeWarnings.find(w=>w.id===id))return;
  activeWarnings.push({id,text,type:type||'red'});
  renderWarnings();
}
function removeWarning(id){
  activeWarnings=activeWarnings.filter(w=>w.id!==id);
  renderWarnings();
}
function renderWarnings(){
  const el=document.getElementById('warnings');
  if(!el)return;
  if(activeWarnings.length===0){el.style.display='none';return;}
  el.style.display='flex';
  el.innerHTML=activeWarnings.map(w=>'<div class="warn-badge '+(w.type==='yellow'?'yellow':'')+'">'+w.text+'</div>').join('');
}


function initSensors(){
  gyroDriftRate.x=(Math.random()-0.5)*0.002;
  gyroDriftRate.y=(Math.random()-0.5)*0.003;
  gyroDriftRate.z=(Math.random()-0.5)*0.002;
  accelBias.x=(Math.random()-0.5)*0.05;
  accelBias.y=(Math.random()-0.5)*0.05;
  accelBias.z=(Math.random()-0.5)*0.05;
  magInterference=0;gpsFix=0.9+Math.random()*0.1;gpsFixTimer=0;
}

function updateComplementaryFilter(dt){

  let vibro=0;
  if(typeof propellerHealth!=='undefined'){
    for(let i=0;i<4;i++){
      const h=propellerHealth[i]||1;
      vibro += (1-h);      
      if(propBrokenFlags && propBrokenFlags[i]) vibro += 0.6;
    }
  }
 
  const avgRPM=(physics.motorRPMs[0]+physics.motorRPMs[1]+physics.motorRPMs[2]+physics.motorRPMs[3])/4;
  const rpmNorm=Math.min(1,avgRPM/Math.max(1,params.maxRPM));
  const vibrationAmp = vibro * rpmNorm * 0.08;
  physics.vibrationLevel = vibrationAmp;

  
  rawGyro.x=physics.omega.x + (Math.random()-0.5)*vibrationAmp;
  rawGyro.y=physics.omega.y + (Math.random()-0.5)*vibrationAmp;
  rawGyro.z=physics.omega.z + (Math.random()-0.5)*vibrationAmp;

  
  imuFilterBuf.push({x:rawGyro.x,y:rawGyro.y,z:rawGyro.z});
  if(imuFilterBuf.length>IMU_FILTER_SIZE)imuFilterBuf.shift();
  let sumX=0,sumY=0,sumZ=0;
  imuFilterBuf.forEach(g=>{sumX+=g.x;sumY+=g.y;sumZ+=g.z;});
  filteredGyro.x=sumX/imuFilterBuf.length;
  filteredGyro.y=sumY/imuFilterBuf.length;
  filteredGyro.z=sumZ/imuFilterBuf.length;


  const gyroPitch=physics.euler.x+filteredGyro.x*dt;
  const gyroRoll=physics.euler.z+filteredGyro.z*dt;
  const gyroYaw=physics.euler.y+filteredGyro.y*dt;


  const accelPitch=physics.euler.x;
  const accelRoll=physics.euler.z;


  const accelWeight=accelFailure?0:COMP_ALPHA;
  const gyroWeight=1-accelWeight;

  compFilter.pitch=gyroPitch*gyroWeight+accelPitch*(1-gyroWeight);
  compFilter.roll=gyroRoll*gyroWeight+accelRoll*(1-gyroWeight);
  compFilter.yaw=gyroYaw; 


  if(!magFailure){
    const magYaw=physics.euler.y+(Math.random()-0.5)*0.001;
    compFilter.yaw=compFilter.yaw*0.99+magYaw*0.01;
  }

  
  if(physics.vibrationLevel>0.001){
    gyroDrift.x += (Math.random()-0.5)*physics.vibrationLevel*dt*2;
    gyroDrift.y += (Math.random()-0.5)*physics.vibrationLevel*dt*2;
    gyroDrift.z += (Math.random()-0.5)*physics.vibrationLevel*dt*2;
  }
}


let ofPoints=null;
let satMeshes=[];
function createOpticalFlowVisual(){
  if(ofPoints)return;
  const N=40;
  const pos=new Float32Array(N*3);
  const col=new Float32Array(N*3);
  for(let i=0;i<N;i++){
    const c=new THREE.Color(0x00ff88);
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
    pos[i*3+1]=-100;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  ofPoints=new THREE.Points(g,new THREE.PointsMaterial({
    size:0.15,vertexColors:true,transparent:true,opacity:0.7,
    depthWrite:false,blending:THREE.AdditiveBlending
  }));
  ofPoints.userData.worldObject=true;
  scene.add(ofPoints);
}
function updateOpticalFlowVisual(){
  if(!ofPoints)return;
  const pos=ofPoints.geometry.attributes.position.array;
  if(!ofActive){
    for(let i=0;i<40;i++)pos[i*3+1]=-100;
  }else{
    for(let i=0;i<40;i++){
      const a=Math.random()*PI*2;
      const r=0.5+Math.random()*3;
      pos[i*3]=physics.pos.x+Math.cos(a)*r;
      pos[i*3+1]=0.1+Math.random()*0.3;
      pos[i*3+2]=physics.pos.z+Math.sin(a)*r;
    }
  }
  ofPoints.geometry.attributes.position.needsUpdate=true;
}
function spawnGPSSatellites(){
  satMeshes.forEach(s=>{scene.remove(s);disposeObject3D(s);});
  satMeshes=[];
  const count=Math.floor(gpsSatellites);
  for(let i=0;i<count;i++){
    const a=(i/count)*PI*2+Math.random()*0.3;
    const r=400+Math.random()*200;
    const y=200+Math.random()*150;
    const sat=new THREE.Mesh(
      new THREE.OctahedronGeometry(3,0),
      new THREE.MeshBasicMaterial({color:0x00ff88,transparent:true,opacity:0.7,wireframe:true})
    );
    sat.position.set(Math.cos(a)*r,y,Math.sin(a)*r);
    sat.userData.worldObject=true;
    sat.userData.orbitAngle=a;
    sat.userData.orbitR=r;
    sat.userData.orbitY=y;
    scene.add(sat);
    satMeshes.push(sat);
  }
}
function updateGPSSatellites(dt){
  satMeshes.forEach(sat=>{
    sat.userData.orbitAngle+=dt*0.05;
    sat.position.x=Math.cos(sat.userData.orbitAngle)*sat.userData.orbitR;
    sat.position.z=Math.sin(sat.userData.orbitAngle)*sat.userData.orbitR;
    sat.rotation.y+=dt*0.5;
    sat.rotation.x+=dt*0.3;
  });
}
function updateEKF(dt){
  
  ekf.pos.addScaledVector(ekf.vel,dt);
  
  ekf.posVariance+=ekf.velVariance*dt*dt;
  ekf.velVariance+=0.001*dt;

  
  const measNoise=0.05*(1+(gpsFailure?10:0));
  const gpsX=physics.pos.x+(Math.random()-0.5)*measNoise;
  const gpsY=physics.pos.y+(Math.random()-0.5)*measNoise;
  const gpsZ=physics.pos.z+(Math.random()-0.5)*measNoise;

  
  const K=ekf.posVariance/(ekf.posVariance+measNoise*measNoise);
  ekf.pos.x+=(gpsX-ekf.pos.x)*K;
  ekf.pos.y+=(gpsY-ekf.pos.y)*K;
  ekf.pos.z+=(gpsZ-ekf.pos.z)*K;
  ekf.posVariance*=(1-K);

  
  if(ofActive){
    ekf.vel.x+=(physics.vel.x-ekf.vel.x)*0.3;
    ekf.vel.z+=(physics.vel.z-ekf.vel.z)*0.3;
    ekf.velVariance*=0.85;
  }

  ekf.confidence=Math.max(0.1,Math.min(1,1/Math.sqrt(ekf.posVariance+0.001)));


  positionSigma=Math.sqrt(ekf.posVariance);

  if(positionSigma>0.5){
    addWarning('ekfweak','📉 EKF UNCERTAIN','yellow');
  }else{
    removeWarning('ekfweak');
  }
}
function updateSensors(dt){
  
  if(calibrationActive){
    // Calibration is a wall-clock procedure, not a physics step.  On a slow
    // device the old dt-based version could remain at a few percent forever.
    calibrationProgress=Math.max(0,(performance.now()-calibrationStartedAt)/1000);
    const pct=Math.min(100,Math.round(calibrationProgress/CALIBRATION_DURATION*100));
    const el=document.getElementById('calFill');
    const pctEl=document.getElementById('calPct');
    if(el)el.style.width=pct+'%';
    if(pctEl){
      if(pct<40)pctEl.textContent='Не двигайте дрон... '+pct+'%';
      else if(pct<80)pctEl.textContent='Читаю шум... '+pct+'%';
      else pctEl.textContent='Почти готово... '+pct+'%';
    }
    if(calibrationProgress>=CALIBRATION_DURATION){
      calibrationActive=false;
      const ov=document.getElementById('calibOverlay');
      if(ov)ov.style.display='none';

      gyroDrift={x:0,y:0,z:0};
      gyroBiasVariance=0.000001;
      showToast('✅ Гироскоп откалиброван');
      sayCalibDone();   
    }
    return;
  }

  
  const tempDrift=(imuTemperature-25)*IMU_TEMP_COEF*dt;
  gyroDrift.x+=gyroDriftRate.x*dt+tempDrift*0.5;
  gyroDrift.y+=gyroDriftRate.y*dt+tempDrift;
  gyroDrift.z+=gyroDriftRate.z*dt+tempDrift*0.5;
  gyroDrift.x=Math.max(-0.15,Math.min(0.15,gyroDrift.x));
  gyroDrift.y=Math.max(-0.3,Math.min(0.3,gyroDrift.y));
  gyroDrift.z=Math.max(-0.15,Math.min(0.15,gyroDrift.z));
  let magNoise=0;
  for(let i=0;i<obstacles.length;i++){
    const o=obstacles[i];
    if(o.type!=='building'&&o.type!=='tower'&&o.type!=='factory')continue;
    const dx=physics.pos.x-o.x,dz=physics.pos.z-o.z;
    const d=Math.sqrt(dx*dx+dz*dz);
    if(d<15)magNoise+=Math.max(0,(15-d)/15)*0.5;
  }
  magInterference=Math.min(1,magNoise);
  gpsFixTimer-=dt;
  if(gpsFixTimer<=0){
    gpsFixTimer=2+Math.random()*3;
    gpsFix=Math.max(0.4,Math.min(1,gpsFix+(Math.random()-0.5)*0.15));
  }
    
  imuTemperature=Math.min(65,25+timeSinceArm*0.15);

  
  gpsSatellites=Math.max(4,Math.min(24,gpsSatellites+(Math.random()-0.5)*0.3));
  gpsHdop=Math.max(0.5,Math.min(5,2.5-gpsFix*2+(Math.random()-0.5)*0.2));

  
  ofActive=physics.pos.y<15&&physics.pos.y>0.5;
  if(ofActive){
    ofQuality=Math.max(0.3,Math.min(1,1-physics.pos.y/15));
  }else{
    ofQuality=0;
  }

  
  if(magFailure){
    magFailTimer+=dt;

    gyroDrift.y+=dt*0.02;
  }

  
  if(baroFailure){
    baroFailTimer+=dt;
    baroDrift+=(Math.random()-0.5)*0.5*dt;
    baroDrift=Math.max(-3,Math.min(3,baroDrift));
  }else{
    baroDrift*=0.95;
  }

  
  if(gpsFailure){
    gpsFailTimer+=dt;
    ekf.posVariance+=dt*0.01;
  }
  if(physics.battery.charge<0.15&&physics.battery.charge>0.05)addWarning('batlow','⚠ LOW BATTERY','yellow');
  else removeWarning('batlow');
  if(physics.battery.charge<=0.05)addWarning('batcrit','🔴 CRITICAL BATTERY','red');
  else removeWarning('batcrit');
  if(gpsFix<0.5)addWarning('gpsweak','📡 GPS WEAK','yellow');
  else removeWarning('gpsweak');
  if(magInterference>0.5)addWarning('magint','🧭 MAG INTERFERENCE','yellow');
  else removeWarning('magint');
  if(getAverageMotorTemp()>100)addWarning('motortemp','🔥 MOTOR OVERHEAT','red');
  else removeWarning('motortemp');
  if(physics.vrsIntensity>0.5)addWarning('vrs','🌀 VRS','red');
  else removeWarning('vrs');
}


function updateUrbanGusts(){
  const px=physics.pos.x,py=physics.pos.y,pz=physics.pos.z;
  const vx=physics.vel.x,vz=physics.vel.z;
  const sp=Math.sqrt(vx*vx+vz*vz);
  if(sp<1){urbanGustVec.set(0,0,0);return;}
  let gx=0,gy=0,gz=0;
  const dx=vx/sp,dz=vz/sp;
  for(let i=0;i<obstacles.length;i++){
    const o=obstacles[i];
    const ox=o.x-px,oz=o.z-pz;
    const ahead=ox*dx+oz*dz;
    if(ahead<0||ahead>30)continue;
    const side=Math.abs(ox*dz-oz*dx);
    if(side>o.r+4)continue;
    if(o.h<py-2)continue;
    const prox=1-ahead/30;
    const near=1-side/Math.max(1,o.r+4);
    const strength=prox*near*sp*0.15;
    gx-=dx*strength;
    gz-=dz*strength;
    const lr=(ox*dz-oz*dx)>0?1:-1;
    gx+=dz*strength*0.6*lr;
    gz-=dx*strength*0.6*lr;
    gy+=Math.sin(performance.now()*0.003+i)*strength*0.3;
  }
  urbanGustVec.x+=(gx-urbanGustVec.x)*0.15;
  urbanGustVec.y+=(gy-urbanGustVec.y)*0.15;
  urbanGustVec.z+=(gz-urbanGustVec.z)*0.15;
}


function spawnThermals(){
  thermals=[];


  const sx=physics?physics.pos.x:0;
  const sz=physics?physics.pos.z:0;
  for(let i=0;i<3;i++){
    let x,z,tries=0;
    do{
      x=(Math.random()-0.5)*600;
      z=(Math.random()-0.5)*600;
      tries++;
    }while(Math.hypot(x-sx,z-sz)<60&&tries<10);
    const r=25+Math.random()*15;
    const strength=0.8+Math.random()*1.5;
    thermals.push({x,z,r,strength,phase:Math.random()*PI*2});
  }
}

function updateThermals(dt){
  const t=performance.now()*0.001;
  let strongest=0;



  thermals.forEach(th=>{
    const dx=physics.pos.x-th.x,dz=physics.pos.z-th.z;
    const d=Math.sqrt(dx*dx+dz*dz);
    if(d<th.r){
      const intensity=(1-d/th.r)*th.strength*(0.85+Math.sin(t*0.7+th.phase)*0.15);
      if(physics.pos.y<50){
        physics.forceNet.y+=intensity*0.06;
        physics.vel.y+=intensity*0.004*dt;
      }
      if(intensity>strongest)strongest=intensity;
    }
  });
  const el=document.getElementById('thermalUpdraft');
  if(el){
    if(strongest>0.5){el.style.display='block';el.textContent='🌡 ТЕРМИК +'+strongest.toFixed(1)+' м/с';}
    else el.style.display='none';
  }
}


function updateLinkQuality(dt){

  const distHome=Math.sqrt(homePos.x*homePos.x+homePos.z*homePos.z);
  let target=1.0;
  if(distHome>250)target-=0.3;
  if(distHome>400)target-=0.3;

  for(let i=0;i<obstacles.length;i++){
    const o=obstacles[i];
    if(o.type==='tower'||o.type==='pipe'||o.type==='lighthouse'){
      const dx=physics.pos.x-o.x,dz=physics.pos.z-o.z;
      const d=Math.sqrt(dx*dx+dz*dz);
      if(d<50)target-=0.2*(1-d/50);
    }
  }
  
  if(currentWeather==='storm')target-=0.3;
  if(currentWeather==='rain')target-=0.15;
  linkQualityTarget=Math.max(0.1,Math.min(1,target));
  linkQuality+=(linkQualityTarget-linkQuality)*Math.min(1,dt*0.5);
  
  if(linkQuality<0.3)addWarning('linkweak','📶 LINK WEAK','yellow');
  else removeWarning('linkweak');
  if(linkQuality<0.15)addWarning('linklost','📵 LINK LOST','red');
  else removeWarning('linklost');
}


function toggleMagFailure(){
  magFailure=!magFailure;
  if(magFailure){magFailTimer=0;showToast('🧭 Отказ компаса!',true);addWarning('magfail','🧭 MAG FAILURE','red');sayMagFail();}
  else{removeWarning('magfail');showToast('🧭 Компас восстановлен');}
  updateSensorUI();
}
function toggleBaroFailure(){
  baroFailure=!baroFailure;
  if(baroFailure){baroFailTimer=0;showToast('📊 Отказ барометра!',true);addWarning('barofail','📊 BARO FAILURE','red');sayBaroFail();}
  else{baroDrift=0;removeWarning('barofail');showToast('📊 Барометр восстановлен');}
  updateSensorUI();
}
function toggleAccelFailure(){
  accelFailure=!accelFailure;
  if(accelFailure){showToast('📐 Отказ акселерометра!',true);addWarning('accelfail','📐 ACCEL FAILURE','red');sayAccelFail();}
  else{removeWarning('accelfail');showToast('📐 Акселерометр восстановлен');}
  updateSensorUI();
}
function toggleGpsFailure(){
  gpsFailure=!gpsFailure;
  if(gpsFailure){gpsFailTimer=0;showToast('🛰 Отказ GPS!',true);addWarning('gpsfail','🛰 GPS FAILURE','red');sayGPSLost();
    const el=document.getElementById('gpsDenied');if(el)el.style.display='block';}
  else{removeWarning('gpsfail');showToast('🛰 GPS восстановлен');
    const el=document.getElementById('gpsDenied');if(el)el.style.display='none';}
  updateSensorUI();
}
function startGyroCalibration(){
  if(!gameRunning)return;
  calibrationActive=true;
  calibrationProgress=0;
  calibrationStartedAt=performance.now();
  sayCalibStart();     
  const ov=document.getElementById('calibOverlay');
  if(ov)ov.style.display='block';
  const el=document.getElementById('calFill');
  if(el)el.style.width='0%';
  const pctEl=document.getElementById('calPct');
  if(pctEl)pctEl.textContent='Не двигайте дрон... 0%';
}
function updateSensorUI(){
  const el=document.getElementById('sp-mag');
  if(el){el.textContent=magFailure?'FAIL':'OK';el.className='val '+(magFailure?'bad':'ok');}
  const el2=document.getElementById('sp-bar');
  if(el2){el2.textContent=baroFailure?'FAIL':'OK';el2.className='val '+(baroFailure?'bad':'ok');}
  const el3=document.getElementById('sp-gps');
  if(el3){el3.textContent=gpsFailure?'FAIL':'OK';el3.className='val '+(gpsFailure?'bad':'ok');}
  const el4=document.getElementById('sp-acc');
  if(el4){el4.textContent=accelFailure?'FAIL':'OK';el4.className='val '+(accelFailure?'bad':'ok');}
  const el5=document.getElementById('sp-of');
  if(el5){el5.textContent=ofActive?Math.round(ofQuality*100)+'%':'N/A';el5.className='val '+(ofActive?'ok':'');}
}


function updateGyroNoise(dt){
  
  timeSinceArm+=dt;
  gyroBiasVariance=Math.min(0.0001,gyroBiasVariance+dt*0.0000001);
  
  const tempFactor=1+(getAverageMotorTemp()-25)/100;
  gyroWhiteNoise=0.0012*tempFactor;
  
  gyroDriftRate.x+=(Math.random()-0.5)*gyroBiasVariance*dt*100;
  gyroDriftRate.y+=(Math.random()-0.5)*gyroBiasVariance*dt*100;
  gyroDriftRate.z+=(Math.random()-0.5)*gyroBiasVariance*dt*100;
}


function renderCompass(){
  if(!compassCtx)return;
  const ctx=compassCtx,w=360,h=26;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='rgba(5,10,25,0.7)';ctx.fillRect(0,0,w,h);
  const yaw=physics.euler.y;
  const yawDeg=(-yaw*180/PI+720)%360;
  const pxPerDeg=4;
  ctx.font='10px Consolas';ctx.textAlign='center';
  for(let deg=-60;deg<=60;deg+=15){
    const rel=((deg-yawDeg+540)%360)-180;
    if(Math.abs(rel)>60)continue;
    const x=w/2+rel*pxPerDeg;
    const absDeg=((deg+180)%360);
    let label='';
    if(absDeg===0)label='N';
    else if(absDeg===90)label='E';
    else if(absDeg===180)label='S';
    else if(absDeg===270)label='W';
    else if(absDeg%45===0)label='·';
    if(label){
      ctx.fillStyle=(absDeg===0)?'#ff6644':'#00e5ff';
      ctx.fillText(label,x,17);
    }
    
    ctx.fillStyle=(absDeg%45===0)?'rgba(0,229,255,0.7)':'rgba(0,229,255,0.3)';
    ctx.fillRect(x-0.5,2,1,absDeg%45===0?6:3);
  }
  ctx.fillStyle='#ffcc44';
  ctx.beginPath();ctx.moveTo(w/2,3);ctx.lineTo(w/2-4,0);ctx.lineTo(w/2+4,0);ctx.closePath();ctx.fill();
}
function renderAttitude(){
  if(!attitudeCtx)return;
  const ctx=attitudeCtx,w=180,h=180,cx=90,cy=90,R=88;
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,R,0,PI*2);ctx.clip();
  ctx.fillStyle='rgba(5,10,25,0.85)';ctx.fillRect(0,0,w,h);
  const pitch=physics.euler.x*180/PI;
  const roll=physics.euler.z*180/PI;
  const ppd=2.5;
  ctx.translate(cx,cy);ctx.rotate(roll*PI/180);ctx.translate(0,pitch*ppd);
  ctx.fillStyle='rgba(30,80,140,0.9)';ctx.fillRect(-w,-h,w,h);
  ctx.fillStyle='rgba(80,40,20,0.9)';ctx.fillRect(-w,0,w,h);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(w,0);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.5)';ctx.lineWidth=1;
  for(let d=-60;d<=60;d+=10){
    if(d===0)continue;
    const y=-d*ppd;const len=Math.abs(d)%30===0?30:15;
    ctx.beginPath();ctx.moveTo(-len,y);ctx.lineTo(len,y);ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle='#ffcc44';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(cx-40,cy);ctx.lineTo(cx-15,cy);ctx.moveTo(cx+15,cy);ctx.lineTo(cx+40,cy);ctx.stroke();
  ctx.fillStyle='#ffcc44';ctx.beginPath();ctx.arc(cx,cy,3,0,PI*2);ctx.fill();
  ctx.strokeStyle='rgba(0,229,255,0.6)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(cx,cy,R-1,0,PI*2);ctx.stroke();
}
function renderHomeArrow(){
  if(!homeArrowCtx||!homeSet)return;
  const ctx=homeArrowCtx,w=60,h=60,cx=30,cy=30;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='rgba(5,10,25,0.7)';
  ctx.beginPath();ctx.arc(cx,cy,28,0,PI*2);ctx.fill();
  ctx.strokeStyle='rgba(0,229,255,0.4)';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(cx,cy,28,0,PI*2);ctx.stroke();
  const dx=homePos.x-physics.pos.x,dz=homePos.z-physics.pos.z;
  const dist=Math.sqrt(dx*dx+dz*dz);
  const angle=Math.atan2(dx,dz);
  ctx.save();
  ctx.translate(cx,cy);ctx.rotate(-angle);
  ctx.fillStyle='#00e5ff';
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(-6,6);ctx.lineTo(0,2);ctx.lineTo(6,6);ctx.closePath();ctx.fill();
  ctx.restore();
  const el=document.getElementById('homeDistance');
  if(el)el.textContent=dist.toFixed(0)+' м';
}
function renderStickIndicator(){
  const cmd=readInput();
  const joyL=isMobile?joyLeft:{x:cmd.yawRate/2.0,y:-cmd.throttle/1.2};
  const joyR=isMobile?joyRight:{x:-cmd.roll/0.3,y:cmd.pitch/0.3};
  const ld=document.getElementById('stickLeftDot');
  const rd=document.getElementById('stickRightDot');
  if(ld){ld.style.left=(45+joyL.x*32)+'px';ld.style.top=(45+joyL.y*32)+'px';}
  if(rd){rd.style.left=(45+joyR.x*32)+'px';rd.style.top=(45+joyR.y*32)+'px';}
}
function updateFlightTimer(dt){
  if(!flightTimerRunning)return;
  flightTimerValue+=dt;
  const m=Math.floor(flightTimerValue/60);
  const s=Math.floor(flightTimerValue%60);
  const el=document.getElementById('flightTimer');
  if(el)el.textContent=(m<10?'0':'')+m+':'+(s<10?'0':'')+s;
}
function logBlackbox(){
  if(!blackboxRecording)return;
  if(blackboxLog.length>=BLACKBOX_MAX)blackboxLog.shift();
  blackboxLog.push({
    t:Math.round(performance.now()),
    x:+physics.pos.x.toFixed(3),y:+physics.pos.y.toFixed(3),z:+physics.pos.z.toFixed(3),
    vx:+physics.vel.x.toFixed(3),vy:+physics.vel.y.toFixed(3),vz:+physics.vel.z.toFixed(3),
    rx:+physics.euler.x.toFixed(4),ry:+physics.euler.y.toFixed(4),rz:+physics.euler.z.toFixed(4),
    thr:+physics.thrust.toFixed(2),bat:+physics.battery.charge.toFixed(3),mode:flightMode
  });
}
function showPreflightChecklist(){
  const el=document.getElementById('preflight');
  if(!el)return;
  el.style.display='block';
  document.querySelectorAll('.chk-row').forEach(r=>{r.classList.remove('done');r.querySelector('.box').textContent='';});
  document.getElementById('chk1v').textContent=Math.round(physics.battery.charge*100)+'%';
  document.getElementById('chk2v').textContent='OK';
  document.getElementById('chk3v').textContent='OK';
  document.getElementById('chk4v').textContent='10 Sats';
  document.getElementById('chk5v').textContent='OK';
  document.getElementById('chk6v').textContent='2.1 м/с';
  const ids=['chk1','chk2','chk3','chk4','chk5','chk6'];
  ids.forEach((id,i)=>{
    setTimeout(()=>{
      const row=document.getElementById(id);
      if(!row)return;
      row.classList.add('done');
      const box=row.querySelector('.box');
      if(box)box.textContent='✓';
    },200+i*180);
  });
  setTimeout(()=>{el.style.display='none';blackboxRecording=true;},2000);
}


function applyWeather(state){
  currentWeather=state;
  unlockedAch['weather_'+state]=Date.now();
  const ind=document.getElementById('weatherInd');
  const btn=document.getElementById('envWeatherBtn');
  const label=WEATHER_LABELS[state];
  if(ind){ind.style.display='flex';ind.querySelector('.w-ico').textContent=label.ico;ind.querySelector('.w-txt').textContent=label.txt;}
  if(btn){btn.querySelector('.ico').textContent=label.ico;}
  clearWeatherParticles();

  if(state!=='rain'&&state!=='storm'&&puddles.length>0){
    puddles.forEach(p=>{disposeObject3D(p);scene.remove(p);});puddles=[];
  }
  if(state==='fog'){if(scene.fog){scene.fog.near=15;scene.fog.far=120;}}
  else if(state==='storm'){if(scene.fog){scene.fog.near=40;scene.fog.far=300;}}
  else if(state==='rain'){if(scene.fog){scene.fog.near=50;scene.fog.far=500;}}
  else if(state==='snow'){if(scene.fog){scene.fog.near=60;scene.fog.far=450;}}
  else if(state==='cloudy'){if(scene.fog){scene.fog.near=80;scene.fog.far=1200;}}
  else{if(scene.fog){scene.fog.near=80;scene.fog.far=1400;}}
  const _pS=DEV.particleScale;
  if(state==='rain'||state==='storm')spawnRain(Math.round((state==='storm'?2500:1200)*_pS));
  if(state==='snow')spawnSnow(Math.round(1500*_pS));
  
  if(audioCtx&&soundEnabled)updateWeatherAmbient(state);
  if(state==='storm'){
    if(windModel){windModel.enabled=true;windModel.base.set(4.5,0,3.0);}
    lightningTimer=2+Math.random()*4;
  }else if(state==='rain'){
    if(windModel){windModel.enabled=true;windModel.base.set(1.5,0,1.0);}
  }else if(state==='snow'){
    if(windModel){windModel.enabled=true;windModel.base.set(1.0,0,0.5);}
  }else{


    if(windModel){windModel.enabled=false;windModel.base.set(0,0,0);}
  }
  const rainEl=document.getElementById('rainDrops');
  const frostEl=document.getElementById('frostEdge');
  if(rainEl)rainEl.classList.toggle('on',state==='rain'||state==='storm');
  if(frostEl)frostEl.classList.toggle('on',state==='snow');
}
function cycleWeather(){
  const i=WEATHER_STATES.indexOf(currentWeather);
  const next=WEATHER_STATES[(i+1)%WEATHER_STATES.length];
  applyWeather(next);
  showToast((WEATHER_LABELS[next].ico)+' '+WEATHER_LABELS[next].txt);
}
function clearWeatherParticles(){
  if(rainParticles){scene.remove(rainParticles);disposeObject3D(rainParticles);rainParticles=null;rainData=null;rainCount=0;}
  if(snowParticles){scene.remove(snowParticles);disposeObject3D(snowParticles);snowParticles=null;snowData=null;snowCount=0;}
}
function spawnRain(count){
  clearWeatherParticles();
  rainCount=count;
  const pos=new Float32Array(count*3);
  rainData=[];
  for(let i=0;i<count;i++){
    pos[i*3]=physics.pos.x+(Math.random()-0.5)*120;
    pos[i*3+1]=Math.random()*50;
    pos[i*3+2]=physics.pos.z+(Math.random()-0.5)*120;
    rainData.push({vy:18+Math.random()*8,vx:-2+Math.random()*-3});
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.PointsMaterial({color:0xaaccff,size:0.35,transparent:true,opacity:0.7,depthWrite:false,sizeAttenuation:true});
  rainParticles=new THREE.Points(g,m);
  rainParticles.userData.worldObject=true;
  scene.add(rainParticles);
}
function spawnSnow(count){
  clearWeatherParticles();
  snowCount=count;
  const pos=new Float32Array(count*3);
  snowData=[];
  for(let i=0;i<count;i++){
    pos[i*3]=physics.pos.x+(Math.random()-0.5)*140;
    pos[i*3+1]=Math.random()*60;
    pos[i*3+2]=physics.pos.z+(Math.random()-0.5)*140;
    snowData.push({vy:-2-Math.random()*2,vx:(Math.random()-0.5)*0.5,phase:Math.random()*PI*2});
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.PointsMaterial({color:0xffffff,size:0.5,transparent:true,opacity:0.85,depthWrite:false,sizeAttenuation:true});
  snowParticles=new THREE.Points(g,m);
  snowParticles.userData.worldObject=true;
  scene.add(snowParticles);
}
function updateWeatherParticles(dt){
  if(rainParticles){
    const pos=rainParticles.geometry.attributes.position.array;
    for(let i=0;i<rainCount;i++){
      pos[i*3]+=rainData[i].vx*dt;
      pos[i*3+1]-=rainData[i].vy*dt;
      pos[i*3+2]+=rainData[i].vx*0.5*dt;
      if(pos[i*3+1]<0||Math.abs(pos[i*3]-physics.pos.x)>80||Math.abs(pos[i*3+2]-physics.pos.z)>80){
        pos[i*3]=physics.pos.x+(Math.random()-0.5)*120;
        pos[i*3+1]=30+Math.random()*30;
        pos[i*3+2]=physics.pos.z+(Math.random()-0.5)*120;
      }
    }
    rainParticles.geometry.attributes.position.needsUpdate=true;
  }
  if(snowParticles){
    const pos=snowParticles.geometry.attributes.position.array;
    const t=performance.now()*0.001;
    for(let i=0;i<snowCount;i++){
      pos[i*3]+=(snowData[i].vx+Math.sin(t+snowData[i].phase)*0.3)*dt;
      pos[i*3+1]+=snowData[i].vy*dt;
      pos[i*3+2]+=Math.cos(t*0.7+snowData[i].phase)*0.3*dt;
      if(pos[i*3+1]<0||Math.abs(pos[i*3]-physics.pos.x)>90||Math.abs(pos[i*3+2]-physics.pos.z)>90){
        pos[i*3]=physics.pos.x+(Math.random()-0.5)*140;
        pos[i*3+1]=35+Math.random()*40;
        pos[i*3+2]=physics.pos.z+(Math.random()-0.5)*140;
      }
    }
    snowParticles.geometry.attributes.position.needsUpdate=true;
  }
}
function updateLightning(dt){
  if(currentWeather!=='storm')return;
  lightningTimer-=dt;
  if(lightningTimer<=0&&!lightningActive){
    lightningActive=true;
    const flashEl=document.getElementById('lightningFlash');
    if(flashEl)flashEl.classList.add('on');
    const amb=scene.userData.ambient;
    const origAmb=amb?amb.intensity:0.5;
    if(amb)amb.intensity=origAmb+1.5;
    if(scene.userData.sun)scene.userData.sun.intensity+=1.2;
    setTimeout(()=>{
      if(flashEl)flashEl.classList.remove('on');
      if(amb)amb.intensity=origAmb;
      if(scene.userData.sun)scene.userData.sun.intensity-=1.2;
      setTimeout(()=>{
        if(flashEl)flashEl.classList.add('dim');
        setTimeout(()=>{
          if(flashEl)flashEl.classList.remove('dim');
          lightningActive=false;
          lightningTimer=4+Math.random()*8;
        },80);
      },100);
    },60);
    if(ambientEnabled&&audioCtx)playThunder();
  }
}


function applySeason(season){
  currentSeason=season;
  unlockedAch['season_'+season]=Date.now();
  
  if(MUSIC_THEMES[season])setMusicTheme(season);
    
  if(biomeAmbient.active&&BIOME_PRESETS[biomeAmbient.current]){
    const preset=BIOME_PRESETS[biomeAmbient.current];
    const tune={spring:-40,summer:0,autumn:-30,winter:+80}[season]||0;
    biomeAmbient.nodes.forEach(n=>{
      if(!n.filter)return;
      const mid=(preset.fLow+preset.fHigh)/2+tune;
      try{n.filter.frequency.setTargetAtTime(mid,audioCtx.currentTime,0.6);}catch(e){}
    });
  }
  const ind=document.getElementById('seasonInd');
  const btn=document.getElementById('envSeasonBtn');
  const label=SEASON_LABELS[season];
  if(ind){ind.style.display='flex';ind.querySelector('.s-ico').textContent=label.ico;}
  if(btn){btn.querySelector('.ico').textContent=label.ico;}
  const baseFog=SEASON_CACHE[season].fog;
  if(scene.fog&&!scene.userData.baseFogColor){
    scene.userData.baseFogColor=new THREE.Color(baseFog);
  }
  scene.traverse(o=>{
    if(o.isMesh&&o.userData.worldObject&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.rotation.x<-1.5){
      if(o.material&&o.material.color){
        if(!o.userData._origGroundColor)o.userData._origGroundColor=o.material.color.clone();
        if(season==='winter')o.material.color.setHex(0xd8e8f0);
        else if(season==='autumn')o.material.color.setHex(0x7a5a2a);
        else if(season==='spring')o.material.color.setHex(0x5a8a3a);
        else o.material.color.copy(o.userData._origGroundColor);
      }
    }
  });
  if(season==='winter'&&currentWeather==='clear')spawnSnow(Math.round(600*DEV.particleScale));
  if(season!=='winter'&&currentWeather!=='snow'&&snowParticles)clearWeatherParticles();
  showToast(label.ico+' '+label.txt);
}
function cycleSeason(){
  const i=SEASON_STATES.indexOf(currentSeason);
  const next=SEASON_STATES[(i+1)%SEASON_STATES.length];
  applySeason(next);
}
function toggleDayNight(){
  dayNightEnabled=!dayNightEnabled;
  const btn=document.getElementById('envDayBtn');
  if(dayNightEnabled){
    if(btn){btn.classList.add('active');btn.querySelector('.ico').textContent='🌗';}
    showToast('🌗 День-ночь вкл');
  }else{
    dayTime=0.5;updateDayNight();
    if(btn){btn.classList.remove('active');btn.querySelector('.ico').textContent='☀️';}
    showToast('☀️ Полдень зафиксирован');
  }
}
function setTimeFromSlider(v){
  dayTime=parseFloat(v)/100;
  updateDayNight();
}

const _godRayList=[];

let _godRayGeo=null;
let _godRayMat=null;
function createGodRays(){
  if(!godRaysEnabled)return;

  for(let i=_godRayList.length-1;i>=0;i--){
    if(!_godRayList[i].parent)_godRayList.splice(i,1);
  }
  if(_godRayList.length>0)return;
  if(!_godRayGeo)_godRayGeo=new THREE.PlaneGeometry(3,60);
  if(!_godRayMat)_godRayMat=new THREE.MeshBasicMaterial({color:0xddeeff,transparent:true,opacity:0.035,side:THREE.DoubleSide,depthWrite:false,blending:THREE.NormalBlending});
  for(let i=0;i<6;i++){
    const plane=new THREE.Mesh(_godRayGeo,_godRayMat);
    plane.userData.worldObject=true;
    plane.userData._godRay=true;
    scene.add(plane);
    _godRayList.push(plane);
  }
}
function updateGodRays(){
  if(!godRaysEnabled||_godRayList.length===0)return;
  const sun=scene.userData.sun;
  if(!sun)return;
  const t=performance.now()*0.0002;
  for(let idx=0;idx<_godRayList.length;idx++){
    const o=_godRayList[idx];
    if(!o.parent)continue; 
    const a=idx*PI/3+t;
    const offset=Math.sin(idx*1.3)*10;
    o.position.set(physics.pos.x+Math.cos(a)*offset,physics.pos.y+5+idx,physics.pos.z+Math.sin(a)*offset);
    o.lookAt(sun.position.x,physics.pos.y,sun.position.z);
  }
}
 
function updateGroundFog(){
  if(!scene.userData._groundFog){
    const geo=new THREE.PlaneGeometry(800,800,16,16);
    const mat=new THREE.MeshBasicMaterial({color:0xddeeff,transparent:true,opacity:0.02,depthWrite:false,side:THREE.DoubleSide});
    const fog=new THREE.Mesh(geo,mat);
    fog.rotation.x=-PI/2;
    fog.userData.worldObject=true;
    scene.add(fog);
    scene.userData._groundFog=fog;
  }
  const gf=scene.userData._groundFog;
  gf.position.set(physics.pos.x,0.35,physics.pos.z);
  const nearGround=Math.max(0,1-physics.pos.y/30);
  const weatherBoost=currentWeather==='fog'?0.1:0;
  gf.material.opacity=0.015+nearGround*0.025+weatherBoost;
}
function updateHeatHaze(){
  let heatSources=0;
  for(let i=0;i<obstacles.length;i++){
    const o=obstacles[i];
    if(o.type==='volcano'||o.type==='campfire'){
      const dx=physics.pos.x-o.x,dz=physics.pos.z-o.z;
      const d=Math.sqrt(dx*dx+dz*dz);
      if(d<40)heatSources++;
    }
  }
  if(heatSources===0){if(camera.fov!==70){camera.fov=70;camera.updateProjectionMatrix();}return;}
  const t=performance.now()*0.001;
  const shake=Math.sin(t*8)*0.15+Math.sin(t*13.7)*0.1;
  camera.fov=70+shake;
  camera.updateProjectionMatrix();
}



function spawnBirds(){
  birds=[];
  if(birdGroup){scene.remove(birdGroup);disposeObject3D(birdGroup);}
  birdGroup=new THREE.Group();
  birdGroup.userData.worldObject=true;
  birdGroup.userData.physics='none';
  scene.add(birdGroup);
  const _flocks=Math.max(1,Math.round(5*DEV.ambientScale));
  for(let s=0;s<_flocks;s++){
    const flockSize=4+Math.floor(Math.random()*6);
    const flockCenter=new THREE.Vector3((Math.random()-0.5)*300,30+Math.random()*40,(Math.random()-0.5)*300);
    for(let i=0;i<flockSize;i++){
      const bird=new THREE.Group();
      const body=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.05,0.4,4),new THREE.MeshStandardMaterial({color:0x222222,roughness:0.8}));
      body.rotation.x=PI/2;bird.add(body);
      const wingMat=new THREE.MeshStandardMaterial({color:0x333333,side:THREE.DoubleSide,transparent:true,opacity:0.9});
      const wingL=new THREE.Mesh(new THREE.PlaneGeometry(0.8,0.3),wingMat);
      wingL.position.set(-0.45,0,0);
      const wingR=wingL.clone();wingR.position.set(0.45,0,0);
      bird.add(wingL);bird.add(wingR);
      bird.position.copy(flockCenter);
      bird.position.x+=(Math.random()-0.5)*10;
      bird.position.y+=(Math.random()-0.5)*5;
      bird.position.z+=(Math.random()-0.5)*10;
      bird.userData={wx:wingL,wy:wingR,flockCenter:flockCenter,phase:Math.random()*PI*2,speed:15+Math.random()*10,angle:Math.random()*PI*2,radius:20+Math.random()*30};
      birdGroup.add(bird);
      birds.push(bird);
    }
  }
}
function updateBirds(dt){
  if(!birds.length)return;
  const t=performance.now()*0.001;
  birds.forEach(b=>{
    const u=b.userData;
    u.angle+=dt*u.speed/u.radius*0.3;
    const targetX=u.flockCenter.x+Math.cos(u.angle)*u.radius;
    const targetZ=u.flockCenter.z+Math.sin(u.angle)*u.radius;
    const dx=physics.pos.x-b.position.x,dz=physics.pos.z-b.position.z,dy=physics.pos.y-b.position.y;
    const distToDrone=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(distToDrone<15){
      u.flockCenter.x+=dx*dt*2;u.flockCenter.z+=dz*dt*2;
      u.flockCenter.y=Math.max(15,Math.min(80,u.flockCenter.y+dy*dt*0.5));
    }
    b.position.x+=(targetX-b.position.x)*dt*0.6;
    b.position.z+=(targetZ-b.position.z)*dt*0.6;
    b.position.y=u.flockCenter.y+Math.sin(t*2+u.phase)*2;
    b.rotation.y=-u.angle+PI/2;
    const flap=Math.sin(t*10+u.phase)*0.6;
    u.wx.rotation.z=flap;u.wy.rotation.z=-flap;
  });
}


function spawnOtherDrones(){
  otherDrones=[];

  const _nD=Math.max(1,Math.round(2*DEV.ambientScale));
  for(let i=0;i<_nD;i++){
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.08,0.4),new THREE.MeshStandardMaterial({color:0x2a2a2a,metalness:0.6,roughness:0.4}));
    body.castShadow=true;g.add(body);
    [[0.3,0.3],[-0.3,0.3],[0.3,-0.3],[-0.3,-0.3]].forEach(p=>{
      const m=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.05,6),new THREE.MeshStandardMaterial({color:0x111111,metalness:0.8}));
      m.position.set(p[0],0,p[1]);g.add(m);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(0.055,0.008,5,12),new THREE.MeshStandardMaterial({color:0x00aaff,emissive:0x00aaff,emissiveIntensity:1.5}));
      ring.position.set(p[0],0.04,p[1]);ring.rotation.x=-PI/2;g.add(ring);
      const prop=new THREE.Mesh(new THREE.BoxGeometry(0.25,0.005,0.03),new THREE.MeshBasicMaterial({color:0x88ddff,transparent:true,opacity:0.5}));
      prop.position.set(p[0],0.06,p[1]);g.add(prop);
    });
    g.position.set((Math.random()-0.5)*200,25+Math.random()*30,(Math.random()-0.5)*200);
    g.userData.worldObject=true;
    g.userData.angle=Math.random()*PI*2;
    g.userData.radius=30+Math.random()*40;
    g.userData.speed=0.4+Math.random()*0.6;
    g.userData.baseY=g.position.y;
    g.userData.physics='dynamic';
    g.userData.physicsOptions={mass:0.7,shape:'sphere',radius:0.45,gravityScale:0,linearDamping:0.05,restitution:0.25,friction:0.3};
    scene.add(g);
    otherDrones.push(g);
  }
}
function updateOtherDrones(dt){
  const t=performance.now()*0.001;
  otherDrones.forEach(d=>{
    d.userData.angle+=dt*d.userData.speed;
    const angle=d.userData.angle,radius=d.userData.radius;
    const targetX=Math.cos(angle)*radius,targetZ=Math.sin(angle)*radius;
    const targetY=d.userData.baseY+Math.sin(t*0.5+angle*3)*3;
    const body=d.userData.physicsBody;
    if(body&&!body.isStatic){
      // Steer a real dynamic body towards the original orbital path. Collisions
      // can push it off course, and the controller smoothly recovers.
      const angular=d.userData.speed;
      let desiredX=-Math.sin(angle)*radius*angular+(targetX-body.position.x)*1.2;
      let desiredZ=Math.cos(angle)*radius*angular+(targetZ-body.position.z)*1.2;
      const desiredY=(targetY-body.position.y)*1.5;
      if(body.avoidNormal.lengthSq()>0.0001){const avoid=body.avoidNormal.clone();avoid.y=0;if(avoid.lengthSq()>0.0001){avoid.normalize();desiredX+=avoid.x*4;desiredZ+=avoid.z*4;}body.avoidNormal.set(0,0,0);}
      [desiredX,desiredZ]=steerSolidBody(body,desiredX,desiredZ,5);
      const blend=Math.min(1,dt*3);
      body.velocity.x+=(desiredX-body.velocity.x)*blend;
      body.velocity.y+=(desiredY-body.velocity.y)*blend;
      body.velocity.z+=(desiredZ-body.velocity.z)*blend;
    }else{
      d.position.set(targetX,targetY,targetZ);
    }
    d.rotation.y=-angle+PI/2;
  });
}


function spawnGroundTraffic(){
  cars=[];
  
  const _nCars=Math.max(3,Math.round(8*DEV.ambientScale));
  for(let i=0;i<_nCars;i++){
    const car=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.6,3.2),new THREE.MeshStandardMaterial({color:[0xaa2222,0x2244aa,0x22aa22,0xdddddd,0x222222][i%5],metalness:0.6,roughness:0.4}));
    body.position.y=0.5;car.add(body);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.5,1.6),new THREE.MeshStandardMaterial({color:0x111111,metalness:0.7,roughness:0.3,transparent:true,opacity:0.85}));
    roof.position.set(0,1.05,-0.2);car.add(roof);
    for(let s=-1;s<=1;s+=2){
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.12,6,4),new THREE.MeshBasicMaterial({color:0xffffee}));
      head.position.set(s*0.5,0.55,-1.65);car.add(head);
    }
    [[-0.7,1.2],[0.7,1.2],[-0.7,-1.2],[0.7,-1.2]].forEach(p=>{
      const w=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,0.2,8),new THREE.MeshStandardMaterial({color:0x111111}));
      w.rotation.z=PI/2;w.position.set(p[0],0.28,p[1]);car.add(w);
    });
    car.userData.worldObject=true;
    car.userData.lane=(i%4)*10-20;
    car.userData.dir=(i<6)?1:-1;
    car.userData.speed=6+Math.random()*4;
    car.userData.progress=Math.random()*400;
    car.position.set(car.userData.lane,0,car.userData.progress-200);
    car.userData.physics='dynamic';
    car.userData.physicsOptions={mass:180,shape:'box',halfExtents:{x:0.9,y:0.75,z:1.8},offset:{x:0,y:0.75,z:0},gravityScale:0,lockY:0,avoidStatics:true,linearDamping:0.12,restitution:0.12,friction:0.7};
    scene.add(car);
    cars.push(car);
  }
  trainGroup=new THREE.Group();
  trainGroup.userData.worldObject=true;
  scene.add(trainGroup);
  const loco=new THREE.Mesh(new THREE.BoxGeometry(3,3,10),new THREE.MeshStandardMaterial({color:0x333344,metalness:0.7,roughness:0.5}));
  loco.position.y=1.5;trainGroup.add(loco);
  for(let i=0;i<6;i++){
    const wagon=new THREE.Mesh(new THREE.BoxGeometry(2.8,2.8,8),new THREE.MeshStandardMaterial({color:0x444455,metalness:0.6,roughness:0.5}));
    wagon.position.set(0,1.4,i*-10-10);trainGroup.add(wagon);
  }
  trainGroup.position.set(-150,0.3,0);
  trainGroup.userData.t=-150;
  trainGroup.userData.physics='dynamic';
  trainGroup.userData.physicsOptions={mass:5000,gravityScale:0,lockY:0.3,linearDamping:0,angularDamping:1,restitution:0.08,friction:0.8};
  humans=[];

  const _nHum=Math.max(2,Math.round(8*DEV.ambientScale));
  for(let i=0;i<_nHum;i++){
    const h=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.25,1.0,6),new THREE.MeshStandardMaterial({color:[0x222288,0x882222,0x228822,0x888822][i%4],roughness:0.9}));
    body.position.y=0.8;h.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.18,6,5),new THREE.MeshStandardMaterial({color:0xffdd88,roughness:0.8}));
    head.position.y=1.5;h.add(head);
    h.position.set((Math.random()-0.5)*200,0,(Math.random()-0.5)*200);
    h.userData.worldObject=true;
    h.userData.bobPhase=Math.random()*PI*2;
    h.userData.physics='kinematic';
    h.userData.physicsOptions={manualMotion:true};
    scene.add(h);
    humans.push(h);
  }
}
function updateGroundTraffic(dt){
  const t=performance.now()*0.001;
  cars.forEach(car=>{
    const u=car.userData,body=u.physicsBody;
    if(body&&!body.isStatic){
      // The route is a velocity target, not a teleport. Physics can now move
      // the car sideways after an impact and it will steer back to its lane.
      let targetX=(u.lane-body.position.x)*1.5;
      let targetZ=u.speed*u.dir;
      if(body.avoidNormal.lengthSq()>0.0001){const avoid=body.avoidNormal.clone();avoid.y=0;if(avoid.lengthSq()>0.0001){avoid.normalize();targetX+=avoid.x*4;targetZ+=avoid.z*4;}body.avoidNormal.set(0,0,0);}
      [targetX,targetZ]=steerSolidBody(body,targetX,targetZ,5);
      body.velocity.z+=(targetZ-body.velocity.z)*Math.min(1,dt*3);
      body.velocity.x+=(targetX-body.velocity.x)*Math.min(1,dt*3);
      u.progress=body.position.z;
      if(u.progress>250){u.progress=-250;body.position.z=u.progress;}
      if(u.progress<-250){u.progress=250;body.position.z=u.progress;}
    }else{
      u.progress+=u.speed*dt*u.dir;
      if(u.progress>250)u.progress=-250;
      if(u.progress<-250)u.progress=250;
      car.position.set(u.lane,0,u.progress);
    }
    car.rotation.y=u.dir>0?0:PI;
  });
  if(trainGroup){
    const body=trainGroup.userData.physicsBody;
    if(body&&!body.isStatic){
      body.velocity.x=15;
      if(body.position.x>300)body.position.x=-300;
      if(body.position.x<-300)body.position.x=300;
      trainGroup.userData.t=body.position.x;
    }else{
      trainGroup.userData.t+=dt*15;
      if(trainGroup.userData.t>300)trainGroup.userData.t=-300;
      trainGroup.position.x=trainGroup.userData.t;
    }
  }
  humans.forEach(h=>{
    h.position.y=Math.sin(t*2+h.userData.bobPhase)*0.03;
    h.rotation.y+=dt*0.3*Math.sin(h.userData.bobPhase);
  });
}


function spawnCampfires(){
  campfireSmokes=[];

  const _nFire=Math.max(2,Math.round(6*DEV.ambientScale));
  for(let i=0;i<_nFire;i++){
    const x=(Math.random()-0.5)*200,z=(Math.random()-0.5)*200;
    const fire=new THREE.Mesh(new THREE.ConeGeometry(0.6,1.2,6),new THREE.MeshBasicMaterial({color:0xff6600,transparent:true,opacity:0.8}));
    fire.position.set(x,0.6,z);
    fire.userData.worldObject=true;
    scene.add(fire);
    const smokes=[];
    for(let s=0;s<4;s++){
      const smoke=new THREE.Mesh(new THREE.SphereGeometry(1+Math.random()*0.5,6,5),new THREE.MeshBasicMaterial({color:0x888888,transparent:true,opacity:0.3}));
      smoke.position.set(x,1+s*1.2,z);
      smoke.userData.worldObject=true;
      scene.add(smoke);
      smokes.push(smoke);
    }
    campfireSmokes.push({fire:fire,smokes:smokes,baseY:1,phase:Math.random()*PI*2});
    obstacles.push({x,z,r:0.6,h:1.5,type:'campfire'});
  }
}
function updateCampfires(dt){
  const t=performance.now()*0.001;
  campfireSmokes.forEach(cf=>{
    cf.fire.scale.y=0.9+Math.sin(t*8+cf.phase)*0.15;
    cf.smokes.forEach((s,i)=>{
      s.position.y=cf.baseY+i*1.2+Math.sin(t+i)*0.3;
      s.material.opacity=0.3-i*0.05;
    });
  });
}


function spawnPuddles(){

  if(puddles.length>0)return;
  if(currentWeather!=='rain'&&currentWeather!=='storm')return;
  puddles=[];
  if(currentWeather!=='rain'&&currentWeather!=='storm')return;
  for(let i=0;i<15;i++){
    const x=physics.pos.x+(Math.random()-0.5)*150;
    const z=physics.pos.z+(Math.random()-0.5)*150;
    const size=2+Math.random()*4;
    const puddle=new THREE.Mesh(new THREE.CircleGeometry(size,16),new THREE.MeshStandardMaterial({color:0x2a4466,roughness:0.05,metalness:0.9,transparent:true,opacity:0.85}));
    puddle.rotation.x=-PI/2;
    puddle.position.set(x,0.06,z);
    puddle.userData.worldObject=true;
    scene.add(puddle);
    puddles.push(puddle);
  }
}

const WORLD_SIZE=1200;
function addW(obj){obj.userData.worldObject=true;scene.add(obj);return obj;}

function ensureSolidPhysics(){
  if(!solidPhysics&&window.SkyforgePhysics){
    solidPhysics=new window.SkyforgePhysics.World();
    window.skyforgePhysics=solidPhysics;
  }
  return solidPhysics;
}

function rebuildSolidPhysics(){
  const world=ensureSolidPhysics();
  if(!world||!scene)return;
  world.clear();
  scene.updateMatrixWorld(true);
  // Only top-level world objects are candidates. A group (car, train, rescue
  // target) becomes one body instead of a collider for every small part.
  scene.children.slice().forEach(obj=>{
    if(obj.userData&&obj.userData.worldObject)world.addObject(obj);
  });

  // Older world builders also maintain a lightweight obstacle list for the
  // minimap and wind. Keep it, but use it as a fallback only when no mesh
  // collider covers that obstacle. This avoids duplicate/oversized colliders.
  obstacles.forEach(o=>{
    let represented=false;
    for(let i=0;i<world.bodies.length;i++){
      const body=world.bodies[i];
      const center=window.SkyforgePhysics.bodyCenter(body);
      const horizontal=Math.sqrt((center.x-o.x)*(center.x-o.x)+(center.z-o.z)*(center.z-o.z));
      const matchRadius=Math.max(2.5,(Number(o.r)||0.5)+body.boundingRadius*0.65+1);
      if(horizontal<matchRadius){represented=true;break;}
    }
    if(!represented)world.addFallbackObstacle(o);
  });
  world.rebuildGrid();
}

function getDroneSolidRadius(){
  const m=DRONE_MODELS[currentDroneModel]||DRONE_MODELS.freestyle;
  return Math.max(0.28,Math.min(0.62,(m.armLength||0.30)+0.12));
}

function resolveDroneSolidCollision(previousPosition){
  const world=ensureSolidPhysics();
  if(!world||!physics||!params)return 0;
  const radius=getDroneSolidRadius();
  const body=window.SkyforgePhysics.createBody(null,{
    shape:'sphere',radius:radius,position:physics.pos,mass:params.mass,
    velocity:physics.vel,angularVelocity:physics.omega,isStatic:false,
    groundEnabled:false,restitution:0.12,friction:0.48
  });
  if(!body)return 0;
  let impact=0;

  // Sweep the complete physics step, not just its endpoint. At high speed a
  // thin wall or pole must not be skipped between two rendered frames.
  if(previousPosition&&previousPosition.distanceToSquared(physics.pos)>1e-10){
    const hit=world.sweepSphere(previousPosition,physics.pos,radius,true);
    if(hit){
      impact=Math.max(0,-physics.vel.dot(hit.normal));
      physics.pos.copy(hit.point).addScaledVector(hit.normal,0.003);
      const normalSpeed=physics.vel.dot(hit.normal);
      if(normalSpeed<0)physics.vel.addScaledVector(hit.normal,-normalSpeed*1.12);
      body.position.copy(physics.pos);body.velocity.copy(physics.vel);
    }
  }

  const result=world.resolveSphere(body,3);
  impact=Math.max(impact,result.impact||0);
  physics.pos.copy(body.position);physics.vel.copy(body.velocity);physics.omega.copy(body.angularVelocity);
  world.syncObjects();
  return impact;
}

function clearWorld(){
  if(solidPhysics)solidPhysics.clear();
  const tr=[];scene.traverse(o=>{if(o.userData.worldObject)tr.push(o);});
  tr.forEach(o=>{scene.remove(o);}); 
 
  tr.forEach(o=>{disposeObject3D(o);});

  if(typeof _clearGeoMatCache==='function')_clearGeoMatCache();
  
  if(_godRayGeo){try{_godRayGeo.dispose();}catch(e){}_godRayGeo=null;}
  if(_godRayMat){try{_godRayMat.dispose();}catch(e){}_godRayMat=null;}
  _godRayList.length=0;
  obstacles=[];window.rings=null;infRings=[];
  scene.userData.baseFogColor=null;
  scene.userData._groundFog=null;
  if(ofPoints){ofPoints=null;}
  if(satMeshes&&satMeshes.length){satMeshes.forEach(s=>{scene.remove(s);});satMeshes=[];}
}
function loopRing(n,r,cb){for(let i=0;i<n;i++){const a=i*PI*2/n;cb(Math.cos(a)*r,Math.sin(a)*r,a,i);}}




const _geoCache=new Map();
const _matCache=new Map();
const _geoKey={
  box:(w,h,d)=>'b|'+w.toFixed(2)+'|'+h.toFixed(2)+'|'+d.toFixed(2),
  cyl:(rt,rb,h,s)=>'c|'+rt.toFixed(2)+'|'+rb.toFixed(2)+'|'+h.toFixed(2)+'|'+(s||8),
  cone:(r,h,s)=>'n|'+r.toFixed(2)+'|'+h.toFixed(2)+'|'+(s||7),
  sph:(r,w,h)=>'s|'+r.toFixed(2)+'|'+(w||10)+'|'+(h||8),
  tor:(r,t,w,s)=>'t|'+r.toFixed(2)+'|'+t.toFixed(2)+'|'+(w||10)+'|'+(s||24),
  pad:(r)=>'p|'+r.toFixed(2)
};
function _geo(key,builder){
  let g=_geoCache.get(key);
  if(!g){g=builder();_geoCache.set(key,g);}
  return g;
}
function _mat(key,opts){
  let m=_matCache.get(key);
  if(!m){m=new THREE.MeshStandardMaterial(opts);_matCache.set(key,m);}
  return m;
}
function _matKey(color,o){
  return 'c'+(color>>>0).toString(16)+'|'+(o.m||0).toFixed(2)+'|'+(o.r||0.85).toFixed(2)+'|'+(o.e||0).toString(16)+'|'+(o.ei||1).toFixed(2)+'|'+(o.t?1:0)+'|'+(o.op||1);
}
function _clearGeoMatCache(){

  _geoCache.forEach(g=>{try{g.dispose();}catch(e){}});
  _geoCache.clear();
  _matCache.forEach(m=>{try{m.dispose();}catch(e){}});
  _matCache.clear();
}

let _groundDetailTexture=null;
function getGroundDetailTexture(){
  if(_groundDetailTexture)return _groundDetailTexture;
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;
  const ctx=cv.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,256,256);
  let seed=0x5f3759df;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return (seed>>>24)/255;};
  for(let i=0;i<1400;i++){
    const v=Math.floor(190+random()*65),a=0.025+random()*0.055,s=1+random()*3;
    ctx.fillStyle=`rgba(${v},${v},${v},${a})`;ctx.fillRect(random()*256,random()*256,s,s);
  }
  const texture=new THREE.CanvasTexture(cv);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(80,80);
  if(THREE.sRGBEncoding)texture.encoding=THREE.sRGBEncoding;
  if(renderer&&renderer.capabilities)texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  _groundDetailTexture=texture;return texture;
}
function ground(c,r){
  const key='g|'+WORLD_SIZE+'|'+c+'|'+r;
  const g=_geo(key,()=>new THREE.PlaneGeometry(WORLD_SIZE,WORLD_SIZE));
  const m=_mat('gm|'+c+'|'+r,{color:c,roughness:r||0.9,map:getGroundDetailTexture()});
  const mesh=new THREE.Mesh(g,m);
  mesh.rotation.x=-PI/2;mesh.receiveShadow=true;return addW(mesh);
}
function pad(x,z,r,col){
  const g=_geo(_geoKey.pad(r),()=>new THREE.CylinderGeometry(r,r,0.1,24));
  const m=_mat('pad|'+col,{color:0x1a1a1a,emissive:col||0x002244,emissiveIntensity:0.8});
  const p=new THREE.Mesh(g,m);p.position.set(x,0.06,z);p.userData.physics='none';return addW(p);
}
function box(x,y,z,w,h,d,c,o){
  o=o||{};
  const g=_geo(_geoKey.box(w,h,d),()=>new THREE.BoxGeometry(w,h,d));
  const m=_mat(_matKey(c,o),{color:c,metalness:o.m||0,roughness:o.r||0.85,emissive:o.e||0x000000,emissiveIntensity:o.ei||1});
  const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);
  if(!o.ns)mesh.castShadow=true;
  return addW(mesh);
}
function cyl(x,y,z,rt,rb,h,c,s){
  const g=_geo(_geoKey.cyl(rt,rb,h,s),()=>new THREE.CylinderGeometry(rt,rb,h,s||8));
  const m=_mat('cyl|'+c,{color:c,roughness:0.85});
  const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;return addW(mesh);
}
function cone(x,yb,z,r,h,c){
  const g=_geo(_geoKey.cone(r,h),()=>new THREE.ConeGeometry(r,h,7));
  const m=_mat('cone|'+c,{color:c,flatShading:true,roughness:0.95});
  const mesh=new THREE.Mesh(g,m);mesh.position.set(x,yb+h/2,z);mesh.castShadow=true;return addW(mesh);
}
function sph(x,y,z,r,c,e){
  const g=_geo(_geoKey.sph(r),()=>new THREE.SphereGeometry(r,10,8));
  const m=_mat('sph|'+c+'|'+e,{color:c,emissive:e||0x000000,emissiveIntensity:1.2});
  const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);return addW(mesh);
}
function torus(x,y,z,r,t,c,e){
  const g=_geo(_geoKey.tor(r,t),()=>new THREE.TorusGeometry(r,t,10,24));
  const m=_mat('tor|'+c+'|'+e,{color:c,emissive:e||c,emissiveIntensity:1.0,transparent:true,opacity:0.9});
  const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.userData.physics='solid';mesh.userData.physicsOptions={solid:true};return addW(mesh);
}

function obs(x,z,r,h,t){obstacles.push({x,z,r,h,type:t||'generic'});}


function makeTextSprite(text, opts){
  opts=opts||{};
  const color=opts.color||'#00e5ff';
  const bg=opts.bg||'rgba(0,20,40,0.75)';
  const border=opts.border||color;
  const size=opts.size||256;
  const scale=opts.scale||6;

  const cv=document.createElement('canvas');
  cv.width=size;cv.height=size;
  const ctx=cv.getContext('2d');

 
  ctx.fillStyle=bg;
  ctx.beginPath();
  const pad=size*0.12;
  const r=size*0.12;
  ctx.moveTo(pad+r,pad);
  ctx.arcTo(size-pad,pad,size-pad,size-pad,r);
  ctx.arcTo(size-pad,size-pad,pad,size-pad,r);
  ctx.arcTo(pad,size-pad,pad,pad,r);
  ctx.arcTo(pad,pad,size-pad,pad,r);
  ctx.closePath();
  ctx.fill();


  ctx.strokeStyle=border;
  ctx.lineWidth=size*0.035;
  ctx.stroke();


  ctx.fillStyle=color;
  ctx.font='bold '+(size*0.42)+'px Consolas, monospace';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(text, size/2, size/2 + size*0.02);

  const tex=new THREE.CanvasTexture(cv);
  tex.minFilter=THREE.LinearFilter;
  const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false});
  const sprite=new THREE.Sprite(mat);
  sprite.scale.set(scale,scale,1);
  sprite.userData.worldObject=true;
  return sprite;
}


function buildNeonWorld(){
  scene.fog=new THREE.Fog(0x0a0018,30,240);
  ground(0x050510,0.92);

  for(let i=-8;i<=8;i++){
    const c=i%2===0?0x00ffff:0xff00aa;
    const s1=new THREE.Mesh(new THREE.PlaneGeometry(0.5,WORLD_SIZE),new THREE.MeshBasicMaterial({color:c}));
    s1.rotation.x=-PI/2;s1.position.set(i*12,0.03,0);addW(s1);
    const s2=new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE,0.5),new THREE.MeshBasicMaterial({color:i%2===0?0xff00ff:0x00ff88}));
    s2.rotation.x=-PI/2;s2.position.set(0,0.03,i*12);addW(s2);
  }
  pad(0,0,4.5,0x00ffff);
  const palettes=[[0x00ffff,0xff00aa],[0xff00ff,0x00ff88],[0xffaa00,0x00aaff]];
  const _bms=Math.max(1,Math.round(3*DEV.worldScale));
  for(let bx=-_bms;bx<=_bms;bx++)for(let bz=-_bms;bz<=_bms;bz++){
    if(Math.abs(bx)<1&&Math.abs(bz)<1)continue;
    if(Math.abs(bx)===1&&Math.abs(bz)===1&&Math.random()<0.6)continue;
    const px=bx*24+(Math.random()-0.5)*8;
    const pz=bz*24+(Math.random()-0.5)*8;
    const w=10+Math.random()*6,d=10+Math.random()*6,h=25+Math.random()*70;
    const pal=palettes[Math.floor(Math.random()*palettes.length)];
    const building=box(px,h/2,pz,w,h,d,0x08040f,{r:0.6,m:0.5});
    building.userData.physics='solid';
    const stripes=Math.floor(h/8);
    for(let s=1;s<stripes;s++){
      const sy=s*5;const c=pal[s%2];
      const stripeGroup=new THREE.Group();stripeGroup.userData.worldObject=true;stripeGroup.userData.physics='none';
      const st1=new THREE.Mesh(new THREE.PlaneGeometry(w*0.9,0.3),new THREE.MeshBasicMaterial({color:c}));
      st1.position.set(px,sy,pz-d/2-0.1);stripeGroup.add(st1);
      const st2=new THREE.Mesh(new THREE.PlaneGeometry(w*0.9,0.3),new THREE.MeshBasicMaterial({color:c}));
      st2.position.set(px,sy,pz+d/2+0.1);st2.rotation.y=PI;stripeGroup.add(st2);
      const st3=new THREE.Mesh(new THREE.PlaneGeometry(0.3,d*0.9),new THREE.MeshBasicMaterial({color:pal[(s+1)%2]}));
      st3.position.set(px+w/2+0.1,sy,pz);stripeGroup.add(st3);
      const st4=new THREE.Mesh(new THREE.PlaneGeometry(0.3,d*0.9),new THREE.MeshBasicMaterial({color:pal[(s+1)%2]}));
      st4.position.set(px-w/2-0.1,sy,pz);stripeGroup.add(st4);
      scene.add(stripeGroup);
    }
    if(Math.random()<0.4){cyl(px,h+2,pz,0.2,0.3,4,0x333344,6);sph(px,h+4,pz,0.4,0xff0000,0xff0000);}
    if(Math.random()<0.35){
      const bill=new THREE.Mesh(new THREE.PlaneGeometry(w*0.7,h*0.3),new THREE.MeshBasicMaterial({color:pal[0],transparent:true,opacity:0.25,side:THREE.DoubleSide}));
      bill.position.set(px,h*0.6,pz-d/2-0.5);bill.userData.physics='none';addW(bill);
    }
    obs(px,pz,Math.max(w,d)/2,h,'building');
  }



  const _nDr=Math.max(0,Math.round(30*DEV.particleScale));
  const _mistPositions=new Float32Array(_nDr*3);
  const _mistColors=new Float32Array(_nDr*3);
  for(let i=0;i<_nDr;i++){
    _mistPositions[i*3]=(Math.random()-0.5)*250;
    _mistPositions[i*3+1]=3+Math.random()*35;
    _mistPositions[i*3+2]=(Math.random()-0.5)*250;
    const _c=Math.random()<0.5?0x00ffff:0xff00aa;
    const _col=new THREE.Color(_c);
    _mistColors[i*3]=_col.r;
    _mistColors[i*3+1]=_col.g;
    _mistColors[i*3+2]=_col.b;
  }
  const _mistGeo=new THREE.BufferGeometry();
  _mistGeo.setAttribute('position',new THREE.BufferAttribute(_mistPositions,3));
  _mistGeo.setAttribute('color',new THREE.BufferAttribute(_mistColors,3));
  const _mistPts=new THREE.Points(_mistGeo,new THREE.PointsMaterial({
    size:0.5,vertexColors:true,transparent:true,opacity:0.7,
    depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true
  }));
  addW(_mistPts);
  for(let i=0;i<8;i++){
    const x=(Math.random()-0.5)*180,z=(Math.random()-0.5)*180;
    const holo=new THREE.Mesh(new THREE.OctahedronGeometry(2,0),new THREE.MeshBasicMaterial({color:0x00ffcc,transparent:true,opacity:0.35,wireframe:true}));
    holo.position.set(x,8+Math.random()*10,z);holo.userData.physics='none';addW(holo);
  }
}


function buildIslandsWorld(){
  scene.fog=new THREE.Fog(0xc8dcf0,60,500);
  ground(0x3a5a8a,0.85);
  const grassMat=new THREE.MeshStandardMaterial({color:0x6a8a5a,roughness:0.92,flatShading:true});
  const rockMat=new THREE.MeshStandardMaterial({color:0x5a4a3a,roughness:0.95,flatShading:true});


  const ISLAND_NAMES=['Северный','Лесной','Скалистый','Ветреный','Дальний',
                      'Тихий','Яркий','Водный','Каменный','Зелёный',
                      'Руинный','Маячный','Белый','Крайний','Первый',
                      'Второй','Третий','Затерянный','Парящий','Небесный',
                      'Одинокий','Сверкающий'];
  const ISLAND_NUMERALS=['I','II','III','IV','V','VI','VII','VIII','IX','X',
                         'XI','XII','XIII','XIV','XV','XVI','XVII','XVIII',
                         'XIX','XX','XXI','XXII'];

  const BEACON_COLORS=['#ff4444','#ffcc44','#00ff88','#4a9eff','#ff44cc',
                       '#00e5ff','#aaff44','#ff8844'];

  const _nIsl=Math.max(6,Math.round(22*DEV.worldScale));
  for(let i=0;i<_nIsl;i++){
    const a=(i/22)*PI*2+Math.random()*0.4;
    const r=50+Math.random()*220;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const y=12+Math.random()*55;
    const size=6+Math.random()*8;
    const top=new THREE.Mesh(new THREE.CylinderGeometry(size,size+2,1.8,7),grassMat);
    top.position.set(x,y,z);top.castShadow=true;addW(top);
    const root=new THREE.Mesh(new THREE.ConeGeometry(size*0.7,size*1.5,6),rockMat);
    root.position.set(x,y-1.8-size*0.7,z);root.rotation.x=PI;root.castShadow=true;addW(root);
    for(let t=0;t<2+Math.floor(Math.random()*3);t++){
      const tx=x+(Math.random()-0.5)*size*1.2;
      const tz=z+(Math.random()-0.5)*size*1.2;
      const th=3+Math.random()*3;
      cyl(tx,y+th*0.2+0.9,tz,0.12,0.16,th*0.5,0x5a3a1a,5);
      cone(tx,y+th*0.5+0.9,tz,1.2,th*1.2,0x2a5a2a);
    }
    if(Math.random()<0.5){
      const water=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.15,20,8),new THREE.MeshBasicMaterial({color:0x88ddff,transparent:true,opacity:0.55}));
      water.position.set(x+size*0.6,y-10,z);addW(water);
      const mist=new THREE.Mesh(new THREE.SphereGeometry(2,8,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.2}));
      mist.position.set(x+size*0.6,y-20,z);addW(mist);
    }

  
    const _beaconColor=BEACON_COLORS[i%BEACON_COLORS.length];
    const _name=ISLAND_NAMES[i%ISLAND_NAMES.length];
    const _numeral=ISLAND_NUMERALS[i%ISLAND_NUMERALS.length];

  
    const beacon=new THREE.Mesh(
      new THREE.SphereGeometry(1.2,10,8),
      new THREE.MeshBasicMaterial({color:_beaconColor})
    );
    beacon.position.set(x,y+2.5,z);
    beacon.userData._beacon=true;
    beacon.userData._phase=i*0.7;
    addW(beacon);
    
    cyl(x,y+1.2,z,0.2,0.25,2.4,0x333344,6);

    
    const numSprite=makeTextSprite(_numeral,{
      color:_beaconColor,border:_beaconColor,size:256,scale:8
    });
    numSprite.position.set(x,y+8,z);
    scene.add(numSprite);

    
    const nameSprite=makeTextSprite(_name,{
      color:'#ffffff',border:_beaconColor,size:512,scale:7
    });
    nameSprite.scale.set(11,5.5,1);  
    nameSprite.position.set(x,y+4.5,z);
    scene.add(nameSprite);

    obs(x,z,size,y+15,'island');
  }



  for(let i=0;i<6;i++){
    const a1=i*PI/3,a2=(i+1)*PI/3;
    const x1=Math.cos(a1)*90,z1=Math.sin(a1)*90;
    const x2=Math.cos(a2)*90,z2=Math.sin(a2)*90;
    const y=25;
    const len=Math.sqrt((x2-x1)**2+(z2-z1)**2);
    const ang=Math.atan2(z2-z1,x2-x1);
  
    const bridge=new THREE.Mesh(new THREE.BoxGeometry(len,0.3,1.5),new THREE.MeshStandardMaterial({color:0x8a6a3a,roughness:0.9}));
    bridge.position.set((x1+x2)/2,y,(z1+z2)/2);
    bridge.rotation.y=-ang;bridge.castShadow=true;addW(bridge);
  
    for(let s=-1;s<=1;s+=2){
      const rail=new THREE.Mesh(new THREE.BoxGeometry(len,0.15,0.1),new THREE.MeshStandardMaterial({color:0xb366ff,emissive:0x5a2a9a,emissiveIntensity:0.9}));
      rail.position.set((x1+x2)/2+s*Math.sin(-ang)*0.75,y+0.7,(z1+z2)/2+s*Math.cos(-ang)*0.75);
      rail.rotation.y=-ang;addW(rail);
    }
  
    [[x1,z1],[x2,z2]].forEach(([bx,bz])=>{
      const base=new THREE.Mesh(new THREE.CylinderGeometry(2.5,3.5,1.2,10),new THREE.MeshStandardMaterial({color:0x3a4a6a,emissive:0x1a2a4a,emissiveIntensity:0.6}));
      base.position.set(bx,y-0.8,bz);base.castShadow=true;addW(base);
    
      const beacon=new THREE.Mesh(new THREE.SphereGeometry(0.35,8,6),new THREE.MeshBasicMaterial({color:0x00ffcc}));
      beacon.position.set(bx,y-2.2,bz);addW(beacon);
    });
  }
  for(let i=0;i<Math.max(8,Math.round(40*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*500,z=(Math.random()-0.5)*500,y=45+Math.random()*50;
    const cl=new THREE.Mesh(new THREE.SphereGeometry(6+Math.random()*8,7,5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.35}));
    cl.position.set(x,y,z);addW(cl);
  }
  pad(0,0,5,0x224466);
}


function buildCanyonWorld(){
  scene.fog=new THREE.Fog(0xd88a4a,60,500);
  ground(0xb86838,0.96);
  for(let side=-1;side<=1;side+=2){
    for(let i=0;i<Math.max(8,Math.round(40*DEV.worldScale));i++){
      const t=i/40;
      const pz=-250+t*500;
      const px=side*(40+Math.sin(t*PI*2)*15+Math.random()*8);
      const h=20+Math.random()*40;
      const w=10+Math.random()*8;
      const shade=0x9a5028+Math.floor(Math.random()*0x202020);
      box(px,h/2,pz,w,h,w,shade,{r:1});
      box(px,h+0.4,pz,w*0.9,0.8,w*0.9,0xc87848,{r:0.95});
      obs(px,pz,w*0.7,h,'cliff');
    }
  }
  const river=new THREE.Mesh(new THREE.PlaneGeometry(20,500),new THREE.MeshStandardMaterial({color:0x2a6699,transparent:true,opacity:0.85,roughness:0.1,metalness:0.6}));
  river.rotation.x=-PI/2;river.position.set(0,0.05,0);addW(river);
  for(let i=0;i<3;i++){
    const pz=-100+i*100;
    const bridge=new THREE.Mesh(new THREE.BoxGeometry(120,1,4),new THREE.MeshStandardMaterial({color:0x6a4a2a,roughness:0.9}));
    bridge.position.set(0,25,pz);bridge.castShadow=true;addW(bridge);
    for(let s=-1;s<=1;s+=2)box(s*50,12.5,pz,2,25,4,0x8a6a4a,{r:0.9});
  }
  for(let i=0;i<Math.max(6,Math.round(30*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*200,z=(Math.random()-0.5)*400;
    if(Math.abs(x)<12&&Math.abs(z)<12)continue;
    const h=6+Math.random()*20;
    const r=1.5+Math.random()*2.5;
    cone(x,0,z,r,h,0x9a5028);
    obs(x,z,r,h,'spire');
  }
  for(let i=0;i<Math.max(6,Math.round(40*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*350,z=(Math.random()-0.5)*450;
    const h=2.5+Math.random()*2;
    cyl(x,h/2,z,0.22,0.28,h,0x3a6a2a,6);
    if(Math.random()<0.5)cyl(x+0.8,h*0.7,z,0.15,0.15,h*0.5,0x3a6a2a,6);
    obs(x,z,0.4,h,'cactus');
  }
  for(let i=0;i<Math.max(8,Math.round(60*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*400,z=(Math.random()-0.5)*500;
    const bush=new THREE.Mesh(new THREE.DodecahedronGeometry(0.6,0),new THREE.MeshStandardMaterial({color:0x6a5a3a,flatShading:true}));
    bush.position.set(x,0.3,z);addW(bush);
  }
  pad(0,0,3.5,0xffaa44);
}


function buildVolcanoWorld(){
  scene.fog=new THREE.Fog(0x3a1a1a,40,350);
  ground(0x2a1a14,0.92);
  const mainCone=new THREE.Mesh(new THREE.ConeGeometry(70,100,12),new THREE.MeshStandardMaterial({color:0x3a2a24,flatShading:true,roughness:0.95}));
  mainCone.position.set(0,50,0);mainCone.castShadow=true;addW(mainCone);
  const craterInner=new THREE.Mesh(new THREE.CircleGeometry(18,20),new THREE.MeshBasicMaterial({color:0x0a0505}));
  craterInner.rotation.x=-PI/2;craterInner.position.set(0,95,0);addW(craterInner);
  const lavaRing=new THREE.Mesh(new THREE.TorusGeometry(17,3,8,24),new THREE.MeshBasicMaterial({color:0xff4400}));
  lavaRing.position.set(0,94,0);lavaRing.rotation.x=PI/2;addW(lavaRing);
  const lavaPool=new THREE.Mesh(new THREE.CircleGeometry(15,20),new THREE.MeshBasicMaterial({color:0xff5500,transparent:true,opacity:0.9}));
  lavaPool.rotation.x=-PI/2;lavaPool.position.set(0,93.5,0);addW(lavaPool);
  obs(0,0,70,100,'volcano');



  for(let i=0;i<4;i++){
    const a=i*PI/2+Math.random()*0.5;
    for(let j=1;j<10;j++){
      const r=70-j*7;                 
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      const y=48-j*5;                
      const river=new THREE.Mesh(new THREE.CircleGeometry(1.5,8),new THREE.MeshBasicMaterial({color:0xff4400,transparent:true,opacity:0.75}));
      river.rotation.x=-PI/2;river.position.set(x,y,z);addW(river);
    }
  }
  for(let i=0;i<Math.max(3,Math.round(10*DEV.worldScale));i++){
    const a=i*PI*2/10+Math.random()*0.4;
    const r=120+Math.random()*120;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const h=15+Math.random()*25;
    cone(x,0,z,10+Math.random()*8,h,0x3a2a24);
    sph(x,h,z,2.8,0xff5500,0xff2200);
    obs(x,z,12,h,'volcano');
  }
  for(let i=0;i<Math.max(6,Math.round(30*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*350,z=(Math.random()-0.5)*350;
    if(Math.abs(x)<60&&Math.abs(z)<60)continue;
    const h=2+Math.random()*4;
    const rock=new THREE.Mesh(new THREE.ConeGeometry(0.8,h,4),new THREE.MeshStandardMaterial({color:0x0a0a15,flatShading:true,roughness:0.6,metalness:0.4}));
    rock.position.set(x,h/2,z);rock.castShadow=true;
    rock.userData.physics='dynamic';rock.userData.physicsOptions={mass:20,restitution:0.25,friction:0.7,angularDamping:0.5};
    addW(rock);
    obs(x,z,0.8,h,'rock');
  }
  for(let i=0;i<Math.max(10,Math.round(80*DEV.particleScale));i++){
    const x=(Math.random()-0.5)*300,z=(Math.random()-0.5)*300,y=5+Math.random()*60;
    sph(x,y,z,0.4,0x555555,0x333333).material.transparent=true;
  }

  pad(90,10,5,0xffaa00);
  
  for(let a=0;a<8;a++){
    const ang=a*PI/4;
    const rx=90+Math.cos(ang)*5.5;
    const rz=Math.sin(ang)*5.5;
    cyl(rx,10.6,rz,0.15,0.15,1.2,0xffaa00,5);
  }
}


function buildArcticWorld(){
  scene.fog=new THREE.Fog(0xd0e8ff,80,600);
  ground(0xe8f0ff,0.85);
  for(let i=0;i<Math.max(6,Math.round(20*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*300,z=(Math.random()-0.5)*300;
    const len=10+Math.random()*20,ang=Math.random()*PI;
    const crack=new THREE.Mesh(new THREE.PlaneGeometry(len,0.3),new THREE.MeshBasicMaterial({color:0x88ccee,transparent:true,opacity:0.6}));
    crack.rotation.x=-PI/2;crack.rotation.z=-ang;crack.position.set(x,0.05,z);addW(crack);
  }
  for(let i=0;i<Math.max(8,Math.round(30*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*450,z=(Math.random()-0.5)*450;
    if(Math.abs(x)<15&&Math.abs(z)<15)continue;
    const h=6+Math.random()*25,r=3+Math.random()*7;
    const ice=new THREE.Mesh(new THREE.ConeGeometry(r,h,5),new THREE.MeshStandardMaterial({color:0xb8e0ff,roughness:0.25,metalness:0.15,transparent:true,opacity:0.92,flatShading:true}));
    ice.position.set(x,h/2,z);ice.rotation.y=Math.random()*PI;ice.castShadow=true;
    ice.userData.physics='solid';ice.userData.physicsOptions={solid:true};
    addW(ice);
    const top=new THREE.Mesh(new THREE.ConeGeometry(r*0.4,h*0.2,4),new THREE.MeshStandardMaterial({color:0xd8f0ff,flatShading:true,roughness:0.2}));
    top.position.set(x,h*1.05,z);addW(top);
    obs(x,z,r*0.8,h,'ice');
  }
  const auroraColors=[0x00ff88,0x00ffff,0x66ff00,0x00ffcc,0x88ff00,0x00ffaa,0x44ffdd,0xaaff00];
  for(let i=0;i<8;i++){
    const aurora=new THREE.Mesh(new THREE.PlaneGeometry(500,40),new THREE.MeshBasicMaterial({color:auroraColors[i],transparent:true,opacity:0.1,side:THREE.DoubleSide,depthWrite:false}));
    aurora.position.set(0,90+i*3,-200+i*25);aurora.rotation.y=Math.random()*0.3-0.15;addW(aurora);
  }
  for(let i=0;i<6;i++){
    const a=i*PI/3,r=80+Math.random()*40;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const igloo=new THREE.Mesh(new THREE.SphereGeometry(2.5,10,6,0,PI*2,0,PI/2),new THREE.MeshStandardMaterial({color:0xf0f8ff,roughness:0.4,flatShading:true}));
    igloo.position.set(x,0,z);igloo.castShadow=true;addW(igloo);
    const door=new THREE.Mesh(new THREE.CircleGeometry(0.5,10),new THREE.MeshBasicMaterial({color:0x0a0a15}));
    door.position.set(x,0.5,z+2.5);addW(door);
    obs(x,z,2.5,2.5,'igloo');
  }
  for(let i=0;i<8;i++){
    const x=(Math.random()-0.5)*200,z=(Math.random()-0.5)*200;
    const peng=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.4,1.2,6),new THREE.MeshStandardMaterial({color:0x111111,roughness:0.9}));
    peng.position.set(x,0.6,z);addW(peng);
    sph(x,1.4,z,0.35,0xffffff,0x000000);
  }
  pad(0,0,4,0x00aaff);
}


function buildRuinsWorld(){
  scene.fog=new THREE.Fog(0xd8c89a,60,400);
  ground(0xc8b890,0.95);
  for(let i=0;i<6;i++){
    const s=18-i*2.5;
    box(0,1.5+i*3,0,s,3,s,0xa89878,{r:0.95});
  }
  box(0,20,0,10,4,10,0xb8a878,{r:0.95});
  box(0,23,0,6,2,6,0xa89878);
  const altar=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.8,1.5,6),new THREE.MeshStandardMaterial({color:0x8a7a5a,roughness:0.85}));
  altar.position.set(0,25.8,0);addW(altar);
  sph(0,27,0,0.6,0xffcc44,0xffaa00);
  obs(0,0,15,20,'pyramid');
  for(let i=0;i<Math.max(8,Math.round(24*DEV.worldScale));i++){
    const a=i*PI*2/24;
    const r=55+Math.random()*3;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const h=8+Math.random()*5;
    cyl(x,h/2,z,0.7,0.85,h,0xc0b088,7);
    box(x,h+0.3,z,2,0.5,2,0xa89878);
    if(Math.random()<0.3)box(x+1,h+1.2,z+0.5,1.5,0.4,1.5,0xa89878);
    if(Math.random()<0.4)sph(x+0.8,h*0.3,z,0.4,0x5a7a3a,0x2a4a1a);
    obs(x,z,0.9,h,'pillar');
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2+PI/4;
    const r=25;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    box(x,2,z,4,4,2,0xb8a878,{r:0.9});
    sph(x,5,z,1.2,0xc8b888,0x000000);
    box(x,0.5,z-1.5,4,1,0.6,0xa89878);
    box(x,0.5,z+1.5,4,1,0.6,0xa89878);
    obs(x,z,2,5,'sphinx');
  }
  for(let i=0;i<8;i++){
    const a=i*PI*2/8+PI/8,r=100+Math.random()*20;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const h=10+Math.random()*6;
    box(x,h/2,z,1.5,h,1.5,0xb8a878,{r:0.9});
    sph(x,h,z,0.4,0xffcc44,0xffaa00);
    obs(x,z,1.5,h,'obelisk');
  }
  for(let i=0;i<Math.max(8,Math.round(25*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*350,z=(Math.random()-0.5)*350;
    if(Math.abs(x)<20&&Math.abs(z)<20)continue;
    const w=4+Math.random()*5,h=1.5+Math.random()*3;
    box(x,h/2,z,w,h,1.2,0xa89878,{r:0.9});
    obs(x,z,w/2,h,'wall');
  }
  for(let i=0;i<Math.max(5,Math.round(15*DEV.worldScale));i++){
    const a=i*PI*2/15,r=56;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    cyl(x,4,z,0.15,0.2,6,0x3a6a2a,5);
  }

  pad(38,0,4.5,0xffcc44);
  
  for(let a=0;a<4;a++){
    const ang=a*PI/2+PI/4;
    const rx=38+Math.cos(ang)*4.5;
    const rz=Math.sin(ang)*4.5;
    cyl(rx,1.2,rz,0.2,0.25,2.4,0xc0b088,6);
    sph(rx,2.6,rz,0.35,0xffcc44,0xffaa00);
  }
}

function buildIndustrialWorld(){
  scene.fog=new THREE.Fog(0x5a4a3a,50,350);
  ground(0x4a4038,0.95);
  for(let i=0;i<Math.max(3,Math.round(10*DEV.worldScale));i++){
    const a=i*PI*2/10+Math.random()*0.3;
    const r=70+Math.random()*70;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const w=25+Math.random()*15,d=20+Math.random()*12,h=10+Math.random()*10;
    box(x,h/2,z,w,h,d,0x5a5048,{m:0.4,r:0.7});
    const roof=new THREE.Mesh(new THREE.CylinderGeometry(0.1,w/2,3,3),new THREE.MeshStandardMaterial({color:0x3a3028,metalness:0.6,roughness:0.5}));
    roof.rotation.z=PI/2;roof.position.set(x,h+1.5,z);roof.scale.set(1,1,d/w);addW(roof);
    box(x,2,z-d/2-0.1,w*0.3,4,0.15,0x1a1a1a);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(w*0.4,1.2),new THREE.MeshBasicMaterial({color:0xffaa00,transparent:true,opacity:0.9}));
    sign.position.set(x,h-2,z-d/2-0.15);addW(sign);
    obs(x,z,Math.max(w,d)/2,h,'factory');
  }
  for(let i=0;i<Math.max(6,Math.round(20*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*300,z=(Math.random()-0.5)*300;
    if(Math.abs(x)<15&&Math.abs(z)<15)continue;
    const h=25+Math.random()*30;
    cyl(x,h/2,z,1.2,1.6,h,0x8a4a3a,7);
    cyl(x,h*0.9,z,1.3,1.3,1,0x4a3a30,7);
    for(let s=0;s<4;s++){
      const smoke=new THREE.Mesh(new THREE.SphereGeometry(1.5+s*0.5,6,4),new THREE.MeshBasicMaterial({color:0x888888,transparent:true,opacity:0.35-s*0.06}));
      smoke.position.set(x,h+2+s*2,z);addW(smoke);
    }
    obs(x,z,1.8,h,'pipe');
  }
  for(let i=0;i<6;i++){
    const a1=i*PI/3,a2=(i+1)*PI/3;
    const x1=Math.cos(a1)*80,z1=Math.sin(a1)*80;
    const x2=Math.cos(a2)*80,z2=Math.sin(a2)*80;
    const len=Math.sqrt((x2-x1)**2+(z2-z1)**2);
    const ang=Math.atan2(z2-z1,x2-x1);
    const cv=new THREE.Mesh(new THREE.BoxGeometry(len,0.8,1.2),new THREE.MeshStandardMaterial({color:0x666666,metalness:0.7,roughness:0.5}));
    cv.position.set((x1+x2)/2,12,(z1+z2)/2);cv.rotation.y=-ang;addW(cv);
  }
  for(let i=0;i<Math.max(8,Math.round(40*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*400,z=(Math.random()-0.5)*400;
    if(Math.abs(x)<15&&Math.abs(z)<15)continue;
    const c=[0xaa3333,0x3366aa,0xddaa33,0x33aa44,0x8844aa][Math.floor(Math.random()*5)];
    const container=box(x,1.3,z,6,2.6,2.5,c,{r:0.7});
    container.userData.physics='dynamic';container.userData.physicsOptions={mass:250,restitution:0.12,friction:0.75,angularDamping:0.6};
    obs(x,z,3,2.6,'container');
  }
  for(let i=-2;i<=2;i++){
    const rz=i*30;
    const rail1=new THREE.Mesh(new THREE.BoxGeometry(400,0.15,0.4),new THREE.MeshStandardMaterial({color:0x666666,metalness:0.8}));
    rail1.position.set(0,0.1,rz-0.5);addW(rail1);
    const rail2=new THREE.Mesh(new THREE.BoxGeometry(400,0.15,0.4),new THREE.MeshStandardMaterial({color:0x666666,metalness:0.8}));
    rail2.position.set(0,0.1,rz+0.5);addW(rail2);
  }
  pad(0,0,4,0xffaa00);
}

function buildBambooWorld(){
  scene.fog=new THREE.Fog(0x88a888,15,180);
  ground(0x4a5a3a,0.95);
  
  const _nBamb=Math.max(40,Math.round(220*DEV.worldScale));
  for(let i=0;i<_nBamb;i++){
    const x=(Math.random()-0.5)*220,z=(Math.random()-0.5)*220;
    if(Math.abs(x)<8&&Math.abs(z)<8)continue;
    const h=10+Math.random()*12;
    const stemColor=Math.random()<0.5?0x88aa44:0x6a8a34;
    cyl(x,h/2,z,0.14,0.18,h,stemColor,5);
    for(let l=0;l<4;l++){
      const lx=x+(Math.random()-0.5)*1.2;
      const lz=z+(Math.random()-0.5)*1.2;
      sph(lx,h-1.5-Math.random()*2.5,lz,0.7+Math.random()*0.5,0x5a8a3a,0x2a5a1a);
    }
    obs(x,z,0.5,h,'bamboo');
  }
  for(let i=0;i<Math.max(6,Math.round(20*DEV.worldScale));i++){
    const a=i*PI*2/20,r=35+Math.random()*25;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    cyl(x,0.8,z,0.4,0.5,1.6,0x6a5a4a,6);
    box(x,1.9,z,0.9,0.5,0.9,0xffcc88,{e:0xffaa44,ei:1.5});
    cone(x,2.2,z,0.7,0.6,0x4a3a2a);
    obs(x,z,0.6,2.5,'lamp');
  }


  const _pondX=32, _pondZ=-32, _pondR=10;
  const water=new THREE.Mesh(new THREE.CircleGeometry(_pondR,32),new THREE.MeshStandardMaterial({color:0x225577,transparent:true,opacity:0.85,roughness:0.05,metalness:0.6}));
  water.rotation.x=-PI/2;water.position.set(_pondX,0.06,_pondZ);addW(water)
  for(let i=0;i<20;i++){
    const a=i*PI*2/20;
    const rx=_pondX+Math.cos(a)*_pondR*1.05;
    const rz=_pondZ+Math.sin(a)*_pondR*1.05;
    cyl(rx,0.5,rz,0.06,0.08,1.0,0x5a7a3a,5);
  }
  
  for(let i=0;i<8;i++){
    const a=Math.random()*PI*2,r=Math.random()*_pondR*0.8;
    const lily=new THREE.Mesh(new THREE.CircleGeometry(0.6,8),new THREE.MeshBasicMaterial({color:0x3a8a3a,side:THREE.DoubleSide}));
    lily.rotation.x=-PI/2;
    lily.position.set(_pondX+Math.cos(a)*r,0.1,_pondZ+Math.sin(a)*r);
    addW(lily);
    if(Math.random()<0.4)sph(_pondX+Math.cos(a)*r,0.15,_pondZ+Math.sin(a)*r,0.2,0xff88cc,0xff4488);
  }
  for(let i=0;i<3;i++){
    const a=i*PI*2/3,r=45;
    const x1=Math.cos(a)*r,z1=Math.sin(a)*r;
    const x2=Math.cos(a+PI*2/3)*r,z2=Math.sin(a+PI*2/3)*r;
    const len=Math.sqrt((x2-x1)**2+(z2-z1)**2);
    const ang=Math.atan2(z2-z1,x2-x1);
    const walk=new THREE.Mesh(new THREE.BoxGeometry(len,0.2,1.2),new THREE.MeshStandardMaterial({color:0x8a6a3a,roughness:0.9}));
    walk.position.set((x1+x2)/2,3,(z1+z2)/2);walk.rotation.y=-ang;addW(walk);
    for(let j=0;j<20;j++){
      const t=j/20;
      const px=x1+(x2-x1)*t,pz=z1+(z2-z1)*t;
      cyl(px,4,pz,0.05,0.05,2,0x6a5a3a,4);
    }
  }
  for(let i=0;i<5;i++){
    const a=i*PI*2/5+PI/5,r=60;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    cyl(x,3,z,0.3,0.4,6,0x3a2a1a,6);
    for(let s=0;s<6;s++){
      sph(x+(Math.random()-0.5)*3,6+Math.random()*2,z+(Math.random()-0.5)*3,1.5+Math.random(),0xffaacc,0xff6688);
    }
    obs(x,z,1.5,8,'tree');
  }
  
  pad(0,0,4,0x00ff88);
  for(let a=0;a<4;a++){
    const ang=a*PI/2+PI/4;
    const rx=Math.cos(ang)*3.5;
    const rz=Math.sin(ang)*3.5;
    cyl(rx,1.0,rz,0.15,0.18,2,0x00ff88,6);
    sph(rx,2.2,rz,0.28,0x00ffcc,0x00ff88);
  }
}


function buildOrbitWorld(){
  scene.fog=new THREE.Fog(0x000005,200,700);
  const earth=new THREE.Mesh(new THREE.SphereGeometry(150,24,16),new THREE.MeshStandardMaterial({color:0x2255aa,roughness:0.85,emissive:0x0a1a3a,emissiveIntensity:0.5}));
  earth.position.set(0,-200,0);earth.userData.worldObject=true;scene.add(earth);
  for(let i=0;i<Math.max(6,Math.round(20*DEV.worldScale));i++){
    const a=Math.random()*PI*2,b=Math.random()*PI-PI/2;
    const r=150;
    const c=new THREE.Mesh(new THREE.SphereGeometry(10+Math.random()*8,7,5),new THREE.MeshBasicMaterial({color:0x3a6a2a}));
    c.position.set(Math.cos(a)*Math.cos(b)*r,-200+Math.sin(b)*r,Math.sin(a)*Math.cos(b)*r);
    c.scale.set(1,1,0.3);c.userData.worldObject=true;scene.add(c);
  }
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(160,20,14),new THREE.MeshBasicMaterial({color:0x4488ff,transparent:true,opacity:0.08,side:THREE.BackSide}));
  atmo.position.set(0,-200,0);atmo.userData.worldObject=true;scene.add(atmo);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(20,14,10),new THREE.MeshStandardMaterial({color:0x888888,roughness:0.9}));
  moon.position.set(-250,60,-200);moon.userData.worldObject=true;scene.add(moon);
  pad(0,0,10,0x88aaff);
  for(let i=0;i<10;i++){
    const a=i*PI/5;
    const x=Math.cos(a)*25,z=Math.sin(a)*25;
    const h=8+Math.random()*6;
    const mod=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,h,8),new THREE.MeshStandardMaterial({color:0xccddff,metalness:0.7,roughness:0.4}));
    mod.position.set(x,h/2,z);mod.castShadow=true;addW(mod);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(2.2,10,6),new THREE.MeshStandardMaterial({color:0x88aaff,metalness:0.8,emissive:0x4466cc,emissiveIntensity:0.5}));
    cap.position.set(x,h,z);cap.scale.set(1,0.7,1);addW(cap);
    const panel=new THREE.Mesh(new THREE.BoxGeometry(6,0.1,2),new THREE.MeshStandardMaterial({color:0x223344,metalness:0.9,emissive:0x0044aa,emissiveIntensity:0.3}));
    panel.position.set(x,h*0.5,z+5);panel.rotation.y=-a;addW(panel);
    obs(x,z,3,h,'module');
  }
  for(let i=0;i<10;i++){
    const a=i*PI/5;
    const len=25;
    const beam=new THREE.Mesh(new THREE.BoxGeometry(len,0.5,0.5),new THREE.MeshStandardMaterial({color:0xaabbcc,metalness:0.8}));
    beam.position.set(Math.cos(a)*len/2,4,Math.sin(a)*len/2);
    beam.rotation.y=-a;beam.castShadow=true;addW(beam);
  }
  const ring=new THREE.Mesh(new THREE.TorusGeometry(35,0.5,8,40),new THREE.MeshStandardMaterial({color:0x6688cc,metalness:0.8,emissive:0x2244aa,emissiveIntensity:0.4}));
  ring.rotation.x=PI/2;ring.position.y=10;addW(ring);



  const _nStars=Math.max(200,Math.round(500*DEV.particleScale));
  const _starPos=new Float32Array(_nStars*3);
  const _starCol=new Float32Array(_nStars*3);
  for(let i=0;i<_nStars;i++){
    _starPos[i*3]=(Math.random()-0.5)*900;
    _starPos[i*3+1]=Math.random()*400+50;
    _starPos[i*3+2]=(Math.random()-0.5)*900;
    const tint=0.7+Math.random()*0.3;
    _starCol[i*3]=tint;
    _starCol[i*3+1]=tint;
    _starCol[i*3+2]=1.0;
  }
  const _starGeo=new THREE.BufferGeometry();
  _starGeo.setAttribute('position',new THREE.BufferAttribute(_starPos,3));
  _starGeo.setAttribute('color',new THREE.BufferAttribute(_starCol,3));
  const _stars=new THREE.Points(_starGeo,new THREE.PointsMaterial({
    size:1.8,vertexColors:true,transparent:true,opacity:0.95,
    depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true
  }));
  addW(_stars);
  for(let i=0;i<Math.max(6,Math.round(30*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*250,z=(Math.random()-0.5)*250,y=5+Math.random()*50;
    const r=0.5+Math.random()*1.8;
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),new THREE.MeshStandardMaterial({color:0x888899,roughness:0.9,flatShading:true}));
    rock.position.set(x,y,z);rock.rotation.set(Math.random()*PI,Math.random()*PI,Math.random()*PI);rock.castShadow=true;
    rock.userData.physics='dynamic';rock.userData.physicsOptions={mass:5,gravityScale:0,linearDamping:0.01,angularDamping:0.05,restitution:0.35,angularVelocity:{x:(Math.random()-0.5)*0.8,y:(Math.random()-0.5)*0.8,z:(Math.random()-0.5)*0.8}};
    addW(rock);
    obs(x,z,r,5,'debris');
  }
}


function buildTrackWorld(){
  scene.fog=new THREE.Fog(0x1a1a2a,80,500);
  ground(0x1a1a1a,0.9);
  const track=new THREE.Mesh(new THREE.RingGeometry(60,90,40),new THREE.MeshStandardMaterial({color:0x2a2a2a,roughness:0.85}));
  track.rotation.x=-PI/2;track.position.set(0,0.03,0);addW(track);
  for(let s=0;s<2;s++){
    const r=s===0?60:90;
    const line=new THREE.Mesh(new THREE.RingGeometry(r-0.2,r+0.2,40),new THREE.MeshBasicMaterial({color:0xffffff}));
    line.rotation.x=-PI/2;line.position.set(0,0.05,0);addW(line);
  }
  for(let i=0;i<Math.max(12,Math.round(60*DEV.worldScale));i++){
    const a=i*PI*2/60;
    const x=Math.cos(a)*75,z=Math.sin(a)*75;
    const dash=new THREE.Mesh(new THREE.PlaneGeometry(0.4,3),new THREE.MeshBasicMaterial({color:0xffaa00}));
    dash.rotation.x=-PI/2;dash.rotation.z=-a;dash.position.set(x,0.06,z);addW(dash);
  }
  for(let i=0;i<Math.max(10,Math.round(50*DEV.worldScale));i++){
    const a=i*PI*2/50;
    const x=Math.cos(a)*93,z=Math.sin(a)*93;
    box(x,0.5,z,1.5,1,1.5,i%2===0?0xff2222:0xffffff,{e:i%2===0?0x880000:0x444444,ei:0.4});
    const x2=Math.cos(a)*57,z2=Math.sin(a)*57;
    box(x2,0.5,z2,1.5,1,1.5,i%2===0?0xff2222:0xffffff,{e:i%2===0?0x880000:0x444444,ei:0.4});
  }
window.rings=[];
const _nRings=Math.max(6,Math.round(12*DEV.worldScale));
for(let i=0;i<_nRings;i++){
    const a=i*PI*2/12;
    const x=Math.cos(a)*75,z=Math.sin(a)*75;
    const ring=torus(x,8,z,3.5,0.3,0x00ffff,0x00ffff);
    ring.rotation.y=-a+PI/2;
    window.rings.push(ring);
  }
  for(let i=0;i<8;i++){
    const a=i*PI*2/8+PI/8;
    const x=Math.cos(a)*115,z=Math.sin(a)*115;
    box(x,3,z,18,6,10,0x333344,{r:0.8});
    box(x,6.5,z,18,0.5,10,0x222233,{r:0.7});
    obs(x,z,9,6.5,'stand');
  }
  for(let i=0;i<8;i++){
    const a=i*PI*2/8;
    const x=Math.cos(a)*105,z=Math.sin(a)*105;
    cyl(x,12,z,0.4,0.5,24,0x333333,6);
    for(let s=0;s<4;s++){
      const a2=s*PI/2;
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(1,1,0.3),new THREE.MeshBasicMaterial({color:0xffffee}));
      lamp.position.set(x+Math.cos(a2)*0.8,25,z+Math.sin(a2)*0.8);addW(lamp);
    }
    obs(x,z,1,24,'tower');
  }
  for(let i=0;i<6;i++){
    const a=i*PI/3+PI/6;
    const x=Math.cos(a)*125,z=Math.sin(a)*125;
    box(x,8,z,12,4,0.3,[0xff2222,0x22ff44,0x2244ff,0xffff22,0xff22ff,0x22ffff][i],{e:[0x880000,0x228800,0x222288,0x888800,0x880088,0x008888][i],ei:0.8});
  }

  pad(0,0,4,0x00ff00);
  pad(60,0,4,0x00ffcc);

  for(let a=0;a<4;a++){
    const ang=a*PI/2+PI/4;
    const rx=60+Math.cos(ang)*3.5;
    const rz=Math.sin(ang)*3.5;
    cyl(rx,0.8,rz,0.15,0.18,1.6,0x00ffcc,6);
  }
}


function buildOceanWorld(){
  scene.fog=new THREE.Fog(0x88aacc,80,500);
  ground(0x1a3a5a,0.85);
  const seaGeo=new THREE.PlaneGeometry(WORLD_SIZE,WORLD_SIZE,60,60);
  const sea=new THREE.Mesh(seaGeo,new THREE.MeshStandardMaterial({color:0x2a6699,roughness:0.15,metalness:0.65,transparent:true,opacity:0.9}));
  sea.rotation.x=-PI/2;sea.position.set(0,0.05,0);
  const posAttr=sea.geometry.attributes.position;
  for(let i=0;i<posAttr.count;i++){
    const x=posAttr.getX(i),y=posAttr.getY(i);
    posAttr.setZ(i,Math.sin(x*0.08)*Math.cos(y*0.12)*1.8+Math.sin(x*0.25+y*0.15)*0.6);
  }
  posAttr.needsUpdate=true;addW(sea);
  for(let i=0;i<Math.max(4,Math.round(12*DEV.worldScale));i++){
    const a=i*PI*2/12+Math.random()*0.3;
    const r=60+Math.random()*200;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const h=14+Math.random()*12;
    for(let s=0;s<4;s++){
      const sx=Math.cos(s*PI/2)*4,sz=Math.sin(s*PI/2)*4;
      cyl(x+sx,h/2,z+sz,0.5,0.6,h,0x4a4a4a,6);
    }
    box(x,h,z,12,1,12,0x555566,{m:0.6,r:0.5});
    box(x,h+0.7,z,10,0.6,10,0x666677,{m:0.6});
    cyl(x,h+5,z,0.5,0.7,9,0x333344,6);
    const flame=sph(x,h+10,z,1.2,0xff6600,0xff4400);
    flame.material.emissiveIntensity=2.5;
    cyl(x+5,h+2,z+3,1.5,1.5,3,0xaa3333,8).rotation.z=PI/2;
    obs(x,z,8,h,'platform');
  }
  for(let i=0;i<Math.max(8,Math.round(40*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*550,z=(Math.random()-0.5)*550;
    if(Math.abs(x)<25&&Math.abs(z)<25)continue;
    const b=sph(x,1,z,0.9,i%2===0?0xff2222:0xffaa22,i%2===0?0xff0000:0xff8800);
    b.userData.physics='solid';b.userData.physicsOptions={solid:true};
    b.material.emissiveIntensity=2.2;
  }
  const shipX=80,shipZ=-60;
  box(shipX,3,shipZ,12,4,40,0xffffff,{r:0.7});
  box(shipX,8,shipZ,10,5,30,0xeeeeff);
  box(shipX,12,shipZ,8,3,20,0xddddff);
  for(let i=0;i<3;i++){
    cyl(shipX,14,shipZ-8+i*8,0.8,0.9,3,0x666666,6);
    sph(shipX,16,shipZ-8+i*8,0.4,0x888888);
  }
  obs(shipX,shipZ,7,15,'ship');
  for(let i=0;i<Math.max(5,Math.round(20*DEV.worldScale));i++){
    const x=(Math.random()-0.5)*400,z=(Math.random()-0.5)*400;
    if(Math.abs(x)<30&&Math.abs(z)<30)continue;
    const h=2+Math.random()*4;
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.5,h>3?1:0),new THREE.MeshStandardMaterial({color:0x6a5a4a,roughness:0.9,flatShading:true}));
    rock.position.set(x,-h/2+0.5,z);rock.userData.physics='none';addW(rock);
    obs(x,z,1.5,h,'reef');
  }
  const lh=25;
  cyl(150,12.5,-150,1.8,2.5,lh,0xffffff,8);
  cyl(150,24.5,-150,1.9,1.9,3,0xff2222,8);
  const beacon=sph(150,26,-150,1.5,0xffff88,0xffff00);
  beacon.material.emissiveIntensity=2.5;
  obs(150,-150,2.5,26,'lighthouse');
  box(-100,2,100,4,2,10,0x8a6a3a,{r:0.8});
  cyl(-100,5,100,0.3,0.3,6,0x3a2a1a,5);
  obs(-100,100,3,4,'boat');



  for(let a=0;a<4;a++){
    const ang=a*PI/2+PI/4;
    const ox=Math.cos(ang)*3.2;
    const oz=Math.sin(ang)*3.2;

    cyl(ox,1.5,oz,0.18,0.22,3,0x556677,6);
    sph(ox,0.15,oz,0.35,0x334455,0x001a33);
  }

  const _rimGeo=new THREE.TorusGeometry(3.1,0.12,8,24);
  const _rimMat=new THREE.MeshStandardMaterial({color:0x00aaff,emissive:0x0066aa,emissiveIntensity:1.2,transparent:true,opacity:0.9});
  const _rim=new THREE.Mesh(_rimGeo,_rimMat);
  _rim.rotation.x=PI/2;_rim.position.set(0,3.1,0);addW(_rim);
  pad(0,3,3,0x00aaff);
}


function buildArenaWorld(){
  scene.fog=new THREE.Fog(0x08001a,60,400);
  ground(0x0a0018,0.9);
  for(let i=-10;i<=10;i++){
    const gx=new THREE.Mesh(new THREE.PlaneGeometry(0.2,WORLD_SIZE),new THREE.MeshBasicMaterial({color:0x4400aa}));
    gx.rotation.x=-PI/2;gx.position.set(i*20,0.03,0);addW(gx);
    const gz=new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE,0.2),new THREE.MeshBasicMaterial({color:0x4400aa}));
    gz.rotation.x=-PI/2;gz.position.set(0,0.03,i*20);addW(gz);
  }
  const portalColors=[0xff00ff,0x00ffff,0x00ff88,0xffaa00,0xff0066,0x8800ff];
  for(let i=0;i<6;i++){
    const a=i*PI/3;
    const x=Math.cos(a)*55,z=Math.sin(a)*55;
    const portal=torus(x,10,z,5,0.6,portalColors[i],portalColors[i]);
    portal.material.emissiveIntensity=2.2;
    portal.rotation.y=-a+PI/2;
    const inner=torus(x,10,z,3.5,0.15,portalColors[i],portalColors[i]);
    inner.rotation.y=-a+PI/2;addW(inner);
    obs(x,z,5,20,'portal');
  }
  for(let i=0;i<Math.max(5,Math.round(16*DEV.worldScale));i++){
    const a=i*PI*2/16+PI/16;
    const r=90+Math.random()*15;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const h=18+Math.random()*20;
    const st=new THREE.Mesh(new THREE.BoxGeometry(1.8,h,1.8),new THREE.MeshStandardMaterial({color:0x1a0033,emissive:0x4400aa,emissiveIntensity:1.0,metalness:0.5,roughness:0.4}));
    st.position.set(x,h/2,z);st.castShadow=true;addW(st);
    sph(x,h+0.5,z,0.6,0xff00ff,0xff00ff);
    obs(x,z,1.8,h,'obelisk');
  }
  
  for(let i=0;i<Math.max(5,Math.round(20*DEV.worldScale));i++){
    const a=Math.random()*PI*2,r=30+Math.random()*90;
    const x=Math.cos(a)*r,z=Math.sin(a)*r,y=8+Math.random()*45;
    const ring=torus(x,y,z,2+Math.random(),0.15,0x8800ff,0x8800ff);
    ring.rotation.x=Math.random()*PI;ring.rotation.y=Math.random()*PI;
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6,r=70;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    for(let s=0;s<3;s++){
      const ang=s*PI*2/3;
      const arm=new THREE.Mesh(new THREE.BoxGeometry(8,0.4,0.8),new THREE.MeshStandardMaterial({color:0x00ffcc,emissive:0x00ffcc,emissiveIntensity:1.2}));
      arm.position.set(x+Math.cos(ang)*4,15,z+Math.sin(ang)*4);
      arm.rotation.y=-ang;addW(arm);
    }
    const hub=sph(x,15,z,1.5,0x00ffcc,0x00ffcc);
    hub.material.emissiveIntensity=2;
  }
  const base=new THREE.Mesh(new THREE.CylinderGeometry(8,10,2,20),new THREE.MeshStandardMaterial({color:0x220044,emissive:0x4400aa,emissiveIntensity:0.5,metalness:0.7}));
  base.position.set(0,1,0);base.castShadow=true;addW(base);
  const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(3,0),new THREE.MeshStandardMaterial({color:0xff00ff,emissive:0xff00ff,emissiveIntensity:2.5,metalness:0.9,roughness:0.1}));
  crystal.position.set(0,8,0);addW(crystal);
  
  pad(0,0,4,0xff00ff);
  pad(15,15,4,0xff66ff);
  
  for(let a=0;a<4;a++){
    const ang=a*PI/2+PI/4;
    const rx=15+Math.cos(ang)*4.5;
    const rz=15+Math.sin(ang)*4.5;
    const b=sph(rx,2,rz,0.5,0xff44ff,0xff00ff);
    b.material.emissiveIntensity=2.5;
    cyl(rx,1,rz,0.15,0.2,2,0x1a0033,5);
  }
}


function buildTutorialWorld(){
  scene.fog=new THREE.Fog(0x8faabd,140,900);
  ground(0x405a6a,0.9);pad(0,0,3,0x002244);
  loopRing(8,18,(x,z,a,i)=>{
    const t=new THREE.Mesh(new THREE.CylinderGeometry(1.8,1.8,0.15,16),new THREE.MeshStandardMaterial({color:i%2===0?0x00ff88:0x00aaff,emissive:i%2===0?0x006644:0x004466,emissiveIntensity:0.6}));
    t.position.set(x,0.1,z);t.userData.physics='none';addW(t);
  });
  for(let h=5;h<=30;h+=5){
    cyl(30,h/2,0,0.08,0.08,h,0x88ff88,5);
    box(30,h,0,1,0.5,1,0xaaffaa,{e:0x44ff44,ei:1});
  }
  [[10,10],[-10,10],[10,-10],[-10,-10]].forEach(([x,z])=>{
    cone(x,0,z,0.8,1.5,0xff8800);obs(x,z,0.8,1.5,'cone');
  });
}
function buildLabWorld(){
  scene.fog=new THREE.Fog(0xffffff,100,400);
  ground(0xf0f0f0,0.85);pad(0,0,3,0x004488);
  const heights=[2,4,6,8,10,12,15,18,22,26];
  heights.forEach((h,i)=>{
    cyl(-25+i*5,h/2,-25,0.3,0.3,h,0x667788,6);
    sph(-25+i*5,h,-25,0.4,0xffaa00,0xffaa00);
    obs(-25+i*5,-25,0.4,h,'tower');
  });
  for(let i=0;i<12;i++){
    const a=i*PI*2/12,x=Math.cos(a)*45,z=Math.sin(a)*45;
    const col=[0xff4444,0x44ff44,0x4444ff,0xffff44][i%4];
    cyl(x,1.5,z,0.5,0.7,3,col,6);obs(x,z,0.7,3,'pylon');
  }
}
function buildGhostWorld(){
  scene.fog=new THREE.Fog(0xc8d4e0,80,300);
  ground(0x9a9aa8,0.9);pad(0,0,3,0x442244);
  loopRing(12,40,(x,z)=>{
    cone(x,0,z,0.5,1.5,0xff8800);obs(x,z,0.5,1.5,'cone');
    const b=sph(x,3,z,0.4,0xffaa00,0xff6600);b.material.emissiveIntensity=1.5;
  });
  loopRing(6,80,(x,z,a,i)=>{
    cyl(x,4,z,0.3,0.4,8,0x444466,6);
    const c=[0xff0000,0x00ff00,0x00ffff,0xffff00,0xff00ff,0xffffff][i];
    box(x,8.5,z,1.2,1.2,1.2,c,{e:c,ei:1.3});
    obs(x,z,1,8,'pillar');
  });
}
function buildCoastWorld(){
  scene.fog=new THREE.Fog(0xddeeff,60,400);
  ground(0xd6c69a,1.0);pad(0,0,3,0x224466);
  const ocean=new THREE.Mesh(new THREE.PlaneGeometry(400,WORLD_SIZE),new THREE.MeshStandardMaterial({color:0x2266aa,transparent:true,opacity:0.85,roughness:0.05,metalness:0.7}));
  ocean.rotation.x=-PI/2;ocean.position.set(-300,0.04,0);addW(ocean);
  const _nT=Math.max(4,Math.round(14*DEV.worldScale));
  for(let i=0;i<_nT;i++){
    const a=i*PI*2/14+Math.random()*0.3;
    const r=80+Math.random()*60;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    cyl(x,8,z,0.6,1.0,16,0xf0f0f0,6);
    for(let b=0;b<3;b++){
      const ang=b*PI*2/3;
      box(x+Math.cos(ang)*4,16+Math.sin(ang)*4,z,1,8,0.3,0xe8e8e8);
    }
    obs(x,z,1.5,16,'tower');
  }
}

let _infWalls=[];    
function buildInfiniteTrackWorld(){
  _infWalls=[];
  scene.fog=new THREE.Fog(0x080020,60,300);
  ground(0x050510,0.95);
  for(let i=0;i<Math.max(30,Math.round(200*DEV.worldScale));i++){
    const pz=-i*30;
    const g=new THREE.Mesh(new THREE.PlaneGeometry(30,0.5),new THREE.MeshBasicMaterial({color:i%2===0?0x00ffff:0xff00ff}));
    g.rotation.x=-PI/2;g.position.set(0,0.03,pz);addW(g);
  }
  
  const _nWl=Math.max(15,Math.round(80*DEV.worldScale));
  const _wallGeo=_geo('infwall',()=>new THREE.BoxGeometry(2,20,28));
  const _wallMatL=_mat('infwallL',{color:0x111133,emissive:0x001166,emissiveIntensity:0.5});
  const _wallMatR=_mat('infwallR',{color:0x111133,emissive:0x660033,emissiveIntensity:0.5});
  for(let side=-1;side<=1;side+=2)for(let i=0;i<_nWl;i++){
    const pz=-i*30,h=20;
    const wall=new THREE.Mesh(_wallGeo,side<0?_wallMatL:_wallMatR);
    wall.position.set(side*20,h/2,pz);wall.userData.worldObject=true;scene.add(wall);
    obs(side*20,pz-10,2,h,'wall');
    obs(side*20,pz,2,h,'wall');
    obs(side*20,pz+10,2,h,'wall');
  }
}


const WORLD_BUILDERS={
  neon:buildNeonWorld,islands:buildIslandsWorld,canyon:buildCanyonWorld,
  volcano:buildVolcanoWorld,arctic:buildArcticWorld,ruins:buildRuinsWorld,
  industrial:buildIndustrialWorld,bamboo:buildBambooWorld,orbit:buildOrbitWorld,
  track:buildTrackWorld,ocean:buildOceanWorld,arena:buildArenaWorld,
  tutorial:buildTutorialWorld,physicsLab:buildLabWorld,ghost:buildGhostWorld,
  coast:buildCoastWorld,        
  physicsQuiz:buildInfiniteTrackWorld
};
function createWorld(name){
  clearWorld();
  const b=WORLD_BUILDERS[name]||WORLD_BUILDERS.neon;
  b();
  createGodRays();
  if(name==='physicsQuiz')buildInfiniteRings();
  
  if(!['orbit','arena','physicsQuiz','tutorial','physicsLab','ghost'].includes(name)){
    addCompassTowers();
  }
  rebuildSolidPhysics();
}



function addCompassTowers(){
  const R=520;   
  const H=35;    
  const towers=[
    {x:0,   z:-R, letter:'С', color:'#ff4444'},   
    {x:0,   z: R, letter:'Ю', color:'#4a9eff'},   
    {x: R,  z:0,  letter:'В', color:'#ffcc44'},   
    {x:-R,  z:0,  letter:'З', color:'#00ff88'}    
  ];
  towers.forEach(t=>{

    const base=_geo('compassBase',()=>new THREE.CylinderGeometry(4,5,3,8));
    const baseMat=_mat('compassBaseMat',{color:0x222230,metalness:0.6,roughness:0.5});
    const baseMesh=new THREE.Mesh(base,baseMat);
    baseMesh.position.set(t.x,1.5,t.z);
    addW(baseMesh);


    const col=_geo('compassCol',()=>new THREE.CylinderGeometry(1.2,1.5,H,8));
    const colMat=_mat('compassColMat',{color:0x1a1a28,metalness:0.7,roughness:0.4});
    const colMesh=new THREE.Mesh(col,colMat);
    colMesh.position.set(t.x,H/2+3,t.z);
    colMesh.castShadow=true;
    addW(colMesh);


    const ringGeo=_geo('compassRing',()=>new THREE.TorusGeometry(3,0.3,8,24));
    const ringMat=new THREE.MeshStandardMaterial({color:t.color,emissive:t.color,emissiveIntensity:2.0,transparent:true,opacity:0.9});
    const ring=new THREE.Mesh(ringGeo,ringMat);
    ring.rotation.x=Math.PI/2;
    ring.position.set(t.x,H+4,t.z);
    addW(ring);


    const letter=makeTextSprite(t.letter,{
      color:t.color,
      border:t.color,
      size:256,
      scale:14
    });
    letter.position.set(t.x,H+18,t.z);
    scene.add(letter);


    const letter2=makeTextSprite(t.letter,{
      color:t.color,
      border:t.color,
      size:256,
      scale:10
    });
    letter2.position.set(t.x,H+8,t.z);
    scene.add(letter2);
  });
}



const SCENE_ALIAS={
  free:{world:'islands',tag:'🌍 Свободный полёт'},
  rings:{world:'track',tag:'🏁 Гонка через кольца'},
  obstacles:{world:'bamboo',tag:'🌲 Лес с препятствиями'},
  landing:{world:'ruins',tag:'🛬 Точная посадка'},
  freeWind:{world:'coast',tag:'💨 Полёт с ветром'},
  delivery:{world:'industrial',tag:'🚚 Доставка груза'},
  rescue:{world:'arctic',tag:'🆘 Поиск и спасение'},
  follow:{world:'neon',tag:'👁 Follow me'}
};
function resolveScene(name){
  if(SCENE_ALIAS[name])return SCENE_ALIAS[name].world;
  return name;
}

const LESSONS=[];
(function(){
  const D=[
    ['1. Взлёт 3 м','Поднимитесь на 3 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=3],
    ['2. Висение 3 м','3 ± 0.3 м 5 с.',{x:0,y:3,z:0},p=>Math.abs(p.pos.y-3)<0.3,5],
    ['3. Взлёт 10 м','На 10 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=10],
    ['4. Висение 10 м','10 ± 0.5 м 5 с.',{x:0,y:10,z:0},p=>Math.abs(p.pos.y-10)<0.5,5],
    ['5. Снижение','С 10 до 5 м.',{x:0,y:10,z:0},p=>p.pos.y<5.5&&p.vel.y>-1.5],
    ['6. Точная посадка','Сядьте в (0,0).',{x:0,y:5,z:0},p=>p.pos.length()<1&&p.pos.y<0.5&&p.vel.length()<1],
    ['7. Посадка (5,5)','В (5,5).',{x:0,y:5,z:0},p=>{const dx=p.pos.x-5,dz=p.pos.z-5;return Math.sqrt(dx*dx+dz*dz)<1.5&&p.pos.y<0.5&&p.vel.length()<1}],
    ['8. Взлёт 20 м','На 20 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=20],
    ['9. Висение 20 м','20 ± 0.5 м 5 с.',{x:0,y:20,z:0},p=>Math.abs(p.pos.y-20)<0.5,5],
    ['10. Взлёт 30 м','На 30 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=30],
    ['11. Спуск в 0','Сядьте из 30 м.',{x:0,y:30,z:0},p=>p.pos.y<0.5&&p.vel.length()<1],
    ['12. Плавный подъём','10 м за 20 с.',{x:0,y:0.5,z:0},p=>Math.abs(p.pos.y-10)<0.5,20],
    ['13. Посадка (10,0)','В (10,0).',{x:0,y:5,z:0},p=>{const dx=p.pos.x-10,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<1.5&&p.pos.y<0.5&&p.vel.length()<1}],
    ['14. Посадка (0,-10)','В (0,-10).',{x:0,y:5,z:0},p=>{const dx=p.pos.x,dz=p.pos.z+10;return Math.sqrt(dx*dx+dz*dz)<1.5&&p.pos.y<0.5&&p.vel.length()<1}],
    ['15. Восстановление','Сброс (R) и взлёт на 5 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=5],
    ['16. Вперёд 5 м','W.',{x:0,y:5,z:0},p=>p.pos.z<=-5],
    ['17. Вперёд 15 м','W дольше.',{x:0,y:5,z:0},p=>p.pos.z<=-15],
    ['18. Назад 10 м','S.',{x:0,y:5,z:0},p=>p.pos.z>=10],
    ['19. Вправо 8 м','D.',{x:0,y:5,z:0},p=>p.pos.x>=8],
    ['20. Влево 8 м','A.',{x:0,y:5,z:0},p=>p.pos.x<=-8],
    ['21. Вперёд 30 м','W.',{x:0,y:10,z:0},p=>p.pos.z<=-30],
    ['22. Назад 30 м','S.',{x:0,y:10,z:0},p=>p.pos.z>=30],
    ['23. Вправо 20 м','D.',{x:0,y:8,z:0},p=>p.pos.x>=20],
    ['24. Влево 20 м','A.',{x:0,y:8,z:0},p=>p.pos.x<=-20],
    ['25. Диагональ','(10,10).',{x:0,y:5,z:0},p=>{const dx=p.pos.x-10,dz=p.pos.z-10;return Math.sqrt(dx*dx+dz*dz)<2}],
    ['26. Диагональ назад','(-10,-10).',{x:0,y:5,z:0},p=>{const dx=p.pos.x+10,dz=p.pos.z+10;return Math.sqrt(dx*dx+dz*dz)<2}],
    ['27. Точка (20,-20)','Долёт.',{x:0,y:8,z:0},p=>{const dx=p.pos.x-20,dz=p.pos.z+20;return Math.sqrt(dx*dx+dz*dz)<2}],
    ['28. Точка (-20,20)','Долёт.',{x:0,y:8,z:0},p=>{const dx=p.pos.x+20,dz=p.pos.z-20;return Math.sqrt(dx*dx+dz*dz)<2}],
    ['29. Квадрат 10','Облёт.',{x:0,y:8,z:0},null],
    ['30. Квадрат 20','Облёт.',{x:0,y:10,z:0},null],
    ['31. Поворот 45°','Влево.',{x:0,y:5,z:0},p=>Math.abs(p.euler.y-PI/4)<0.15,3],
    ['32. Поворот 90° влево','A.',{x:0,y:5,z:0},p=>Math.abs(p.euler.y-PI/2)<0.15,3],
    ['33. Поворот 90° вправо','D.',{x:0,y:5,z:0},p=>Math.abs(p.euler.y+PI/2)<0.15,3],
    ['34. Разворот 180°','A.',{x:0,y:5,z:0},p=>Math.abs(Math.abs(p.euler.y)-PI)<0.2,3],
    ['35. Полный круг','360°.',{x:0,y:5,z:0},null,5],
    ['36. Восьмёрка','Через (±8,0).',{x:-8,y:8,z:0},null],
    ['37. Круг 10','R=10.',{x:10,y:8,z:0},null],
    ['38. Круг 20','R=20.',{x:20,y:10,z:0},null],
    ['39. Восьмёрка 15','R=15.',{x:-15,y:10,z:0},null],
    ['40. Двойная восьмёрка','Два прохода.',{x:-15,y:10,z:0},null],
    ['41. Спираль вверх','5->25 м.',{x:10,y:5,z:0},null],
    ['42. Спираль вниз','25->5 м.',{x:10,y:25,z:0},null],
    ['43. Треугольник','3 точки.',{x:0,y:8,z:0},null],
    ['44. Ромб','4 точки.',{x:0,y:8,z:0},null],
    ['45. Змейка','5 проходов.',{x:0,y:8,z:0},null],
    ['46. Точное (5,5,-5)','±0.5 м.',{x:0,y:8,z:0},p=>{const dx=p.pos.x-5,dy=p.pos.y-5,dz=p.pos.z+5;return Math.sqrt(dx*dx+dy*dy+dz*dz)<0.5}],
    ['47. Ховер 15 м','15 ± 1 м 10 с.',{x:0,y:15,z:0},p=>Math.abs(p.pos.y-15)<1,10],
    ['48. Ховер 25 м','25 ± 1 м 10 с.',{x:0,y:25,z:0},p=>Math.abs(p.pos.y-25)<1,10],
    ['49. Ховер 30 м','30 ± 0.5 м 15 с.',{x:0,y:30,z:0},p=>Math.abs(p.pos.y-30)<0.5,15],
    ['50. Точная (10,0)','±0.5 м.',{x:5,y:8,z:0},p=>{const dx=p.pos.x-10,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<0.5&&p.pos.y<0.4&&p.vel.length()<0.5}],
    ['51. Точная (0,10)','±0.5 м.',{x:0,y:8,z:5},p=>{const dx=p.pos.x,dz=p.pos.z-10;return Math.sqrt(dx*dx+dz*dz)<0.5&&p.pos.y<0.4&&p.vel.length()<0.5}],
    ['52. Долгий ховер','8 ± 0.5 м 30 с.',{x:0,y:8,z:0},p=>Math.abs(p.pos.y-8)<0.5,30],
    ['53. Точное 12 м','12 ± 0.2 м 8 с.',{x:0,y:12,z:0},p=>Math.abs(p.pos.y-12)<0.2,8],
    ['54. Квадрат 20','4 точки 20 м.',{x:0,y:10,z:0},null],
    ['55. Через (5,10,-5)','Точка.',{x:0,y:5,z:0},p=>{const dx=p.pos.x-5,dy=p.pos.y-10,dz=p.pos.z+5;return Math.sqrt(dx*dx+dy*dy+dz*dz)<1.5}],
    ['56. Тоннель','Пролёт.',{x:0,y:5,z:0},null],
    ['57. Медленный подъём','20 м за 60 с.',{x:0,y:0.5,z:0},p=>Math.abs(p.pos.y-20)<0.5,60],
    ['58. Быстрый подъём','На 40 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=40],
    ['59. Парение 40 м','40 ± 1 м 10 с.',{x:0,y:40,z:0},p=>Math.abs(p.pos.y-40)<1,10],
    ['60. Парение 50 м','50 ± 1 м 10 с.',{x:0,y:50,z:0},p=>Math.abs(p.pos.y-50)<1,10],
    ['61. Долёт (100,20,0)','Точка.',{x:0,y:15,z:0},p=>{const dx=p.pos.x-100,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<5}],
    ['62. Долёт (0,20,100)','Точка.',{x:0,y:15,z:0},p=>{const dx=p.pos.x,dz=p.pos.z-100;return Math.sqrt(dx*dx+dz*dz)<5}],
    ['63. Долёт (-100,20,0)','Точка.',{x:0,y:15,z:0},p=>{const dx=p.pos.x+100,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<5}],
    ['64. Долёт (0,20,-100)','Точка.',{x:0,y:15,z:0},p=>{const dx=p.pos.x,dz=p.pos.z+100;return Math.sqrt(dx*dx+dz*dz)<5}],
    ['65. Долёт (200,30,0)','Точка.',{x:0,y:20,z:0},p=>{const dx=p.pos.x-200,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<10}],
    ['66. К озеру','(-200,20,200).',{x:0,y:20,z:0},p=>{const dx=p.pos.x+200,dz=p.pos.z-200;return Math.sqrt(dx*dx+dz*dz)<30}],
    ['67. Остров','Сядьте на остров.',{x:-200,y:30,z:200},p=>{const dx=p.pos.x+200,dz=p.pos.z-200;return Math.sqrt(dx*dx+dz*dz)<10&&p.pos.y<5&&p.vel.length()<1.5}],
    ['68. К горам','(-300,80,-300).',{x:0,y:30,z:0},p=>{const dx=p.pos.x+300,dz=p.pos.z+300;return Math.sqrt(dx*dx+dz*dz)<40}],
    ['69. К городу','(200,60,200).',{x:0,y:30,z:0},p=>{const dx=p.pos.x-200,dz=p.pos.z-200;return Math.sqrt(dx*dx+dz*dz)<40}],
    ['70. Маршрут-4','Точки.',{x:0,y:30,z:0},null],
    ['71. Маршрут-крест','Крест.',{x:0,y:30,z:0},null],
    ['72. Зигзаг','5 раз.',{x:0,y:30,z:0},null],
    ['73. Дальний 500','500 м.',{x:0,y:30,z:0},p=>p.pos.z<=-500],
    ['74. Дальний 800','800 м.',{x:0,y:40,z:0},p=>p.pos.z<=-800],
    ['75. Возврат','С 500 м.',{x:0,y:30,z:-500},p=>p.pos.length()<10],
    ['76. Облёт препятствий','Пролёт.',{x:0,y:15,z:0},null],
    ['77. Посадка в лес','Между деревьями.',{x:0,y:15,z:0},p=>p.pos.y<0.5&&p.vel.length()<0.5],
    ['78. Зависание 30 с','Ховер.',{x:0,y:10,z:0},p=>p.vel.length()<0.5,30],
    ['79. Тангаж 30°','Вперёд.',{x:0,y:10,z:0},p=>p.euler.x<-0.4,2],
    ['80. Крен 30°','Наклон.',{x:0,y:10,z:0},p=>Math.abs(p.euler.z)>0.4,2],
    ['81. Обратный 100','Назад.',{x:0,y:20,z:0},p=>p.pos.z>=100],
    ['82. Спираль 3 об','Вверх.',{x:0,y:5,z:0},null],
    ['83. Спираль вниз','Вниз.',{x:0,y:30,z:0},null],
    ['84. Ховер 5 м 60 с','Ховер.',{x:0,y:5,z:0},p=>Math.abs(p.pos.y-5)<0.3,60],
    ['85. Быстрая посадка','10 с.',{x:0,y:50,z:0},p=>p.pos.y<0.5&&p.vel.length()<1,10],
    ['86. Пикирование','50->5.',{x:0,y:50,z:0},p=>p.pos.y<5],
    ['87. Кабрирование','5->50.',{x:0,y:5,z:0},p=>p.pos.y>=50],
    ['88. Точка в воздухе','(100,50,100).',{x:0,y:30,z:0},p=>{const dx=p.pos.x-100,dy=p.pos.y-50,dz=p.pos.z-100;return Math.sqrt(dx*dx+dy*dy+dz*dz)<2}],
    ['89. Follow 30 с','Машина.',{x:0,y:20,z:0},null],
    ['90. Ветровой полёт','Против ветра.',{x:0,y:20,z:0},null],
    ['91. Марафон 1 км','1000 м.',{x:0,y:30,z:0},p=>p.pos.length()>1000],
    ['92. Высота 100','Наберите 100.',{x:0,y:30,z:0},p=>p.pos.y>=100],
    ['93. Парение 100','100 ± 2 м 10 с.',{x:0,y:100,z:0},p=>Math.abs(p.pos.y-100)<2,10],
    ['94. Спуск 100','До 5 м.',{x:0,y:100,z:0},p=>p.pos.y<5],
    ['95. Круг 50','R=50.',{x:50,y:20,z:0},null],
    ['96. Восьмёрка 25','R=25.',{x:-25,y:20,z:0},null],
    ['97. Мастерство','Все фигуры.',{x:0,y:20,z:0},null],
    ['98. Точностный','5 точек.',{x:0,y:20,z:0},null],
    ['99. Экстрим','Лес + посадка.',{x:0,y:20,z:0},null],
    ['100. ФИНАЛ-1','Город->озеро->старт.',{x:0,y:0.5,z:0},null],
    ['101. Обратный ховер','Ховер вверх ногами.',{x:0,y:15,z:0},p=>p.vel.length()<0.5,5],
    ['102. Крен 45°','Крен 45°.',{x:0,y:12,z:0},p=>Math.abs(p.euler.z)>0.7,2],
    ['103. Тангаж 45°','Тангаж 45°.',{x:0,y:12,z:0},p=>Math.abs(p.euler.x)>0.7,2],
    ['104. Медленный поворот','360° за 15 с.',{x:0,y:10,z:0},null,15],
    ['105. Спираль 5 об','Спираль вверх 5 об.',{x:0,y:5,z:0},null],
    ['106. Восьмёрка 30','R=30.',{x:-30,y:20,z:0},null],
    ['107. Двойная спираль','Спираль вверх-вниз.',{x:0,y:5,z:0},null],
    ['108. Скалолазание','Взлёт на 80 м.',{x:0,y:0.5,z:0},p=>p.pos.y>=80],
    ['109. Быстрое пике','80->5 за 5 с.',{x:0,y:80,z:0},p=>p.pos.y<5&&p.vel.y>-10,5],
    ['110. Точка (150,50,0)','Долёт.',{x:0,y:40,z:0},p=>{const dx=p.pos.x-150,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<8}],
    ['111. Кольцо вокруг озера','Облёт озера.',{x:-200,y:40,z:200},null],
    ['112. Точка (0,60,-200)','Долёт.',{x:0,y:40,z:0},p=>{const dx=p.pos.x,dz=p.pos.z+200;return Math.sqrt(dx*dx+dz*dz)<10}],
    ['113. Двойной подъём','20->40 м за 30 с.',{x:0,y:0.5,z:0},p=>p.pos.y>=40,30],
    ['114. Узкий проход','Пролёт между скал.',{x:0,y:20,z:0},null],
    ['115. Ховер 60 м','60 ± 1 м 20 с.',{x:0,y:60,z:0},p=>Math.abs(p.pos.y-60)<1,20],
    ['116. Удержание курса','Курс 30 с.',{x:0,y:20,z:0},null,30],
    ['117. Квадрат 5×5','5×5 на 20 м.',{x:0,y:20,z:0},null],
    ['118. Змейка 100','Змейка 10 проходов.',{x:0,y:25,z:0},null],
    ['119. Тройная восьмёрка','3 восьмёрки.',{x:-20,y:25,z:0},null],
    ['120. Точка 2','(150,75,-150).',{x:0,y:40,z:0},p=>{const dx=p.pos.x-150,dy=p.pos.y-75,dz=p.pos.z+150;return Math.sqrt(dx*dx+dy*dy+dz*dz)<3}],
    ['121. Спуск 80->20','Медленный спуск.',{x:0,y:80,z:0},p=>Math.abs(p.pos.y-20)<1,3],
    ['122. Скалолазание 150','На 150 м.',{x:0,y:40,z:0},p=>p.pos.y>=150],
    ['123. Ховер 150 м','150 ± 2 м 10 с.',{x:0,y:150,z:0},p=>Math.abs(p.pos.y-150)<2,10],
    ['124. Пике 150->30','Быстрый спуск.',{x:0,y:150,z:0},p=>Math.abs(p.pos.y-30)<2,2],
    ['125. Дальний 500','500 м.',{x:0,y:50,z:0},p=>p.pos.z<=-500],
    ['126. Марафон 2 км','2000 м.',{x:0,y:60,z:0},p=>p.pos.length()>2000],
    ['127. Вокруг света','Облёт мира.',{x:150,y:60,z:0},null],
    ['128. Восьмёрка 50','R=50.',{x:-50,y:40,z:0},null],
    ['129. Спираль 8 об','8 оборотов.',{x:0,y:5,z:0},null],
    ['130. Точная (100,80,100)','±1 м.',{x:0,y:50,z:0},p=>{const dx=p.pos.x-100,dy=p.pos.y-80,dz=p.pos.z-100;return Math.sqrt(dx*dx+dy*dy+dz*dz)<1}],
    ['131. Резкий вираж','Поворот 180° на скорости.',{x:0,y:30,z:0},null],
    ['132. Бочка','360° по крену.',{x:0,y:50,z:0},null],
    ['133. Мёртвая петля','Петля в верт. плоскости.',{x:0,y:30,z:0},null],
    ['134. Разгон до 25 м/с','Разгон.',{x:0,y:20,z:0},p=>p.vel.length()>25,2],
    ['135. Разгон до 35 м/с','Макс. скорость.',{x:0,y:20,z:0},p=>p.vel.length()>35,2],
    ['136. Торможение','Стоп с 30 м/с.',{x:0,y:20,z:0},p=>p.vel.length()<1,3],
    ['137. Падение с высоты','Мягкое падение.',{x:0,y:100,z:0},p=>p.pos.y<3&&p.vel.y>-5],
    ['138. Стабилизация','Удержание горизонта.',{x:0,y:30,z:0},null,20],
    ['139. Медленное вращение','Вращение 10 °/с.',{x:0,y:30,z:0},null,5],
    ['140. Точечная посадка','±0.3 м.',{x:0,y:10,z:0},p=>p.pos.length()<0.3&&p.pos.y<0.5&&p.vel.length()<0.3],
    ['141. Долгий полёт','5 км пути.',{x:0,y:50,z:0},p=>totalFlightDistance>5000],
    ['142. Островной прыжок','Остров и обратно.',{x:0,y:30,z:0},null],
    ['143. Крыша города','Пролёт над городом.',{x:150,y:60,z:150},null],
    ['144. Спасение с гор','Подъём в горы.',{x:-300,y:100,z:-300},null],
    ['145. Дозор','Круг вокруг базы 500 м.',{x:150,y:50,z:0},null],
    ['146. Тренировка глаз','Точное зависание.',{x:0,y:25,z:0},p=>p.vel.length()<0.2,10],
    ['147. Точка 3','(200,100,-100).',{x:0,y:50,z:0},p=>{const dx=p.pos.x-200,dy=p.pos.y-100,dz=p.pos.z+100;return Math.sqrt(dx*dx+dy*dy+dz*dz)<3}],
    ['148. Каскад спусков','80->60->40->20.',{x:0,y:80,z:0},p=>Math.abs(p.pos.y-20)<2,5],
    ['149. Каскад подъёмов','10->30->50->70.',{x:0,y:10,z:0},p=>p.pos.y>=70],
    ['150. Мастерство-2','Все фигуры.',{x:0,y:40,z:0},null],
    ['151. Вертолётный разворот','Разворот на месте.',{x:0,y:30,z:0},null],
    ['152. Восьмёрка на скорости','25 м/с.',{x:-30,y:30,z:0},null],
    ['153. Гонка 500 м','Быстрый полёт.',{x:0,y:40,z:0},p=>p.pos.z<=-500,3],
    ['154. Точная остановка','Стоп за 10 м.',{x:0,y:40,z:0},p=>p.vel.length()<1],
    ['155. Ховер 2 м','2 м ± 0.3 10 с.',{x:0,y:2,z:0},p=>Math.abs(p.pos.y-2)<0.3,10],
    ['156. Ховер 200 м','200 м ± 3 10 с.',{x:0,y:200,z:0},p=>Math.abs(p.pos.y-200)<3,10],
    ['157. Точка (500,100,0)','Дальний долёт.',{x:0,y:60,z:0},p=>{const dx=p.pos.x-500,dz=p.pos.z;return Math.sqrt(dx*dx+dz*dz)<15}],
    ['158. Точностный-2','3 точки ± 0.5.',{x:0,y:30,z:0},null],
    ['159. Парение-2','100 м 30 с.',{x:0,y:100,z:0},p=>Math.abs(p.pos.y-100)<2,30],
    ['160. Экстрим-2','Лес + горы + посадка.',{x:0,y:30,z:0},null],
    ['161. Пилотаж 1 м','Полёт на высоте 1 м.',{x:0,y:1,z:0},p=>p.pos.y<1.5&&Math.abs(p.pos.z)>10],
    ['162. Пилотаж 3 м','Пролёт препятствий.',{x:0,y:3,z:0},null],
    ['163. Проход в ворота','Точное прохождение.',{x:0,y:5,z:0},p=>p.pos.length()<3],
    ['164. Слалом','Змейка на скорости.',{x:0,y:15,z:0},null],
    ['165. Точно над базой','Ховер 20 с.',{x:0,y:20,z:0},p=>p.vel.length()<0.3,20],
    ['166. Точный разворот','180° за 2 с.',{x:0,y:20,z:0},null,2],
    ['167. Разгон-торможение','Разгон и стоп за 5 с.',{x:0,y:30,z:0},p=>p.vel.length()<1,5],
    ['168. Затяжной прыжок','Падение с 200 м.',{x:0,y:200,z:0},p=>p.pos.y<10],
    ['169. Восстановление','Посадка после падения.',{x:0,y:200,z:0},p=>p.pos.y<0.5&&p.vel.length()<1],
    ['170. Финальный тест-1','Взлёт-полёт-посадка.',{x:0,y:0.5,z:0},null],
    ['171. Финальный тест-2','Все фигуры.',{x:0,y:30,z:0},null],
    ['172. Финальный тест-3','Дальний маршрут.',{x:0,y:40,z:0},null],
    ['173. Финальный тест-4','Точность 5 точек.',{x:0,y:30,z:0},null],
    ['174. Финальный тест-5','Спираль + восьмёрка.',{x:0,y:30,z:0},null],
    ['175. Финальный тест-6','Ховер в точку.',{x:0,y:25,z:0},p=>p.vel.length()<0.2,10],
    ['176. Ночной полёт','В темноте.',{x:0,y:25,z:0},p=>p.pos.z<=-100],
    ['177. Полёт над водой','Пролёт над озером.',{x:-200,y:40,z:200},null],
    ['178. Полёт над городом','Крыши домов.',{x:150,y:80,z:150},null],
    ['179. Полёт над лесом','Верхушки деревьев.',{x:0,y:40,z:0},null],
    ['180. Полёт над горами','Между вершин.',{x:-300,y:120,z:-300},null],
    ['181. Аварийная посадка','Посадка после отказа.',{x:0,y:40,z:0},p=>p.pos.y<0.5&&p.vel.length()<1],
    ['182. Отказ мотора','С одним мотором.',{x:0,y:30,z:0},p=>p.pos.y<5],
    ['183. VRS-тест','Выжить в VRS.',{x:0,y:40,z:0},p=>p.vrsIntensity>0.5&&p.vel.y>-5],
    ['184. Ховер в ветер','Ховер 5 м/с.',{x:0,y:20,z:0},p=>p.vel.length()<0.5,10],
    ['185. Точный квадрат','20×20 за 60 с.',{x:0,y:25,z:0},null,60],
    ['186. Затяжной полёт','10 минут в воздухе.',{x:0,y:30,z:0},null,600],
    ['187. Точка (300,150,-300)','Сложный долёт.',{x:0,y:60,z:0},p=>{const dx=p.pos.x-300,dy=p.pos.y-150,dz=p.pos.z+300;return Math.sqrt(dx*dx+dy*dy+dz*dz)<5}],
    ['188. Ультра-точность','±0.2 м.',{x:0,y:20,z:0},p=>p.pos.length()<0.2&&p.pos.y<0.5],
    ['189. Вращение с наклоном','Спираль с креном.',{x:0,y:30,z:0},null],
    ['190. Каскад фигур','5 фигур подряд.',{x:0,y:30,z:0},null],
    ['191. Дальний спуск','300->0 м.',{x:0,y:300,z:0},p=>p.pos.y<5],
    ['192. Взлёт-посадка ×5','5 циклов.',{x:0,y:0.5,z:0},null],
    ['193. Обратный полёт','Задним ходом.',{x:0,y:20,z:0},p=>p.pos.z>100],
    ['194. Слепой полёт','Без карты.',{x:0,y:30,z:0},p=>p.pos.length()>500],
    ['195. Точная точка','3 точки ±0.3.',{x:0,y:25,z:0},null],
    ['196. Быстрый слалом','Слалом 30 м/с.',{x:0,y:20,z:0},null],
    ['197. Точное парение','30 с.',{x:0,y:50,z:0},p=>p.vel.length()<0.2,30],
    ['198. Дальний рейд','3 км за 3 мин.',{x:0,y:60,z:0},p=>totalFlightDistance>3000,180],
    ['199. Мастер-класс','Полный комплекс.',{x:0,y:50,z:0},null],
    ['200. ФИНАЛ-200','Все фигуры + точность.',{x:0,y:0.5,z:0},null]
  ];
  D.forEach(d=>{
    const[title,task,resetPos,check,duration]=d;
    LESSONS.push({title,task,duration:duration||0,resetPos,check:check||(function(){return false;})});
  });
})();
function buildProgressBar(){
  const bar=document.getElementById('progressBar');bar.innerHTML='';
  for(let i=0;i<LESSONS.length;i++){const s=document.createElement('div');s.className='step';bar.appendChild(s);}
}
function updateProgressBar(){
  const steps=document.getElementById('progressBar').querySelectorAll('.step');
  steps.forEach((s,i)=>{
    s.className='step';
    if(i<currentMission)s.classList.add('done');
    else if(i===currentMission&&!missionDone)s.classList.add('current');
    else if(i===currentMission&&missionDone)s.classList.add('done');
  });
}
function startLesson(){
  const m=LESSONS[currentMission];
  physics.reset(m.resetPos);controller.reset();
  if(autopilotCtrl)autopilotCtrl.reset();
  autopilotMode=false;autopilotLanding=false;
  document.getElementById('autopilotInd').style.display='none';
  missionTimer=0;missionDone=false;
  crashState=0;hoverMode=false;hoverTargetY=m.resetPos.y;
  resetTrail();updateProgressBar();
  document.getElementById('mission').innerHTML=
    '<div class="num">Урок '+(currentMission+1)+' из '+LESSONS.length+'</div>'+
    '<h3>'+m.title+'</h3>'+
    '<div class="task">'+m.task+'</div>'+
    '<div class="progress">Время: <span id="timer">0.0</span> с</div>';
  
  showLessonHint('🎯 '+m.task);
}
function updateMissionHUD(){const t=document.getElementById('timer');if(t)t.textContent=missionTimer.toFixed(1);}
function completeMission(){
  if(missionDone)return;
  missionDone=true;updateProgressBar();
  showToast('✅ '+LESSONS[currentMission].title);
  playSfxSuccess();      
  sayLessonComplete(currentMission+1); 
  saveAllProgress();
  setTimeout(()=>{
    if(currentMission<LESSONS.length-1){currentMission++;saveAllProgress();startLesson();}
  },2000);
}


function updateMinimap(){
  if(!minimapCtx)return;
  const cv=document.getElementById('minimap');const w=cv.width,h=cv.height;
  minimapCtx.clearRect(0,0,w,h);
  minimapCtx.fillStyle='rgba(0,20,40,0.85)';minimapCtx.fillRect(0,0,w,h);
  const scale=0.18,cx=w/2,cy=h/2;
  minimapCtx.strokeStyle='rgba(0,255,255,0.08)';
  for(let i=-500;i<=500;i+=100){
    const px=cx+i*scale,py=cy+i*scale;
    minimapCtx.beginPath();minimapCtx.moveTo(px,0);minimapCtx.lineTo(px,h);minimapCtx.stroke();
    minimapCtx.beginPath();minimapCtx.moveTo(0,py);minimapCtx.lineTo(w,py);minimapCtx.stroke();
  }
  obstacles.slice(0,400).forEach(o=>{
    const dx=(o.x-physics.pos.x)*scale,dz=(o.z-physics.pos.z)*scale;
    if(Math.abs(dx)>w/2||Math.abs(dz)>h/2)return;
    let c='rgba(90,60,30,0.7)';
    if(o.type==='building'||o.type==='factory'||o.type==='container')c='rgba(150,150,180,0.85)';
    else if(o.type==='volcano')c='rgba(150,80,60,0.9)';
    else if(o.type==='bamboo'||o.type==='tree'||o.type==='bush')c='rgba(60,120,60,0.7)';
    else if(o.type==='rock'||o.type==='cliff'||o.type==='spire')c='rgba(150,100,80,0.85)';
    else if(o.type==='ice')c='rgba(180,220,255,0.8)';
    else if(o.type==='island')c='rgba(80,140,80,0.85)';
    else if(o.type==='portal')c='rgba(255,0,255,0.9)';
    else if(o.type==='module')c='rgba(200,220,255,0.9)';
    else if(o.type==='pillar'||o.type==='obelisk')c='rgba(180,160,120,0.85)';
    else if(o.type==='platform')c='rgba(100,100,100,0.85)';
    else if(o.type==='wall')c='rgba(200,50,200,0.9)';
    else if(o.type==='campfire')c='rgba(255,120,0,0.9)';
    minimapCtx.fillStyle=c;
    minimapCtx.beginPath();minimapCtx.arc(cx+dx,cy+dz,Math.max(0.6,o.r*scale*0.8),0,PI*2);minimapCtx.fill();
  });
  if(currentScene==='physicsQuiz'){infRings.forEach(r=>{const dx=(r.pos.x-physics.pos.x)*scale,dz=(r.pos.z-physics.pos.z)*scale;if(Math.abs(dx)>w/2||Math.abs(dz)>h/2)return;minimapCtx.fillStyle=r.passed?'#00ff88':'#00ffff';minimapCtx.beginPath();minimapCtx.arc(cx+dx,cy+dz,3,0,PI*2);minimapCtx.fill();});}
  if(deliveryPoints.length){deliveryPoints.forEach((p,i)=>{const dx=(p.x-physics.pos.x)*scale,dz=(p.z-physics.pos.z)*scale;if(Math.abs(dx)>w/2||Math.abs(dz)>h/2)return;minimapCtx.fillStyle=i<deliveryIdx?'#00ff88':(i===deliveryIdx?'#ffaa00':'#666');minimapCtx.beginPath();minimapCtx.arc(cx+dx,cy+dz,3,0,PI*2);minimapCtx.fill();});}
  if(rescueTarget){const dx=(rescueTarget.x-physics.pos.x)*scale,dz=(rescueTarget.z-physics.pos.z)*scale;if(Math.abs(dx)<w/2&&Math.abs(dz)<h/2){minimapCtx.fillStyle=rescueFound?'#00ff88':'#ff0000';minimapCtx.beginPath();minimapCtx.arc(cx+dx,cy+dz,5,0,PI*2);minimapCtx.fill();}}
  if(followTarget){const dx=(followTarget.group.position.x-physics.pos.x)*scale,dz=(followTarget.group.position.z-physics.pos.z)*scale;if(Math.abs(dx)<w/2&&Math.abs(dz)<h/2){minimapCtx.fillStyle='#ff0000';minimapCtx.beginPath();minimapCtx.arc(cx+dx,cy+dz,4,0,PI*2);minimapCtx.fill();}}
  if(currentScene==='rings'&&window.rings){window.rings.forEach(r=>{const dx=(r.position.x-physics.pos.x)*scale,dz=(r.position.z-physics.pos.z)*scale;if(Math.abs(dx)>w/2||Math.abs(dz)>h/2)return;minimapCtx.fillStyle=r.material.color.getHex()===0x00ffff?'#00ffff':'#00ff88';minimapCtx.beginPath();minimapCtx.arc(cx+dx,cy+dz,2,0,PI*2);minimapCtx.fill();});}
  minimapCtx.fillStyle='#ffaa00';minimapCtx.beginPath();minimapCtx.arc(cx,cy,3,0,PI*2);minimapCtx.fill();
  const yaw=physics.euler.y;
  minimapCtx.strokeStyle='#ffaa00';minimapCtx.lineWidth=2;
  minimapCtx.beginPath();minimapCtx.moveTo(cx,cy);minimapCtx.lineTo(cx+Math.sin(yaw)*7,cy-Math.cos(yaw)*7);minimapCtx.stroke();
  minimapCtx.strokeStyle='rgba(0,255,255,0.4)';minimapCtx.strokeRect(1,1,w-2,h-2);
  minimapCtx.fillStyle='#00ffff';minimapCtx.font='10px Consolas';
  minimapCtx.fillText(physics.pos.x.toFixed(0)+','+physics.pos.z.toFixed(0),6,14);
  minimapCtx.fillText(physics.pos.y.toFixed(1)+' м',6,26);
}

function updatePhysicsPanel(){
  if(!showPhysics||!physics)return;
  const p=physics.p,bat=physics.battery;
  for(let i=0;i<4;i++){
    const rpm=physics.motorRPMs[i],temp=MOTOR_THERMAL.temp[i];
    document.getElementById('ph-m'+(i+1)).textContent=Math.round(rpm)+' об/мин · '+temp.toFixed(0)+'°';
    document.getElementById('ph-b'+(i+1)).style.width=Math.min(100,(rpm/Math.max(1,p.maxRPM))*100)+'%';
  }
  document.getElementById('ph-twr').textContent=((physics.thrust*physics.groundEffectFactor)/(p.mass*p.gravity)).toFixed(2);
  document.getElementById('ph-power').textContent=physics.powerDraw.toFixed(1)+' Вт';
  document.getElementById('ph-rho').textContent=physics.airDensity.toFixed(3)+' кг/м³';
  document.getElementById('ph-drag').textContent=physics.forceDrag.length().toFixed(2)+' Н';
  document.getElementById('ph-ke').textContent=(0.5*p.mass*physics.vel.lengthSq()).toFixed(1)+' Дж';
  document.getElementById('ph-pe').textContent=(p.mass*p.gravity*physics.pos.y).toFixed(1)+' Дж';
  const ge=((physics.groundEffectFactor-1)*100).toFixed(0);
  document.getElementById('ph-ge').textContent=(ge>0?'+':'')+ge+'%';
  document.getElementById('ph-bat-v').textContent=bat.voltage.toFixed(2)+' В ('+Math.round(bat.charge*100)+'%)';
  document.getElementById('ph-bat-i').textContent=bat.currentDraw.toFixed(1)+' А';
  document.getElementById('ph-bat-t').textContent=bat.temperature.toFixed(1)+'°C';
  document.getElementById('ph-vrs').textContent=(physics.vrsIntensity*100).toFixed(0)+'%';
}


function updateAdvancedPhysicsPanel(){
  const el=document.getElementById('physExtra');
  if(!el)return;
  if(el.style.display==='none')return;
  
  for(let i=0;i<4;i++){
    const h=propellerHealth[i];
    document.getElementById('pe-p'+(i+1)).textContent=propBrokenFlags[i]?'СЛОМАН':Math.round(h*100)+'%';
    const fillEl=document.getElementById('pe-pb'+(i+1));
    fillEl.style.width=(h*100)+'%';
    fillEl.style.background=h<0.3?'#ff3333':h<0.7?'#ffaa00':'#00ff88';
  }

  document.getElementById('pe-cgx').textContent=cgOffset.x.toFixed(3);
  document.getElementById('pe-cgz').textContent=cgOffset.z.toFixed(3);
  document.getElementById('pe-mass').textContent=(params.mass+cargoMass).toFixed(2)+' кг';

  document.getElementById('pe-flap').textContent=bladeFlapAngle.toFixed(1)+'°';
  document.getElementById('pe-pf').textContent=pFactorValue.toFixed(3);
  document.getElementById('pe-ind').textContent=inducedFlowValue.toFixed(3);
  document.getElementById('pe-prec').textContent=precessionValue.toFixed(4);
  document.getElementById('pe-react').textContent=reactiveTorqueValue.toFixed(4);
  document.getElementById('pe-mach').textContent=machNumber.toFixed(3);

  document.getElementById('pe-hum').textContent=Math.round(humidity*100)+'%';
  document.getElementById('pe-rho2').textContent=physics.airDensity.toFixed(3);
  document.getElementById('pe-rint').textContent=batteryInternalR.toFixed(4)+' Ω';


  const p2=physics;


  const aoaEl=document.getElementById('pe-aoa');
  if(aoaEl){
    const aoa=(p2.currentAoA||0).toFixed(1);
    aoaEl.textContent=aoa+'°';
    aoaEl.style.color=(p2.currentAoA>14)?'#ff4444':(p2.currentAoA>10)?'#ffaa00':'#fff';
  }
  
  const stallEl=document.getElementById('pe-stall');
  if(stallEl){
    const s=p2.currentStall||1;
    const pct=Math.round(s*100);
    stallEl.textContent=(s<1?('−'+Math.round((1-s)*100)+'%'):'НЕТ');
    stallEl.style.color=(s<0.6)?'#ff4444':(s<0.9)?'#ffaa00':'#00ff88';
  }
  
  const asymEl=document.getElementById('pe-asym');
  if(asymEl){
    const a=p2.currentAsymmetry||1;
    asymEl.textContent=((a-1)*100).toFixed(1)+'%';
    asymEl.style.color=(a<0.95)?'#ffaa00':'#00ff88';
  }
  
  const vibEl=document.getElementById('pe-vib');
  if(vibEl){
    const v=(p2.vibrationLevel||0);
    vibEl.textContent=(v*1000).toFixed(1)+' mrad';
    vibEl.style.color=(v>0.02)?'#ff4444':(v>0.005)?'#ffaa00':'#00ff88';
  }
  
  const tEl=document.getElementById('pe-f-t');
  if(tEl){
    const avgRPM=(p2.motorRPMs[0]+p2.motorRPMs[1]+p2.motorRPMs[2]+p2.motorRPMs[3])/4;
    const omega=avgRPM*2*Math.PI/60;
    const Tmodel=p2.p.kT*omega*omega*(p2.densityRatio||1);
    tEl.textContent=Tmodel.toFixed(2)+' Н';
  }
  
  const lEl=document.getElementById('pe-f-l');
  if(lEl){
    const v=p2.vel.length();
    const L=0.5*p2.airDensity*v*v*0.02*0.5;
    lEl.textContent=L.toFixed(3)+' Н';
  }
  
  const pEl=document.getElementById('pe-f-p');
  if(pEl){
    pEl.textContent=(p2.powerDraw||0).toFixed(1)+' Вт';
  }
  
  const reEl=document.getElementById('pe-f-re');
  if(reEl){
    const v=Math.max(0.1,p2.vel.length());
    const mu=1.81e-5;        
    const L=0.3;            
    const Re=p2.airDensity*v*L/mu;
    reEl.textContent=Re.toExponential(1);
  }
  
  const maEl=document.getElementById('pe-f-ma');
  if(maEl){
    const F=p2.forceNet.length();
    const a=F/p2.p.mass;
    maEl.textContent=F.toFixed(2)+'Н · '+a.toFixed(2)+'м/с²';
  }
  
  const virEl=document.getElementById('pe-f-vir');
  if(virEl){
    const I=p2.battery.currentDraw||0;
    const V=I*batteryInternalR;
    virEl.textContent=I.toFixed(1)+'А · '+V.toFixed(2)+'В';
  }
}


function apFlyTo(){
  const x=parseFloat(document.getElementById('apX').value);
  const y=parseFloat(document.getElementById('apY').value);
  const z=parseFloat(document.getElementById('apZ').value);
  if(isNaN(x)||isNaN(y)||isNaN(z)){showToast('Введите числа',true);return;}
  autopilotTarget={x:Math.max(-580,Math.min(580,x)),y:Math.max(1.0,Math.min(200,y)),z:Math.max(-580,Math.min(580,z))};
  autopilotLanding=false;autopilotMode=true;
  if(autopilotCtrl){autopilotCtrl.reset();autopilotCtrl.holdYawTarget=physics.euler.y;}
  document.getElementById('autopilotInd').style.display='block';
  document.getElementById('autopilotInd').textContent='🤖 АВТОПИЛОТ';
  showToast('🤖 Летим в '+x+', '+y+', '+z);
}
function apCurrentPos(){
  document.getElementById('apX').value=physics.pos.x.toFixed(1);
  document.getElementById('apY').value=physics.pos.y.toFixed(1);
  document.getElementById('apZ').value=physics.pos.z.toFixed(1);
}
function apLand(){
  const x=parseFloat(document.getElementById('apX').value);
  const z=parseFloat(document.getElementById('apZ').value);
  if(isNaN(x)||isNaN(z)){showToast('Введите X и Z',true);return;}
  autopilotTarget={x,y:0.3,z};autopilotLanding=true;autopilotMode=true;
  if(autopilotCtrl){autopilotCtrl.reset();autopilotCtrl.holdYawTarget=physics.euler.y;}
  document.getElementById('autopilotInd').style.display='block';
  document.getElementById('autopilotInd').textContent='🛬 ПОСАДКА';
  showToast('🛬 Посадка в '+x+', '+z);
}
function apStop(){autopilotMode=false;autopilotLanding=false;document.getElementById('autopilotInd').style.display='none';showToast('🤖 Выкл');}


function openClassSelector(){document.getElementById('classSelector').style.display='flex';}
function openUavSelector(){document.getElementById('uavSelector').style.display='flex';}
function openLevelSelector(){document.getElementById('levelSelector').style.display='flex';}
function startQuizWithClass(cls){currentQuizClass=cls;infMode=false;infActivePool=getQuestionPool(cls);document.getElementById('classSelector').style.display='none';startScene('physicsQuiz');}
function startUavQuiz(cls){currentQuizClass=cls;infMode=false;infActivePool=UAV_ALL.slice();document.getElementById('uavSelector').style.display='none';startScene('physicsQuiz');}
function startInfiniteWithLevel(level){
  infMode=true;infLevel=level;
  document.getElementById('levelSelector').style.display='none';
  if(level==='easy'){infDifficulty=1.0;infActivePool=Q_SCHOOL79.slice();}
  else if(level==='mid'){infDifficulty=1.5;infActivePool=Q_SCHOOL1011.slice();}
  else if(level==='hard'){infDifficulty=2.0;infActivePool=Q_UNIVERSITY.slice();}
  else if(level==='uav'){infDifficulty=1.5;infActivePool=UAV_ALL.slice();}
  else{infDifficulty=1.0;infActivePool=PHYSICS_QUESTIONS.slice();}
  infQNum=0;infStreak=0;infCorrect=0;infTotal=0;
  document.getElementById('infLevel').textContent={easy:'📗 7–9',mid:'📘 10–11',hard:'🎓 Универ',uav:'🛩 БПЛА',mix:'🌟 Микс'}[level];
  document.getElementById('infPanel').style.display='block';
  startScene('physicsQuiz');
}
function answerQuestion(choice){
  const q=quizCurrentQuestion;if(!q)return;
  const isCorrect=(choice===q.correct);
  document.getElementById('quizOptA').onclick=null;document.getElementById('quizOptB').onclick=null;
  quizSessionTotal++;quizAllTotal++;
  if(infMode)infTotal++;
  if(isCorrect){
    quizSessionCorrect++;quizAllCorrect++;quizSessionStreak++;
    if(infMode){infCorrect++;infStreak++;if(infStreak>infBest)infBest=infStreak;if(infLevel==='mix'&&infQNum%10===0)infDifficulty=Math.min(3.0,infDifficulty+0.2);}
    if(quizSessionStreak>quizBestStreak)quizBestStreak=quizSessionStreak;
    document.getElementById('quizOpt'+choice.toUpperCase()).classList.add('correct');
    document.getElementById('quizFact').innerHTML='<b>✅ Верно!</b> Серия: '+(infMode?infStreak:quizSessionStreak)+'<br><br><b>💡</b> '+q.fact;
  }else{
    quizSessionStreak=0;if(infMode)infStreak=0;
    document.getElementById('quizOpt'+choice.toUpperCase()).classList.add('wrong');
    document.getElementById('quizOpt'+q.correct.toUpperCase()).classList.add('correct');
    document.getElementById('quizFact').innerHTML='<b>❌ Неверно!</b> Правильно: <b>'+(q.correct==='a'?q.a:q.b)+'</b><br><br><b>💡</b> '+q.fact;
  }
  document.getElementById('quizFact').style.display='block';
  saveAllProgress();checkAchievements();
  if(infMode)updateInfPanel();else updateQuizScoreUI();
  document.getElementById('quizContinue').style.display='block';
}
function continueQuiz(){
  document.getElementById('quizModal').style.display='none';quizModalOpen=false;
  document.getElementById('quizOptA').onclick=()=>answerQuestion('a');
  document.getElementById('quizOptB').onclick=()=>answerQuestion('b');
  if(!infMode)updateQuizScoreUI();
}
function infShowQuestionFromRing(q){
  quizCurrentQuestion=q;
  document.getElementById('quizNum').textContent='♾ КОЛЬЦО '+infQNum+' · СЕРИЯ '+infStreak+' · ×'+infDifficulty.toFixed(1);
  document.getElementById('quizQuestion').textContent=q.q;
  document.getElementById('quizOptAText').textContent=q.a;
  document.getElementById('quizOptBText').textContent=q.b;
  document.getElementById('quizOptA').className='opt';document.getElementById('quizOptB').className='opt';
  document.getElementById('quizFact').style.display='none';
  document.getElementById('quizContinue').style.display='none';
  document.getElementById('quizModal').style.display='flex';quizModalOpen=true;updateInfPanel();
}
function quizShowQuestionFromRing(q){
  quizCurrentQuestion=q;
  document.getElementById('quizNum').textContent='🧪 КОЛЬЦО '+infQNum+' · СЕРИЯ '+quizSessionStreak;
  document.getElementById('quizQuestion').textContent=q.q;
  document.getElementById('quizOptAText').textContent=q.a;
  document.getElementById('quizOptBText').textContent=q.b;
  document.getElementById('quizOptA').className='opt';document.getElementById('quizOptB').className='opt';
  document.getElementById('quizFact').style.display='none';
  document.getElementById('quizContinue').style.display='none';
  document.getElementById('quizModal').style.display='flex';quizModalOpen=true;updateQuizScoreUI();
}
function updateInfPanel(){
  document.getElementById('infQNum').textContent=infQNum;
  document.getElementById('infStreak').textContent=infStreak;
  document.getElementById('infCorrect').textContent=infCorrect+' / '+infTotal;
  const pct=infTotal>0?Math.round(infCorrect/infTotal*100):0;
  document.getElementById('infPct').textContent=pct+'%';
  document.getElementById('infDiff').textContent=infDifficulty.toFixed(1)+'×';
  document.getElementById('infBest').textContent=infBest;
  document.getElementById('infBar').style.width=Math.min(100,(infStreak/20)*100)+'%';
}
function updateQuizScoreUI(){
  document.getElementById('qs-num').textContent=infQNum+1;
  document.getElementById('qs-session').textContent=quizSessionCorrect+' / '+quizSessionTotal;
  document.getElementById('qs-all').textContent=quizAllCorrect+' / '+quizAllTotal;
  document.getElementById('qs-streak').textContent=quizSessionStreak;
  const pct=quizAllTotal>0?Math.round(quizAllCorrect/quizAllTotal*100):0;
  document.getElementById('qs-pct').textContent='Точность: '+pct+'% · серия: '+quizBestStreak;
}


function buildInfiniteRings(){
  infRings=[];infNextZ=-40;
  for(let i=0;i<INF_RING_BUFFER;i++)spawnInfiniteRing();
}
function spawnInfiniteRing(){
  const pool=infActivePool||PHYSICS_QUESTIONS;
  const q=pool[Math.floor(Math.random()*pool.length)];
  const ring=new THREE.Mesh(new THREE.TorusGeometry(3.5,0.35,10,24),new THREE.MeshStandardMaterial({color:0x00ffff,emissive:0x00ffff,emissiveIntensity:1.2,transparent:true,opacity:0.95}));
  const x=(Math.random()-0.5)*INF_TRACK_X;
  const y=INF_TRACK_Y+(Math.random()-0.5)*5;
  ring.position.set(x,y,infNextZ);ring.userData.worldObject=true;ring.userData.physics='solid';ring.userData.physicsOptions={solid:true};scene.add(ring);
  if(solidPhysics){solidPhysics.addObject(ring);solidPhysics.rebuildGrid();}
  infRings.push({mesh:ring,pos:new THREE.Vector3(x,y,infNextZ),passed:false,question:q});
  infNextZ-=INF_RING_SPACING;
}
function checkInfiniteRings(){
  const prevZ=lastPhysicsPosZ,curZ=physics.pos.z;
  if(prevZ===curZ)return;
  infRings.forEach(r=>{
    if(r.passed)return;
    if(prevZ>r.pos.z&&curZ<=r.pos.z){
      const dx=physics.pos.x-r.pos.x,dy=physics.pos.y-r.pos.y;
      if(Math.sqrt(dx*dx+dy*dy)<3.8){
        r.passed=true;r.mesh.material.color.setHex(0x00ff88);r.mesh.material.emissive.setHex(0x00ff88);
        infQNum++;ringsPassed++;
        if(infMode)infShowQuestionFromRing(r.question);else quizShowQuestionFromRing(r.question);
      }
    }
  });
  infRings=infRings.filter(r=>{if(r.pos.z-physics.pos.z>120){if(solidPhysics)solidPhysics.removeObject(r.mesh);disposeObject3D(r.mesh);scene.remove(r.mesh);return false;}return true;});
  while(infRings.length<INF_RING_BUFFER)spawnInfiniteRing();
}


function openTheoryBrowser(){document.getElementById('theoryBrowser').style.display='flex';renderTheoryTabs();renderTheoryContent();}
function closeTheoryBrowser(){document.getElementById('theoryBrowser').style.display='none';}
function renderTheoryTabs(){
  const tabs=document.getElementById('theoryTabs');tabs.innerHTML='';
  Object.keys(THEORY_SECTIONS).forEach(k=>{
    const b=document.createElement('button');
    b.textContent=THEORY_SECTIONS[k].name;
    if(k===currentTheorySection)b.className='active';
    b.onclick=()=>{currentTheorySection=k;renderTheoryTabs();renderTheoryContent();};
    tabs.appendChild(b);
  });
}
function renderTheoryContent(){
  const el=document.getElementById('theoryContent');
  const sec=THEORY_SECTIONS[currentTheorySection];
  el.innerHTML=sec.facts.map(f=>'<div class="fact">'+f+'</div>').join('');
}



function qsRandom(){
  const worlds=['neon','islands','canyon','volcano','arctic','ruins','industrial','bamboo','orbit','track','ocean','arena'];
  const w=worlds[Math.floor(Math.random()*worlds.length)];
  startScene(w);
}

function buildModelSelector(){
  const el=document.getElementById('modelSelector');el.innerHTML='';
  Object.keys(DRONE_MODELS).forEach(k=>{
    const m=DRONE_MODELS[k];
    const info=MODEL_ICONS[k]||{icon:'🛸',short:m.name};
    const chip=document.createElement('div');
    chip.className='model-chip'+(k===currentDroneModel?' active':'');
    chip.title=m.desc;
    chip.innerHTML='<div class="chip-icon">'+info.icon+'</div><div class="chip-name">'+info.short+'</div>';
    chip.onclick=()=>{currentDroneModel=k;usedModels[k]=true;saveAllProgress();checkAchievements();_armMenuParallax();
    _animateMenuStats();buildModelSelector();showToast('Модель: '+m.name);};
    el.appendChild(chip);
  });
}
function cycleDroneModel(){
  const keys=Object.keys(DRONE_MODELS);
  const i=keys.indexOf(currentDroneModel);
  currentDroneModel=keys[(i+1)%keys.length];
  usedModels[currentDroneModel]=true;
  saveAllProgress();checkAchievements();buildModelSelector();
  showToast('🔄 '+DRONE_MODELS[currentDroneModel].name);
  if(params&&physics){
    const oldPos=physics.pos.clone();const oldVel=physics.vel.clone();const oldQuat=physics.quat.clone();
    params=new DroneParams(currentDroneModel);
    physics=new DronePhysics(params);
    physics.pos.copy(oldPos);physics.vel.copy(oldVel);physics.quat.copy(oldQuat);
    controller=new CascadeController(params);
    autopilotCtrl=new AutopilotController(params);
    if(droneGroup){disposeObject3D(droneGroup);scene.remove(droneGroup);droneGroup=createDrone(false);}
  }
}


function toggleRecording(){
  if(isReplaying)return;
  isRecording=!isRecording;
  if(isRecording){ghostRecording=[];ghostRecordingQuat=[];ghostRecordingThrottle=[];document.getElementById('recording').style.display='block';showToast('● Запись (G)');}
  else{document.getElementById('recording').style.display='none';showToast('⏹ Записано');}
}
function recordFrame(){
  if(!isRecording||ghostRecording.length>=ghostMaxFrames)return;
  ghostRecording.push(physics.pos.clone());
  ghostRecordingQuat.push(physics.quat.clone());
  ghostRecordingThrottle.push(controller.smoothedThrottle);
}
function startPlayback(){
  if(ghostRecording.length<30){showToast('Запишите (G)',true);return;}
  if(ghostGroup){disposeObject3D(ghostGroup);scene.remove(ghostGroup);ghostGroup=null;}
  ghostGroup=createDrone(true);
  isReplaying=true;ghostPlaybackIndex=0;showToast('▶ Воспроизведение');
}
function updateGhostPlayback(){
  if(!isReplaying||!ghostGroup)return;
  const i=ghostPlaybackIndex;
  if(i>=ghostRecording.length){isReplaying=false;showToast('⏹');return;}
  ghostGroup.position.copy(ghostRecording[i]);
  ghostGroup.quaternion.copy(ghostRecordingQuat[i]);
  ghostPlaybackIndex++;
}


function buildDelivery(){
  deliveryPoints=[{x:60,z:60,y:15},{x:-70,z:80,y:20},{x:90,z:-50,y:25},{x:-80,z:-90,y:30},{x:0,z:120,y:18},{x:120,z:0,y:22}];
  deliveryIdx=0;deliveryDelivered=0;
  document.getElementById('gameModePanel').style.display='block';
  document.getElementById('gm-name').textContent='🚚 Доставка';
  updateDeliveryUI();
}
function updateDeliveryUI(){
  document.getElementById('gm-content').innerHTML='<div><span class="lbl">Точка:</span> <span class="val">'+(deliveryIdx+1)+' / '+deliveryPoints.length+'</span></div><div><span class="lbl">Доставлено:</span> <span class="val big">'+deliveryDelivered+'</span></div>';
}
function checkDelivery(){
  if(deliveryIdx>=deliveryPoints.length)return;
  const p=deliveryPoints[deliveryIdx];
  const dx=physics.pos.x-p.x,dz=physics.pos.z-p.z;
  if(Math.sqrt(dx*dx+dz*dz)<5&&physics.pos.y<5){
    deliveryDelivered++;deliveryIdx++;
    showToast('📦 Доставлено! '+deliveryDelivered+'/'+deliveryPoints.length);
    updateDeliveryUI();
  }
}
function buildRescue(){
  const tx=(Math.random()-0.5)*140,tz=(Math.random()-0.5)*140;
  const tgt=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,1.8,6),new THREE.MeshStandardMaterial({color:0xff2222,emissive:0x440000}));
  body.position.y=0.9;tgt.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.4,8,6),new THREE.MeshStandardMaterial({color:0xffdd88}));
  head.position.y=1.9;tgt.add(head);
  const flag=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,4,6),new THREE.MeshStandardMaterial({color:0xff0000,emissive:0xff0000,emissiveIntensity:1.5}));
  flag.position.y=3.5;tgt.add(flag);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.7,1.1,70,12,1,true),new THREE.MeshBasicMaterial({color:0xff5566,transparent:true,opacity:0.24,side:THREE.DoubleSide,depthWrite:false}));
  beam.position.y=35;tgt.add(beam);
  const halo=new THREE.Mesh(new THREE.RingGeometry(4.5,6.2,36),new THREE.MeshBasicMaterial({color:0xff5566,transparent:true,opacity:0.55,side:THREE.DoubleSide}));
  halo.rotation.x=-Math.PI/2;halo.position.y=0.12;tgt.add(halo);
  tgt.userData._halo=halo;tgt.userData._beam=beam;
  tgt.userData.physics='kinematic';
  tgt.userData.physicsOptions={manualMotion:true,shape:'box',halfExtents:{x:0.65,y:1.1,z:0.65},offset:{x:0,y:1.1,z:0}};
  tgt.position.set(tx,0.6,tz);tgt.userData.worldObject=true;scene.add(tgt);
  rescueTarget={x:tx,z:tz,group:tgt};rescueFound=false;
  document.getElementById('gameModePanel').style.display='block';
  document.getElementById('gm-name').textContent='🆘 Спасение';
  updateRescueUI();
}
function updateRescueUI(){
  if(!rescueTarget)return;
  if(!physics||!physics.pos)return;
  const dist=Math.sqrt(Math.pow(physics.pos.x-rescueTarget.x,2)+Math.pow(physics.pos.z-rescueTarget.z,2));
  document.getElementById('gm-content').innerHTML='<div><span class="lbl">Цель:</span> <span class="val">'+(rescueFound?'✅ Найдено':'🔴 Не найдено')+'</span></div><div><span class="lbl">Расстояние:</span> <span class="val big">'+dist.toFixed(0)+' м</span></div>';
}
function checkRescue(){
  if(!rescueTarget||rescueFound||!physics||!physics.pos)return;
  const dx=physics.pos.x-rescueTarget.x,dz=physics.pos.z-rescueTarget.z;
  if(Math.sqrt(dx*dx+dz*dz)<6){rescueFound=true;showToast('🆘 ЦЕЛЬ НАЙДЕНА!');updateRescueUI();}
}
function buildFollow(){
  const car=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(3,1,5),new THREE.MeshStandardMaterial({color:0xff0000,metalness:0.7}));
  body.position.y=0.8;car.add(body);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(2,0.8,2),new THREE.MeshStandardMaterial({color:0x222222}));
  cab.position.set(0,1.6,-0.8);car.add(cab);
  for(let i=0;i<4;i++){
    const w=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.4,0.3,8),new THREE.MeshStandardMaterial({color:0x111111}));
    w.rotation.z=PI/2;w.position.set(i%2===0?1.5:-1.5,0.4,i<2?1.5:-1.5);car.add(w);
  }
  // Follow me uses a clear central plaza route. The old radius-50 route could
  // cross randomly generated Neon buildings and trap the dynamic target car.
  car.position.set(8,0,0);car.userData.worldObject=true;
  car.userData.physics='dynamic';
  car.userData.physicsOptions={mass:220,shape:'box',halfExtents:{x:1.6,y:1.0,z:2.6},offset:{x:0,y:1.0,z:0},gravityScale:0,lockY:0,avoidStatics:true,linearDamping:0.15,restitution:0.15,friction:0.65};
  scene.add(car);
  followTarget={group:car,angle:0,radius:8};followTimer=0;
  document.getElementById('gameModePanel').style.display='block';
  document.getElementById('gm-name').textContent='👁 Follow me';
  updateFollowUI();
}
function updateFollowUI(){
  if(!followTarget)return;
  const dx=physics.pos.x-followTarget.group.position.x,dz=physics.pos.z-followTarget.group.position.z;
  const dist=Math.sqrt(dx*dx+dz*dz);const inZone=dist<15&&physics.pos.y<25;
  document.getElementById('gm-content').innerHTML='<div><span class="lbl">В зоне:</span> <span class="val">'+(inZone?'✅ Да':'❌ Нет')+'</span></div><div><span class="lbl">Расстояние:</span> <span class="val">'+dist.toFixed(1)+' м</span></div><div><span class="lbl">Очки:</span> <span class="val big">'+Math.floor(followTimer)+'</span></div>';
}
function safeGroundTarget(x,z){
  const world=ensureSolidPhysics();
  const point=new THREE.Vector3(x,1,z);
  if(!world)return point;
  for(let iteration=0;iteration<4;iteration++){
    let moved=false;
    for(const body of world.bodies){
      if(!body.isStatic||body.kinematic||body.sensor)continue;
      const contact=window.SkyforgePhysics.sphereBodyContact(point,2.1,body);
      if(contact){point.addScaledVector(contact.normal,contact.penetration+0.12);moved=true;}
    }
    if(!moved)break;
  }
  return point;
}

function steerSolidBody(body,desiredX,desiredZ,lookAhead){
  const world=ensureSolidPhysics();
  if(!world||!body)return [desiredX,desiredZ];
  const direction=new THREE.Vector3(desiredX,0,desiredZ);
  const speed=direction.length();
  if(speed<0.01)return [desiredX,desiredZ];
  direction.multiplyScalar(1/speed);
  const start=window.SkyforgePhysics.bodyCenter(body);
  const end=start.clone().addScaledVector(direction,lookAhead||5);
  const hit=world.sweepSphere(start,end,Math.max(0.8,body.boundingRadius*0.55),false,true);
  if(!hit)return [desiredX,desiredZ];
  const normal=hit.normal.clone();normal.y=0;
  if(normal.lengthSq()<0.0001)return [desiredX,desiredZ];
  normal.normalize();
  const tangent=new THREE.Vector3(-normal.z,0,normal.x);
  if(tangent.dot(direction)<0)tangent.negate();
  // Follow the wall instead of driving into it. Keep the avoidance vector
  // bounded: an unbounded target error can otherwise produce huge impulses
  // after a contact and make a vehicle oscillate instead of following a route.
  const avoidance=tangent.multiplyScalar(speed).addScaledVector(normal,Math.min(1.5,speed*0.2));
  const maxSpeed=18;
  if(avoidance.length()>maxSpeed)avoidance.setLength(maxSpeed);
  return [avoidance.x,avoidance.z];
}

function limitHorizontalSpeed(x,z,maxSpeed){
  const speed=Math.hypot(x,z);
  if(speed<=maxSpeed||speed<1e-7)return [x,z];
  const scale=maxSpeed/speed;
  return [x*scale,z*scale];
}

function checkFollow(dt){
  if(!followTarget)return;
  const t=followTarget;
  t.angle+=0.3*dt;
  const routeRadius=t.radius||8;
  const cruiseSpeed=routeRadius*0.3;
  const routeTarget=safeGroundTarget(routeRadius*Math.cos(t.angle),routeRadius*Math.sin(t.angle));
  const targetX=routeTarget.x,targetZ=routeTarget.z;
  const body=t.group.userData.physicsBody;
  if(body&&!body.isStatic){
    let desiredX=-cruiseSpeed*Math.sin(t.angle)+(targetX-body.position.x)*1.2;
    let desiredZ=cruiseSpeed*Math.cos(t.angle)+(targetZ-body.position.z)*1.2;
    if(body.avoidNormal.lengthSq()>0.0001){const avoid=body.avoidNormal.clone();avoid.y=0;if(avoid.lengthSq()>0.0001){avoid.normalize();desiredX+=avoid.x*3;desiredZ+=avoid.z*3;}body.avoidNormal.set(0,0,0);}
    [desiredX,desiredZ]=steerSolidBody(body,desiredX,desiredZ,6);
    const maxSpeed=Math.max(6,cruiseSpeed+4);
    [desiredX,desiredZ]=limitHorizontalSpeed(desiredX,desiredZ,maxSpeed);
    const blend=Math.min(1,dt*3);
    body.velocity.x+=(desiredX-body.velocity.x)*blend;
    body.velocity.z+=(desiredZ-body.velocity.z)*blend;
    // A collision must not turn into a runaway vehicle. The controller can
    // recover smoothly while the physical solver remains responsible for the
    // actual contact response.
    [body.velocity.x,body.velocity.z]=limitHorizontalSpeed(body.velocity.x,body.velocity.z,maxSpeed*1.5);
    body.velocity.y=0;body.position.y=0;
  }else{
    t.group.position.x=targetX;t.group.position.z=targetZ;
  }
  t.group.rotation.y=-t.angle+PI/2;
  const dx=physics.pos.x-t.group.position.x,dz=physics.pos.z-t.group.position.z;
  const dist=Math.sqrt(dx*dx+dz*dz);
  if(dist<15&&physics.pos.y<25)followTimer+=dt;
  else followTimer=Math.max(0,followTimer-dt*0.5);
  updateFollowUI();
}


function checkCollisions(){
  if(crashState>0)return;
  let impact=solidImpactPending;
  solidImpactPending=0;
  if(solidPhysics&&physics&&params){
    impact=Math.max(impact,resolveDroneSolidCollision(physics.pos.clone()));
  }else{
    // Safe fallback for a missing optional physics script. The normal path
    // uses the full solid-world solver above.
    for(let i=0;i<obstacles.length;i++){
      const o=obstacles[i];
      const dx=physics.pos.x-o.x,dz=physics.pos.z-o.z;
      const d=Math.sqrt(dx*dx+dz*dz);
      if(d<o.r+0.4&&physics.pos.y<o.h+0.5){
        if(d>0.01){const nx=dx/d,nz=dz/d;physics.pos.x=o.x+(o.r+0.45)*nx;physics.pos.z=o.z+(o.r+0.45)*nz;}
        crash();return;
      }
    }
  }
  // Low-speed contacts are solid bumps, not automatic crashes. Hard impacts
  // retain the existing damage/recovery behaviour.
  if(impact>7)crash();
}


function updateDamageUI(){
  const list=document.getElementById('dmgList');
  const el=document.getElementById('damageIndicator');
  if(!list||!el)return;
  let hasDamage=false;
  let html='';
  for(let i=0;i<4;i++){
    const h=propellerHealth[i];
    const broken=propBrokenFlags[i];
    if(h<0.99||broken)hasDamage=true;
    const color=h<0.3?'#ff3333':h<0.7?'#ffaa00':'#00ff88';
    const txt=broken?'СЛОМАН':Math.round(h*100)+'%';
    html+='<div class="dmg-row'+(broken?' broken':'')+'"><span class="lbl">Винт '+(i+1)+':</span><span class="val" style="color:'+color+'">'+txt+'</span></div>';
  }
  if(!hasDamage)html='<div style="color:#88cc88">✓ Все системы в норме</div>';
  list.innerHTML=html;
  el.style.display=(hasDamage||crashState>0)?'block':'none';
}

function attachCargo(mass){
  cargoAttached=true;
  cargoMass=mass;
  cgOffsetTarget.y=-0.05;
  cgOffsetTarget.z=0.02;
  showToast('📦 Груз прикреплён: '+mass+' кг');
  sayCargoAttached();   
}

function detachCargo(){
  cargoAttached=false;
  cargoMass=0;
  cgOffsetTarget.set(0,0,0);
  showToast('📦 Груз откреплён');
  sayCargoDetached();   
}


function crash(){
  crashState=1.5;
  solidImpactPending=0;
  showToast('💥 СТОЛКНОВЕНИЕ!',true);
  playSfxImpact(1.4);
  playSfxBladeStrike();     
  sayCrash();
  
  gamepadRumble(1.0,0.8,450);
  physics.vel.set(0,0,0);physics.omega.set(0,0,0);
  
  physics.vrsIntensity=0;
  if(window._vMonState)window._vMonState.vrs=false;
  
  const dmgCount=1+Math.floor(Math.random()*3);
  for(let i=0;i<dmgCount;i++){
    const idx=Math.floor(Math.random()*4);
    const dmg=0.15+Math.random()*0.35;
    propellerHealth[idx]=Math.max(0.1,propellerHealth[idx]-dmg);
    if(propellerHealth[idx]<0.3){
      propBrokenFlags[idx]=true;
    }
  }
  updateDamageUI();
  
  cgOffsetTarget.x+=(Math.random()-0.5)*0.05;
  cgOffsetTarget.z+=(Math.random()-0.5)*0.05;
}


const WORLD_SPAWN={


  neon:      {x:  0, y:  0.6, z: 0},   
  islands:   {x:  0, y:  0.6, z: 0},   
  canyon:    {x:  0, y:  0.6, z: 0},   
  volcano:   {x: 90, y: 10,   z: 0},
  ruins:     {x: 38, y:  8, z: 0},
  arctic:    {x:  0, y:  0.6, z: 0},
  industrial:{x:  0, y:  0.6, z: 0},
  bamboo:    {x:  0, y:  0.6, z: 0},
  arena:     {x: 15, y:  8, z: 15},
  orbit:     {x:  0, y:  5, z: 0},
  ocean:     {x:  0, y:  3.5, z: 0},
  track:     {x: 60, y:  8, z: 0},
  physicsQuiz:{x: 0, y:  8, z: 0},
  coast:     {x: 60, y:  3, z: 0}
};
function startScene(name){
  document.getElementById('menu').style.display='none';
  document.getElementById('back').style.display='block';
  document.getElementById('hud').style.display='block';
  document.getElementById('controls').style.display='none';
  document.getElementById('recording').style.display='none';
  document.getElementById('minimap').style.display='block';
  document.getElementById('progressBar').style.display=name==='tutorial'?'flex':'none';
  document.getElementById('physPanel').style.display=showPhysics?'block':'none';
  document.getElementById('apPanel').style.display='none';
  document.getElementById('quizModal').style.display='none';
  document.getElementById('theoryPanel').style.display='none';
  document.getElementById('quizScore').style.display=(name==='physicsQuiz'&&!infMode)?'block':'none';
  document.getElementById('gameModePanel').style.display='none';
  document.getElementById('classSelector').style.display='none';
  document.getElementById('levelSelector').style.display='none';
  document.getElementById('uavSelector').style.display='none';
  document.getElementById('infPanel').style.display=(name==='physicsQuiz'&&infMode)?'block':'none';
  quizModalOpen=false;
  if(!scene)initThree();
  if(droneGroup){disposeObject3D(droneGroup);scene.remove(droneGroup);droneGroup=null;}
  if(ghostGroup){disposeObject3D(ghostGroup);scene.remove(ghostGroup);ghostGroup=null;}
  if(trailLine){disposeObject3D(trailLine);scene.remove(trailLine);trailLine=null;}
  if(dustPoints){disposeObject3D(dustPoints);scene.remove(dustPoints);dustPoints=null;}
  if(sparkPoints){disposeObject3D(sparkPoints);scene.remove(sparkPoints);sparkPoints=null;}
  if(groundEffectRing){disposeObject3D(groundEffectRing);scene.remove(groundEffectRing);groundEffectRing=null;}
  if(velocityArrow){velocityArrow.dispose&&velocityArrow.dispose();scene.remove(velocityArrow);velocityArrow=null;}
  if(windArrow){windArrow.dispose&&windArrow.dispose();scene.remove(windArrow);windArrow=null;}
  if(forceArrows.thrust){
    [forceArrows.thrust,forceArrows.gravity,forceArrows.drag,forceArrows.net].forEach(a=>{
      if(a){a.dispose&&a.dispose();scene.remove(a);}
    });
    forceArrows={};
  }
  if(followTarget&&followTarget.group){disposeObject3D(followTarget.group);scene.remove(followTarget.group);followTarget=null;}
  if(rescueTarget&&rescueTarget.group){disposeObject3D(rescueTarget.group);scene.remove(rescueTarget.group);rescueTarget=null;}
  deliveryPoints=[];infRings=[];
  clearWeatherParticles();
  if(birdGroup){disposeObject3D(birdGroup);scene.remove(birdGroup);birdGroup=null;}
  birds=[];
  cars.forEach(c=>{disposeObject3D(c);scene.remove(c);});cars=[];
  if(trainGroup){disposeObject3D(trainGroup);scene.remove(trainGroup);trainGroup=null;}
  humans.forEach(h=>{disposeObject3D(h);scene.remove(h);});humans=[];
  otherDrones.forEach(d=>{disposeObject3D(d);scene.remove(d);});otherDrones=[];
  campfireSmokes.forEach(cf=>{
    if(cf.fire){disposeObject3D(cf.fire);scene.remove(cf.fire);}
    cf.smokes.forEach(s=>{disposeObject3D(s);scene.remove(s);});
  });campfireSmokes=[];
  puddles.forEach(p=>{disposeObject3D(p);scene.remove(p);});puddles=[];
  replayBuffer=[];replayAccum=0;replayMode=false;replayPlaying=false;
  replayPlayhead=0;replaySpeed=1.0;replayLoop=true;
  const _rp=document.getElementById('replayPanel');if(_rp)_rp.style.display='none';
  if(photoMode)exitPhotoMode();
  photoCapturePending=false;photoMouseDown=false;
  lastSpokenAt={};lastSfxAt={};
  window._vMonState={batLow:false,batCrit:false,gpsWeak:false,gpsFail:false,vrs:false,linkLost:false};
  window._wasAirborne=false;
  const _rpBtn=document.getElementById('recPanelBtn');
  if(_rpBtn)_rpBtn.classList.toggle('active',recActive);
  if(recActive)recStop();
  MOTOR_THERMAL.temp=[25,25,25,25];
  gyroDrift={x:0,y:0,z:0};
  activeWarnings=[];renderWarnings();
  flightTimerValue=0;flightTimerRunning=false;
  rthActive=false;rthPhase='none';
  blackboxLog=[];blackboxRecording=false;
  document.getElementById('blackboxDot').style.display='block';
  flightMode=pilotProfile?'acro':'angle';
  updateFlightModeUI();
  const world=resolveScene(name);
  createWorld(world);
  if(name==='delivery')buildDelivery();
  if(name==='rescue')buildRescue();
  if(name==='follow')buildFollow();
  droneGroup=createDrone(false);
  params=new DroneParams(currentDroneModel);
  physics=new DronePhysics(params);
  controller=new CascadeController(params);
  autopilotCtrl=new AutopilotController(params);
  windModel=new WindModel();
  const _sp=WORLD_SPAWN[resolveScene(name)]||{x:0,y:0.5,z:0};
  physics.reset({x:_sp.x,y:_sp.y,z:_sp.z});
  physics._altHoldTarget=_sp.y;
  lastPhysicsPosZ=physics.pos.z;
  urbanGustVec.set(0,0,0);
  if(windModel){
    windModel.gust.set(0,0,0);
    windModel.turb.set(0,0,0);
    windModel.current.set(0,0,0);
  }
  if(physics){physics.vrsIntensity=0;}
  if(window._vMonState)window._vMonState.vrs=false; 
  crashState=0;solidImpactPending=0;resetTrail();
  telAlt=[];telPitch=[];telThrottle=[];telForce=[];telBattery=[];
  ghostRecording=[];ghostRecordingQuat=[];ghostRecordingThrottle=[];
  isRecording=false;isReplaying=false;ghostPlaybackIndex=0;
  MouseOrbit.theta=0;MouseOrbit.phi=PI/2.4;MouseOrbit.target.set(0,1,0);MouseOrbit.resetZoom();
  hoverMode=false;hoverTargetY=5.0;autopilotMode=false;autopilotLanding=false;
  mobileThrottleImpulse=0;mobileThrottleImpulseTime=0;mobileThrottleHold=0;
  motorFailureIndex=-1;motorFailureTimer=0;
  syncFlightControlButtons();
  document.getElementById('autopilotInd').style.display='none';
  currentScene=name;gameRunning=true;accumulator=0;cameraMode=0;
  usedModels[currentDroneModel]=true;locationsVisited[world]=true;
  saveAllProgress();checkAchievements();
  calibrationActive=false;calibrationProgress=0;
  compFilter={pitch:0,roll:0,yaw:0};
  ekf.pos.set(0,0,0);ekf.vel.set(0,0,0);
  ekf.posVariance=0.01;ekf.velVariance=0.05;ekf.confidence=1.0;
  magFailure=false;baroFailure=false;accelFailure=false;gpsFailure=false;
  imuTemperature=25;rawGyro={x:0,y:0,z:0};filteredGyro={x:0,y:0,z:0};
  gpsSatellites=12;gpsHdop=0.8;positionSigma=0.02;
  ofActive=false;ofQuality=0;
  magFailTimer=0;baroFailTimer=0;gpsFailTimer=0;baroDrift=0;
  imuFilterBuf=[];  
  if(satMeshes.length){satMeshes.forEach(s=>{disposeObject3D(s);scene.remove(s);});satMeshes=[];}
  if(ofPoints){disposeObject3D(ofPoints);scene.remove(ofPoints);ofPoints=null;}
  spawnGPSSatellites();
  createOpticalFlowVisual();
  updateSensorUI();
  const gd=document.getElementById('gpsDenied');if(gd)gd.style.display='none';
  const co=document.getElementById('calibOverlay');if(co)co.style.display='none';
  propellerHealth=[1,1,1,1];
  propBrokenFlags=[false,false,false,false];
  cgOffset.set(0,0,0);
  cgOffsetTarget.set(0,0,0);
  bladeFlapAngle=0;pFactorValue=0;inducedFlowValue=0;
  precessionValue=0;reactiveTorqueValue=0;machNumber=0;
  humidity=0.3+Math.random()*0.4;
  batteryInternalR=0;
  timeSinceArm=0;gyroBiasVariance=0.000001;gyroWhiteNoise=0.0015;
  linkQuality=1.0;linkQualityTarget=1.0;
  cargoAttached=false;cargoMass=0;
  spawnThermals();
  document.getElementById('damageIndicator').style.display='none';
  document.getElementById('thermalUpdraft').style.display='none';
  updateDamageUI();  
  homePos.copy(physics.pos);
  homeSet=true;
  initSensors();
  showRefactorUI();
  applyDefaultPanels();
  applyPilotProfile(true);  
  document.getElementById('blackboxDot').style.display='block';
  if(isMobile){
    document.getElementById('envPanel').style.display='none';
    document.getElementById('camPanel').style.display='none';
    document.getElementById('weatherInd').style.display='none';
    document.getElementById('seasonInd').style.display='none';
    document.getElementById('timeSlider').style.display='none';
    document.getElementById('compass').style.display='none';
    document.getElementById('flightTimer').style.display='none';
    document.getElementById('geofenceUI').style.display='none';
    document.getElementById('attitude').style.display='none';
    document.getElementById('homeArrow').style.display='none';
    document.getElementById('homeDistance').style.display='none';
  } else {
    document.getElementById('timeSlider').style.display='flex';
  }

  compassCtx=document.getElementById('compassCanvas').getContext('2d');
  attitudeCtx=document.getElementById('attitudeCanvas').getContext('2d');
  homeArrowCtx=document.getElementById('homeArrowCanvas').getContext('2d');
  if(calibrationTimer)clearTimeout(calibrationTimer);
  calibrationTimer=setTimeout(()=>{
    calibrationTimer=null;
    if(gameRunning&&currentScene===name)startGyroCalibration();
  },300);
  
  loadCustomPid();
  if(controller)applyPidToController();
  if(name==='tutorial'){
    const m=LESSONS[currentMission];
    if(m)showLessonHint('🎯 '+m.task);
  }
  showPreflightChecklist();
  const _biome2=WORLD_TO_BIOME[world]||'nature';
  const _hasCars  =(_biome2==='urban'||_biome2==='arena');
  const _hasBirds =(_biome2!=='space'&&_biome2!=='volcano');
  const _hasFires =(_biome2==='nature'||_biome2==='arctic'||
                    _biome2==='ocean'||_biome2==='volcano');
  const _hasDrones=(_biome2!=='space'&&_biome2!=='ocean');
  if(_hasBirds)  spawnBirds();
  if(_hasDrones) spawnOtherDrones();
  if(_hasCars)   spawnGroundTraffic();
  if(_hasFires)  spawnCampfires(); 
  // Include ambient vehicles, drones, mission props and loose debris in the
  // same physics world as the static architecture.
  rebuildSolidPhysics();
  initCameraController();
  cameraMode=0;
  applyCameraMode();
  zoomLevel=1.0;zoomTarget=1.0;shakeIntensity=0;
  document.getElementById('camPanel').style.display=(PANEL_STATE.cam?'flex':'none');
  if(nightVisionOn)toggleNightVision();
  if(thermalOn)toggleThermal();
  if(pipEnabled)togglePiP();
  if(lensDirtOn)toggleLensDirt();
  if(motionBlurOn)toggleMotionBlur();
  if(onboardingRec)stopOnboardRec();
  const tag=SCENE_ALIAS[name]?SCENE_ALIAS[name].tag:({neon:'🌆 НЕОН-СИТИ',islands:'🏝 ПАРЯЩИЕ ОСТРОВА',canyon:'🏜 КАНЬОНЫ',volcano:'🌋 ВУЛКАН',arctic:'❄ АРКТИКА',ruins:'🏛 РУИНЫ',industrial:'🏭 ИНДУСТРИАЛ',bamboo:'🎋 БАМБУК',orbit:'🛰 ОРБИТА',track:'🏁 ТРАССА',ocean:'🌊 ОКЕАН',arena:'♾ ПОЛИГОН'}[name]||'');
  if(tag)showToast(tag);
  setTimeout(()=>sayWelcome(),900);
  stopMusic(0.7);
  _updateMusicBtn();
  const _biome=WORLD_TO_BIOME[world]||'nature';
  if(soundEnabled&&audioCtx)startBiomeAmbient(_biome);
  updateWeatherAmbient(currentWeather);
  if(mixerPanelOpen)mxSync();
  if(name==='freeWind'||name==='coast'){windModel.enabled=true;windModel.base.set(1.5,0,0.8);}
  if(name==='physicsLab'){showPhysics=true;document.getElementById('physPanel').style.display='block';}
  if(name==='ghost')showToast('👻 G — записать полёт');
  if(name==='physicsQuiz'){
    if(infMode)showToast('♾ Бесконечная трасса! Летите вперёд');
    else{updateQuizScoreUI();quizSessionCorrect=0;quizSessionTotal=0;quizSessionStreak=0;}
  }
  if(name==='tutorial'){
    document.getElementById('mission').style.display='block';
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}').mission||0;
    currentMission=Math.min(saved,LESSONS.length-1);
    buildProgressBar();startLesson();
  }else{
    document.getElementById('mission').style.display='none';
  }
  if(!window.loopStarted){window.loopStarted=true;requestAnimationFrame(animate);}
}
function backToMenu(){
  document.getElementById('menu').style.display='flex';
  document.getElementById('back').style.display='none';
  document.getElementById('hud').style.display='none';
  document.getElementById('controls').style.display='none';
  document.getElementById('mission').style.display='none';
  document.getElementById('telemetry').style.display='none';
  document.getElementById('recording').style.display='none';
  document.getElementById('minimap').style.display='none';
  document.getElementById('progressBar').style.display='none';
  document.getElementById('autopilotInd').style.display='none';
  document.getElementById('physPanel').style.display='none';
  document.getElementById('apPanel').style.display='none';
  document.getElementById('quizModal').style.display='none';
  document.getElementById('theoryPanel').style.display='none';
  document.getElementById('quizScore').style.display='none';
  document.getElementById('gameModePanel').style.display='none';
  document.getElementById('theoryBrowser').style.display='none';
  document.getElementById('achBrowser').style.display='none';
  document.getElementById('classSelector').style.display='none';
  document.getElementById('levelSelector').style.display='none';
  document.getElementById('uavSelector').style.display='none';
  hideRefactorUI();
    ['anatomyPanel','pidTuner','flightCalc','failureSim','crashCase','certificateModal','regulations','lessonTarget','lessonHint'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.style.display='none';
  });
  if(lessonTargetMesh){scene.remove(lessonTargetMesh);disposeObject3D(lessonTargetMesh);lessonTargetMesh=null;}
  ['flightMode','compass','flightTimer','geofenceUI','stickIndicator','attitude','homeArrow','homeDistance','preflight','warnings','blackboxDot','weatherInd','seasonInd','envPanel','timeSlider','camPanel','pipWrap','onboardRec','cinemaBars','vignette','chromaAb','lensDirt','motionBlur','nightFilter','thermalFilter','gogglesOverlay','physExtra','damageIndicator','mixerInd','thermalUpdraft','sensorPanel','gpsSats','gpsDenied','calibOverlay'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.style.display='none';
  });
  if(onboardingRec)stopOnboardRec();
  if(nightVisionOn)toggleNightVision();
  if(thermalOn)toggleThermal();
  blackboxRecording=false;flightTimerRunning=false;
  clearWeatherParticles();
  if(puddles.length){puddles.forEach(p=>{disposeObject3D(p);scene.remove(p);});puddles=[];}
  if(birdGroup){disposeObject3D(birdGroup);scene.remove(birdGroup);birdGroup=null;}
  birds=[];
  cars.forEach(c=>{disposeObject3D(c);scene.remove(c);});cars=[];
  if(trainGroup){disposeObject3D(trainGroup);scene.remove(trainGroup);trainGroup=null;}
  humans.forEach(h=>{disposeObject3D(h);scene.remove(h);});humans=[];
  otherDrones.forEach(d=>{disposeObject3D(d);scene.remove(d);});otherDrones=[];
  campfireSmokes.forEach(cf=>{
    if(cf.fire){disposeObject3D(cf.fire);scene.remove(cf.fire);}
    cf.smokes.forEach(s=>{disposeObject3D(s);scene.remove(s);});
  });campfireSmokes=[];
  if(isMobile){
    document.getElementById('mobileControls').style.display='flex';
    document.getElementById('mobileButtons').style.display='flex';
  } else {
    document.getElementById('mobileControls').style.display='none';
    document.getElementById('mobileButtons').style.display='none';
  }
  if(calibrationTimer){clearTimeout(calibrationTimer);calibrationTimer=null;}
  calibrationActive=false;
  gameRunning=false;showTelemetry=false;isRecording=false;autopilotMode=false;
  replayMode=false;replayPlaying=false;replayBuffer=[];
  if(musicEnabled){if(!audioCtx)initAudio();startMusic(1.0);_updateMusicBtn();}
  stopBiomeAmbient(0.5);
  updateWeatherAmbient('clear');
  Object.keys(proximityNodes).forEach(k=>{
    const n=proximityNodes[k];
    if(!n)return;
    try{if(n.stop)n.stop();else if(n.src){n.src.stop();}}catch(e){}
    proximityNodes[k]=null;
  });
  const _rp=document.getElementById('replayPanel');if(_rp)_rp.style.display='none';
  if(photoMode)exitPhotoMode();
  photoCapturePending=false;photoMouseDown=false;
  quizModalOpen=false;infMode=false;
  loadAllProgress();
}
function toggleRecPanel(){
  const p=document.getElementById('recPanel');
  if(!p)return;
  p.style.display=(p.style.display==='block')?'none':'block';
}
function recSetFps(v){
  if(recActive)return;
  recFps=v;
  document.querySelectorAll('#recPanel button[data-fps]').forEach(b=>b.classList.toggle('active',parseInt(b.dataset.fps)===v));
}
function recSetBitrate(v){
  if(recActive)return;
  recBitrate=v;
  document.querySelectorAll('#recPanel button[data-br]').forEach(b=>b.classList.toggle('active',parseInt(b.dataset.br)===v));
}
function _pickMimeType(){
  const candidates=[
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  for(const c of candidates){
    if(typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(c))return c;
  }
  return '';
}
function recStart(){
  if(recActive)return;
  if(!renderer||!renderer.domElement){showToast('❌ Renderer не готов',true);return;}
  if(typeof MediaRecorder==='undefined'){showToast('❌ MediaRecorder не поддерживается',true);return;}
  try{
    const stream=renderer.domElement.captureStream(recFps);
    const mimeType=_pickMimeType();
    const opts={videoBitsPerSecond:recBitrate};
    if(mimeType)opts.mimeType=mimeType;
    recMediaRecorder=new MediaRecorder(stream,opts);
    recChunks=[];
    recMediaRecorder.ondataavailable=e=>{if(e.data&&e.data.size>0)recChunks.push(e.data);};
    recMediaRecorder.onstop=()=>{
      if(recChunks.length===0){
        showToast('⚠ Запись пуста',true);
        recActive=false;
        _recUiIdle();
        return;
      }
      try{
        recLastBlob=new Blob(recChunks,{type:'video/webm'});
        if(recLastUrl)URL.revokeObjectURL(recLastUrl);
        recLastUrl=URL.createObjectURL(recLastBlob);
        const size=recLastBlob.size;
        showToast('✅ Запись: '+(size/1024/1024).toFixed(1)+' МБ · Shift+G ещё раз или кнопка 📥');
        const dl=document.getElementById('recDlBtn');
        if(dl)dl.disabled=false;
      }catch(e){showToast('❌ Ошибка сборки',true);}
      recActive=false;
      _recUiIdle();
    };
    recMediaRecorder.onerror=e=>{
      console.error('MediaRecorder error',e);
      showToast('❌ Ошибка записи',true);
      recActive=false;
      _recUiIdle();
    };
    recMediaRecorder.start(100); 
    recActive=true;
    recStartTime=performance.now();
    recTimerAcc=0;
    _recUiActive();
    showToast('⏺ REC · макс '+recAutoStopSec+' с');
  }catch(e){
    console.error(e);
    showToast('❌ '+e.message,true);
    recActive=false;
  }
}
function recStop(){
  if(!recActive||!recMediaRecorder)return;
  try{recMediaRecorder.stop();}catch(e){}
  try{recMediaRecorder.stream.getTracks().forEach(t=>t.stop());}catch(e){}
}
function recDiscard(){
  if(recActive)return;
  if(recLastUrl){URL.revokeObjectURL(recLastUrl);recLastUrl=null;}
  recLastBlob=null;recChunks=[];
  const dl=document.getElementById('recDlBtn');
  if(dl)dl.disabled=true;
  const t=document.getElementById('recTime2');
  if(t)t.textContent='00:00.0';
  showToast('🗑 Буфер записи очищен');
}
function recDownloadLast(){
  if(!recLastBlob){showToast('❌ Нет записи',true);return;}
  const a=document.createElement('a');
  const d=new Date();
  const stamp=d.toISOString().replace(/[:.]/g,'-').slice(0,19);
  a.download='aether_clip_'+stamp+'.webm';
  a.href=recLastUrl;
  a.click();
  showToast('📥 Скачано: '+a.download);
}
function _recUiActive(){
  const badge=document.getElementById('recBadge');
  if(badge)badge.style.display='inline';
  const start=document.getElementById('recStartBtn');
  const stop=document.getElementById('recStopBtn');
  if(start)start.disabled=true;
  if(stop)stop.disabled=false;
}
function _recUiIdle(){
  const badge=document.getElementById('recBadge');
  if(badge)badge.style.display='none';
  const start=document.getElementById('recStartBtn');
  const stop=document.getElementById('recStopBtn');
  if(start)start.disabled=false;
  if(stop)stop.disabled=true;
}
function updateMediaBadge(){
  const rec=document.getElementById('mbRec');
  const rep=document.getElementById('mbReplay');
  const pho=document.getElementById('mbPhoto');
  if(rec)rec.style.display=recActive?'inline-block':'none';
  if(rep)rep.style.display=replayMode?'inline-block':'none';
  if(pho)pho.style.display=photoMode?'inline-block':'none';
  
  const bRec=document.getElementById('recPanelBtn');
  const bRep=document.getElementById('replayPanelBtn');
  const bPho=document.getElementById('photoPanelBtn');
  if(bRec)bRec.classList.toggle('active',recActive);
  if(bRep)bRep.classList.toggle('active',replayMode);
  if(bPho)bPho.classList.toggle('active',photoMode);
}
function updateRecorderTimer(dt){
  if(!recActive)return;
  const el=performance.now()-recStartTime;
  const total=el/1000;
  const m=Math.floor(total/60);
  const s=Math.floor(total%60);
  const ds=Math.floor((total*10)%10);
  const t=document.getElementById('recTime2');
  if(t)t.textContent=(m<10?'0':'')+m+':'+(s<10?'0':'')+s+'.'+ds;
  
  if(total>=recAutoStopSec){
    recStop();
    showToast('⏹ Авто-стоп: '+recAutoStopSec+' с');
  }
}
function enterPhotoMode(){
  if(photoMode)return;

  if(replayMode){replayMode=false;replayPlaying=false;
    const _rp=document.getElementById('replayPanel');if(_rp)_rp.style.display='none';
    physics.pos.copy(_savedPos);physics.quat.copy(_savedQuat);
    if(controller)controller.reset();
    showToast('🎬 → 📸');
  }
  photoMode=true;
  document.body.classList.add('photo-mode');
  _savedCamPos.copy(camera.position);
  _savedCamQuat.copy(camera.quaternion);
  photoCamPos.copy(camera.position);
  const e=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');
  photoCamYaw=e.y;photoCamPitch=e.x;
  photoFovTarget=camera.fov;
  const fovSlider=document.getElementById('ppFov');
  if(fovSlider)fovSlider.value=Math.round(camera.fov);
  const fovVal=document.getElementById('ppFovVal');
  if(fovVal)fovVal.textContent=Math.round(camera.fov)+'°';
  const panel=document.getElementById('photoPanel');
  if(panel)panel.style.display='block';
  showToast('📸 PHOTO MODE · Shift+P — выход');
}
function exitPhotoMode(){
  if(!photoMode)return;
  photoMode=false;
  document.body.classList.remove('photo-mode');
  document.body.classList.remove('photo-hud-hidden');
  photoHideHud=false;
  const panel=document.getElementById('photoPanel');
  if(panel)panel.style.display='none';
  camera.position.copy(_savedCamPos);
  camera.quaternion.copy(_savedCamQuat);
  camera.fov=70;
  camera.updateProjectionMatrix();
  const btn=document.getElementById('ppHudBtn');
  if(btn){btn.textContent='👁 Скрыть HUD';btn.classList.remove('active');}
  showToast('📸 Обычный режим');
}
function togglePhotoMode(){
  if(photoMode)exitPhotoMode();else enterPhotoMode();
}
function setPhotoFov(v){
  photoFovTarget=Math.max(20,Math.min(120,parseFloat(v)));
  const el=document.getElementById('ppFovVal');
  if(el)el.textContent=Math.round(photoFovTarget)+'°';
  const sl=document.getElementById('ppFov');
  if(sl&&document.activeElement!==sl)sl.value=photoFovTarget;
}
function togglePhotoHud(){
  photoHideHud=!photoHideHud;
  document.body.classList.toggle('photo-hud-hidden',photoHideHud);
  const btn=document.getElementById('ppHudBtn');
  if(btn){
    btn.textContent=photoHideHud?'👁 Показать HUD':'👁 Скрыть HUD';
    btn.classList.toggle('active',photoHideHud);
  }
}
function updatePhotoCamera(dt){
  if(!photoMode)return;
  
  if(photoMouseDown){
    photoCamYaw-=0;  
  }
  const spd=photoCamSpeed*((Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'))?3:1);
  const fx=-Math.sin(photoCamYaw),fz=-Math.cos(photoCamYaw);
  const rx=Math.cos(photoCamYaw),rz=-Math.sin(photoCamYaw);
  if(Input.isDown('KeyW')){photoCamPos.x+=fx*spd*dt;photoCamPos.z+=fz*spd*dt;}
  if(Input.isDown('KeyS')){photoCamPos.x-=fx*spd*dt;photoCamPos.z-=fz*spd*dt;}
  if(Input.isDown('KeyD')){photoCamPos.x+=rx*spd*dt;photoCamPos.z+=rz*spd*dt;}
  if(Input.isDown('KeyA')){photoCamPos.x-=rx*spd*dt;photoCamPos.z-=rz*spd*dt;}
  if(Input.isDown('KeyQ'))photoCamPos.y-=spd*dt;
  if(Input.isDown('KeyE'))photoCamPos.y+=spd*dt;
  
  camera.position.copy(photoCamPos);
  _e1.set(photoCamPitch,photoCamYaw,0,'YXZ');
  _q1.setFromEuler(_e1);
  camera.quaternion.copy(_q1);
  
  if(Math.abs(camera.fov-photoFovTarget)>0.05){
    camera.fov+=(photoFovTarget-camera.fov)*Math.min(1,dt*10);
    camera.updateProjectionMatrix();
  }
}
function capturePhoto(){
  
  photoCapturePending=true;
  showToast('📷 Снимок…');
}
function _performPhotoCapture(){
  if(!renderer||!camera||!scene)return;
  try{
    renderer.render(scene,camera);
    const url=renderer.domElement.toDataURL('image/png');
    const a=document.createElement('a');
    const d=new Date();
    const stamp=d.toISOString().replace(/[:.]/g,'-').slice(0,19);
    a.download='aether_photo_'+stamp+'.png';
    a.href=url;
    a.click();
    showToast('✅ PNG сохранён');
  }catch(e){
    showToast('❌ Ошибка захвата',true);
  }
}
function initPhotoControls(){
  if(!renderer||!renderer.domElement){console.warn('initPhotoControls: renderer не готов');return;}
  if(initPhotoControls._done)return;
  initPhotoControls._done=true;
  const cv=renderer.domElement;
  cv.addEventListener('mousedown',e=>{
    if(!photoMode||e.button!==0)return;
    photoMouseDown=true;photoLastX=e.clientX;photoLastY=e.clientY;
    e.preventDefault();e.stopPropagation();
  },true);
  window.addEventListener('mouseup',()=>{photoMouseDown=false;});
  window.addEventListener('mousemove',e=>{
    if(!photoMode||!photoMouseDown)return;
    const dx=e.clientX-photoLastX;
    const dy=e.clientY-photoLastY;
    photoLastX=e.clientX;photoLastY=e.clientY;
    photoCamYaw-=dx*0.003;
    photoCamPitch-=dy*0.003;
    photoCamPitch=Math.max(-PI/2+0.05,Math.min(PI/2-0.05,photoCamPitch));
  });
  cv.addEventListener('wheel',e=>{
    if(!photoMode)return;
    e.preventDefault();
    setPhotoFov(photoFovTarget+e.deltaY*0.03);
  },{passive:false,capture:true});
}
function recordReplayFrame(){
  if(!physics)return;
  replayBuffer.push({
    t: performance.now(),
    px: physics.pos.x, py: physics.pos.y, pz: physics.pos.z,
    qx: physics.quat.x, qy: physics.quat.y, qz: physics.quat.z, qw: physics.quat.w,
    vx: physics.vel.x, vy: physics.vel.y, vz: physics.vel.z,
    wx: physics.omega.x, wy: physics.omega.y, wz: physics.omega.z,
    m0: physics.motorRPMs[0], m1: physics.motorRPMs[1],
    m2: physics.motorRPMs[2], m3: physics.motorRPMs[3],
    thrust: physics.thrust,
    mode: flightMode,
    cam: cameraMode
  });
  if(replayBuffer.length>REPLAY_MAX_FRAMES)replayBuffer.shift();
  if(replayPlayhead>=replayBuffer.length-1&&!replayPlaying)replayPlayhead=replayBuffer.length-1;
}
function toggleReplayMode(){
  if(!replayMode&&replayBuffer.length<20){
    showToast('🎬 Мало данных — полетайте ещё',true);
    return;
  }
  if(!replayMode&&photoMode){exitPhotoMode();showToast('📸 → 🎬');}
  replayMode=!replayMode;
  const panel=document.getElementById('replayPanel');
  if(replayMode){
    replayPlaying=true;
    replayPlayhead=0;
    _savedPos.copy(physics.pos);
    _savedQuat.copy(physics.quat);
    physics.vel.set(0,0,0);
    physics.omega.set(0,0,0);
    if(panel)panel.style.display='block';
    _updateReplayPlayBtn();
    showToast('🎬 REPLAY · Shift+R — выход');
  }else{
    replayPlaying=false;
    physics.pos.copy(_savedPos);
    physics.quat.copy(_savedQuat);
    if(controller){controller.reset();}
    if(panel)panel.style.display='none';
    showToast('🎬 Выход из реплея');
  }
}
function replayTogglePlay(){
  if(!replayMode)return;
  replayPlaying=!replayPlaying;
  if(replayPlaying&&replayPlayhead>=replayBuffer.length-1)replayPlayhead=0;
  _updateReplayPlayBtn();
}

function replayRewind(){
  replayPlayhead=0;
}

function replayToggleLoop(){
  replayLoop=!replayLoop;
  const b=document.getElementById('rpLoopBtn');
  if(b)b.classList.toggle('active',replayLoop);
}

function replaySetSpeed(s){
  replaySpeed=s;
  document.querySelectorAll('#replayPanel button[data-spd]').forEach(b=>{
    b.classList.toggle('active',parseFloat(b.dataset.spd)===s);
  });
}

function replaySeek(v){
  if(!replayBuffer.length)return;
  replayPlayhead=(parseFloat(v)/1000)*(replayBuffer.length-1);
}

function _updateReplayPlayBtn(){
  const b=document.getElementById('rpPlayBtn');
  if(b)b.textContent=replayPlaying?'⏸':'▶';
}

function updateReplay(dt){
  if(!replayBuffer.length)return;
  const maxIdx=replayBuffer.length-1;
  if(replayPlaying){
    replayPlayhead+=replaySpeed*REPLAY_RATE*dt;
    if(replayPlayhead>=maxIdx){
      if(replayLoop){replayPlayhead=0;}
      else{replayPlayhead=maxIdx;replayPlaying=false;_updateReplayPlayBtn();}
    }
    if(replayPlayhead<0)replayPlayhead=0;
  }
  const f=replayBuffer[Math.floor(replayPlayhead)];
  if(!f)return;
  physics.pos.set(f.px,f.py,f.pz);
  physics.quat.set(f.qx,f.qy,f.qz,f.qw);
  physics.quat.normalize();
  physics.euler.setFromQuaternion(physics.quat,'YXZ');
  physics.vel.set(f.vx,f.vy,f.vz);
  physics.omega.set(f.wx,f.wy,f.wz);
  physics.thrust=f.thrust;
  physics.motorRPMs[0]=f.m0;physics.motorRPMs[1]=f.m1;
  physics.motorRPMs[2]=f.m2;physics.motorRPMs[3]=f.m3;
  if(flightMode!==f.mode){flightMode=f.mode;updateFlightModeUI();}
  if(cameraMode!==f.cam){cameraMode=f.cam;applyCameraMode();}
  
  const sec=replayPlayhead/REPLAY_RATE;
  const total=(replayBuffer.length-1)/REPLAY_RATE;
  const el=document.getElementById('rpTime');
  if(el)el.textContent=sec.toFixed(1)+' / '+total.toFixed(1)+' с';
  const sl=document.getElementById('rpSlider');
  if(sl&&document.activeElement!==sl)sl.value=Math.round((replayPlayhead/maxIdx)*1000);
}


let lookOffsetYaw=0;
let lookOffsetPitch=0;

const MouseOrbit={
  isDragging:false,lastX:0,lastY:0,theta:0,phi:PI/4,userZoom:0,autoZoom:0,target:null,
  init(){
    this.target=new THREE.Vector3(0,1,0);
    const cv=renderer.domElement;
    cv.addEventListener('mousedown',e=>{if(photoMode)return;if(e.button===0){this.isDragging=true;this.lastX=e.clientX;this.lastY=e.clientY;cv.style.cursor='grabbing';}});
    window.addEventListener('mouseup',()=>{this.isDragging=false;cv.style.cursor='grab';});
    window.addEventListener('mousemove',e=>{
      if(!this.isDragging)return;
      this.theta-=(e.clientX-this.lastX)*0.005;
      this.phi+=(e.clientY-this.lastY)*0.005;
      this.phi=Math.max(0.15,Math.min(PI/2-0.05,this.phi));
      this.lastX=e.clientX;this.lastY=e.clientY;
    });
    cv.addEventListener('wheel',e=>{
      if(photoMode)return;
      if(cameraMode===0||cameraMode===7){
        this.userZoom+=e.deltaY*0.01;
        this.userZoom=Math.max(-5,Math.min(25,this.userZoom));
      }else{
        
        setZoom(zoomTarget-e.deltaY*0.001);
      }
      e.preventDefault();
    },{passive:false});
    cv.style.cursor='grab';




    cv.style.touchAction='none';
    let touchId=null,lastTX=0,lastTY=0;
    let pinchStartDist=0,pinchStartZoom=0;
    let touchStartedOnUI=false;

    const _isUITarget=(t)=>{
      if(!t||!t.closest)return false;
      return !!(t.closest('.joystick')||t.closest('button')||
                t.closest('input')||t.closest('#topright')||
                t.closest('#mobileButtons')||t.closest('#hudSettings')||
                t.closest('#panelManager')||t.closest('.modal-wrap')||
                t.closest('#mixerPanel')||t.closest('#recPanel')||
                t.closest('#photoPanel')||t.closest('#replayPanel')||
                t.closest('#voicePanel'));
    };

    cv.addEventListener('touchstart',e=>{
      if(photoMode)return;             
      if(_isUITarget(e.target)){touchStartedOnUI=true;return;}
      touchStartedOnUI=false;
      if(e.touches.length===1){
        touchId=e.touches[0].identifier;
        lastTX=e.touches[0].clientX;
        lastTY=e.touches[0].clientY;
        e.preventDefault();
      }else if(e.touches.length===2){
        touchId=null;
        const dx=e.touches[0].clientX-e.touches[1].clientX;
        const dy=e.touches[0].clientY-e.touches[1].clientY;
        pinchStartDist=Math.max(1,Math.sqrt(dx*dx+dy*dy));
        pinchStartZoom=this.userZoom;
        e.preventDefault();
      }
    },{passive:false});

    cv.addEventListener('touchmove',e=>{
      if(photoMode||touchStartedOnUI)return;
      if(e.touches.length===1&&touchId!==null){
        const t=Array.from(e.touches).find(x=>x.identifier===touchId);
        if(!t)return;
        const dx=t.clientX-lastTX;
        const dy=t.clientY-lastTY;
        lastTX=t.clientX;lastTY=t.clientY;
        if(cameraMode===0||cameraMode===7){
          
          this.theta-=dx*0.008;
          this.phi+=dy*0.008;
          this.phi=Math.max(0.15,Math.min(PI/2-0.05,this.phi));
        }else{
          
          lookOffsetYaw-=dx*0.006;
          lookOffsetPitch-=dy*0.006;
          lookOffsetPitch=Math.max(-0.9,Math.min(0.9,lookOffsetPitch));
          lookOffsetYaw=Math.max(-PI,Math.min(PI,lookOffsetYaw));
        }
        e.preventDefault();
      }else if(e.touches.length===2&&pinchStartDist>0){
        const dx=e.touches[0].clientX-e.touches[1].clientX;
        const dy=e.touches[0].clientY-e.touches[1].clientY;
        const dist=Math.max(1,Math.sqrt(dx*dx+dy*dy));
        const ratio=dist/pinchStartDist;
        if(cameraMode===0||cameraMode===7){
          
          this.userZoom=pinchStartZoom-(ratio-1)*15;
          this.userZoom=Math.max(-5,Math.min(25,this.userZoom));
        }else{
          
          setZoom(Math.max(0.5,Math.min(3.0,zoomTarget/ratio)));
        }
        e.preventDefault();
      }
    },{passive:false});

    cv.addEventListener('touchend',e=>{
      if(e.touches.length===0){touchId=null;pinchStartDist=0;touchStartedOnUI=false;}
      else if(e.touches.length===1){
        touchId=e.touches[0].identifier;
        lastTX=e.touches[0].clientX;
        lastTY=e.touches[0].clientY;
        pinchStartDist=0;
      }
    },{passive:true});
    cv.addEventListener('touchcancel',()=>{touchId=null;pinchStartDist=0;touchStartedOnUI=false;},{passive:true});
  },
  update(cam,pos,sm){
    if(!this.target)return;
    this.target.lerp(pos,sm);
    const at=Math.min(this.target.y*0.3,8);
    this.autoZoom+=(at-this.autoZoom)*0.02;
    const r=7+this.autoZoom+this.userZoom;
    const sp=Math.sin(this.phi),cp=Math.cos(this.phi);
    const st=Math.sin(this.theta),ct=Math.cos(this.theta);
    cam.position.set(this.target.x+r*sp*st,this.target.y+r*cp,this.target.z+r*sp*ct);
    cam.lookAt(this.target);
  },
  resetZoom(){this.userZoom=0;this.autoZoom=0;}
};

function buildEnvironmentMap(){
  const pmrem=new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene=new THREE.Scene();
  const skyGeo=new THREE.SphereGeometry(50,24,16);
  const skyMat=new THREE.ShaderMaterial({
    side:THREE.BackSide,
    uniforms:{
      cTop:{value:new THREE.Color(0x2a6cb0)},
      cMid:{value:new THREE.Color(0x9fc8e8)},
      cBot:{value:new THREE.Color(0x3a2820)}
    },
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 cTop;uniform vec3 cMid;uniform vec3 cBot;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c;if(h>0.0){c=mix(cMid,cTop,pow(h,0.65));}else{c=mix(cMid,cBot,pow(-h,0.45));}gl_FragColor=vec4(c,1.0);}'
  });
  envScene.add(new THREE.Mesh(skyGeo,skyMat));
  const sun=new THREE.Mesh(
    new THREE.SphereGeometry(3,16,10),
    new THREE.MeshBasicMaterial({color:0xffeecc})
  );
  sun.position.set(28,42,26);
  envScene.add(sun);
  const ground=new THREE.Mesh(
    new THREE.SphereGeometry(45,16,10),
    new THREE.MeshBasicMaterial({color:0x2a2018,side:THREE.BackSide})
  );
  ground.position.y=-40;
  envScene.add(ground);
  const rt=pmrem.fromScene(envScene,0.04,0.1,100);
  scene.environment=rt.texture;
  pmrem.dispose();
}
function initThree(){
  scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0x88aac0,80,1400);
  const skyGeo=new THREE.SphereGeometry(1800,20,12);
  const skyMat=new THREE.ShaderMaterial({
    uniforms:{
      topColor:{value:new THREE.Color(0x0a4a8c)},
      midColor:{value:new THREE.Color(0x5aade0)},
      bottomColor:{value:new THREE.Color(0xa9c9df)},
      cloudColor:{value:new THREE.Color(0xffffff)},
      cloudCover:{value:0.35},
      time:{value:0}
    },
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'uniform vec3 topColor;uniform vec3 midColor;uniform vec3 bottomColor;',
      'uniform vec3 cloudColor;uniform float cloudCover;uniform float time;',
      'varying vec3 vW;',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float noise(vec2 p){',
      '  vec2 i=floor(p),f=fract(p);',
      '  float a=hash(i),b=hash(i+vec2(1.0,0.0)),c=hash(i+vec2(0.0,1.0)),d=hash(i+vec2(1.0,1.0));',
      '  vec2 u=f*f*(3.0-2.0*f);',
      '  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}',
      'float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=0.5;}return v;}',
      'void main(){',
      '  vec3 dir=normalize(vW);',
      '  float h=normalize(vW+vec3(0.0,30.0,0.0)).y;',
      '  vec3 c;',
      '  if(h>0.0){c=mix(midColor,topColor,pow(max(h,0.0),0.55));}',
      '  else{c=mix(midColor,bottomColor,pow(max(-h,0.0),0.4));}',
      '  if(h>0.02){',
      '    vec2 uv=dir.xz/max(0.08,dir.y);',
      '    uv*=0.35;',
      '    float n=fbm(uv+vec2(time*0.01,time*0.006));',
      '    float cl=smoothstep(cloudCover,cloudCover+0.35,n);',
      '    c=mix(c,cloudColor,cl*0.65*smoothstep(0.02,0.35,h));',
      '  }',
      '  gl_FragColor=vec4(c,1.0);',
      '}'
    ].join('\n'),
    side:THREE.BackSide,depthWrite:false
  });
  scene.add(new THREE.Mesh(skyGeo,skyMat));
  scene.userData.skyMat=skyMat;
  camera=new THREE.PerspectiveCamera(70,window.innerWidth/window.innerHeight,0.1,2000);
  camera.position.set(0,3,8);
  renderer=new THREE.WebGLRenderer({antialias:DEV.antialias,powerPreference:'high-performance',stencil:false});
  // Software WebGL (common on remote desktops and some embedded devices) can
  // otherwise render this scene at only a few frames per second. Keep the
  // full simulation, but use a lighter presentation when no GPU is available.
  try{
    const gl=renderer.getContext();
    const debugInfo=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=debugInfo?gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL):'';
    if(/swiftshader|llvmpipe|software/i.test(gpu||'')){
      isLowEnd=true;DEV.isLowEnd=true;DEV.shadows=false;DEV.pixelRatio=1;
      DEV.worldScale=0.65;DEV.particleScale=0.65;DEV.ambientScale=0.6;
      DEV.heavyEffects=false;DEV.rimLight=false;godRaysEnabled=false;
      document.body.classList.add('is-lowend');
    }
  }catch(e){}
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,DEV.pixelRatio));
  renderer.shadowMap.enabled=DEV.shadows;
  renderer.shadowMap.type=DEV.shadows?THREE.PCFSoftShadowMap:THREE.BasicShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=0.8;
  // The restored materials use hex colours authored in sRGB.  Applying the
  // sRGB output transform as well double-converts them and washes the scene out.
  renderer.outputEncoding=THREE.LinearEncoding;
  document.body.appendChild(renderer.domElement);
  const ambient=new THREE.AmbientLight(0xd8ecff,0.32);
  scene.add(ambient);scene.userData.ambient=ambient;
  const hemi=new THREE.HemisphereLight(0xaad4ff,0x5a6a4a,0.32);
  scene.add(hemi);scene.userData.hemi=hemi;
  const sun=new THREE.DirectionalLight(0xfff4e0,0.60);
  sun.position.set(200,300,200);sun.castShadow=true;
  sun.shadow.mapSize.set(DEV.shadowMapSize,DEV.shadowMapSize);
  sun.shadow.camera.left=-60;sun.shadow.camera.right=60;
  sun.shadow.camera.top=60;sun.shadow.camera.bottom=-60;
  sun.shadow.camera.near=0.5;sun.shadow.camera.far=400;
  sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.03;
  sun.shadow.radius=1.4;
  scene.add(sun);scene.add(sun.target);scene.userData.sun=sun;
  if(DEV.rimLight){
    const rim=new THREE.DirectionalLight(0x88ccff,0.22);
    rim.position.set(-200,200,-200);
    scene.add(rim);scene.userData.rim=rim;
  }

  clock=new THREE.Clock();
  MouseOrbit.init();
  window.addEventListener('resize',()=>{
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,DEV.pixelRatio));
  });
  document.getElementById('loading').style.display='none';
  minimapCtx=document.getElementById('minimap').getContext('2d');
  compassCtx=document.getElementById('compassCanvas').getContext('2d');
  attitudeCtx=document.getElementById('attitudeCanvas').getContext('2d');
  homeArrowCtx=document.getElementById('homeArrowCanvas').getContext('2d');

  createGodRays();
}

function makeDroneEnvTexture(){
  const cv=document.createElement('canvas');
  cv.width=64;cv.height=32;
  const ctx=cv.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,32);
  g.addColorStop(0,'#dceaff');
  g.addColorStop(0.5,'#a8c8e8');
  g.addColorStop(0.65,'#5a7a9a');
  g.addColorStop(1,'#1a2028');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,64,32);
  ctx.fillStyle='#fffbe6';
  ctx.beginPath();ctx.arc(48,6,4,0,Math.PI*2);ctx.fill();
  const tex=new THREE.CanvasTexture(cv);
  tex.mapping=THREE.EquirectangularReflectionMapping;
  return tex;
}
function createDrone(ghost){
  ghost=ghost||false;
  const group=new THREE.Group();
  const m=DRONE_MODELS[currentDroneModel];
  const op=ghost?0.35:1.0;
  const isGhost=ghost;

  const droneEnv=ghost?null:makeDroneEnvTexture();
  const matMain=new THREE.MeshStandardMaterial({
    color:isGhost?0x88aaff:m.colorMain,
    metalness:isGhost?0.35:0.65,
    roughness:isGhost?0.55:0.38,
    envMap:droneEnv,envMapIntensity:0.85,
    transparent:isGhost,opacity:op});
  const matAccent=new THREE.MeshStandardMaterial({
    color:isGhost?0xaaccff:m.colorAccent,
    metalness:0.88,roughness:0.18,
    emissive:isGhost?0x223344:m.colorAccent,
    emissiveIntensity:isGhost?0.3:0.55,
    envMap:droneEnv,envMapIntensity:1.3,
    transparent:isGhost,opacity:op});
  const matDark=new THREE.MeshStandardMaterial({
    color:0x0e0e0e,metalness:0.92,roughness:0.28,
    envMap:ghost?null:droneEnv,envMapIntensity:1.0,
    transparent:isGhost,opacity:op});
  
  const matArm=new THREE.MeshStandardMaterial({
    color:isGhost?0xaabbcc:0x1c1c1c,
    metalness:0.55,roughness:0.45,
    envMap:ghost?null:droneEnv,envMapIntensity:0.7,
    transparent:isGhost,opacity:op});
  const matGlass=new THREE.MeshStandardMaterial({
    color:0x000308,metalness:1.0,roughness:0.02,
    emissive:isGhost?0x000000:0x001133,emissiveIntensity:0.9,
    envMap:droneEnv,envMapIntensity:2.2,
    transparent:isGhost,opacity:op});
  
  const matAlu=new THREE.MeshStandardMaterial({
    color:0x2a2e36,metalness:0.95,roughness:0.22,
    envMap:ghost?null:droneEnv,envMapIntensity:1.4,
    transparent:isGhost,opacity:op});

  const matTpu=new THREE.MeshStandardMaterial({
    color:0x121214,metalness:0.05,roughness:0.95,
    transparent:isGhost,opacity:op});
  const bw=m.bodyW,bh=m.bodyH,bd=m.bodyD;
  // Keep the visual propeller diameter proportional to the aircraft's
  // specifications. The physics model uses the same inch-to-metre conversion.
  const propRadius=Math.max(0.075,Math.min(0.42,(m.propDiameter||5)*0.038));
  group.userData.modelKey=currentDroneModel;
  group.userData.propRadius=propRadius;

  
  if(m.shape==='wedge'){
    const body=new THREE.Mesh(new THREE.ConeGeometry(bw*0.75,bd,4),matMain);
    body.rotation.x=-PI/2;body.rotation.y=PI/4;
    body.castShadow=!isGhost;body.receiveShadow=!isGhost;group.add(body);
    
    const keel=new THREE.Mesh(new THREE.BoxGeometry(bw*0.5,bh*0.6,bd*0.7),matAccent);
    keel.position.y=bh*0.4;keel.castShadow=!isGhost;group.add(keel);
    
    const canopy=new THREE.Mesh(new THREE.SphereGeometry(bw*0.28,10,6,0,PI*2,0,PI*0.5),matAccent);
    canopy.position.set(0,bh*0.55,bd*0.05);canopy.scale.set(1,0.5,1.4);group.add(canopy);
  
    for(let s=-1;s<=1;s+=2){
      const rib=new THREE.Mesh(new THREE.BoxGeometry(0.008,bh*0.8,bd*0.6),matAccent);
      rib.position.set(s*bw*0.22,bh*0.1,bd*0.1);group.add(rib);
    }
    
    for(let s=-1;s<=1;s+=2){
      const wl=new THREE.Mesh(new THREE.BoxGeometry(bw*0.4,0.006,0.10),matAccent);
      wl.position.set(s*bw*0.25,bh*0.15,bd*0.42);
      wl.rotation.z=s*0.35;
      group.add(wl);
    }
  }else if(m.shape==='saucer'){
    
    const top=new THREE.Mesh(new THREE.SphereGeometry(bw*0.60,18,10),matMain);
    top.scale.set(1,0.32,1);top.castShadow=!isGhost;group.add(top);
    
    const rimOuter=new THREE.Mesh(new THREE.TorusGeometry(bw*0.60,0.028,8,24),matAccent);
    rimOuter.rotation.x=PI/2;group.add(rimOuter);
    const rimInner=new THREE.Mesh(new THREE.TorusGeometry(bw*0.42,0.015,6,20),matDark);
    rimInner.position.y=bh*0.05;rimInner.rotation.x=PI/2;group.add(rimInner);
    
    for(let a=0;a<4;a++){
      const ang=a*PI/2+PI/4;
      const panel=new THREE.Mesh(new THREE.BoxGeometry(0.008,bh*0.05,bw*0.5),matDark);
      panel.position.set(Math.cos(ang)*bw*0.3,bh*0.10,Math.sin(ang)*bw*0.3);
      panel.rotation.y=-ang;
      group.add(panel);
    }
    
    const dome=new THREE.Mesh(new THREE.SphereGeometry(bw*0.22,12,8),matAccent);
    dome.position.y=bh*0.48;dome.scale.set(1,0.7,1);group.add(dome);
    
    const skid=new THREE.Mesh(new THREE.CylinderGeometry(0.020,0.020,bh*0.3,6),matDark);
    skid.position.y=-bh*0.28;group.add(skid);
  }else if(m.shape==='needle'){
    
    const body=new THREE.Mesh(new THREE.CylinderGeometry(bw*0.35,bw*0.55,bd,10),matMain);
    body.rotation.x=PI/2;body.castShadow=!isGhost;group.add(body);
    
    const nose=new THREE.Mesh(new THREE.ConeGeometry(bw*0.35,0.35,10),matAccent);
    nose.rotation.x=-PI/2;nose.position.z=-bd/2-0.15;group.add(nose);
    const tail=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.20,0.16),matAccent);
    tail.rotation.x=PI/2;tail.position.set(0,bh*0.62,bd*0.28);group.add(tail);
    
    for(let a=0;a<4;a++){
      const ang=a*PI/2+PI/4;
      const fin=new THREE.Mesh(new THREE.BoxGeometry(0.010,0.20,0.14),matAccent);
      fin.position.set(Math.cos(ang)*0.03,bh*0.62+Math.sin(ang)*0.03,bd*0.42);
      fin.rotation.z=ang;
      group.add(fin);
    }
  
    for(let s=-1;s<=1;s+=2){
      const canard=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.12,0.10),matAccent);
      canard.position.set(s*bw*0.45,bh*0.05,-bd*0.15);
      canard.rotation.z=s*0.15;
      group.add(canard);
    }
  }else if(m.shape==='tri'){
    const base=new THREE.Mesh(new THREE.CylinderGeometry(bw*0.60,bw*0.60,bh,3),matMain);
    base.castShadow=!isGhost;group.add(base);
    
    const top=new THREE.Mesh(new THREE.CylinderGeometry(bw*0.30,bw*0.30,bh*0.8,3),matAccent);
    top.position.y=bh*0.7;group.add(top);
    
    const boom=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,bd*0.35,8),matArm);
    boom.position.set(0,0,bd*0.35);boom.rotation.x=PI/2;group.add(boom);
    
    const tailMount=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.05,10),matDark);
    tailMount.position.set(0,0,bd*0.52);group.add(tailMount);
    
    for(let a=0;a<3;a++){
      const ang=a*PI*2/3;
      const rib=new THREE.Mesh(new THREE.BoxGeometry(0.008,bh*0.6,bd*0.4),matAccent);
      rib.position.set(Math.cos(ang)*bw*0.35,bh*0.05,Math.sin(ang)*bw*0.35);
      rib.rotation.y=-ang;
      group.add(rib);
    }
  }else{
    
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),matMain);
    body.castShadow=!isGhost;body.receiveShadow=!isGhost;group.add(body);
    
    const top=new THREE.Mesh(new THREE.BoxGeometry(bw*0.75,bh*0.6,bd*0.65),matAccent);
    top.position.y=bh*0.7;top.castShadow=!isGhost;group.add(top);
    
    const nose=new THREE.Mesh(new THREE.BoxGeometry(bw*0.60,bh*0.5,0.12),matAccent);
    nose.position.set(0,bh*0.3,-bd/2-0.05);group.add(nose);
    
    for(let s=-1;s<=1;s+=2){
      const panel=new THREE.Mesh(new THREE.BoxGeometry(0.006,bh*0.4,bd*0.4),matDark);
      panel.position.set(s*bw*0.5,bh*0.0,bd*0.1);group.add(panel);
      
      for(let k=-1;k<=1;k++){
        const stripe=new THREE.Mesh(new THREE.BoxGeometry(0.010,0.008,bd*0.30),matAccent);
        stripe.position.set(s*bw*0.50,bh*(k*0.15),bd*0.1);
        group.add(stripe);
      }
    }
    
    const bottomPlate=new THREE.Mesh(new THREE.BoxGeometry(bw*0.85,0.008,bd*0.85),matDark);
    bottomPlate.position.y=-bh*0.5;group.add(bottomPlate);
    
    for(let s=-1;s<=1;s+=2)for(let k=-1;k<=1;k+=2){
      const bolt=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.010,6),matAlu);
      bolt.position.set(s*bw*0.30,-bh*0.51,k*bd*0.30);
      bolt.rotation.x=PI/2;
      group.add(bolt);
    }
  }
  if(!isGhost){
    const noseLed=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),new THREE.MeshStandardMaterial({color:0xff2222,emissive:0xff0000,emissiveIntensity:2.5}));
    noseLed.position.set(0,bh*0.2,-bd/2-0.15);group.add(noseLed);
  }
  if(m.hasCamera){
    
    const camHousing=new THREE.Mesh(new THREE.BoxGeometry(0.085,0.060,0.062),matDark);
    camHousing.position.set(0,-bh*0.62,-bd*0.35);
    camHousing.castShadow=!isGhost;group.add(camHousing);
    
    const lensRing=new THREE.Mesh(new THREE.TorusGeometry(0.024,0.006,6,16),matAlu);
    lensRing.rotation.x=PI/2;lensRing.position.set(0,-bh*0.62,-bd*0.35-0.032);
    group.add(lensRing);
    
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.020,0.020,0.020,12),matGlass);
    lens.rotation.x=PI/2;lens.position.set(0,-bh*0.62,-bd*0.35-0.040);
    group.add(lens);
    
    if(!isGhost){
      const irLed=new THREE.Mesh(new THREE.SphereGeometry(0.006,6,5),new THREE.MeshStandardMaterial({color:0xff2200,emissive:0xff0000,emissiveIntensity:2.5}));
      irLed.position.set(0,-bh*0.62+0.025,-bd*0.35-0.028);
      group.add(irLed);
    }
    
    const servo=new THREE.Mesh(new THREE.BoxGeometry(0.020,0.020,0.020),matAlu);
    servo.position.set(0.058,-bh*0.62,-bd*0.35);
    group.add(servo);
  }
  if(m.hasAntenna){
    
    const antBase=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.018,0.024,8),matDark);
    antBase.position.set(bw*0.25,bh*0.9,bd*0.30);group.add(antBase);
    
    const antJoint=new THREE.Mesh(new THREE.SphereGeometry(0.010,8,6),matAlu);
    antJoint.position.set(bw*0.25,bh*0.92,bd*0.30);group.add(antJoint);
    
    const ant=new THREE.Mesh(new THREE.CylinderGeometry(0.0045,0.006,0.22,6),matAccent);
    ant.position.set(bw*0.25,bh*0.92+0.11,bd*0.30);
    ant.rotation.x=-0.18;
    group.add(ant);
    
    const coilMat=matAccent.clone();
    coilMat.color.setHex(0x00ff88);
    coilMat.emissive.setHex(0x00ff88);
    coilMat.emissiveIntensity=isGhost?0.4:1.2;
    for(let c=0;c<4;c++){
      const coil=new THREE.Mesh(new THREE.TorusGeometry(0.008,0.0018,4,10),coilMat);
      coil.position.set(bw*0.25,bh*0.92+0.20+c*0.012,bd*0.30);
      coil.rotation.x=PI/2;
      group.add(coil);
    }
    
    if(!isGhost){
      const antLed=new THREE.Mesh(new THREE.SphereGeometry(0.008,8,6),new THREE.MeshStandardMaterial({color:0x00ff88,emissive:0x00ff88,emissiveIntensity:2.5}));
      antLed.position.set(bw*0.25,bh*0.92+0.25,bd*0.30);
      group.add(antLed);
    }
  }
  const props=[],glows=[],bells=[];
  m.armAngles.forEach((deg,i)=>{
    const angle=deg*PI/180;
    const px=Math.sin(angle)*m.armLength;
    const pz=-Math.cos(angle)*m.armLength;
    
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.024,0.030,m.armLength,8),matArm);
    arm.position.set(px*0.5,0,pz*0.5);
    arm.rotation.z=PI/2;arm.rotation.y=angle;
    arm.castShadow=!isGhost;group.add(arm);
    
    const armCap=new THREE.Mesh(new THREE.TorusGeometry(0.030,0.005,6,12),matAccent);
    armCap.position.set(px*0.5-Math.sin(angle)*m.armLength*0.5,0,pz*0.5+Math.cos(angle)*m.armLength*0.5);
    armCap.rotation.y=angle+PI/2;
    armCap.rotation.x=PI/2;
    armCap.transparent=isGhost;armCap.material.opacity=isGhost?op*0.6:0.9;
    group.add(armCap);

    
    const motorBell=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.052,0.060,12),matDark);
    motorBell.position.set(px,0.02,pz);motorBell.castShadow=!isGhost;group.add(motorBell);
    const bellSpin=new THREE.Mesh(new THREE.CylinderGeometry(0.046,0.050,0.054,12),matAccent);
    bellSpin.position.set(px,0.022,pz);group.add(bellSpin);
    bells.push(bellSpin);
    
    for(let f=0;f<4;f++){
      const fin=new THREE.Mesh(new THREE.TorusGeometry(0.050,0.0035,4,14),matDark);
      fin.position.set(px,0.005+f*0.012,pz);
      fin.rotation.x=PI/2;
      group.add(fin);
    }
    
    const motorCap=new THREE.Mesh(new THREE.CylinderGeometry(0.038,0.048,0.010,12),matAlu);
    motorCap.position.set(px,0.055,pz);group.add(motorCap);
    
    const motorShaft=new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.009,0.018,8),matAlu);
    motorShaft.position.set(px,0.064,pz);group.add(motorShaft);

    
    const ledC=isGhost?0x88aaff:(m.ledColors[i%m.ledColors.length]||0x00ff88);
    const ledMat=new THREE.MeshStandardMaterial({
      color:ledC,emissive:ledC,emissiveIntensity:isGhost?1:3.2,
      transparent:isGhost,opacity:isGhost?op*0.7:1});
    const ledRing=new THREE.Mesh(new THREE.TorusGeometry(0.058,0.008,6,18),ledMat);
    ledRing.position.set(px,0.055,pz);ledRing.rotation.x=-PI/2;group.add(ledRing);
    
    const ledInner=new THREE.Mesh(new THREE.TorusGeometry(0.052,0.004,6,16),ledMat);
    ledInner.position.set(px,0.058,pz);ledInner.rotation.x=-PI/2;group.add(ledInner);

    
    const propGroup=new THREE.Group();
    propGroup.position.set(px,0.075,pz);
    if(m.ducted){
    
      const ductRadius=Math.max(0.10,propRadius*1.18);
      const ductOuter=new THREE.Mesh(new THREE.CylinderGeometry(ductRadius,ductRadius,0.035,20,1,true),matTpu);
      ductOuter.position.y=-0.005;propGroup.add(ductOuter);
      const ductRim=new THREE.Mesh(new THREE.TorusGeometry(ductRadius,0.010,6,20),matDark);
      ductRim.position.y=0.015;ductRim.rotation.x=PI/2;propGroup.add(ductRim);
    }else{
    
      const disc=new THREE.Mesh(new THREE.CircleGeometry(propRadius,24),new THREE.MeshBasicMaterial({
        color:i%2===0?0x66d8ff:0xffcc66,transparent:true,opacity:isGhost?0.10:0.14,
        side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
      disc.rotation.x=-PI/2;propGroup.add(disc);
      const disc2=new THREE.Mesh(new THREE.CircleGeometry(propRadius*0.74,20),new THREE.MeshBasicMaterial({
        color:i%2===0?0x00aaff:0xffaa00,transparent:true,opacity:isGhost?0.14:0.20,
        side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
      disc2.rotation.x=-PI/2;propGroup.add(disc2);
    }
    
    const bladeMat=new THREE.MeshStandardMaterial({
      color:i%2===0?0x00aaff:0xffaa00,
      transparent:true,opacity:isGhost?0.35:0.92,
      metalness:0.55,roughness:0.38});
    const bladeLen=m.ducted?propRadius*0.82:propRadius;
    for(let b=0;b<3;b++){
      const ang=b*PI*2/3;
      const blade=new THREE.Mesh(new THREE.BoxGeometry(bladeLen,0.004,0.024),bladeMat);
      blade.position.set(Math.cos(ang)*bladeLen*0.5,0,Math.sin(ang)*bladeLen*0.5);
      blade.rotation.y=-ang;
      propGroup.add(blade);
    }
    
    const hubNut=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.012,0.012,8),matAlu);
    hubNut.position.y=0.006;propGroup.add(hubNut);

    group.add(propGroup);props.push(propGroup);
    if(!isGhost){
      const glow=new THREE.Mesh(new THREE.CylinderGeometry(0.010,0.010,1,5),new THREE.MeshBasicMaterial({color:0x00ff88,transparent:true,opacity:0.7,blending:THREE.AdditiveBlending}));
      glow.position.set(px,0.5,pz);glow.scale.y=0;glow.visible=false;
      group.add(glow);glows.push(glow);
    }
  });
  
  if(m.hasStabilizers){
    const stab=new THREE.Mesh(new THREE.BoxGeometry(bw*0.9,0.010,0.16),matAccent);
    stab.position.set(0,bh*0.10,bd*0.55);stab.castShadow=!isGhost;group.add(stab);
    for(let s=-1;s<=1;s+=2){
      const elev=new THREE.Mesh(new THREE.BoxGeometry(bw*0.42,0.008,0.07),matAccent);
      elev.position.set(s*bw*0.35,bh*0.16,bd*0.60);
      elev.rotation.z=s*0.15;group.add(elev);
      
      const arrow=new THREE.Mesh(new THREE.BoxGeometry(0.006,bh*0.15,0.03),matDark);
      arrow.position.set(s*bw*0.35,bh*0.20,bd*0.60);
      arrow.rotation.z=s*0.15;group.add(arrow);
    }
  }

  
  if(currentDroneModel==='heavy'||currentDroneModel==='cargo'||currentDroneModel==='cinematic'){
    [[bw*0.30,bd*0.30],[-bw*0.30,bd*0.30],[bw*0.30,-bd*0.30],[-bw*0.30,-bd*0.30]].forEach(p=>{
    
      const shockAbs=new THREE.Mesh(new THREE.CylinderGeometry(0.010,0.010,0.05,8),matAlu);
      shockAbs.position.set(p[0],-bh-0.025,p[1]);group.add(shockAbs);
    
      const coil=new THREE.Mesh(new THREE.TorusGeometry(0.014,0.0025,4,10),matAccent);
      coil.position.set(p[0],-bh-0.025,p[1]);
      coil.rotation.x=PI/2;group.add(coil);
    
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.009,0.10,6),matDark);
      leg.position.set(p[0],-bh-0.10,p[1]);leg.castShadow=!isGhost;group.add(leg);
    
      const foot=new THREE.Mesh(new THREE.SphereGeometry(0.022,10,8),matTpu);
      foot.position.set(p[0],-bh-0.16,p[1]);
      foot.scale.set(1,0.6,1);
      group.add(foot);
    });
  }

  
  if(currentDroneModel==='cargo'){
    const boxMat=new THREE.MeshStandardMaterial({
      color:0x8a6a1a,metalness:0.35,roughness:0.75,
      transparent:isGhost,opacity:op});
    const box1=new THREE.Mesh(new THREE.BoxGeometry(bw*0.75,bh*1.2,bd*0.60),boxMat);
    box1.position.set(0,-bh*1.15,0);box1.castShadow=!isGhost;group.add(box1);
    
    for(let i=-1;i<=1;i++){
      const strap=new THREE.Mesh(new THREE.BoxGeometry(bw*0.78,0.010,bd*0.62),matDark);
      strap.position.set(0,-bh*1.15+i*bh*0.40,0);
      group.add(strap);
    
      const mark=new THREE.Mesh(new THREE.BoxGeometry(bw*0.55,0.006,0.008),matAccent);
      mark.position.set(0,-bh*1.15+i*bh*0.40,bd*0.305);
      group.add(mark);
    }
    
    for(let s=-1;s<=1;s+=2)for(let k=-1;k<=1;k+=2){
      const hook=new THREE.Mesh(new THREE.TorusGeometry(0.012,0.0035,4,10),matAlu);
      hook.position.set(s*bw*0.28,-bh*0.55,k*bd*0.22);
      hook.rotation.x=PI/2;group.add(hook);
    }
  }

  
  if(currentDroneModel==='cinematic'){
    const gimbalYoke=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.008,6,20),matAlu);
    gimbalYoke.position.set(0,-bh-0.08,-bd*0.25);
    gimbalYoke.rotation.y=PI/2;
    group.add(gimbalYoke);
    const gimbalBall=new THREE.Mesh(new THREE.SphereGeometry(0.050,12,10),matDark);
    gimbalBall.position.set(0,-bh-0.08,-bd*0.25);group.add(gimbalBall);
    
    const camBody=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.055,0.080),matDark);
    camBody.position.set(0,-bh-0.08,-bd*0.25-0.055);group.add(camBody);
    for(let s=-1;s<=1;s+=2){
      const lensRing=new THREE.Mesh(new THREE.TorusGeometry(0.020,0.004,6,14),matAlu);
      lensRing.rotation.x=PI/2;
      lensRing.position.set(s*0.020,-bh-0.08,-bd*0.25-0.095);
      group.add(lensRing);
      const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.016,0.012,12),matGlass);
      lens.rotation.x=PI/2;
      lens.position.set(s*0.020,-bh-0.08,-bd*0.25-0.100);
      group.add(lens);
    }
    
    for(let s=-1;s<=1;s+=2){
      const rub=new THREE.Mesh(new THREE.SphereGeometry(0.008,6,5),matTpu);
      rub.position.set(s*0.025,-bh-0.03,-bd*0.25);
      group.add(rub);
    }
  }

  
  if(currentDroneModel==='longrange'){
    const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.008,0.16,6),matDark);
    mast.position.set(0,bh+0.10,bd*0.20);group.add(mast);
    
    const gpsBox=new THREE.Mesh(new THREE.CylinderGeometry(0.030,0.030,0.012,10),matAlu);
    gpsBox.position.set(0,bh+0.19,bd*0.20);group.add(gpsBox);
    const gpsDome=new THREE.Mesh(new THREE.SphereGeometry(0.024,10,6,0,PI*2,0,PI*0.5),matAccent);
    gpsDome.position.set(0,bh+0.19,bd*0.20);group.add(gpsDome);
    
    const pitot=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.20,6),matAlu);
    pitot.rotation.x=PI/2;
    pitot.position.set(bw*0.30,bh*0.20,-bd/2-0.10);
    group.add(pitot);
    const pitotTip=new THREE.Mesh(new THREE.SphereGeometry(0.008,6,5),matAccent);
    pitotTip.position.set(bw*0.30,bh*0.20,-bd/2-0.20);
    group.add(pitotTip);
  }

  
  if(currentDroneModel==='racing'){
    
    for(let s=-1;s<=1;s+=2){
      const wing=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.006,bd*0.4),matAccent);
      wing.position.set(s*bw*0.30,-bh*0.45,bd*0.10);
      wing.rotation.z=s*0.20;
      group.add(wing);
    }
    
    const splitter=new THREE.Mesh(new THREE.BoxGeometry(bw*0.75,0.005,0.05),matAccent);
    splitter.position.set(0,-bh*0.55,-bd/2-0.02);
    group.add(splitter);
  }

  
  if(currentDroneModel==='tiny'){
    m.armAngles.forEach((deg)=>{
      const angle=deg*PI/180;
      const px=Math.sin(angle)*m.armLength;
      const pz=-Math.cos(angle)*m.armLength;
      const cage=new THREE.Mesh(new THREE.TorusGeometry(0.10,0.004,4,12),matTpu);
      cage.position.set(px,0.05,pz);
      cage.rotation.x=PI/2;
      group.add(cage);
    
      for(let a=0;a<3;a++){
        const ang=a*PI*2/3;
        const post=new THREE.Mesh(new THREE.CylinderGeometry(0.003,0.003,0.05,4),matTpu);
        post.position.set(px+Math.cos(ang)*0.08,0.025,pz+Math.sin(ang)*0.08);
        group.add(post);
      }
    });
  }
  if(!ghost){
    propellers=props;motorGlows=glows;motorBells=bells;
    forceArrows={};
    forceArrows.thrust=new THREE.ArrowHelper(new THREE.Vector3(0,1,0),new THREE.Vector3(),1,0xff2222,0.15,0.08);
    forceArrows.gravity=new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(),1,0x4488ff,0.15,0.08);
    forceArrows.drag=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),1,0x00ff88,0.15,0.08);
    forceArrows.net=new THREE.ArrowHelper(new THREE.Vector3(0,1,0),new THREE.Vector3(),1,0xaa44ff,0.15,0.08);
    velocityArrow=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),1,0xffff00,0.15,0.08);
    windArrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),1,0xff88ff,0.15,0.08);
    scene.add(forceArrows.thrust,forceArrows.gravity,forceArrows.drag,forceArrows.net,velocityArrow,windArrow);
    groundEffectRing=new THREE.Mesh(new THREE.RingGeometry(0.6,0.9,24),new THREE.MeshBasicMaterial({color:0x00ff88,transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
    groundEffectRing.rotation.x=-PI/2;scene.add(groundEffectRing);
    const tg=new THREE.BufferGeometry();
    const tP=new Float32Array(trailMaxPoints*3);
    const tC=new Float32Array(trailMaxPoints*3);
    for(let i=0;i<trailMaxPoints;i++)tP[i*3+1]=-100;
    tg.setAttribute('position',new THREE.BufferAttribute(tP,3));
    tg.setAttribute('color',new THREE.BufferAttribute(tC,3));
    trailLine=new THREE.Points(tg,new THREE.PointsMaterial({size:0.22,vertexColors:true,transparent:true,opacity:0.85,depthWrite:false,blending:THREE.AdditiveBlending}));
    scene.add(trailLine);
    createDust();
    createPropWash();
    if(!sparkPoints)createSparks();
    const sh=new THREE.Mesh(new THREE.CircleGeometry(0.5,10),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.35}));
    sh.rotation.x=-PI/2;scene.add(sh);group.userData.shadow=sh;
  }
  scene.add(group);
  return group;
}
function createPropWash(){
  if(propWashGroup){disposeObject3D(propWashGroup);scene.remove(propWashGroup);}
  propWashGroup=new THREE.Group();
  propWashGroup.userData.worldObject=true;
  propWashGroup.userData.physics='none';
  const m=DRONE_MODELS[currentDroneModel];
  m.armAngles.forEach((deg,i)=>{
    const angle=deg*PI/180;
    const px=Math.sin(angle)*m.armLength;
    const pz=-Math.cos(angle)*m.armLength;
    const cone=new THREE.Mesh(
      new THREE.ConeGeometry(0.20,1.2,10,1,true),
      new THREE.MeshBasicMaterial({color:0x88ddff,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending})
    );
    cone.position.set(px,-0.7,pz);
    cone.rotation.x=PI;
    cone.userData._idx=i;
    propWashGroup.add(cone);
  });
  scene.add(propWashGroup);
}
function createDust(){
  const pos=new Float32Array(DUST_COUNT*3);
  const col=new Float32Array(DUST_COUNT*3);
  dustVelocities=[];
  for(let i=0;i<DUST_COUNT;i++){
    pos[i*3+1]=-100;
    col[i*3]=0.9;col[i*3+1]=0.75;col[i*3+2]=0.5;
    dustVelocities.push(new THREE.Vector3());
  }
  const gm=new THREE.BufferGeometry();
  gm.setAttribute('position',new THREE.BufferAttribute(pos,3));
  gm.setAttribute('color',new THREE.BufferAttribute(col,3));
  dustPoints=new THREE.Points(gm,new THREE.PointsMaterial({size:0.18,vertexColors:true,transparent:true,opacity:0.55,depthWrite:false}));
  scene.add(dustPoints);
}
function updateDust(dt){
  if(!dustPoints)return;
  const pos=dustPoints.geometry.attributes.position.array;
  dustSpawnTimer+=dt;
  const tr=physics.thrust/Math.max(0.01,params.mass*params.gravity);
  const low=physics.pos.y<2.0;
  if(tr>0.8&&low&&dustSpawnTimer>0.04){
    dustSpawnTimer=0;
    const burst=tr>1.2?5:3;
    const push=0.6+Math.max(0,tr-1)*1.4;
    for(let k=0;k<burst;k++)
      for(let i=0;i<DUST_COUNT;i++)
        if(pos[i*3+1]<-50){
          const a=Math.random()*PI*2,r=0.3+Math.random()*0.5;
          pos[i*3]=physics.pos.x+Math.cos(a)*r;
          pos[i*3+1]=0.1;
          pos[i*3+2]=physics.pos.z+Math.sin(a)*r;
          dustVelocities[i].set(Math.cos(a)*(push+Math.random()*0.6),0.6+Math.random()*0.6*push,Math.sin(a)*(push+Math.random()*0.6));
          break;
        }
  }
  for(let i=0;i<DUST_COUNT;i++){
    if(pos[i*3+1]>-50){
      pos[i*3]+=dustVelocities[i].x*dt;
      pos[i*3+1]+=dustVelocities[i].y*dt;
      pos[i*3+2]+=dustVelocities[i].z*dt;
      dustVelocities[i].multiplyScalar(0.94);
      dustVelocities[i].y-=0.5*dt;
      if(pos[i*3+1]>2.5||pos[i*3+1]<0)pos[i*3+1]=-100;
    }
  }
  dustPoints.geometry.attributes.position.needsUpdate=true;
}
function createSparks(){
  const N=DEV.sparkCount;
  const pos=new Float32Array(N*3);
  const col=new Float32Array(N*3);
  sparkData=[];
  for(let i=0;i<N;i++){
    pos[i*3+1]=-100;
    const c=Math.random()<0.5?new THREE.Color(0x00e5ff):new THREE.Color(0x66d8ff);
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
    sparkData.push({vx:0,vy:0,vz:0,life:0});
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  sparkPoints=new THREE.Points(g,new THREE.PointsMaterial({size:0.10,vertexColors:true,transparent:true,opacity:0.75,depthWrite:false,blending:THREE.AdditiveBlending}));
  scene.add(sparkPoints);
}
function updateSparks(dt){
  if(!sparkPoints)return;
  const pos=sparkPoints.geometry.attributes.position.array;
  const N=sparkData.length;
  if(physics.pos.y>1.5&&Math.random()<0.3){
    for(let i=0;i<N;i++){
      if(pos[i*3+1]<-50){
        const a=Math.random()*PI*2;const r=0.4+Math.random()*0.5;
        pos[i*3]=physics.pos.x+Math.cos(a)*r;
        pos[i*3+1]=physics.pos.y+(Math.random()-0.3)*0.4;
        pos[i*3+2]=physics.pos.z+Math.sin(a)*r;
        sparkData[i].vx=(Math.random()-0.5)*0.4-physics.vel.x*0.15;
        sparkData[i].vy=0.15+Math.random()*0.3;
        sparkData[i].vz=(Math.random()-0.5)*0.4-physics.vel.z*0.15;
        sparkData[i].life=0.6+Math.random()*0.6;
        break;
      }
    }
  }
  for(let i=0;i<N;i++){
    if(pos[i*3+1]>-50){
      pos[i*3]+=sparkData[i].vx*dt;
      pos[i*3+1]+=sparkData[i].vy*dt;
      pos[i*3+2]+=sparkData[i].vz*dt;
      sparkData[i].vx*=0.96;sparkData[i].vz*=0.96;
      sparkData[i].life-=dt;
      if(sparkData[i].life<=0)pos[i*3+1]=-100;
    }
  }
  sparkPoints.geometry.attributes.position.needsUpdate=true;
}
function resetTrail(){
  if(!trailLine)return;
  const pos=trailLine.geometry.attributes.position.array;
  const col=trailLine.geometry.attributes.color.array;
  for(let i=0;i<trailMaxPoints;i++){
    pos[i*3]=0;pos[i*3+1]=-100;pos[i*3+2]=0;
    col[i*3]=0;col[i*3+1]=0;col[i*3+2]=0;
  }
  trailLine.geometry.attributes.position.needsUpdate=true;
  trailLine.geometry.attributes.color.needsUpdate=true;
  trailHeadIndex=0;trailTimer=0;
}




function togglePiP(){
  if(DEV.isLowEnd&&!pipEnabled){showToast('⚠ PiP отключён на слабых устройствах',true);return;}
  pipEnabled=!pipEnabled;
  const w=document.getElementById('pipWrap');
  if(w)w.style.display=pipEnabled?'block':'none';
  const b=document.getElementById('camBtnPip');
  if(b)b.classList.toggle('active',pipEnabled);
  showToast(pipEnabled?'📺 PiP вкл':'📺 PiP выкл');
}

function toggleNightVision(){
  if(DEV.isLowEnd&&!nightVisionOn){showToast('⚠ Эффект отключён на слабых устройствах',true);return;}
  nightVisionOn=!nightVisionOn;
  const f=document.getElementById('nightFilter');
  if(f)f.style.display=nightVisionOn?'block':'none';
  const b=document.getElementById('camBtnNight');
  if(b)b.classList.toggle('active',nightVisionOn);

  if(renderer){
    renderer.toneMappingExposure=nightVisionOn?1.6:1.05;
  }
  showToast(nightVisionOn?'🌙 Ночное видение':'🌙 Обычный вид');
}

function toggleThermal(){
  if(DEV.isLowEnd&&!thermalOn){showToast('⚠ Эффект отключён на слабых устройствах',true);return;}
  thermalOn=!thermalOn;
  const f=document.getElementById('thermalFilter');
  if(f)f.style.display=thermalOn?'block':'none';
  const b=document.getElementById('camBtnThermal');
  if(b)b.classList.toggle('active',thermalOn);

  if(renderer){
    if(thermalOn){
      renderer.domElement.style.filter='saturate(0.3) contrast(1.6) brightness(1.1) hue-rotate(-20deg)';
    }else{
      renderer.domElement.style.filter='';
    }
  }
  showToast(thermalOn?'🌡 Тепловизор вкл':'🌡 Тепловизор выкл');
}

function toggleShake(){
  shakeEnabled=!shakeEnabled;
  const b=document.getElementById('camBtnShake');
  if(b)b.classList.toggle('active',shakeEnabled);
  showToast(shakeEnabled?'〰 Тряска вкл':'〰 Тряска выкл');
}

function toggleLensDirt(){
  if(DEV.isLowEnd&&!lensDirtOn){showToast('⚠ Эффект отключён на слабых устройствах',true);return;}
  lensDirtOn=!lensDirtOn;
  const f=document.getElementById('lensDirt');
  if(f)f.style.display=lensDirtOn?'block':'none';
  const b=document.getElementById('camBtnDirt');
  if(b)b.classList.toggle('active',lensDirtOn);
  showToast(lensDirtOn?'💧 Грязь вкл':'💧 Грязь выкл');
}

function toggleMotionBlur(){
  if(DEV.isLowEnd&&!motionBlurOn){showToast('⚠ Эффект отключён на слабых устройствах',true);return;}
  motionBlurOn=!motionBlurOn;
  const f=document.getElementById('motionBlur');
  if(f)f.style.display=motionBlurOn?'block':'none';
  showToast(motionBlurOn?'💨 Motion blur вкл':'💨 Motion blur выкл');
}

function toggleVignette(){
  const f=document.getElementById('vignette');
  const on=f.style.display!=='block';
  f.style.display=on?'block':'none';
  showToast(on?'🔲 Виньетка вкл':'🔲 Виньетка выкл');
}

function toggleChroma(){
  const f=document.getElementById('chromaAb');
  const on=f.style.display!=='block';
  f.style.display=on?'block':'none';
  showToast(on?'🌈 Хром. аберрация вкл':'🌈 Хром. аберрация выкл');
}

function updateZoom(dt){

  zoomLevel+=(zoomTarget-zoomLevel)*Math.min(1,dt*6);
}

function setZoom(z){
  zoomTarget=Math.max(0.5,Math.min(3.0,z));
}

function updateCameraShake(dt){
  if(!shakeEnabled){shakeIntensity=0;return;}

  const avgRPM=(physics.motorRPMs[0]+physics.motorRPMs[1]+physics.motorRPMs[2]+physics.motorRPMs[3])/4;
  const rpmNorm=Math.min(1,avgRPM/Math.max(1,params.maxRPM));
  shakeIntensity=rpmNorm*0.008;
}

function updatePiP(){
  if(!pipEnabled||!pipCtx||!renderer||!pipCamera)return;
  const src=renderer.domElement;
  const dst=document.getElementById('pipCanvas');
  if(!dst)return;

  try{
    pipCtx.drawImage(src,0,0,dst.width,dst.height);
  }catch(e){}
}

function updateOnboardRec(dt){
  if(!onboardingRec)return;
  recTime+=dt;
  const m=Math.floor(recTime/60);
  const s=Math.floor(recTime%60);
  const el=document.getElementById('recTime');
  if(el)el.textContent=(m<10?'0':'')+m+':'+(s<10?'0':'')+s;
}

function startOnboardRec(){
  onboardingRec=true;
  recTime=0;
  const el=document.getElementById('onboardRec');
  if(el)el.style.display='flex';
  document.getElementById('recording').style.display='none';
}

function stopOnboardRec(){
  onboardingRec=false;
  const el=document.getElementById('onboardRec');
  if(el)el.style.display='none';
}


function readInput(){
  const cmd={pitch:0,roll:0,yawRate:0,throttle:0};




  const kbdActive=
    Input.isDown('KeyW')||Input.isDown('KeyS')||
    Input.isDown('KeyA')||Input.isDown('KeyD')||
    Input.isDown('KeyQ')||Input.isDown('KeyE')||
    Input.isDown('ArrowUp')||Input.isDown('ArrowDown')||
    Input.isDown('ArrowLeft')||Input.isDown('ArrowRight')||
    Input.isDown('Space')||
    Input.isDown('ShiftLeft')||Input.isDown('ShiftRight');

  const useGamepad=gamepadState.connected&&!gamepadState.sticksIdle&&!kbdActive;
  const impulseActive=mobileThrottleImpulseTime>0&&performance.now()<mobileThrottleImpulseUntil;
  if(impulseActive)cmd.throttle+=mobileThrottleImpulse*0.45;
  else if(mobileThrottleImpulseTime>0){mobileThrottleImpulseTime=0;mobileThrottleImpulse=0;}
  if(isMobile&&!useGamepad&&mobileThrottleHold&&!impulseActive)cmd.throttle+=mobileThrottleHold*0.24;


  if(useGamepad){
    const _rt=(typeof gamepadState.rt==='number')?gamepadState.rt:0;
    const _lt=(typeof gamepadState.lt==='number')?gamepadState.lt:0;
    const _trigDelta=_rt-_lt;
    if(Math.abs(_trigDelta)>0.05){
      cmd.throttle += applyRateCurve(_trigDelta,inputRates.throttle);
    }else{
      cmd.throttle += applyRateCurve(-gamepadStickL.y,inputRates.throttle);
    }
    cmd.yawRate += applyRateCurve(-gamepadStickL.x,inputRates.yaw);
    cmd.pitch   += applyRateCurve( gamepadStickR.y,inputRates.pitch);
    cmd.roll    += applyRateCurve(-gamepadStickR.x,inputRates.roll);
  }

  
  if(!isMobile&&!useGamepad){
    if(controlScheme==='mode2'){

  
      if(Input.isDown('KeyW')||Input.isDown('ArrowUp'))cmd.pitch-=0.30;
      if(Input.isDown('KeyS')||Input.isDown('ArrowDown'))cmd.pitch+=0.30;
      if(Input.isDown('KeyA'))cmd.yawRate+=2.0;
      if(Input.isDown('KeyD'))cmd.yawRate-=2.0;
      if(Input.isDown('KeyQ')||Input.isDown('ArrowLeft'))cmd.roll+=0.30;
      if(Input.isDown('KeyE')||Input.isDown('ArrowRight'))cmd.roll-=0.30;
      if(Input.isDown('Space'))cmd.throttle+=0.15;
      if(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'))cmd.throttle-=0.15;
    }else if(controlScheme==='mode1'){
  
      if(Input.isDown('KeyW'))cmd.throttle+=0.15;
      if(Input.isDown('KeyS'))cmd.throttle-=0.15;
      if(Input.isDown('KeyA'))cmd.yawRate+=2.0;
      if(Input.isDown('KeyD'))cmd.yawRate-=2.0;
  
      if(Input.isDown('ArrowUp'))cmd.pitch-=0.30;
      if(Input.isDown('ArrowDown'))cmd.pitch+=0.30;
      if(Input.isDown('ArrowLeft'))cmd.roll+=0.30;
      if(Input.isDown('ArrowRight'))cmd.roll-=0.30;
    }else if(controlScheme==='shooter'){
  
      if(Input.isDown('KeyW'))cmd.pitch-=0.30;
      if(Input.isDown('KeyS'))cmd.pitch+=0.30;
      if(Input.isDown('KeyA'))cmd.roll+=0.30;
      if(Input.isDown('KeyD'))cmd.roll-=0.30;
      if(Input.isDown('KeyQ'))cmd.yawRate+=2.0;
      if(Input.isDown('KeyE'))cmd.yawRate-=2.0;
      if(Input.isDown('Space'))cmd.throttle+=0.15;
      if(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'))cmd.throttle-=0.15;
    }else{
  
      if(Input.isDown('KeyW'))cmd.throttle+=0.15;
      if(Input.isDown('KeyS'))cmd.throttle-=0.15;
      if(Input.isDown('KeyA'))cmd.yawRate+=2.0;
      if(Input.isDown('KeyD'))cmd.yawRate-=2.0;
      if(Input.isDown('ArrowUp'))cmd.pitch-=0.30;
      if(Input.isDown('ArrowDown'))cmd.pitch+=0.30;
      if(Input.isDown('ArrowLeft'))cmd.roll+=0.30;
      if(Input.isDown('ArrowRight'))cmd.roll-=0.30;
      if(Input.isDown('KeyQ'))cmd.yawRate+=2.0;
      if(Input.isDown('KeyE'))cmd.yawRate-=2.0;
      if(Input.isDown('Space'))cmd.throttle+=0.10;
      if(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'))cmd.throttle-=0.10;
    }
  }
  if(isMobile&&!useGamepad){
    cmd.pitch    += applyRateCurve( joyLeft.y,inputRates.pitch);
    cmd.yawRate  += applyRateCurve(-joyLeft.x,inputRates.yaw);
    cmd.throttle += applyRateCurve(-joyRight.y,inputRates.throttle);
    cmd.roll     += applyRateCurve(-joyRight.x,inputRates.roll);
  }  
  cmd.throttle = Math.max(-1.5,Math.min(1.5,cmd.throttle));
  cmd.yawRate  = Math.max(-4.0,Math.min(4.0,cmd.yawRate));
  cmd.pitch    = Math.max(-0.6,Math.min(0.6,cmd.pitch));
  cmd.roll     = Math.max(-0.6,Math.min(0.6,cmd.roll));

  return cmd;
}
function loadControlSettings(){
  try{
    const raw=localStorage.getItem(CONTROL_KEY);
    if(!raw)return;
    const p=JSON.parse(raw);
    if(p.scheme&&CONTROL_SCHEMES[p.scheme])controlScheme=p.scheme;
    if(p.rates){
      ['throttle','yaw','pitch','roll'].forEach(ax=>{
        const src=p.rates[ax];
        if(!src)return;
        if(typeof src.deadzone==='number')inputRates[ax].deadzone=Math.max(0,Math.min(0.25,src.deadzone));
        if(typeof src.expo==='number')inputRates[ax].expo=Math.max(0,Math.min(1,src.expo));
        if(typeof src.superRate==='number')inputRates[ax].superRate=Math.max(0,Math.min(1.5,src.superRate));
        if(typeof src.max==='number')inputRates[ax].max=Math.max(0.05,Math.min(4.0,src.max));
      });
      ['throttle','yaw','pitch','roll'].forEach(ax=>{
        inputSensitivity[ax]=inputRates[ax].max/RATES_DEFAULT[ax].max;
      });
      inputExpo=inputRates.pitch.expo;
      inputDeadzone=inputRates.pitch.deadzone;
    }else{
      if(typeof p.expo==='number')inputExpo=Math.max(0,Math.min(1,p.expo));
      if(typeof p.deadzone==='number')inputDeadzone=Math.max(0,Math.min(0.25,p.deadzone));
      if(p.sens){
        ['throttle','yaw','pitch','roll'].forEach(k=>{
          if(typeof p.sens[k]==='number')inputSensitivity[k]=Math.max(0.5,Math.min(2,p.sens[k]));
        });
      }
      ['yaw','pitch','roll'].forEach(ax=>{
        inputRates[ax].deadzone=inputDeadzone;
        inputRates[ax].expo=inputExpo;
      });
      ['throttle','yaw','pitch','roll'].forEach(ax=>{
        inputRates[ax].max=RATES_DEFAULT[ax].max*inputSensitivity[ax];
      });
      inputRates.throttle.deadzone=inputDeadzone;
    }
  }catch(e){}
}
function saveControlSettings(){
  try{
    localStorage.setItem(CONTROL_KEY,JSON.stringify({
      scheme:controlScheme,
      rates:inputRates,
      expo:inputExpo,
      deadzone:inputDeadzone,
      sens:inputSensitivity
    }));
  }catch(e){}
}
function keyStatus(d){return d?'<span class="key-on">●</span>':'<span class="key-off">○</span>';}
function updateHUD(){
  const sp=physics.vel.length(),alt=physics.pos.y;
  const rD=physics.euler.z*180/PI,pD=physics.euler.x*180/PI,yD=physics.euler.y*180/PI;
  const sD=Input.isDown('ShiftLeft')||Input.isDown('ShiftRight')||Input.isDown('Space');
  const cD=Input.isDown('ControlLeft')||Input.isDown('ControlRight')||Input.isDown('CTRL_FLAG');
  const bat=physics.battery;
  const batPct=Math.round(bat.charge*100);
  let batClass='';
  if(batPct<20)batClass='warn';
  if(batPct<8)batClass='crit';
  const batHtml='<div><span class="k">🔋 Батарея:</span> <span class="v">'+batPct+'% · '+bat.voltage.toFixed(1)+' В · '+bat.currentDraw.toFixed(1)+' А</span></div>'+'<div class="bat-bar"><div class="bat-fill '+batClass+'" style="width:'+batPct+'%"></div></div>';
  let vrs='';
  if(physics.vrsIntensity>0.1){vrs='<div><span class="vrs">🌀 VRS '+(physics.vrsIntensity*100).toFixed(0)+'% — потеря тяги!</span></div>';}
  let mf='';
  if(motorFailureIndex>=0&&motorFailureIndex<4){mf='<div><span class="warn">⚠ ОТКАЗ МОТОРА №'+(motorFailureIndex+1)+'</span></div>';}
  let ge='';
  if(physics.pos.y<1.5&&physics.groundEffectFactor>1.01)ge='<div><span class="ok">⬆ Ground: +'+Math.round((physics.groundEffectFactor-1)*100)+'%</span></div>';
  let wt='';
  if(windModel.enabled)wt='<div><span class="warn">💨 Ветер: '+windModel.current.length().toFixed(1)+' м/с</span></div>';
  let air='';
  if(alt>100){const dr=(Atmosphere.densityRatio(alt)*100).toFixed(0);air='<div><span class="warn">🌬 Воздух: '+dr+'% от нормы</span></div>';}
  let rc='';
  if(isRecording)rc='<div><span class="warn">● REC</span></div>';
  if(isReplaying)rc='<div><span class="ok">▶ ВОСПРОИЗВЕДЕНИЕ</span></div>';
  if(crashState>0)rc+='<div><span class="warn">💥 СТОЛКНОВЕНИЕ</span></div>';
  let auto='';
  if(rthActive)auto='<div><span class="ok">🏠 RTH: '+rthPhase+'</span></div>';
  else if(autopilotMode)auto='<div><span class="ok">🤖 АП → '+autopilotTarget.x.toFixed(1)+', '+autopilotTarget.y.toFixed(1)+', '+autopilotTarget.z.toFixed(1)+'</span></div>';
  else if(hoverMode)auto='<div><span class="ok">🚁 HOVER: '+hoverTargetY.toFixed(1)+' м</span></div>';
  let quiz='';
  if(currentScene==='physicsQuiz'){
    if(infMode)quiz='<div><span class="warn">♾ Кольцо '+infQNum+' · ✅ '+infCorrect+'/'+infTotal+' · 🔥 '+infStreak+'</span></div>';
    else quiz='<div><span class="warn">🧪 Кольцо '+infQNum+' · ✅ '+quizSessionCorrect+'/'+quizSessionTotal+' · 🔥 '+quizSessionStreak+'</span></div>';
  }
  let dayIcon='';
  if(dayTime<0.2||dayTime>0.8)dayIcon='🌙';
  else if(dayTime<0.3||dayTime>0.7)dayIcon='🌅';
  else dayIcon='☀️';
  const gHtml='<div><span class="k">G:</span> <span class="v">'+physics.gForce.toFixed(2)+' g</span></div>';
  const avgTemp=getAverageMotorTemp().toFixed(0);
  const tempColor=avgTemp>100?'#ff4444':(avgTemp>80?'#ffaa00':'#00ffcc');
  const tempHtml='<div><span class="k">🌡 Моторы:</span> <span class="v" style="color:'+tempColor+'">'+avgTemp+'°C</span></div>';
  const driftY=(gyroDrift.y*57.3).toFixed(2);
  const driftHtml='<div><span class="k">🧭 Drift Y:</span> <span class="v" style="color:'+(Math.abs(driftY)>5?'#ffaa00':'#88c8e0')+'">'+driftY+'°</span></div>';
  const wIcon=WEATHER_LABELS[currentWeather]?WEATHER_LABELS[currentWeather].ico:'☀️';
  const sIcon=SEASON_LABELS[currentSeason]?SEASON_LABELS[currentSeason].ico:'🌱';
  const camLabelHtml='<div><span class="k">📷 Камера:</span> <span class="v">'+CAMERA_LABELS[cameraMode]+' × '+zoomLevel.toFixed(1)+'</span></div>';
  let w3fx='';
  if(nightVisionOn)w3fx+=' 🌙';
  if(thermalOn)w3fx+=' 🌡';
  if(pipEnabled)w3fx+=' 📺';
  if(lensDirtOn)w3fx+=' 💧';
  if(motionBlurOn)w3fx+=' 💨';
  const fxHtml=w3fx?'<div><span class="k">Эффекты:</span> <span class="v">'+w3fx+'</span></div>':'';  
  document.getElementById('hud').innerHTML=
    '<div><span class="k">'+dayIcon+' '+wIcon+' '+sIcon+' Модель:</span> <span class="v">'+DRONE_MODELS[currentDroneModel].name+'</span></div>'+
    '<div><span class="k">Высота:</span> <span class="v">'+alt.toFixed(2)+' м</span></div>'+
    '<div><span class="k">Скорость:</span> <span class="v">'+sp.toFixed(2)+' м/с</span></div>'+
    '<div><span class="k">Позиция:</span> <span class="v">('+physics.pos.x.toFixed(1)+', '+physics.pos.z.toFixed(1)+')</span></div>'+
    '<div><span class="k">Курс:</span> <span class="v">'+yD.toFixed(1)+'°</span></div>'+
    '<div><span class="k">Крен:</span> <span class="v">'+rD.toFixed(1)+'°</span></div>'+
    '<div><span class="k">Тангаж:</span> <span class="v">'+pD.toFixed(1)+'°</span></div>'+
    '<div><span class="k">Тяга:</span> <span class="v">'+physics.thrust.toFixed(1)+' Н</span></div>'+
    gHtml+tempHtml+driftHtml+camLabelHtml+fxHtml+
    '<div><span class="k">🔗 Линк:</span> <span class="v" style="color:'+(linkQuality<0.3?'#ff6666':linkQuality<0.6?'#ffaa00':'#00ffcc')+'">'+Math.round(linkQuality*100)+'%</span></div>'+
        '<div><span class="k">🛰 GPS:</span> <span class="v" style="color:'+(gpsFailure?'#ff6666':(gpsFix<0.5?'#ffaa00':'#00ffcc'))+'">'+(gpsFailure?'FAIL':Math.floor(gpsSatellites)+' sats · '+gpsHdop.toFixed(1))+'</span></div>'+
    '<div><span class="k">🧭 Компас:</span> <span class="v" style="color:'+(magFailure?'#ff6666':'#00ffcc')+'">'+(magFailure?'FAIL':(magInterference>0.5?'WARN':'OK'))+'</span></div>'+
    '<div><span class="k">👁 OptFlow:</span> <span class="v" style="color:'+(ofActive?'#00ffcc':'#666')+'">'+(ofActive?Math.round(ofQuality*100)+'%':'—')+'</span></div>'+
    (cargoAttached?'<div><span class="k">📦 Груз:</span> <span class="v">'+cargoMass+' кг</span></div>':'')+
    '<hr style="border-color:#004466; margin:5px 0;">'+
    batHtml+
    '<div>'+keyStatus(sD)+' Вверх · '+keyStatus(cD)+' Вниз</div>'+
    ge+wt+air+vrs+mf+rc+auto+quiz+
    (showForces?'<div><span class="ok">→ Силы (F)</span></div>':'');
}
function updateDayNight(){
  if(!dayNightEnabled)return;
  const sunAngle=(dayTime-0.25)*2*PI;
  const sunY=Math.sin(sunAngle);
  const sunX=Math.cos(sunAngle);
  const s=scene.userData.sun;
  if(s){
    s.position.set(physics.pos.x+sunX*150,Math.max(20,sunY*200+30),physics.pos.z+80);
    if(!s.userData._lastTarget)s.userData._lastTarget=new THREE.Vector3(1e9,1e9,1e9);
    const _dx=s.userData._lastTarget.x-physics.pos.x;
    const _dz=s.userData._lastTarget.z-physics.pos.z;
    if(_dx*_dx+_dz*_dz>400||frameCounter%30===0){
      s.target.position.copy(physics.pos);s.target.updateMatrixWorld();
      s.userData._lastTarget.copy(physics.pos);
    }
    const h=Math.max(0,sunY);s.intensity=0.05+h*0.55;
  }
  const amb=scene.userData.ambient;
  if(amb){const h=Math.max(0,sunY);amb.intensity=0.12+h*0.20;}
  const hemi=scene.userData.hemi;
  if(hemi){const h=Math.max(0,sunY);hemi.intensity=0.12+h*0.20;}
  const rim=scene.userData.rim;
  if(rim){rim.intensity=0.08+Math.max(0,sunY)*0.14;}
  const sk=scene.userData.skyMat;
  if(sk&&sk.uniforms.time)sk.uniforms.time.value+=0.016;
  if(sk){
    const topC=SKY_COLORS.topC,midC=SKY_COLORS.midC,botC=SKY_COLORS.botC;
    if(sunY<-0.1){topC.copy(SKY_COLORS.nightTop);midC.copy(SKY_COLORS.nightMid);botC.copy(SKY_COLORS.nightBot);}
    else if(sunY<0.3){const k=(sunY+0.1)/0.4;topC.copy(SKY_COLORS.nightTop).lerp(SKY_COLORS.duskTop,k);midC.copy(SKY_COLORS.nightMid).lerp(SKY_COLORS.duskMid,k);botC.copy(SKY_COLORS.nightBot).lerp(SKY_COLORS.duskBot,k);}
    else{const k=Math.min(1,(sunY-0.3)/0.7);topC.copy(SKY_COLORS.duskTop).lerp(SKY_COLORS.dayTop,k);midC.copy(SKY_COLORS.duskMid).lerp(SKY_COLORS.dayMid,k);botC.copy(SKY_COLORS.duskBot).lerp(SKY_COLORS.dayBot,k);}
    sk.uniforms.topColor.value.copy(topC);sk.uniforms.midColor.value.copy(midC);sk.uniforms.bottomColor.value.copy(botC);
  }
  if(scene.fog){
    if(!scene.userData.baseFogColor)scene.userData.baseFogColor=scene.fog.color.clone();
    const h=Math.max(0,sunY);const f=0.35+h*0.65;
    scene.fog.color.copy(scene.userData.baseFogColor).multiplyScalar(f);
  }
}


const _faTmp=new THREE.Vector3(),_faDown=new THREE.Vector3(0,-1,0);
function updateForceArrows(){
  if(!showForces){for(const k in forceArrows)forceArrows[k].visible=false;if(velocityArrow)velocityArrow.visible=false;if(windArrow)windArrow.visible=false;return;}
  for(const k in forceArrows)forceArrows[k].visible=true;
  if(velocityArrow)velocityArrow.visible=true;
  const o=physics.pos,sc=0.06,mg=params.mass*params.gravity;
  const t=_faTmp.copy(physics.forceThrust);const tL=t.length()*sc/mg;
  if(tL>0.05){forceArrows.thrust.position.copy(o);forceArrows.thrust.setDirection(t.normalize());forceArrows.thrust.setLength(tL,0.15*tL,0.08*tL);}else forceArrows.thrust.visible=false;
  forceArrows.gravity.position.copy(o);
  forceArrows.gravity.setDirection(_faDown);
  forceArrows.gravity.setLength(1,0.15,0.08);
  const d=_faTmp.copy(physics.forceDrag);const dL=d.length()*sc/mg;
  if(dL>0.05){forceArrows.drag.position.copy(o);forceArrows.drag.setDirection(d.normalize());forceArrows.drag.setLength(dL,0.15*dL,0.08*dL);}else forceArrows.drag.visible=false;
  const n=_faTmp.copy(physics.forceNet);const nL=n.length()*sc/mg;
  if(nL>0.05){forceArrows.net.position.copy(o);forceArrows.net.setDirection(n.normalize());forceArrows.net.setLength(nL,0.15*nL,0.08*nL);}else forceArrows.net.visible=false;
  const v=_faTmp.copy(physics.vel);const vL=v.length()*0.15;
  if(vL>0.1){velocityArrow.position.copy(o);velocityArrow.setDirection(v.normalize());velocityArrow.setLength(Math.min(vL,3),0.15,0.08);}else velocityArrow.visible=false;
  if(windModel.enabled&&windArrow){
    const wS=windModel.current.length();
    if(wS>0.1){windArrow.visible=true;windArrow.position.copy(o);windArrow.setDirection(_faTmp.copy(windModel.current).normalize());const wL=Math.min(wS*0.6,2.0);windArrow.setLength(wL,0.15*wL,0.08*wL);}
    else windArrow.visible=false;
  }else if(windArrow)windArrow.visible=false;
}
function visualMotorRPM(index){
  const values=physics&&physics.motorRPMs?physics.motorRPMs:[];
  if(Number.isFinite(values[index]))return Math.max(0,values[index]);
  const active=values.filter((value)=>Number.isFinite(value));
  if(!active.length)return 0;
  return active.reduce((sum,value)=>sum+value,0)/active.length;
}
function updateMotorIndicators(){
  if(!motorGlows||!motorGlows.length||!physics)return;
  const mx=params.maxThrust/Math.max(1,motorGlows.length);
  const fallbackThrust=physics.thrust/Math.max(1,motorGlows.length);
  const pulse=0.85+Math.sin(frameCounter*0.08)*0.15;
  for(let i=0;i<motorGlows.length;i++){
    const t=Math.max(0,(physics.motorThrusts[i]??fallbackThrust)/mx),g=motorGlows[i];
    if(motorFailureIndex===i){g.visible=true;g.scale.y=0.15;g.material.color.setHex(0xff0000);g.material.opacity=0.9*pulse;continue;}
    if(t>0.05){
      g.visible=true;g.scale.y=t*0.55;g.position.y=0.15+(t*0.55)/2;
      const temp=MOTOR_THERMAL.temp[i]??25;
      const tempNorm=Math.max(0,Math.min(1,(temp-40)/80));
      g.material.color.setHSL(0.33-tempNorm*0.33,1,0.55);
      g.material.opacity=(0.55+t*0.45)*pulse;
    }else g.visible=false;
  }
}
function updatePropellers(dt){
  if(!physics||!params||!propellers||!propellers.length)return;
  const maxRpm=Math.max(1,params.maxRPM);
  propellers.forEach((prop,i)=>{
    const rpm=visualMotorRPM(i);
    const direction=i%2===0?1:-1;
    prop.rotation.y=(prop.rotation.y+direction*rpm*2*PI/60*dt)%(2*PI);
    const blur=Math.min(1,rpm/maxRpm);
    prop.children.forEach(child=>{
      if(!child.geometry||!child.material)return;
      if(child.geometry.type==='CircleGeometry')child.material.opacity=0.08+blur*0.24;
      else if(child.geometry.type==='BoxGeometry')child.material.opacity=Math.max(0.10,0.92-blur*0.72);
    });
  });
  motorBells.forEach((bell,i)=>{
    const rpm=visualMotorRPM(i);
    bell.rotation.y=(bell.rotation.y+(i%2===0?1:-1)*rpm*2*PI/60*dt)%(2*PI);
  });
}
function updateGroundEffect(){
  if(!groundEffectRing)return;
  if(physics.pos.y<1.5&&physics.groundEffectFactor>1.01){
    const a=Math.min(0.6,(physics.groundEffectFactor-1)*3);
    groundEffectRing.position.set(physics.pos.x,0.05,physics.pos.z);
    groundEffectRing.material.opacity=a*1.3;
    const s=1+(physics.groundEffectFactor-1)*2;
    groundEffectRing.scale.set(s,s,1);
  }else groundEffectRing.material.opacity=0;
}
function updateTrail(dt){
  if(!trailLine)return;
  const pos=trailLine.geometry.attributes.position.array;
  const col=trailLine.geometry.attributes.color.array;
  trailTimer+=dt;
  if(trailTimer>0.05){
    trailTimer=0;trailHeadIndex=(trailHeadIndex+1)%trailMaxPoints;
    const i=trailHeadIndex;
    pos[i*3]=physics.pos.x;pos[i*3+1]=physics.pos.y;pos[i*3+2]=physics.pos.z;
    col[i*3]=0;col[i*3+1]=1;col[i*3+2]=1;
  }
  for(let i=0;i<trailMaxPoints;i++){
    if(pos[i*3+1]>-50){
      pos[i*3+1]+=0.2*dt;
      col[i*3]=Math.max(0,col[i*3]-0.4*dt);
      col[i*3+1]=Math.max(0,col[i*3+1]-0.5*dt);
      col[i*3+2]=Math.max(0,col[i*3+2]-0.5*dt);
      if(col[i*3+1]<0.05){pos[i*3+1]=-100;col[i*3]=0;col[i*3+1]=0;col[i*3+2]=0;}
    }
  }
  trailLine.geometry.attributes.position.needsUpdate=true;
  trailLine.geometry.attributes.color.needsUpdate=true;
}


function pushTel(a,v){a.push(v);if(a.length>telMaxLen)a.shift();}
function drawGraph(id,data,color,mn,mx){
  const cv=document.getElementById(id);if(!cv)return;
  const ctx=cv.getContext('2d');const w=cv.width,h=cv.height;
  ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='rgba(0,255,255,0.15)';ctx.lineWidth=1;
  for(let i=1;i<4;i++){const y=(h/4)*i;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  if(data.length<2)return;
  const r=mx-mn;if(r<1e-6)return;
  ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();
  for(let i=0;i<data.length;i++){const x=(i/telMaxLen)*w,y=h-((data[i]-mn)/r)*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
  ctx.stroke();
}
function updateTelemetry(){
  if(!showTelemetry)return;
  drawGraph('tel-alt',telAlt,'#00ffff',0,60);
  drawGraph('tel-pitch',telPitch,'#ff88ff',-1,1);
  drawGraph('tel-throttle',telThrottle,'#ffaa00',-1.5,1.5);
  const cv=document.getElementById('tel-forces');
  if(cv){
    const ctx=cv.getContext('2d');const w=cv.width,h=cv.height;
    ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,w,h);
    const sc=1.0/(params.mass*params.gravity*2);
    const dl=(data,color)=>{
      if(data.length<2)return;
      ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.beginPath();
      for(let i=0;i<data.length;i++){const x=(i/telMaxLen)*w,y=h-(data[i]*sc+0.5)*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.stroke();
    };
    dl(telForce.map(f=>f[0]),'#ff2222');
    dl(telForce.map(f=>f[1]),'#00ff88');
    dl(telForce.map(f=>f[2]),'#aa44ff');
  }
}

const Input={
  keys:{},
  init(){
    window.addEventListener('keydown',e=>{
      this.keys[e.code]=true;
      if(e.ctrlKey)this.keys['CTRL_FLAG']=true;
      const bl=['Space','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','KeyC','KeyZ','KeyF','KeyT','KeyV','KeyG','KeyH','KeyP','KeyB','KeyM','KeyX','Digit0','Digit1','Digit2','Digit3','Digit4','Digit5','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight'];
      if(bl.includes(e.code))e.preventDefault();
    });
    window.addEventListener('keyup',e=>{this.keys[e.code]=false;if(!e.ctrlKey)this.keys['CTRL_FLAG']=false;});
    window.addEventListener('blur',()=>{this.keys={};});
  },
  isDown(c){return!!this.keys[c];}
};
function detectMobile(){
  const isTouch=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
  const isMobileUA=/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  isMobile=isTouch||isMobileUA;


  let lowMem=false;
  try{ lowMem=(navigator.deviceMemory&&navigator.deviceMemory<=4); }catch(e){}
  const smallScreen=Math.min(screen.width||9999,screen.height||9999)<=480;
  isLowEnd=isMobile&&(lowMem||smallScreen);

  DEV.isMobile=isMobile;
  DEV.isLowEnd=isLowEnd;

  if(isMobile){



    const dpr=window.devicePixelRatio||1;


    DEV.pixelRatio=Math.min(dpr,isLowEnd?1.25:1.75);
    DEV.antialias=!isLowEnd;                
    DEV.shadows=true;                        
    DEV.shadowMapSize=isLowEnd?1024:2048;
    DEV.rimLight=!isLowEnd;

    
    DEV.godRayCount=isLowEnd?0:4;
    DEV.heavyEffects=!isLowEnd;

    
    DEV.dustCount=isLowEnd?32:48;
    DEV.sparkCount=isLowEnd?20:34;
    DEV.trailPoints=isLowEnd?70:90;

    
    DEV.worldScale=isLowEnd?0.55:0.85;
    DEV.particleScale=isLowEnd?0.55:0.85;
    DEV.ambientScale=isLowEnd?0.45:0.75;

    
    DEV.targetFps=60;
    DEV.hudEvery=3;
    DEV.minimapEvery=3;
    DEV.shadowEvery=isLowEnd?4:3;
    DEV.compassEvery=4;
    DEV.physicsPanelEvery=4;
    trailMaxPoints=DEV.trailPoints;
    DUST_COUNT=DEV.dustCount;

    
    document.getElementById('mobileControls').style.display='flex';
    document.getElementById('mobileButtons').style.display='flex';
    document.getElementById('controls').style.display='none';
    inputMode='touch';
    document.body.classList.add('is-mobile');
    document.body.setAttribute('data-input','touch');
    if(isLowEnd)document.body.classList.add('is-lowend');
    if(isLowEnd){
      heatHazeEnabled=false;
      godRaysEnabled=false;
    }
  }
  if(typeof _refreshFrameInterval==='function')_refreshFrameInterval();
  if(!isMobile){
    document.body.setAttribute('data-input','desktop');
  }
}
function initJoysticks(){
  setupJoystick('joyLeft',joyLeft);
  setupJoystick('joyRight',joyRight);
  initMobileThrottleButtons();
}
function setupJoystick(elId,st){
  const el=document.getElementById(elId);if(!el)return;
  const kn=el.querySelector('.knob');const rc=()=>el.getBoundingClientRect();const maxR=38;
  function upd(e){
    const r=rc();let dx=e.clientX-(r.left+r.width/2);let dy=e.clientY-(r.top+r.height/2);
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d>maxR){dx=dx/d*maxR;dy=dy/d*maxR;}
    kn.style.transform='translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))';
    st.x=dx/maxR;st.y=dy/maxR;
  }
  function rst(){kn.style.transform='translate(-50%,-50%)';st.x=0;st.y=0;st.active=false;st.id=null;}
  el.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0];st.active=true;st.id=t.identifier;upd(t);});
  el.addEventListener('touchmove',e=>{e.preventDefault();for(let i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===st.id)upd(e.changedTouches[i]);});
  el.addEventListener('touchend',e=>{for(let i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===st.id)rst();});
  el.addEventListener('touchcancel',rst);
}
function applyRateCurve(raw,cfg){
  if(!cfg)return raw;
  const dz=cfg.deadzone!=null?cfg.deadzone:0.08;
  const mag=Math.abs(raw);
  if(mag<dz)return 0;
  const n=(mag-dz)/(1-dz);
  const expo=cfg.expo||0;
  const superRate=cfg.superRate||0;
  const e=n*(1-expo)+n*n*n*expo;
  const sr=superRate>0?(1+superRate*n*n)/(1+superRate):1;
  return Math.sign(raw)*e*sr*(cfg.max!=null?cfg.max:1);
}
let _gamepadLastMove=0;
let _gamepadSticksIdle=true;
function pollGamepad(){
  if(!navigator.getGamepads)return;
  const pads=navigator.getGamepads();
  let found=null;
  for(let i=0;i<pads.length;i++){
    if(pads[i]&&pads[i].connected){found=pads[i];break;}
  }
  if(!found){
    if(gamepadState.connected){
      gamepadState.connected=false;
      gamepadIndex=-1;
      showToast('🎮 Геймпад отключён');
    }
    _gamepadSticksIdle=true;
    return;
  }
  if(!gamepadState.connected){
    gamepadState.connected=true;
    gamepadIndex=found.index;
    gamepadState.name=found.id||'Gamepad';
    _gamepadLastMove=performance.now();
    _gamepadSticksIdle=true;
    if(!gamepadSeenOnce){
      gamepadSeenOnce=true;
      showToast('🎮 '+gamepadState.name);
    }
  }
  const a=found.axes||[];
  const ax0=a[0]||0, ax1=a[1]||0, ax2=a[2]||0, ax3=a[3]||0;
  const moved=Math.abs(ax0-gamepadState.axes[0])>0.06||
              Math.abs(ax1-gamepadState.axes[1])>0.06||
              Math.abs(ax2-gamepadState.axes[2])>0.06||
              Math.abs(ax3-gamepadState.axes[3])>0.06;
  if(moved)_gamepadLastMove=performance.now();

  gamepadState.axes[0]=ax0;
  gamepadState.axes[1]=ax1;
  gamepadState.axes[2]=ax2;
  gamepadState.axes[3]=ax3;
  gamepadStickL.x=ax0;
  gamepadStickL.y=ax1;
  gamepadStickR.x=ax2;
  gamepadStickR.y=ax3;
  const idle=performance.now()-_gamepadLastMove>3000;
  const centered=Math.abs(ax0)<0.1&&Math.abs(ax1)<0.1&&
                 Math.abs(ax2)<0.1&&Math.abs(ax3)<0.1;
  _gamepadSticksIdle=idle&&centered;
  gamepadState.sticksIdle=_gamepadSticksIdle;
  const btns=found.buttons||[];
  const pressed={};
  for(let i=0;i<btns.length;i++)pressed[i]=btns[i].pressed;
  if(pressed[0]&&!gamepadState.buttons[0])onGamepadButton(0);
  if(pressed[1]&&!gamepadState.buttons[1])onGamepadButton(1);
  if(pressed[2]&&!gamepadState.buttons[2])onGamepadButton(2);
  if(pressed[3]&&!gamepadState.buttons[3])onGamepadButton(3);
  if(pressed[8]&&!gamepadState.buttons[8])onGamepadButton(8);
  if(pressed[9]&&!gamepadState.buttons[9])onGamepadButton(9);
  gamepadState.buttons=pressed;
  gamepadState.lt=btns[6]?(btns[6].value||0):0;   
  gamepadState.rt=btns[7]?(btns[7].value||0):0;   
  if(gamepadState.type!==found.id){
    gamepadState.type=found.id;
    gamepadType=detectGamepadType(found.id);
    gamepadTypeName=gamepadTypeLabel(gamepadType);
  }
  if(found.vibrationActuator&&typeof found.vibrationActuator.playEffect==='function'){
    gamepadRumbleSupported=true;
  }else{
    gamepadRumbleSupported=false;
  }
}
function gamepadRumble(strong,weak,duration){
  if(!navigator.getGamepads)return;
  const pads=navigator.getGamepads();
  for(let i=0;i<pads.length;i++){
    const p=pads[i];
    if(!p||!p.connected)continue;
    if(!p.vibrationActuator||typeof p.vibrationActuator.playEffect!=='function')continue;
    try{
      p.vibrationActuator.playEffect('dual-rumble',{
        startDelay:0,
        duration:duration||200,
        strongMagnitude:Math.max(0,Math.min(1,strong)),
        weakMagnitude:Math.max(0,Math.min(1,weak))
      });
    }catch(e){}
  }
}
function onGamepadButton(i){
  if(!gameRunning)return;
  switch(i){
    case 0: toggleHoverMobile(); break;
    case 1: cycleCamera(); break;
    case 2: toggleRTH(); break;
    case 3: resetDrone(); break;
    case 8: backToMenu(); break;
    case 9: togglePanelManager(); break;
  }
  syncFlightControlButtons();
}
function toggleForces(){showForces=!showForces;}
function resetDrone(){
  const spawn=(currentScene==='physicsQuiz'||currentScene==='track'||currentScene==='arena')
    ? {x:0,y:8,z:physics.pos.z}
    : {x:0,y:0.5,z:0};
  physics.reset(spawn);
  controller.reset();
  if(autopilotCtrl)autopilotCtrl.reset();
  hoverMode=false;
  autopilotMode=false;
  autopilotLanding=false;
  rthActive=false;
  rthPhase='none';
  crashState=0;
  solidImpactPending=0;
  motorFailureIndex=-1;
  motorFailureTimer=0;
  hoverTargetY=spawn.y;
  physics._altHoldTarget=spawn.y;
  mobileThrottleImpulse=0;
  mobileThrottleImpulseTime=0;
  mobileThrottleHold=0;
  Object.assign(joyLeft,{x:0,y:0,active:false,id:null});
  Object.assign(joyRight,{x:0,y:0,active:false,id:null});
  document.querySelectorAll('.joystick .knob').forEach(kn=>{kn.style.transform='translate(-50%,-50%)';});
  const indicator=document.getElementById('autopilotInd');
  if(indicator)indicator.style.display='none';
  resetTrail();
  syncFlightControlButtons();
}
function toggleHoverMobile(){
  hoverMode=!hoverMode;
  if(hoverMode){
    hoverTargetY=Math.max(0.5,physics.pos.y);
    autopilotMode=false;autopilotLanding=false;
    rthActive=false;rthPhase='none';
    document.getElementById('autopilotInd').style.display='none';
    showToast('🚁 Hover '+hoverTargetY.toFixed(1)+' м');
  } else {
    showToast('🚁 Hover off');
  }
  syncFlightControlButtons();
}
function mobileThrottle(dir){
  if(hoverMode){

    hoverTargetY=Math.max(0.5,Math.min(200,hoverTargetY+dir*3));
    showToast('🚁 '+hoverTargetY.toFixed(0)+' м');
  } else if(autopilotMode){
    autopilotTarget.y=Math.max(1,Math.min(200,autopilotTarget.y+dir*3));
    showToast('🤖 '+autopilotTarget.y.toFixed(0)+' м');
  } else if(flightMode==='alt'||flightMode==='gps'){
    if(!physics._altHoldTarget)physics._altHoldTarget=physics.pos.y;
    physics._altHoldTarget=Math.max(0.5,Math.min(200,physics._altHoldTarget+dir*3));
    showToast('✈ '+physics._altHoldTarget.toFixed(0)+' м');
  } else {
    mobileThrottleImpulse=dir;
    mobileThrottleImpulseTime=0.35;
    mobileThrottleImpulseUntil=performance.now()+350;
  }
}
let mobileThrottleImpulse=0;
let mobileThrottleImpulseTime=0;
let mobileThrottleImpulseUntil=0;
let mobileThrottleHold=0;
function initMobileThrottleButtons(){
  const bind=(id,dir)=>{
    const el=document.getElementById(id);
    if(!el||el.dataset.throttleBound)return;
    el.dataset.throttleBound='true';
    // Pointer handlers provide press-and-hold; keyboard click still works.
    el.removeAttribute('onclick');
    const release=()=>{
      if(mobileThrottleHold===dir){
        // Keep the short impulse for a quick tap; a long hold naturally
        // expires while the button is still pressed.
        mobileThrottleHold=0;
      }
    };
    el.addEventListener('pointerdown',e=>{
      if(e.button!==undefined&&e.button!==0)return;
      e.preventDefault();
      mobileThrottleHold=dir;
      mobileThrottle(dir);
      try{el.setPointerCapture(e.pointerId);}catch(_){}
    });
    el.addEventListener('pointerup',release);
    el.addEventListener('pointercancel',release);
    el.addEventListener('lostpointercapture',release);
    el.addEventListener('click',e=>{if(e.detail===0)mobileThrottle(dir);});
  };
  bind('mbThrUp',1);
  bind('mbThrDn',-1);
  window.addEventListener('blur',()=>{
    mobileThrottleHold=0;
    mobileThrottleImpulse=0;
    mobileThrottleImpulseTime=0;
  });
}
function cycleCameraMobile(){
  if(typeof nextCamera==='function')nextCamera();
  else cameraMode=(cameraMode+1)%8;
}
function cycleFlightModeMobile(){
  const modes=['angle','horizon','acro','alt','gps'];
  const i=modes.indexOf(flightMode);
  flightMode=modes[(i+1)%modes.length];
  if(flightMode==='alt'||flightMode==='gps')physics._altHoldTarget=physics.pos.y;
  updateFlightModeUI();
  syncFlightControlButtons();
  showToast('✈ '+FLIGHT_MODE_LABEL[flightMode]);
}
window.toggleHoverMobile=toggleHoverMobile;
window.mobileThrottle=mobileThrottle;
window.cycleCameraMobile=cycleCameraMobile;
window.cycleFlightModeMobile=cycleFlightModeMobile;
let _lastFrameTime=0;
let _frameInterval=1000/40-1;
function _refreshFrameInterval(){_frameInterval=1000/DEV.targetFps-1;}
const _camOff=new THREE.Vector3();
const _camTarget=new THREE.Vector3();
const _dTmp=new THREE.Vector3();
const _v1=new THREE.Vector3();
const _v2=new THREE.Vector3();
const _v3=new THREE.Vector3();
const _v4=new THREE.Vector3();
const _q1=new THREE.Quaternion();
const _q2=new THREE.Quaternion();
const _e1=new THREE.Euler();
const _e2=new THREE.Euler();
const _m1=new THREE.Matrix4();
const _cinemaPos=new THREE.Vector3();
function animate(now){
  requestAnimationFrame(animate);
  if(!gameRunning)return; 
  now=now||performance.now();
  if(now-_lastFrameTime<_frameInterval)return;
  _lastFrameTime=now;
  const dt=Math.min(clock.getDelta(),0.05);
  accumulator+=dt;frameCounter++;
  renderer.shadowMap.autoUpdate=false;
  if(frameCounter%DEV.shadowEvery===0)renderer.shadowMap.needsUpdate=true;
  fpsFrames++;fpsTime+=dt;
  if(fpsTime>=0.5){
    fpsValue=Math.round(fpsFrames/fpsTime);fpsFrames=0;fpsTime=0;
    if(showPerf){
      const info=renderer.info;
      document.getElementById('perfIndicator').textContent='FPS: '+fpsValue+' | Треуг.: '+info.render.triangles.toLocaleString()+' | Draw: '+info.render.calls;
    }
  }
  dayTime=(dayTime+dt*dayCycleSpeed)%1;
  updateDayNight();
  
  if(frameCounter%15===0){
    const tr=document.getElementById('timeRange');
    if(tr&&document.getElementById('timeSlider').style.display!=='none'){
      tr.value=Math.round(dayTime*100);
    }
  }
  pollGamepad();
  if(frameCounter%30===0)updateGamepadStatusUI();
  updateSensors(dt);
  updateComplementaryFilter(dt);
  updateEKF(dt);
  updateOpticalFlowVisual();
  updateGPSSatellites(dt);
  updateThermals(dt);
  updateLinkQuality(dt);
  updateGyroNoise(dt);
  cgOffset.lerp(cgOffsetTarget,Math.min(1,dt*2));
  if(cgOffset.lengthSq()>0.0001){
    const cgForce=new THREE.Vector3(-cgOffset.x*params.mass*9.81*0.5,0,-cgOffset.z*params.mass*9.81*0.5);
    physics.forceNet.add(cgForce);
  }
  if(frameCounter%(DEV.physicsPanelEvery*2)===0){updateAdvancedPhysicsPanel();updateSensorUI();}
  updateUrbanGusts();
  updateRTH(dt);
  updateGeofence();
  updateFlightTimer(dt);
  renderStickIndicator();
  if(frameCounter%DEV.compassEvery===0){renderCompass();renderAttitude();renderHomeArrow();}
  if(frameCounter%4===0)logBlackbox();
  if(!flightTimerRunning&&physics.pos.y>0.3)flightTimerRunning=true;
  if(!window._wasAirborne&&physics.pos.y>2.0){window._wasAirborne=true;sayAirborne();}
  if(window._wasAirborne&&physics.pos.y<0.5){window._wasAirborne=false;sayLanded();}
  updateDamageUI();
  if(frameCounter%3===0){
    const _t=performance.now()*0.001;
    scene.traverse(o=>{
      if(o.userData&&o.userData._beacon){
        const _pulse=0.6+Math.sin(_t*2+o.userData._phase)*0.4;
        o.scale.setScalar(0.8+_pulse*0.4);
        if(o.material)o.material.opacity=0.6+_pulse*0.4;
      }
    });
  }
  
  updateWeatherParticles(dt);
  updateLightning(dt);
  if(!DEV.isLowEnd||frameCounter%2===0)updateBirds(dt);
  if(!DEV.isLowEnd||frameCounter%2===0)updateOtherDrones(dt);
  if(!DEV.isLowEnd||frameCounter%2===0)updateGroundTraffic(dt);
  if(!DEV.isLowEnd||frameCounter%2===0)updateCampfires(dt);
  if(solidPhysics)solidPhysics.step(dt);
  if(frameCounter%DEV.shadowEvery===0)updateGodRays();
  updateGroundFog();
  if(heatHazeEnabled&&DEV.heavyEffects)updateHeatHaze();
  if(frameCounter%4===0)updateAmbientAudio(dt);
  if((currentWeather==='rain'||currentWeather==='storm')&&puddles.length===0&&frameCounter%60===0)spawnPuddles();

  
  {const sp0=physics.vel.length();if(sp0>maxSpeed)maxSpeed=sp0;if(physics.pos.y>maxAltitude)maxAltitude=physics.pos.y;totalFlightTime+=dt;if(physics.gForce>maxGForce)maxGForce=physics.gForce;if(flightMode==='acro'){unlockedAch.acroTime=(unlockedAch.acroTime||0)+dt;}}

  
  if(Input.isDown('KeyR')&&!Input.isDown('ShiftLeft')&&!Input.isDown('ShiftRight')){
    if(currentScene==='tutorial')startLesson();
    else{
      physics.reset({x:0,y:0.5,z:currentScene==='physicsQuiz'?physics.pos.z:0});
      controller.reset();if(autopilotCtrl)autopilotCtrl.reset();
      crashState=0;hoverMode=false;autopilotMode=false;motorFailureIndex=-1;
      rthActive=false;rthPhase='none';
      document.getElementById('autopilotInd').style.display='none';resetTrail();
    }
  }

  
  const xD=Input.isDown('KeyX');
  if(xD&&!wasKeyXDown){
    if(motorFailureIndex<0){motorFailureIndex=Math.floor(Math.random()*4);motorFailureTimer=8.0;showToast('⚠ ОТКАЗ МОТОРА №'+(motorFailureIndex+1)+'!',true);sayMotorFail(motorFailureIndex+1);
      gamepadRumble(0.9,0.6,350);  
    }
    else{motorFailureIndex=-1;showToast('🔧 Мотор восстановлен');}
  }
  wasKeyXDown=xD;
  if(motorFailureIndex>=0){motorFailureTimer-=dt;if(motorFailureTimer<=0){motorFailureIndex=-1;showToast('🔧 Мотор восстановлен');}}

  
  if(crashState>0){
    crashState-=dt;
    if(crashState<=0){
      hoverMode=false;
      autopilotMode=false;
      autopilotLanding=false;
      rthActive=false;rthPhase='none';
      motorFailureIndex=-1;motorFailureTimer=0;
      const _apInd=document.getElementById('autopilotInd');
      if(_apInd)_apInd.style.display='none';

      
      if(physics){physics.vrsIntensity=0;}
      if(window._vMonState)window._vMonState.vrs=false;

      
      const _spawn=(currentScene==='physicsQuiz')
        ? {x:0,y:8,z:physics.pos.z}
        : {x:0,y:0.5,z:0};
      physics.reset(_spawn);
      physics._altHoldTarget=_spawn.y;
      controller.reset();
      if(autopilotCtrl)autopilotCtrl.reset();


      Object.assign(joyLeft,{x:0,y:0,active:false,id:null});
      Object.assign(joyRight,{x:0,y:0,active:false,id:null});
      document.querySelectorAll('.joystick .knob').forEach(kn=>{
        kn.style.transform='translate(-50%,-50%)';
      });

      resetTrail();
      showToast('⟲ Восстановлен');
    }
  }else if(!quizModalOpen){

    const rrDown=Input.isDown('KeyR')&&(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'));
    if(rrDown&&!wasKeyRRDown)toggleReplayMode();
    wasKeyRRDown=rrDown;

    const ppDown=Input.isDown('KeyP')&&(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'));
    if(ppDown&&!wasKeyPPDown)togglePhotoMode();
    wasKeyPPDown=ppDown;

    const vvDown=Input.isDown('KeyV')&&(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'));
    if(vvDown&&!wasKeyVoiceDown)toggleVoice();
    wasKeyVoiceDown=vvDown;

    const ggDown=Input.isDown('KeyG')&&(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'));
    if(ggDown&&!wasKeyGGDown){
      if(recActive)recStop();
      else if(recLastBlob&&!document.getElementById('recPanel').matches(':hover'))recDownloadLast();
      else {toggleRecPanel();recStart();}
    }
    wasKeyGGDown=ggDown;

    if(replayMode){updateReplay(dt);}

    if(replayMode||photoMode){

    } else {

    const ctrlDown=Input.isDown('ControlLeft')||Input.isDown('ControlRight');
    const sHold=Input.isDown('ShiftLeft')||Input.isDown('ShiftRight');
    const k1=Input.isDown('Digit1')&&!sHold&&!ctrlDown,k2=Input.isDown('Digit2')&&!sHold&&!ctrlDown,k3=Input.isDown('Digit3')&&!sHold&&!ctrlDown,k4=Input.isDown('Digit4')&&!sHold&&!ctrlDown,k5=Input.isDown('Digit5')&&!sHold&&!ctrlDown,k0=Input.isDown('Digit0')&&!sHold&&!ctrlDown;
    if(k1&&!wasKey1){flightMode='angle';updateFlightModeUI();showToast('✈ ANGLE');}wasKey1=k1;
    if(k2&&!wasKey2){flightMode='horizon';updateFlightModeUI();showToast('✈ HORIZON');}wasKey2=k2;
    if(k3&&!wasKey3){flightMode='acro';updateFlightModeUI();showToast('✈ ACRO');}wasKey3=k3;
    if(k4&&!wasKey4){flightMode='alt';physics._altHoldTarget=physics.pos.y;updateFlightModeUI();showToast('✈ ALT-HOLD');}wasKey4=k4;
    if(k5&&!wasKey5){flightMode='gps';physics._altHoldTarget=physics.pos.y;updateFlightModeUI();showToast('✈ GPS-HOLD');}wasKey5=k5;
    if(k0&&!wasKey0){toggleRTH();}wasKey0=k0;


    const hD=Input.isDown('KeyH');
    if(hD&&!wasKeyHDown){
      hoverMode=!hoverMode;
      if(hoverMode){
        autopilotMode=false;autopilotLanding=false;rthActive=false;rthPhase='none';
        document.getElementById('autopilotInd').style.display='none';
        hoverTargetY=Math.max(0.5,physics.pos.y);
        showToast('🚁 Hover: '+hoverTargetY.toFixed(1)+' м');
      }else showToast('🚁 Hover off');
    }
    if(hD&&!wasKeyHDown)syncFlightControlButtons();
    wasKeyHDown=hD;


    const pD=Input.isDown('KeyP')&&!Input.isDown('ShiftLeft')&&!Input.isDown('ShiftRight');
    if(pD&&!wasKeyPDown){
      const ap=document.getElementById('apPanel');const showing=ap.style.display==='block';
      ap.style.display=showing?'none':'block';
      if(!showing){document.getElementById('apX').value=physics.pos.x.toFixed(1);document.getElementById('apY').value=Math.max(3,physics.pos.y).toFixed(1);document.getElementById('apZ').value=physics.pos.z.toFixed(1);}
    }
    wasKeyPDown=pD;


    const bD=Input.isDown('KeyB');
    if(bD&&!wasKeyBDown){showPhysics=!showPhysics;document.getElementById('physPanel').style.display=showPhysics?'block':'none';}
    wasKeyBDown=bD;


    const cD=Input.isDown('KeyC');
    if(cD&&!wasKeyCDown){cameraMode=(cameraMode+1)%4;showToast('📷 '+['Орбита','FPV','Сверху','Следящая'][cameraMode]);}
    wasKeyCDown=cD;


    const fD=Input.isDown('KeyF');
    if(fD&&!wasKeyFDown){showForces=!showForces;}
    wasKeyFDown=fD;


    const tD=Input.isDown('KeyT');
    if(tD&&!wasKeyTDown){showTelemetry=!showTelemetry;document.getElementById('telemetry').style.display=showTelemetry?'block':'none';}
    wasKeyTDown=tD;


        const vD=Input.isDown('KeyV');
    if(vD&&!wasKeyVDown){nextCamera();}
    wasKeyVDown=vD;

    const zD=Input.isDown('KeyZ');
    if(zD&&!wasKeyZDown){setZoom(zoomTarget+0.2);}
    wasKeyZDown=zD;
    const xD2=Input.isDown('KeyX')&&Input.isDown('ShiftLeft');



    const nD=Input.isDown('KeyN');if(nD&&!wasKeyNDown)toggleNightVision();wasKeyNDown=nD;
    const iD=Input.isDown('KeyI');if(iD&&!wasKeyIDown)toggleThermal();wasKeyIDown=iD;
    const lD=Input.isDown('KeyL');if(lD&&!wasKeyLDown)toggleLensDirt();wasKeyLDown=lD;
    const kD=Input.isDown('KeyK');if(kD&&!wasKeyKDown)toggleVignette();wasKeyKDown=kD;
    const hD2=Input.isDown('KeyJ');if(hD2&&!wasKeyJDown)toggleMotionBlur();wasKeyJDown=hD2;

    const uD=Input.isDown('KeyU');
    if(uD&&!wasKeyUDown){
      if(onboardingRec)stopOnboardRec();else startOnboardRec();
    }
    wasKeyUDown=uD;

    const repD=Input.isDown('KeyY');
    if(repD&&!wasKeyYDown){
      propellerHealth=[1,1,1,1];
      propBrokenFlags=[false,false,false,false];
      cgOffsetTarget.set(0,0,0);
      updateDamageUI();
      showToast('🔧 Все винты отремонтированы');
    }
    wasKeyYDown=repD;


    const s1=Input.isDown('Digit1')&&ctrlDown;
    if(s1&&!wasKeyS1){toggleMagFailure();}wasKeyS1=s1;

    const s2=Input.isDown('Digit2')&&ctrlDown;
    if(s2&&!wasKeyS2){toggleBaroFailure();}wasKeyS2=s2;

    const s3=Input.isDown('Digit3')&&ctrlDown;
    if(s3&&!wasKeyS3){toggleAccelFailure();}wasKeyS3=s3;

    const s4=Input.isDown('Digit4')&&ctrlDown;
    if(s4&&!wasKeyS4){toggleGpsFailure();}wasKeyS4=s4;

    const s0=Input.isDown('Digit0')&&ctrlDown;
   if(s0&&!wasKeyS0){startGyroCalibration();}wasKeyS0=s0;

   const gD=Input.isDown('KeyG')&&!Input.isDown('ShiftLeft')&&!Input.isDown('ShiftRight');
    if(gD&&!wasKeyGDown){
      if(isReplaying){isReplaying=false;if(ghostGroup){disposeObject3D(ghostGroup);scene.remove(ghostGroup);ghostGroup=null;}}
      else if(!isRecording&&ghostRecording.length>60)startPlayback();
      else toggleRecording();
    }
    wasKeyGDown=gD;


    if(!isReplaying){
      lastPhysicsPosZ=physics.pos.z;
      const prevPos=physics.pos.clone();
      let _simSteps=0;
      while(accumulator>=params.dt&&_simSteps<8){
        let cmd=readInput();
        if(rthActive&&autopilotCtrl){
          const ap=autopilotCtrl.update(autopilotTarget,physics);
          cmd.pitch=ap.pitch;cmd.roll=ap.roll;cmd.throttle=ap.throttle;cmd.yawRate=ap.yawRate;
        }else if(autopilotMode&&autopilotCtrl){

          if(Input.isDown('Space'))autopilotTarget.y=Math.min(200,autopilotTarget.y+6.0*params.dt);
          if(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight'))autopilotTarget.y=Math.max(1.0,autopilotTarget.y-6.0*params.dt);
          if(Input.isDown('ArrowUp'))autopilotTarget.z-=8.0*params.dt;
          if(Input.isDown('ArrowDown'))autopilotTarget.z+=8.0*params.dt;
          if(Input.isDown('ArrowLeft'))autopilotTarget.x-=8.0*params.dt;
          if(Input.isDown('ArrowRight'))autopilotTarget.x+=8.0*params.dt;
          const ap=autopilotCtrl.update(autopilotTarget,physics);
          cmd.pitch=ap.pitch;cmd.roll=ap.roll;cmd.throttle=ap.throttle;cmd.yawRate=ap.yawRate;
        }else if(hoverMode){
          if(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight')||Input.isDown('Space'))hoverTargetY+=8.0*params.dt;
          if(Input.isDown('ControlLeft')||Input.isDown('ControlRight'))hoverTargetY-=8.0*params.dt;
          hoverTargetY=Math.max(0.5,Math.min(200,hoverTargetY));
          const altErr=hoverTargetY-physics.pos.y;const velFF=-physics.vel.y*0.6;
          cmd.throttle=Math.max(-1.5,Math.min(1.5,altErr*1.2+velFF));
        }
        if(flightMode==='alt'||flightMode==='gps'){
          if(!physics._altHoldTarget)physics._altHoldTarget=physics.pos.y;
          if(!hoverMode&&!autopilotMode&&!rthActive){
            if(Input.isDown('ShiftLeft')||Input.isDown('ShiftRight')||Input.isDown('Space'))physics._altHoldTarget+=6.0*params.dt;
            if(Input.isDown('ControlLeft')||Input.isDown('ControlRight'))physics._altHoldTarget-=6.0*params.dt;
            physics._altHoldTarget=Math.max(0.5,Math.min(200,physics._altHoldTarget));
          }
        }
        const wv=windModel.update(params.dt,physics.pos.y);
        const out=controller.update(cmd,physics,params.dt);
        const stepPrev=physics.pos.clone();
        physics.step(out.thrust,out.moments,wv,params.dt);
        const stepImpact=resolveDroneSolidCollision(stepPrev);
        if(stepImpact>solidImpactPending)solidImpactPending=stepImpact;
        accumulator-=params.dt;
        _simSteps++;
      }
      if(accumulator>params.dt*8)accumulator=0;
      const d=physics.pos.distanceTo(prevPos);
      if(d>0.01&&d<10)totalFlightDistance+=d;
      checkCollisions();
      if(currentScene==='physicsQuiz')checkInfiniteRings();
      if(currentScene==='delivery')checkDelivery();
      if(currentScene==='rescue')checkRescue();
      if(currentScene==='follow')checkFollow(dt);
      if(physics.battery.charge<0.05&&!unlockedAch.battery_low){unlockedAch.battery_low=Date.now();showAchievementPopup(ACHIEVEMENTS.battery_low);saveAllProgress();}
      if(physics.vrsIntensity>0.7&&physics.pos.y>3&&physics.vel.y>-2&&!unlockedAch.vrs_survivor){
        if(Math.random()<dt*0.4){unlockedAch.vrs_survivor=Date.now();showAchievementPopup(ACHIEVEMENTS.vrs_survivor);saveAllProgress();}
      }
      if(getAverageMotorTemp()>90&&!unlockedAch.thermal_survived){
        unlockedAch.thermal_survived=Date.now();
        showAchievementPopup(ACHIEVEMENTS.thermal_surv);
      }
      
      replayAccum+=dt;
      while(replayAccum>=1/REPLAY_RATE){recordReplayFrame();replayAccum-=1/REPLAY_RATE;}
    }else accumulator=0;
    } 
  }else accumulator=0;

  
  if(currentScene==='physicsQuiz'&&!quizModalOpen&&!crashState){
    quizTheoryTimer+=dt;
    if(quizTheoryTimer>14&&!quizTheoryShown){
      quizTheoryTimer=0;quizTheoryShown=true;
      const keys=Object.keys(THEORY_SECTIONS);
      const sec=THEORY_SECTIONS[keys[quizTheoryIdx%keys.length]];
      const fact=sec.facts[Math.floor(Math.random()*sec.facts.length)];
      showTheory(sec.name+' · '+fact);quizTheoryIdx++;
    }
    if(quizTheoryTimer<1)quizTheoryShown=false;
  }

  
  if(droneGroup){
    droneGroup.position.copy(physics.pos);
    droneGroup.quaternion.copy(physics.quat);
    const avgRpm=(physics.motorRPMs[0]+physics.motorRPMs[1]+physics.motorRPMs[2]+physics.motorRPMs[3])/4;
    const rpmN=Math.min(1,avgRpm/Math.max(1,params.maxRPM));
    if(rpmN>0.3){
      const vib=(rpmN-0.3)*0.006;
      droneGroup.position.x+=(Math.random()-0.5)*vib;
      droneGroup.position.y+=(Math.random()-0.5)*vib;
      droneGroup.position.z+=(Math.random()-0.5)*vib;
    }
    if(droneGroup.userData.shadow){
      const sh=droneGroup.userData.shadow;
      sh.position.set(physics.pos.x,0.02,physics.pos.z);
      const h=Math.max(0.2,physics.pos.y);const s=1/(1+h*0.15);
      sh.scale.set(s,s,s);
      sh.material.opacity=Math.max(0,0.45*s*(1-h*0.02));
    }
  }
  if(droneGroup&&frameCounter%2===0){
    const ledPulse=0.85+Math.sin(frameCounter*0.12)*0.15;
    droneGroup.traverse(o=>{
      if(o.material&&o.material.emissive&&o.geometry&&o.geometry.type==='TorusGeometry'){
        const g=o.geometry.parameters;
        if(g&&g.radius>0.05&&g.radius<0.065){
          const base=(o.material.userData._baseEmis!=null)?o.material.userData._baseEmis:3.2;
          if(o.material.userData._baseEmis==null)o.material.userData._baseEmis=base;
          o.material.emissiveIntensity=base*ledPulse;
        }
      }
    });
  }
  updateForceArrows();updateMotorIndicators();updatePropellers(dt);updateGroundEffect();
  updateTrail(dt);updateDust(dt);updateSparks(dt);updateGhostPlayback();updateSound();
  if(propWashGroup){
    propWashGroup.position.copy(physics.pos);
    propWashGroup.quaternion.copy(physics.quat);
    const tr=physics.thrust/Math.max(0.01,params.mass*params.gravity);
    propWashGroup.children.forEach(c=>{
      const rpm=visualMotorRPM(c.userData._idx)/Math.max(1,params.maxRPM);
      c.material.opacity=Math.min(0.22,rpm*0.30);
      c.scale.y=0.5+rpm*1.0;
    });
  }
  if(frameCounter%DEV.minimapEvery===0){updateMinimap();updatePhysicsPanel();}
  if(isRecording&&frameCounter%2===0)recordFrame();
  if(frameCounter%180===0)checkAchievements();

  

  if(DEV.isMobile&&frameCounter%300===0&&fpsValue>0){
    if(fpsValue<22){
      if(DEV.particleScale>0.20){
        DEV.particleScale=Math.max(0.20,DEV.particleScale-0.10);
        DEV.worldScale=Math.max(0.30,DEV.worldScale-0.10);
        DEV.ambientScale=Math.max(0.25,DEV.ambientScale-0.10);
        showToast('⚡ Оптимизация: FPS '+fpsValue);
      }
    }else if(fpsValue>DEV.targetFps-4&&DEV.worldScale<1.0){
  
      if(DEV.particleScale<1.0)DEV.particleScale=Math.min(1.0,DEV.particleScale+0.05);
      if(DEV.worldScale<1.0)DEV.worldScale=Math.min(1.0,DEV.worldScale+0.05);
      if(DEV.ambientScale<1.0)DEV.ambientScale=Math.min(1.0,DEV.ambientScale+0.05);
    }
  }

  
  _dTmp.set(physics.pos.x,physics.pos.y+0.5,physics.pos.z);
  updateZoom(dt);
  updateCameraShake(dt);
  
  const _shakeX=shakeIntensity?((Math.random()-0.5)*shakeIntensity*8):0;
  const _shakeY=shakeIntensity?((Math.random()-0.5)*shakeIntensity*8):0;

  if(photoMode){
    updatePhotoCamera(dt);
    document.getElementById('crosshair').style.display='none';
  }else if(cameraMode===0){
  
    MouseOrbit.update(camera,_dTmp,0.15);
    document.getElementById('crosshair').style.display='none';
  }else if(cameraMode===1){
    const o=_camOff.set(0,0.25,-0.45).applyQuaternion(physics.quat);
    camera.position.copy(physics.pos).add(o);
    camera.quaternion.copy(physics.quat);
    if(cameraTiltDeg!==0){
      _e2.set(cameraTiltDeg*PI/180,0,0,'YXZ');
      _q2.setFromEuler(_e2);
      camera.quaternion.multiply(_q2);
    }
    document.getElementById('crosshair').style.display='block';
  }else if(cameraMode===2){
    camera.position.set(physics.pos.x,physics.pos.y+20+zoomLevel*5,physics.pos.z+0.01);
    camera.lookAt(_dTmp);
    document.getElementById('crosshair').style.display='none';
  }else if(cameraMode===3){
    const o=_camOff.set(0,2,6/zoomLevel).applyQuaternion(physics.quat);
    _camTarget.copy(physics.pos).add(o);
    camera.position.lerp(_camTarget,0.08);
    camera.lookAt(_dTmp);
    document.getElementById('crosshair').style.display='none';
  }else if(cameraMode===4){
    const o=_camOff.set(0,0.05,-0.35).applyQuaternion(physics.quat);
    camera.position.copy(physics.pos).add(o);
    camera.quaternion.copy(physics.quat);
    if(cameraTiltDeg!==0){
      _e2.set(cameraTiltDeg*PI/180,0,0,'YXZ');
      _q2.setFromEuler(_e2);
      camera.quaternion.multiply(_q2);
    }
    document.getElementById('crosshair').style.display='block';
  }else if(cameraMode===5){
    const o=_camOff.set(0,0.25,-0.45).applyQuaternion(physics.quat);
    camera.position.copy(physics.pos).add(o);
    camera.quaternion.copy(physics.quat);
    if(cameraTiltDeg!==0){
      _e2.set(cameraTiltDeg*PI/180,0,0,'YXZ');
      _q2.setFromEuler(_e2);
      camera.quaternion.multiply(_q2);
    }
    document.getElementById('crosshair').style.display='block';
  }else if(cameraMode===6){
    _cinemaTime+=dt*0.25;
    const r=8/zoomLevel;
    _cinemaPos.set(
      physics.pos.x+Math.cos(_cinemaTime)*r,
      physics.pos.y+2.5,
      physics.pos.z+Math.sin(_cinemaTime)*r
    );
    camera.position.lerp(_cinemaPos,0.05);
    camera.lookAt(_dTmp);
    document.getElementById('crosshair').style.display='none';
  }else{
  
    MouseOrbit.update(camera,_dTmp,0.08);
    document.getElementById('crosshair').style.display='none';
  }
  if(shakeIntensity>0.001&&cameraMode!==0&&cameraMode!==7){
    camera.position.x+=_shakeX*0.01;
    camera.position.y+=_shakeY*0.01;
  }
  if((cameraMode!==0&&cameraMode!==7)&&(Math.abs(lookOffsetYaw)>0.001||Math.abs(lookOffsetPitch)>0.001)){
    _e2.set(lookOffsetPitch,lookOffsetYaw,0,'YXZ');
    _q2.setFromEuler(_e2);
    camera.quaternion.multiply(_q2);
  }
  if(cameraMode!==0&&cameraMode!==7&&!photoMode){
    const k=Math.pow(0.7,dt);
    lookOffsetYaw*=k;
    lookOffsetPitch*=k;
    if(Math.abs(lookOffsetYaw)<0.001)lookOffsetYaw=0;
    if(Math.abs(lookOffsetPitch)<0.001)lookOffsetPitch=0;
  }
  const baseFov=70;
  const targetFov=baseFov/zoomLevel;
  if(Math.abs(camera.fov-targetFov)>0.1){
    camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*8);
    camera.updateProjectionMatrix();
  }
  if(pipEnabled){
    if(!pipCamera&&camera){
      pipCamera=camera.clone();
      pipCamera.fov=100;
      pipCamera.updateProjectionMatrix();
    }
    if(pipCamera){
      pipCamera.position.copy(camera.position);
      pipCamera.quaternion.copy(camera.quaternion);
    }
    updatePiP();
  }
  updateOnboardRec(dt);
  if(frameCounter%3===0){
    const sp={};
    sp.gb=document.getElementById('sp-gb');if(sp.gb)sp.gb.textContent=(gyroBiasVariance*1000).toFixed(2)+'m';
    sp.gd=document.getElementById('sp-gd');if(sp.gd)sp.gd.textContent=(gyroDrift.y*57.3).toFixed(2)+'°';
    sp.ab=document.getElementById('sp-ab');if(sp.ab)sp.ab.textContent=accelBias.y.toFixed(3);
    sp.it=document.getElementById('sp-it');if(sp.it)sp.it.textContent=imuTemperature.toFixed(0)+'°C';
    sp.pos=document.getElementById('sp-pos');if(sp.pos)sp.pos.textContent=positionSigma.toFixed(3)+' м';
    sp.noise=document.getElementById('sp-noise');if(sp.noise)sp.noise.textContent=Math.round(magInterference*100)+'%';
    const noiseBar=document.getElementById('sp-noise-bar');
    if(noiseBar){noiseBar.style.width=(magInterference*100)+'%';noiseBar.style.background=magInterference>0.5?'#ff4444':magInterference>0.2?'#ffaa00':'#00ff88';}
    sp.conf=document.getElementById('sp-conf');if(sp.conf)sp.conf.textContent=Math.round(ekf.confidence*100)+'%';
    const confBar=document.getElementById('sp-conf-bar');
    if(confBar){confBar.style.width=(ekf.confidence*100)+'%';confBar.style.background=ekf.confidence<0.4?'#ff4444':ekf.confidence<0.7?'#ffaa00':'#00ff88';}
    const sc=document.getElementById('satCount');if(sc)sc.textContent=Math.floor(gpsSatellites);
    const sh=document.getElementById('satHdop');if(sh)sh.textContent=gpsHdop.toFixed(1);
  }
  if(frameCounter%DEV.hudEvery===0){updateHUD();updateMiniHud();updateMediaBadge();}
  updateRecorderTimer(dt); 
  if(frameCounter%3===0)updateVoiceMonitors();
  if(frameCounter%6===0)updateMusicDucking(); 
  if(frameCounter%3===0)_modulateAmbient();   
  if(frameCounter%4===0)updateProximityAmbient();
  if(frameCounter%3===0)updateLessonTarget();
  if(currentScene==='tutorial'&&!missionDone){
    const m=LESSONS[currentMission];
    if(m.check&&m.check(physics)){
      missionTimer+=dt;
      if(m.duration>0&&missionTimer>=m.duration)completeMission();
      else if(m.duration===0)completeMission();
    }else if(m.duration>0)missionTimer=0;
    updateMissionHUD();
  }
  if(currentScene==='rings'&&window.rings){
    const a=window.rings.find(r=>r.material.color.getHex()===0x00ffff);
    if(a){const d=physics.pos.distanceTo(a.position);if(d<4){a.material.color.setHex(0x00ff00);a.material.emissive.setHex(0x005500);}}
    else{window.rings.forEach(r=>{r.material.color.setHex(0x00ffff);r.material.emissive.setHex(0x00ffff);});showToast('🏁 Круг!');}
  }
  if(autopilotLanding&&autopilotMode&&!rthActive){
    const dx=physics.pos.x-autopilotTarget.x;const dz=physics.pos.z-autopilotTarget.z;
    if(Math.sqrt(dx*dx+dz*dz)<0.8&&physics.pos.y<0.5&&physics.vel.length()<0.8){
      autopilotLanding=false;autopilotMode=false;
      document.getElementById('autopilotInd').style.display='none';
      showToast('🛬 Автопилот: посадка');
    }
  }
  renderer.render(scene,camera);
  
  if(photoCapturePending){
    photoCapturePending=false;
    _performPhotoCapture();
  }
}
const PANEL_MAP={
  sensor:['sensorPanel','gpsSats'],
  phys:['physExtra','mixerInd'],
  cam:['camPanel'],
  env:['envPanel','weatherInd','seasonInd','timeSlider'],
  controls:['controls'],
  dmg:['damageIndicator'],
  ap:['apPanel'],
  telemetry:['telemetry'],
  basephys:['physPanel'],
  mode:['mission','gameModePanel','infPanel','quizScore','autopilotInd','progressBar'],
  compass:['compass','attitude','stickIndicator','flightMode','flightTimer','homeArrow','homeDistance','geofenceUI'],
  hudfull:['hud']
};
const PANEL_STATE={
  sensor:false,phys:false,cam:false,env:false,controls:false,dmg:false,
  ap:false,telemetry:false,basephys:false,mode:true,compass:true,hudfull:false
};

function togglePanelByName(name,fromHotkey){
  if(!PANEL_MAP[name])return;
  PANEL_STATE[name]=!PANEL_STATE[name];
  applyPanelVisibility();

  const items=document.querySelectorAll('#panelManager .pm-item');
  items.forEach(it=>{
    if(it.dataset.panel===name)it.classList.toggle('on',PANEL_STATE[name]);
  });
  if(!fromHotkey){
    const label={
      sensor:'📡 Сенсоры',phys:'⚡ Физика',cam:'📷 Камера',env:'🌦 Погода',
      controls:'🎮 Управление',dmg:'⚠ Повреждения',ap:'🤖 Автопилот',
      telemetry:'📊 Телеметрия',basephys:'⚙ Базовая физика',mode:'🎯 Режим',
      compass:'🧭 Навигация',hudfull:'📋 Полный HUD'
    }[name]||name;
    showToast((PANEL_STATE[name]?'✅ ':'❌ ')+label);
  }
}
function applyPanelVisibility(){
  Object.keys(PANEL_MAP).forEach(name=>{
    const els=PANEL_MAP[name];
    const on=PANEL_STATE[name];
    els.forEach(id=>{
      const el=document.getElementById(id);
      if(!el)return;
      if(id==='envPanel'){
        el.style.display=on?'flex':'none';
      }else if(id==='camPanel'){
        el.style.display=on?'flex':'none';
        const b=document.getElementById('camPanelBtn');
        if(b)b.classList.toggle('active',on);
      }else if(id==='progressBar'){
        el.style.display=(on&&currentScene==='tutorial')?'flex':'none';
      }else if(id==='infPanel'){
        el.style.display=(on&&currentScene==='physicsQuiz'&&infMode)?'block':'none';
      }else if(id==='quizScore'){
        el.style.display=(on&&currentScene==='physicsQuiz'&&!infMode)?'block':'none';
      }else if(id==='mission'){
        el.style.display=(on&&currentScene==='tutorial')?'block':'none';
      }else if(id==='gameModePanel'){
        el.style.display=(on&&(currentScene==='delivery'||currentScene==='rescue'||currentScene==='follow'))?'block':'none';
      }else if(id==='autopilotInd'){
      }else{
        el.style.display=on?'block':'none';
      }
    });
  });
}
function togglePanelManager(){
  const pm=document.getElementById('panelManager');
  if(!pm)return;
  const open=pm.style.display==='block';
  pm.style.display=open?'none':'block';
  if(!open){

    const items=document.querySelectorAll('#panelManager .pm-item');
    items.forEach(it=>{
      it.classList.toggle('on',!!PANEL_STATE[it.dataset.panel]);
    });
  }
}
function updateMiniHud(){
  if(!physics)return;
  const alt=physics.pos.y;
  const spd=physics.vel.length();
  const bat=Math.round(physics.battery.charge*100);
  document.getElementById('mh-model').textContent=DRONE_MODELS[currentDroneModel].short||DRONE_MODELS[currentDroneModel].name;
  document.getElementById('mh-alt').textContent=alt.toFixed(1);
  document.getElementById('mh-spd').textContent=spd.toFixed(1);
  const batWrap=document.getElementById('mh-bat-wrap');
  const batEl=document.getElementById('mh-bat');
  batEl.textContent=bat+'%';
  batWrap.className='m-item '+(bat<10?'crit':bat<25?'warn':'ok');
  const modeEl=document.getElementById('mh-mode');
  modeEl.textContent=FLIGHT_MODE_LABEL[flightMode]||'ANGLE';
  modeEl.className='m-mode';
  if(flightMode==='acro')modeEl.classList.add('acro');
  if(flightMode==='gps')modeEl.classList.add('gps');
  if(flightMode==='alt')modeEl.classList.add('alt');
  document.getElementById('mh-wx').textContent=(WEATHER_LABELS[currentWeather]||{ico:'☀️'}).ico;
  document.getElementById('mh-seas').textContent=(SEASON_LABELS[currentSeason]||{ico:'🌞'}).ico;
  let tIco='☀️';
  if(dayTime<0.2||dayTime>0.8)tIco='🌙';
  else if(dayTime<0.3||dayTime>0.7)tIco='🌅';
  document.getElementById('mh-time').textContent=tIco;
  const inEl=document.getElementById('mh-input');
  if(inEl){
    let src='KBD';
    let color='#88c8e0';
    if(isMobile){src='TOUCH';color='#88c8e0';}
    else if(gamepadState.connected&&!gamepadState.sticksIdle){src='PAD';color='#00ffcc';}
    else if(gamepadState.connected&&gamepadState.sticksIdle){src='PAD';color='#ff8844';}
    inEl.textContent=src;
    inEl.style.color=color;
    inEl.title='Ввод: '+(isMobile?'touch':(gamepadState.connected?(gamepadState.sticksIdle?'gamepad (мёртвый)':'gamepad'):'keyboard'));
  }
}
function initPanelHotkeys(){
  window.addEventListener('keydown',e=>{
    
    if(e.code==='KeyO'){
      e.preventDefault();
      toggleMixerPanel();
      return;
    }
    if(e.code==='Escape'&&mixerPanelOpen){
      e.preventDefault();
      toggleMixerPanel();
      return;
    }
    if(!gameRunning)return;
    
    if(e.code==='Escape'){
      e.preventDefault();
      if(quizModalOpen)return;
    
      if(photoMode){exitPhotoMode();return;}
    
      const opens=[
        {id:'anatomyPanel',close:closeAnatomy},
        {id:'pidTuner',close:closePidTuner},
        {id:'flightCalc',close:closeFlightCalc},
        {id:'failureSim',close:closeFailureSim},
        {id:'crashCase',close:closeCrashCase},
        {id:'certificateModal',close:closeCertificate},
        {id:'regulations',close:closeRegulations}
      ];
      for(let i=0;i<opens.length;i++){
        const el=document.getElementById(opens[i].id);
        if(el&&el.style.display!=='none'){
          opens[i].close();
          return;
        }
      }
      togglePanelManager();
      return;
    }
    const map={
      'F1':'sensor','F2':'phys','F3':'cam','F4':'env',
      'F5':'controls','F6':'dmg','F7':'ap','F8':'telemetry',
      'F9':'basephys','F10':'mode','F11':'compass','F12':'hudfull'
    };
    if(map[e.code]){
      e.preventDefault();
      togglePanelByName(map[e.code]);
    }
  });
}


function showRefactorUI(){
  const mh=document.getElementById('miniHud');
  const hh=document.getElementById('hotkeyHint');
  if(mh)mh.style.display='flex';
  
  if(hh)hh.style.display='none';
}
function hideRefactorUI(){
  const mh=document.getElementById('miniHud');
  const hh=document.getElementById('hotkeyHint');
  const pm=document.getElementById('panelManager');
  if(mh)mh.style.display='none';
  if(hh)hh.style.display='none';
  if(pm)pm.style.display='none';
}


function applyDefaultPanels(){
  PANEL_STATE.sensor=false;
  PANEL_STATE.phys=false;
  PANEL_STATE.cam=false;
  PANEL_STATE.env=false;
  PANEL_STATE.controls=false;
  PANEL_STATE.dmg=false;
  PANEL_STATE.ap=false;
  PANEL_STATE.telemetry=false;
  PANEL_STATE.basephys=false;
  PANEL_STATE.mode=true;
  PANEL_STATE.compass=true;
  PANEL_STATE.hudfull=false;
  
  if (isMobile) {
    PANEL_STATE.compass = false;
    PANEL_STATE.env = false;
    PANEL_STATE.cam = false;
    PANEL_STATE.controls = false;
    PANEL_STATE.telemetry = false;
    PANEL_STATE.basephys = false;
  }
  
  applyPanelVisibility();
}


const HUD_SETTINGS_KEY='aether_hud_v27';
const PILOT_PROFILE_KEY='skyforge_pilot_v1';
let pilotProfile=false;
let cameraTiltDeg=0;
const PILOT_TILT_DEFAULT=30;
function _hudKey(){return HUD_SETTINGS_KEY+'_'+(isMobile?'mobile':'desktop');}
const HUD_ITEMS=['topright','miniHud','compass','attitude','flightMode','flightTimer',
  'envPanel','timeSlider','minimap','homeArrow','stickIndicator','mobileButtons',
  'camPanel','crosshair','warnings','damageIndicator'];

const HUD_BUTTONS=[
  {id:'camPanelBtn',label:'📷 Камера'},
  {id:'soundBtn',label:'🔊 Звук'},
  {id:'voiceBtn',label:'🗣 Голос'},
  {id:'musicBtn',label:'🎵 Музыка'},
  {id:'mixerBtn',label:'🎛 Микшер'},
  {id:'perfBtn',label:'📊 FPS'},
  {id:'recPanelBtn',label:'⏺ Рекордер'},
  {id:'replayPanelBtn',label:'🎬 Реплей'},
  {id:'photoPanelBtn',label:'📸 Фото'}
];

const HUD_BUTTONS_ALWAYS=['hudSettingsBtn'];

let hudState={};        
let hudBtnState={};     
let hudOpacity=1.0;     
let hudBlankMode=false; 
let hudPositions={};    
let hudVideoMode=false; 
let hudDragMode=false;  

const HUD_DRAGGABLE=[
  'topright','miniHud','compass','attitude','flightMode',
  'minimap','homeArrow','camPanel','stickIndicator','flightTimer'
];

function loadHudSettings(){
  let raw=null;
  try{ raw=localStorage.getItem(_hudKey()); }catch(e){}
  
  if(!raw&&isMobile){
    try{
      const desk=localStorage.getItem(HUD_SETTINGS_KEY+'_desktop');
      if(desk){
        localStorage.setItem(_hudKey(),desk);
        raw=desk;
      }
    }catch(e){}
  }
  try{
    if(raw){
      const p=JSON.parse(raw);
      if(p.items)hudState=p.items;
      if(p.btns)hudBtnState=p.btns;
      if(typeof p.opacity==='number')hudOpacity=Math.max(0.4,Math.min(1,p.opacity));
      if(typeof p.blank==='boolean')hudBlankMode=p.blank;
      if(p.pos)hudPositions=p.pos;
      if(p.video)hudVideoMode=!!p.video;
    }
  }catch(e){}
  HUD_ITEMS.forEach(k=>{if(typeof hudState[k]!=='boolean')hudState[k]=true;});
  if (isMobile) {
    hudState.mobileButtons = true;
  }
  HUD_BUTTONS.forEach(b=>{if(typeof hudBtnState[b.id]!=='boolean')hudBtnState[b.id]=true;});
  applyHudSettings();
  applyHudOpacity();
  applyHudPositions();
  applyHudVideoMode();
}
function saveHudSettings(){
  try{
    localStorage.setItem(_hudKey(),JSON.stringify({
      items:hudState,btns:hudBtnState,opacity:hudOpacity,blank:hudBlankMode,
      pos:hudPositions,video:hudVideoMode
    }));
  }catch(e){}
}
function applyHudSettings(){
  HUD_ITEMS.forEach(k=>{
    document.body.classList.toggle('hud-hide-'+k,!hudState[k]);
  });
  HUD_BUTTONS.forEach(b=>{
    const el=document.getElementById(b.id);
    if(el)el.style.display=hudBtnState[b.id]?'':'none';
  });
  
  document.querySelectorAll('#hudSettings input[data-hud]').forEach(cb=>{
    cb.checked=!!hudState[cb.dataset.hud];
  });
  document.querySelectorAll('#hudSettings input[data-hudbtn]').forEach(cb=>{
    cb.checked=!!hudBtnState[cb.dataset.hudbtn];
  });
  const sl=document.getElementById('hudOpacitySlider');
  if(sl&&document.activeElement!==sl)sl.value=Math.round(hudOpacity*100);
  const vl=document.getElementById('hudOpacityVal');
  if(vl)vl.textContent=Math.round(hudOpacity*100)+'%';
}
function applyHudOpacity(){
  document.body.style.setProperty('--hud-opacity',hudOpacity);
}

function applyHudPositions(){
  HUD_DRAGGABLE.forEach(id=>{
    const el=document.getElementById(id);
    if(!el)return;
    const p=hudPositions[id];
    if(p&&typeof p.x==='number'&&typeof p.y==='number'){
      el.style.position='fixed';
      el.style.left=p.x+'px';
      el.style.top=p.y+'px';
      el.style.right='auto';
      el.style.bottom='auto';
      el.style.transform='none';
      el.style.margin='0';
    }else{

      el.style.position='';
      el.style.left='';
      el.style.top='';
      el.style.right='';
      el.style.bottom='';
      el.style.transform='';
      el.style.margin='';
    }
  });
}
function saveHudPosition(id,x,y){
  hudPositions[id]={x:Math.round(x),y:Math.round(y)};
  saveHudSettings();
}
function resetHudPositions(){
  hudPositions={};
  applyHudPositions();
  saveHudSettings();
  showToast('↺ Позиции сброшены');
}
function toggleHudDragMode(){
  hudDragMode=!hudDragMode;
  document.body.classList.toggle('hud-drag-mode',hudDragMode);
  const btn=document.getElementById('hudDragBtn');
  if(btn){
    btn.textContent=hudDragMode?'🔒 Заблокировать':'🔓 Разблокировать';
    btn.classList.toggle('active',hudDragMode);
  }
  showToast(hudDragMode?'🔓 Перетаскивание включено':'🔒 Позиции зафиксированы');
  if(!hudDragMode)applyHudPositions();
}
function initHudDrag(){
  HUD_DRAGGABLE.forEach(id=>{
    const el=document.getElementById(id);
    if(!el)return;
    el.addEventListener('pointerdown',e=>{
      if(!hudDragMode)return;

      if(e.target.closest('button')||e.target.closest('input'))return;
      e.preventDefault();
      const r=el.getBoundingClientRect();

      el.style.position='fixed';
      el.style.left=r.left+'px';
      el.style.top=r.top+'px';
      el.style.right='auto';
      el.style.bottom='auto';
      el.style.transform='none';
      el.style.margin='0';
      el.style.zIndex='200';
      const startX=e.clientX,startY=e.clientY;
      const startL=r.left,startT=r.top;
      try{el.setPointerCapture(e.pointerId);}catch(err){}
      const onMove=(ev)=>{
        const nx=startL+(ev.clientX-startX);
        const ny=startT+(ev.clientY-startY);

        const W=window.innerWidth,H=window.innerHeight;
        const w=el.offsetWidth,h=el.offsetHeight;
        el.style.left=Math.max(2,Math.min(W-w-2,nx))+'px';
        el.style.top=Math.max(2,Math.min(H-h-2,ny))+'px';
      };
      const onUp=()=>{
        el.removeEventListener('pointermove',onMove);
        el.removeEventListener('pointerup',onUp);
        el.removeEventListener('pointercancel',onUp);
        saveHudPosition(id,parseFloat(el.style.left),parseFloat(el.style.top));
      };
      el.addEventListener('pointermove',onMove);
      el.addEventListener('pointerup',onUp);
      el.addEventListener('pointercancel',onUp);
    },{passive:false});
  });
}


function applyHudVideoMode(){
  document.body.classList.toggle('hud-video-mode',hudVideoMode);
}
function setHudVideoMode(on){
  hudVideoMode=!!on;
  applyHudVideoMode();
  saveHudSettings();
}
function setHudOpacity(v){

  hudOpacity=Math.max(0.4,Math.min(1,parseFloat(v)/100));
  applyHudOpacity();
  const vl=document.getElementById('hudOpacityVal');
  if(vl)vl.textContent=Math.round(hudOpacity*100)+'%';
  saveHudSettings();
}
function toggleHudSettings(){
  const p=document.getElementById('hudSettings');
  if(!p)return;
  const open=p.style.display==='block';
  p.style.display=open?'none':'block';
  if(!open){
    buildHudBtnList();
    applyHudSettings();
    const pp=document.getElementById('pilotProfileToggle');
    if(pp)pp.checked=pilotProfile;
    const btn=document.getElementById('hudDragBtn');
    if(btn){
      btn.textContent=hudDragMode?'🔒 Заблокировать':'🔓 Разблокировать';
      btn.classList.toggle('active',hudDragMode);
    }
  }
}
function buildHudBtnList(){
  const el=document.getElementById('hudBtnList');
  if(!el)return;
  el.innerHTML='';
  HUD_BUTTONS.forEach(b=>{
    const lbl=document.createElement('label');
    lbl.className='hs-btn-item';
    lbl.innerHTML='<input type="checkbox" data-hudbtn="'+b.id+'"'+(hudBtnState[b.id]?' checked':'')+'><span>'+b.label+'</span>';
    el.appendChild(lbl);
  });
}
function hudPreset(name){
  if(name==='default'){
    HUD_ITEMS.forEach(k=>{hudState[k]=true;});
    HUD_BUTTONS.forEach(b=>{hudBtnState[b.id]=true;});
    hudOpacity=1.0;
    hudBlankMode=false;
    hudVideoMode=false;
  }else if(name==='all'){
    HUD_ITEMS.forEach(k=>{hudState[k]=true;});
    HUD_BUTTONS.forEach(b=>{hudBtnState[b.id]=true;});
    hudBlankMode=false;
    hudVideoMode=false;
  }else if(name==='clean'){
    HUD_ITEMS.forEach(k=>{hudState[k]=false;});
    HUD_BUTTONS.forEach(b=>{hudBtnState[b.id]=false;});
    hudState.miniHud=true;
    hudState.warnings=true;
    hudState.crosshair=true;
    hudState.flightMode=true;
    hudState.topright=true;
    hudBtnState.hudSettingsBtn=true;
    hudOpacity=1.0;
    hudBlankMode=false;
    hudVideoMode=false;
  }else if(name==='blank'){
    HUD_ITEMS.forEach(k=>{hudState[k]=false;});
    HUD_BUTTONS.forEach(b=>{hudBtnState[b.id]=false;});
    hudState.topright=true;
    hudBtnState.hudSettingsBtn=true;
    hudBlankMode=true;
    hudVideoMode=false;
  }else if(name==='cinema'){

    HUD_ITEMS.forEach(k=>{hudState[k]=false;});
    HUD_BUTTONS.forEach(b=>{hudBtnState[b.id]=false;});
    hudState.flightMode=true;    
    hudState.miniHud=true;       
    hudState.topright=true;      
    hudBtnState.hudSettingsBtn=true;
    hudOpacity=1.0;
    hudBlankMode=false;
    hudVideoMode=true;           
    }
  applyHudSettings();
  applyHudOpacity();
  applyHudVideoMode();
  saveHudSettings();
  showToast('⚙ Пресет: '+name);
}



function buildSchemePicker(){
  const el=document.getElementById('schemePicker');
  if(!el)return;
  el.innerHTML='';
  Object.keys(CONTROL_SCHEMES).forEach(key=>{
    const s=CONTROL_SCHEMES[key];
    const b=document.createElement('button');
    b.className='scheme-btn'+(key===controlScheme?' active':'');
    b.innerHTML='<span class="sb-name">'+s.name+'</span><span class="sb-sub">'+s.sub+'</span>';
    b.onclick=()=>{
      controlScheme=key;
      saveControlSettings();
      buildSchemePicker();
      showToast('🎮 '+s.name+' — '+s.desc);
    };
    el.appendChild(b);
  });
}
function syncSensSliders(){
  const map={throttle:'sensThrottle',yaw:'sensYaw',pitch:'sensPitch',roll:'sensRoll'};
  Object.keys(map).forEach(k=>{
    const sl=document.getElementById(map[k]);
    const vl=document.getElementById(map[k]+'V');
    const v=inputSensitivity[k];
    if(sl&&document.activeElement!==sl)sl.value=Math.round(v*100);
    if(vl)vl.textContent=v.toFixed(2);
  });
  const ex=document.getElementById('sensExpo');
  const exV=document.getElementById('sensExpoV');
  if(ex&&document.activeElement!==ex)ex.value=Math.round(inputExpo*100);
  if(exV)exV.textContent=inputExpo.toFixed(2);
  const dz=document.getElementById('sensDZ');
  const dzV=document.getElementById('sensDZV');
  if(dz&&document.activeElement!==dz)dz.value=Math.round(inputDeadzone*100);
  if(dzV)dzV.textContent=inputDeadzone.toFixed(2);
}
function onSensChange(axis,v){
  const s=Math.max(0.5,Math.min(2,parseFloat(v)/100));
  inputSensitivity[axis]=s;
  if(inputRates[axis])inputRates[axis].max=RATES_DEFAULT[axis].max*s;
  const vl=document.getElementById('sens'+axis.charAt(0).toUpperCase()+axis.slice(1)+'V');
  if(vl)vl.textContent=s.toFixed(2);
  saveControlSettings();
}
function onExpoChange(v){
  inputExpo=Math.max(0,Math.min(1,parseFloat(v)/100));
  ['yaw','pitch','roll'].forEach(ax=>{inputRates[ax].expo=inputExpo;});
  const el=document.getElementById('sensExpoV');
  if(el)el.textContent=inputExpo.toFixed(2);
  saveControlSettings();
}
function onDzChange(v){
  inputDeadzone=Math.max(0,Math.min(0.25,parseFloat(v)/100));
  ['yaw','pitch','roll'].forEach(ax=>{inputRates[ax].deadzone=inputDeadzone;});
  const el=document.getElementById('sensDZV');
  if(el)el.textContent=inputDeadzone.toFixed(2);
  saveControlSettings();
}
function onVrsToggle(checked){
  window.vrsDisabled=!checked;
  try{localStorage.setItem('skyforge_vrs',checked?'1':'0');}catch(e){}
  showToast(checked?'🌀 VRS включён':'🌀 VRS отключён');
  if(!checked&&physics)physics.vrsIntensity=0;
}
function loadVrsSetting(){
  try{
    const v=localStorage.getItem('skyforge_vrs');

    if(v==='1')window.vrsDisabled=false;   
    else window.vrsDisabled=true;          
  }catch(e){window.vrsDisabled=true;}
}
function loadPilotProfile(){
  try{
    const v=localStorage.getItem(PILOT_PROFILE_KEY);
    if(v==='1')pilotProfile=true;
  }catch(e){}
}
function savePilotProfile(){
  try{localStorage.setItem(PILOT_PROFILE_KEY,pilotProfile?'1':'0');}catch(e){}
}
function applyPilotProfile(silent){
  document.body.classList.toggle('pilot-mode',pilotProfile);
  if(pilotProfile){
    cameraTiltDeg=-PILOT_TILT_DEFAULT;
    flightMode='acro';
  }else{
    cameraTiltDeg=0;
  }
  updateFlightModeUI();
  const cb=document.getElementById('pilotProfileToggle');
  if(cb)cb.checked=pilotProfile;
  savePilotProfile();
  if(!silent)showToast(pilotProfile?'🎯 Профиль «Пилот»':'🎓 Профиль «Обучение»');
}
function onPilotProfileToggle(checked){
  pilotProfile=!!checked;
  applyPilotProfile(false);
}

function controlResetAll(){
  controlScheme='mode2';
  ['throttle','yaw','pitch','roll'].forEach(ax=>{
    inputRates[ax]=Object.assign({},RATES_DEFAULT[ax]);
  });
  inputSensitivity={throttle:1,yaw:1,pitch:1,roll:1};
  inputExpo=RATES_DEFAULT.pitch.expo;
  inputDeadzone=RATES_DEFAULT.pitch.deadzone;
  saveControlSettings();
  buildSchemePicker();
  syncSensSliders();
  showToast('↺ Управление по умолчанию');
}
function updateGamepadStatusUI(){
  const el=document.getElementById('gamepadStatus');
  if(!el)return;
  if(gamepadState.connected){
    const _idle=gamepadState.sticksIdle?' <span style="color:#ff8844">(неактивен)</span>':'';
    const _rumble=gamepadRumbleSupported?' · вибрация ✅':' · вибрация ✗';
    el.innerHTML=
      '🎮 <b style="color:#00ffcc">'+gamepadTypeName+'</b>'+_idle+
      '<br><span style="font-size:10px;color:#7a9aaa">'+gamepadState.name.slice(0,40)+_rumble+'</span>';
  }else{
    el.innerHTML='🎮 Геймпад не подключён<br><span style="font-size:10px;color:#7a9aaa">Подключи любой: Xbox, DualSense, Switch Pro</span>';
  }
}

function testGamepadRumble(){
  if(!gamepadState.connected){
    if(typeof showToast==='function')showToast('❌ Геймпад не подключён',true);
    return;
  }
  if(!gamepadRumbleSupported){
    if(typeof showToast==='function')showToast('⚠ Вибрация не поддерживается этим геймпадом',true);
    return;
  }
  if(typeof showToast==='function')showToast('🎮 Тест вибрации…');

  gamepadRumble(0.6,0.4,200);
  setTimeout(()=>gamepadRumble(1.0,0.7,400),250);
}
window.testGamepadRumble=testGamepadRumble;

function initHudSettingsUI(){

  const grid=document.querySelector('#hudSettings .hs-grid');
  if(grid){
    grid.addEventListener('change',e=>{
      const cb=e.target;
      if(cb&&cb.dataset.hud){
        hudState[cb.dataset.hud]=!!cb.checked;
        applyHudSettings();
        saveHudSettings();
      }
    });
  }

  const list=document.getElementById('hudBtnList');
  if(list){
    list.addEventListener('change',e=>{
      const cb=e.target;
      if(cb&&cb.dataset.hudbtn){
        hudBtnState[cb.dataset.hudbtn]=!!cb.checked;
        applyHudSettings();
        saveHudSettings();
      }
    });
  }

  initHudDrag();

  buildSchemePicker();
  syncSensSliders();

  const vrsCb=document.getElementById('vrsToggle');
  if(vrsCb)vrsCb.checked=!window.vrsDisabled;

  window.addEventListener('keydown',e=>{
    if(e.code==='Backquote'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
      e.preventDefault();
      toggleHudSettings();
    }
  });
}


window.toggleFullscreen=function(){
  const el=document.documentElement;
  const isFs=document.fullscreenElement||document.webkitFullscreenElement||document.mozFullScreenElement||document.msFullscreenElement;
  if(!isFs){
    const req=el.requestFullscreen||el.webkitRequestFullscreen||el.mozRequestFullScreen||el.msRequestFullscreen;
    if(req)req.call(el);
  }else{
    const exit=document.exitFullscreen||document.webkitExitFullscreen||document.mozCancelFullScreen||document.msExitFullscreen;
    if(exit)exit.call(document);
  }
};


setTimeout(()=>{
  const el=document.getElementById('loading');
  if(el&&el.style.display!=='none'){
    el.innerHTML='⚠ 3D-движок не запустился<br><br><span style="font-size:13px;color:#ff8888;max-width:80vw;text-align:center;line-height:1.6">Проверь консоль (F12 → Console).<br>Чаще всего: WebGL отключён, или ошибка в коде.</span>';
  }
},8000);



window.exportBlackbox=function(){
  if(blackboxLog.length===0){showToast('Blackbox пуст',true);return;}
  const data=JSON.stringify(blackboxLog,null,1);
  const blob=new Blob([data],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='aether_blackbox_'+Date.now()+'.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥 Blackbox: '+blackboxLog.length+' кадров');
};




window.addEventListener('keydown',e=>{
  if(e.code==='Slash'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    e.preventDefault();
    const hh=document.getElementById('hotkeyHint');
    if(!hh)return;
    hh.style.display=(hh.style.display==='flex')?'none':'flex';
    if(hh.style.display==='flex'){
      clearTimeout(window._hintTimeout);
      hh.style.opacity='1';
      window._hintTimeout=setTimeout(()=>{
        if(hh&&hh.style.display==='flex')hh.style.display='none';
      },12000);
    }
  }
});




const A11Y_KEY='skyforge_a11y_v1';
let a11ySettings={
  uiSize:'medium',      
  highContrast:false,
  textLabels:false,
  reduceMotion:false,
  hudMinOpacity:40      
};

function loadA11ySettings(){
  try{
    const raw=localStorage.getItem(A11Y_KEY);
    if(raw){
      const p=JSON.parse(raw);
      if(['small','medium','large','xl'].includes(p.uiSize))a11ySettings.uiSize=p.uiSize;
      if(typeof p.highContrast==='boolean')a11ySettings.highContrast=p.highContrast;
      if(typeof p.textLabels==='boolean')a11ySettings.textLabels=p.textLabels;
      if(typeof p.reduceMotion==='boolean')a11ySettings.reduceMotion=p.reduceMotion;
      if(typeof p.hudMinOpacity==='number')a11ySettings.hudMinOpacity=Math.max(40,Math.min(100,p.hudMinOpacity));
    }
  }catch(e){}
}

function saveA11ySettings(){
  try{localStorage.setItem(A11Y_KEY,JSON.stringify(a11ySettings));}catch(e){}
}

function applyA11ySettings(){

  document.body.classList.remove('ui-size-small','ui-size-medium','ui-size-large','ui-size-xl');
  document.body.classList.add('ui-size-'+a11ySettings.uiSize);


  document.body.classList.toggle('high-contrast',a11ySettings.highContrast);


  document.body.classList.toggle('reduce-motion',a11ySettings.reduceMotion);


  document.body.classList.toggle('text-labels',a11ySettings.textLabels);


  if(typeof hudOpacity==='number'){
    const minO=a11ySettings.hudMinOpacity/100;
    if(hudOpacity<minO){
      hudOpacity=minO;
      applyHudOpacity();
    }
  }


  const _sizeLabel={
    small:'Мелко',medium:'Средне',large:'Крупно',xl:'Оч. крупно'
  }[a11ySettings.uiSize]||'Средне';
  const _lbl=document.getElementById('a11ySizeLabel');
  if(_lbl)_lbl.textContent=_sizeLabel;
  document.querySelectorAll('#a11ySizeRow button').forEach(b=>{
    b.classList.toggle('active',b.dataset.size===a11ySettings.uiSize);
  });
  const _hc=document.getElementById('a11yHighContrast');
  if(_hc)_hc.checked=a11ySettings.highContrast;
  const _tl=document.getElementById('a11yTextLabels');
  if(_tl)_tl.checked=a11ySettings.textLabels;
  const _rm=document.getElementById('a11yReduceMotion');
  if(_rm)_rm.checked=a11ySettings.reduceMotion;
  const _op=document.getElementById('a11yHudMinOpacity');
  if(_op&&document.activeElement!==_op)_op.value=a11ySettings.hudMinOpacity;
  const _opV=document.getElementById('a11yOpVal');
  if(_opV)_opV.textContent=a11ySettings.hudMinOpacity+'%';


  if(a11ySettings.textLabels)applyTextLabels();
}

function setUISize(size){
  if(!['small','medium','large','xl'].includes(size))return;
  a11ySettings.uiSize=size;
  saveA11ySettings();
  applyA11ySettings();
  const _name={small:'Мелко',medium:'Средне',large:'Крупно',xl:'Оч. крупно'}[size];
  if(typeof showToast==='function')showToast('🔍 Размер: '+_name);
}

function setHighContrast(on){
  a11ySettings.highContrast=!!on;
  saveA11ySettings();
  applyA11ySettings();
  if(typeof showToast==='function')showToast(on?'🌓 Высокий контраст вкл':'🌓 Обычная тема');
}

function setTextLabels(on){
  a11ySettings.textLabels=!!on;
  saveA11ySettings();
  applyA11ySettings();
  if(typeof showToast==='function')showToast(on?'📝 Текстовые метки вкл':'📝 Текстовые метки выкл');
}

function setReduceMotion(on){
  a11ySettings.reduceMotion=!!on;
  saveA11ySettings();
  applyA11ySettings();
  if(typeof showToast==='function')showToast(on?'⏸ Анимации уменьшены':'▶ Анимации вернулись');
}

function a11yReset(){
  a11ySettings={
    uiSize:'medium',highContrast:false,textLabels:false,
    reduceMotion:false,hudMinOpacity:40
  };
  saveA11ySettings();
  applyA11ySettings();
  if(typeof showToast==='function')showToast('↺ Доступность по умолчанию');
}

function toggleA11yPanel(){
  const p=document.getElementById('a11yPanel');
  if(!p)return;
  const open=p.style.display==='block';
  p.style.display=open?'none':'block';
  if(!open)applyA11ySettings();
}


function applyA11yAria(){

  document.querySelectorAll('button').forEach(b=>{
    if(!b.getAttribute('aria-label')){
      const lbl=b.title||b.textContent.trim();
      if(lbl)b.setAttribute('aria-label',lbl);
    }
  });

  document.querySelectorAll(
    '.stat-icon,.m-icon,.w-icon,.chip-icon,.qs-ico,.eb-ico,.ico,.env-btn .ico,'+
    '.hero-tag .dot-pulse,.model-chip .chip-icon,.world-card .w-icon'
  ).forEach(el=>el.setAttribute('aria-hidden','true'));

  document.querySelectorAll(
    '.modal-wrap,#hudSettings,#a11yPanel,#panelManager,#mixerPanel,'+
    '#recPanel,#photoPanel,#replayPanel,#voicePanel'
  ).forEach(el=>{
    if(!el.getAttribute('role'))el.setAttribute('role','dialog');
    if(!el.getAttribute('aria-modal'))el.setAttribute('aria-modal','true');
  });
  
  ['toast','achievementPopup','lessonHint'].forEach(id=>{
    const el=document.getElementById(id);
    if(el){
      el.setAttribute('role','status');
      el.setAttribute('aria-live','polite');
    }
  });
  
  const menu=document.getElementById('menu');
  if(menu)menu.setAttribute('role','main');
}


function applyTextLabels(){
  
  const wx=document.getElementById('mh-wx');
  if(wx&&typeof WEATHER_LABELS!=='undefined'&&typeof currentWeather!=='undefined'){
    const w=WEATHER_LABELS[currentWeather];
    if(w)wx.setAttribute('title',w.txt);
  }
  
  const seas=document.getElementById('mh-seas');
  if(seas&&typeof SEASON_LABELS!=='undefined'&&typeof currentSeason!=='undefined'){
    const s=SEASON_LABELS[currentSeason];
    if(s)seas.setAttribute('title',s.txt);
  }
  
  const t=document.getElementById('mh-time');
  if(t&&typeof dayTime!=='undefined'){
    let ico='☀️',lbl='День';
    if(dayTime<0.2||dayTime>0.8){ico='🌙';lbl='Ночь';}
    else if(dayTime<0.3||dayTime>0.7){ico='🌅';lbl='Сумерки';}
    t.setAttribute('title',lbl);
  }
}




(function bootstrap(){
  try{
    Input.init();
    detectMobile();
    if(typeof _refreshFrameInterval==='function')_refreshFrameInterval();
    initJoysticks();
    initPanelHotkeys();
    loadAudioSettings();       
    loadVoiceSettings();       
    loadMusicSettings();       
    loadMixerSettings();       
    loadControlSettings();     
    loadVrsSetting();          
    loadPilotProfile();
    applyPilotProfile(true);
    loadA11ySettings();        
    initVoice();               
    initUiSfx();               
    loadAllProgress();
    loadHudSettings();
    initHudSettingsUI();
    _updateVoiceBtn();
    _updateMusicBtn();
    _armMusicAutoStart();
    function _armMenuParallax(){
  const menu=document.getElementById('menu');
  if(!menu)return;
  let raf=0,tx=0,ty=0;
  const apply=()=>{
    raf=0;
    document.documentElement.style.setProperty('--menu-px',tx.toFixed(3));
    document.documentElement.style.setProperty('--menu-py',ty.toFixed(3));
  };
  menu.addEventListener('pointermove',e=>{
    tx=(e.clientX/window.innerWidth-0.5)*2;
    ty=(e.clientY/window.innerHeight-0.5)*2;
    if(!raf)raf=requestAnimationFrame(apply);
  });
  menu.addEventListener('pointerleave',()=>{
    tx=0;ty=0;
    if(!raf)raf=requestAnimationFrame(apply);
  });
}
function _animateMenuStats(){
  const boxes=document.querySelectorAll('.stat-value');
  if(!boxes.length)return;
  boxes.forEach(el=>{
    const full=el.textContent||'';
    const nums=full.match(/\d+/g);
    if(!nums)return;
    const final=full;
    const targets=nums.map(n=>parseInt(n,10));
    const start=performance.now();
    const dur=900;
    const step=now=>{
      const t=Math.min(1,(now-start)/dur);
      const e=1-Math.pow(1-t,3);
      let out=final;
      nums.forEach((n,i)=>{
        const v=Math.round(targets[i]*e);
        out=out.replace(n,String(v));
      });
      el.textContent=out;
      if(t<1)requestAnimationFrame(step);
      else el.textContent=final;
    };
    requestAnimationFrame(step);
  });
}      
    buildModelSelector();
    const qA=document.getElementById('quizOptA');
    const qB=document.getElementById('quizOptB');
    if(qA)qA.onclick=()=>answerQuestion('a');
    if(qB)qB.onclick=()=>answerQuestion('b');
    applyA11ySettings();       
    applyA11yAria();           
    console.log('[AETHER] bootstrap OK · isMobile='+isMobile+' · lowEnd='+isLowEnd+' · targetFps='+DEV.targetFps);
  }catch(err){
    if(window._showFatalError)window._showFatalError(err,'bootstrap');
    else console.error('[AETHER] bootstrap failed:',err);
    return;
  }

  
  function startEngine(){
    if(window.__engineStarted)return;
    window.__engineStarted=true;
    try{
      initThree();
      function makeDroneEnvTexture(){
  const cv=document.createElement('canvas');
  cv.width=64;cv.height=32;
  const ctx=cv.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,32);
  g.addColorStop(0,'#dceaff');
  g.addColorStop(0.5,'#a8c8e8');
  g.addColorStop(0.65,'#5a7a9a');
  g.addColorStop(1,'#1a2028');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,64,32);
  ctx.fillStyle='#fffbe6';
  ctx.beginPath();ctx.arc(48,6,4,0,Math.PI*2);ctx.fill();
  const tex=new THREE.CanvasTexture(cv);
  tex.mapping=THREE.EquirectangularReflectionMapping;
  return tex;
}
      function buildEnvironmentMap(){
  const pmrem=new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene=new THREE.Scene();
  const skyGeo=new THREE.SphereGeometry(50,24,16);
  const skyMat=new THREE.ShaderMaterial({
    side:THREE.BackSide,
    uniforms:{
      cTop:{value:new THREE.Color(0x2a6cb0)},
      cMid:{value:new THREE.Color(0x9fc8e8)},
      cBot:{value:new THREE.Color(0x3a2820)}
    },
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 cTop;uniform vec3 cMid;uniform vec3 cBot;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c;if(h>0.0){c=mix(cMid,cTop,pow(h,0.65));}else{c=mix(cMid,cBot,pow(-h,0.45));}gl_FragColor=vec4(c,1.0);}'
  });
  envScene.add(new THREE.Mesh(skyGeo,skyMat));
  const sun=new THREE.Mesh(
    new THREE.SphereGeometry(3,16,10),
    new THREE.MeshBasicMaterial({color:0xffeecc})
  );
  sun.position.set(28,42,26);
  envScene.add(sun);
  const ground=new THREE.Mesh(
    new THREE.SphereGeometry(45,16,10),
    new THREE.MeshBasicMaterial({color:0x2a2018,side:THREE.BackSide})
  );
  ground.position.y=-40;
  envScene.add(ground);
  const rt=pmrem.fromScene(envScene,0.04,0.1,100);
  scene.environment=rt.texture;
  pmrem.dispose();
}
      initPhotoControls();
      requestAnimationFrame(animate);
      console.log('[AETHER] engine started');
    }catch(err){
      if(window._showFatalError)window._showFatalError(err,'initThree');
      else console.error('[AETHER] initThree failed:',err);
    }
  }
  if(document.readyState==='complete')startEngine();
  else window.addEventListener('load',startEngine);

  
  document.addEventListener('dblclick',()=>{
    const mc=document.getElementById('mobileControls');
    if(mc)mc.style.display=mc.style.display==='flex'?'none':'flex';
  });

  
  setInterval(()=>{
    if(!gameRunning||!physics||!controller||!params)return;
    pushTel(telAlt,physics.pos.y);
    pushTel(telPitch,physics.euler.x);
    pushTel(telThrottle,controller.smoothedThrottle);
    pushTel(telForce,[
      physics.forceThrust.length()/(params.mass*params.gravity),
      physics.forceDrag.length()/(params.mass*params.gravity),
      physics.forceNet.length()/(params.mass*params.gravity)
    ]);
    pushTel(telBattery,physics.battery.voltage);
    updateTelemetry();
  },120);
})();
