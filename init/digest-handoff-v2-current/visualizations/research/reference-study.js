const references = {
  linear: {
    name: 'Linear', lead: '차분함은 장식의 양보다 시선의 우선순위에서 나온다.',
    captures: [{file:'linear-ui.png',caption:'공식 디자인 개편 글에 실린 앱 비교 이미지',alt:'Linear의 사이드바 개편 전후 비교. 아이콘과 비활성 텍스트의 강조를 줄인 화면.'},{file:'linear-site.png',caption:'2026년 3월 디자인 개편 글의 첫 화면',alt:'Linear 공식 디자인 개편 기사 첫 화면'}],
    alternate:['기사 첫 화면 보기','앱 개편 비교 보기'],
    details:[['관찰','공식 개편 글은 사이드바의 강조를 낮추고, 아이콘과 색 배경을 줄이며, 경계를 부드럽게 정리했다고 설명합니다.'],['적용','작업 목록을 중심에 둡니다. 메뉴·상태·보조 정보에 서로 다른 강조를 주고, 모든 항목을 카드로 감싸지 않습니다.'],['서체·색','기사 웹페이지는 Inter Variable을 선언합니다. 본문은 #F7F8F8, 배경은 #08090A 계열입니다. 이 값은 앱의 공식 토큰을 뜻하지 않습니다.']],
    url:'https://linear.app/now/behind-the-latest-design-refresh',scope:'공식 글의 설명과 공개 페이지의 computed style을 함께 확인했습니다.'
  },
  vercel:{
    name:'Vercel · Geist',lead:'색의 이름보다, 색을 쓰는 역할이 먼저 정해져 있다.',
    captures:[{file:'vercel-site.png',caption:'공식 Geist 색상 문서 · 다크 모드',alt:'Vercel Geist 디자인 시스템의 배경과 색상 단계 표'}],
    details:[['관찰','배경, 컴포넌트 바탕, 경계, 강조 바탕, 텍스트에 서로 다른 색상 단계를 배정합니다. 기본 배경을 주로 사용하고 두 번째 배경은 제한적으로 쓰도록 안내합니다.'],['적용','카드마다 다른 색을 주는 대신 surface·border·text·accent를 구분합니다. 색상표에 있는 녹색·노랑을 아스가르드의 장식색으로 가져올 필요는 없습니다.'],['서체·크기','Geist Sans를 선언합니다. 공식 타이포그래피 문서는 14px 버튼과 본문을 기본적인 사용처로 명시합니다. 한글 본문은 15px부터 비교합니다.']],
    url:'https://vercel.com/geist/colors',scope:'색상 역할은 공식 문서, 서체는 페이지 선언 기준입니다. 크기 참고: vercel.com/geist/typography.'
  },
  resend:{
    name:'Resend',lead:'거의 색을 더하지 않아도 빛과 재질로 깊이를 만든다.',
    captures:[{file:'resend-site.png',caption:'Resend 공식 홈페이지 첫 화면',alt:'검정 바탕과 흑백 입체 오브젝트를 사용한 Resend 홈페이지'}],
    details:[['관찰','첫 화면은 검정·백색·회색이 대부분이고, 입체 오브젝트의 반사와 질감이 깊이를 만듭니다. 주 버튼도 강한 유채색으로 칠하지 않았습니다.'],['적용','우주 장면은 청색·보라색 안개를 여러 겹 깔기보다, 어두운 공간과 소수의 밝은 별 사이의 차이로 만듭니다.'],['서체·범위','이 페이지는 Domaine 제목, ABC Favorit 소제목, Inter 본문을 선언합니다. 이번 제안에는 단색의 빛 표현을 참고하고 서체 조합은 가져오지 않습니다.']],
    url:'https://resend.com',scope:'첫 화면의 시각적 관찰입니다. 로그인 후 대시보드를 직접 확인한 결과는 아닙니다.'
  },
  raycast:{
    name:'Raycast',lead:'브랜드의 강한 표현과 실제 작업 UI의 무게를 구분한다.',
    captures:[{file:'raycast-ui.png',caption:'공식 홈페이지에 소개된 제품 UI',alt:'회색 사이드바와 중성 배경으로 구성된 Raycast 제품 소개 화면'},{file:'raycast-site.png',caption:'붉은 비주얼을 사용한 공식 홈페이지 첫 화면',alt:'강한 붉은 배경을 쓰는 Raycast 홈페이지 첫 화면'}],
    alternate:['첫 화면과 비교','제품 UI 보기'],
    details:[['관찰','소개 페이지 첫 화면의 붉은 그래픽은 강합니다. 같은 페이지의 제품 UI 예시는 회색 바탕·명도 차이·차분한 선택 영역을 사용합니다.'],['적용','아스가르드의 우주 장면과 서비스 목록은 서로 다른 밀도로 다룹니다. 브랜드 장면의 별빛을 모든 패널과 버튼에 반복하지 않습니다.'],['서체·범위','공개 페이지는 Inter를, 일부 UI 예시는 SF Pro Text를 우선 선언합니다. 붉은 브랜드색은 새 팔레트에 포함하지 않습니다.']],
    url:'https://www.raycast.com',scope:'공개 홈페이지와 그 안의 제품 데모를 비교했습니다. 실제 데스크톱 앱에 로그인한 조사는 아닙니다.'
  },
  cosmos:{
    name:'Cosmos',lead:'브랜드의 의미를 모든 UI 장식으로 반복하지 않는다.',
    captures:[{file:'cosmos-site.png',caption:'Cosmos 공식 홈페이지 첫 화면',alt:'밝은 배경, 검색창과 이미지가 공간에 떠 있는 Cosmos 홈페이지'},{file:'cosmos-ui.png',caption:'공식 홈페이지의 수집·검색 기능 소개',alt:'Cosmos의 검색과 이미지 정리 기능 소개'}],
    alternate:['기능 소개 보기','첫 화면 보기'],
    details:[['관찰','Cosmos라는 이름에도 첫 화면은 별·행성 대신 수집할 이미지와 검색을 보여줍니다. 검정 글자와 밝은 바탕이 이미지의 색을 받아줍니다.'],['적용','북유럽 신화는 환경의 이름, 연결 관계, 작은 브랜드 요소에 담습니다. 주요 화면에는 사용자가 다루는 실제 내용이 충분히 보여야 합니다.'],['서체·범위','공개 페이지는 cosmosOracle이라는 서체를 선언합니다. 이름과 공간을 연결하는 방식을 참고하며, 따뜻한 백색은 이번 추천 팔레트에서 제외했습니다.']],
    url:'https://www.cosmos.so',scope:'공개 홈페이지의 시각적 관찰과 이를 바탕으로 한 해석입니다.'
  },
  railway:{
    name:'Railway',lead:'밤하늘의 분위기와 실제 인프라 작업 화면이 함께 보인다.',
    captures:[{file:'railway-site.png',caption:'Railway 공식 홈페이지 · 쿠키 선택 창을 닫은 화면',alt:'별이 있는 푸른 밤하늘과 보라색 버튼, 어두운 프로젝트 화면을 배치한 Railway'}],
    details:[['관찰','밤하늘 일러스트 위에 실제 프로젝트 생성 UI를 배치했습니다. 어두운 보라색 바탕과 작은 별이 기술 제품의 분위기를 만듭니다.'],['아스가르드에','이번 추가 목록에서 밤하늘 방향을 먼저 볼 만한 곳입니다. 배경의 깊이와 환경별 작업 화면의 관계를 참고합니다. 따뜻한 구름색과 세리프 제목은 그대로 가져오지 않습니다.'],['참고 범위','우주 분위기와 인프라 화면의 배치. 사이트 본문은 Inter 계열을 선언합니다.']],
    url:'https://railway.com',scope:'공개 홈페이지의 캡처와 시각적 관찰입니다. 로그인한 콘솔 조사는 아닙니다.'
  },
  things:{
    name:'Things',lead:'밝은 회청색과 넉넉한 간격만으로 차분한 인상을 만든다.',
    captures:[{file:'things-site.png',caption:'Things 공식 홈페이지 첫 화면',alt:'옅은 회청색 배경에 청색 앱 아이콘과 단정한 글자를 배치한 Things 홈페이지'},{file:'things-ui.png',caption:'공식 홈페이지에 공개된 여러 기기의 제품 UI',alt:'흰색 바탕, 회색 사이드바와 청색 제목을 사용하는 Things 앱 화면'}],
    alternate:['제품 UI 보기','첫 화면 보기'],
    details:[['관찰','홈페이지의 넓은 배경은 옅은 회청색이고, 청색은 아이콘과 링크에 집중됩니다. 앱 소개 이미지에서는 목록의 간격과 제목 굵기가 구조를 만듭니다.'],['아스가르드에','밝은 테마의 우선 추천입니다. 서비스 목록·할 일·설정 화면에 적용하기 좋습니다. 색을 바꾸기 전에 행 간격과 텍스트의 무게를 참고합니다.'],['참고 범위','회청색 배경과 목록의 정돈 방식. 작은 상태 아이콘의 모든 색까지 채택할 필요는 없습니다.']],
    url:'https://culturedcode.com/things/',scope:'공식 사이트와 그 안에 공개된 앱 이미지 기준입니다. 웹페이지는 시스템 산세리프 계열을 선언합니다.'
  },
  mimestream:{
    name:'Mimestream',lead:'백색·은회색 위에 작은 청색을 쓰는 명료한 작업 화면.',
    captures:[{file:'mimestream-site.png',caption:'Mimestream 공식 홈페이지와 공개된 메일 UI',alt:'백색과 은회색의 세 단 레이아웃, 청색 강조를 쓰는 Mimestream'}],
    details:[['관찰','백색 본문과 은회색 사이드바가 나뉘고, 청색 버튼·아이콘이 주요 동작을 표시합니다. 목록과 상세 내용은 얇은 경계로 구분됩니다.'],['아스가르드에','밝은 관리 콘솔의 우선 추천입니다. 왼쪽 환경 탐색, 가운데 서비스 목록, 오른쪽 상세 정보처럼 정보가 많은 화면에 참고합니다.'],['참고 범위','담백한 산세리프와 회색 면의 차이. 제품의 분류 태그 색은 기능을 보여주는 예시이며 새 브랜드 팔레트로 제안하는 것은 아닙니다.']],
    url:'https://mimestream.com',scope:'공식 웹사이트에 공개된 제품 이미지의 시각적 관찰입니다. 메일 계정에 접속하지 않았습니다.'
  },
  'notion-calendar':{
    name:'Notion Calendar',lead:'옅은 색 면과 선명한 글자를 함께 쓰는 방법.',
    captures:[{file:'notion-calendar-site.png',caption:'Notion Calendar 공식 소개 페이지',alt:'흰색 바탕에 옅은 색의 일정과 아이콘을 배치한 Notion Calendar'}],
    details:[['관찰','밝은 바탕 위에서 일정과 아이콘의 색 면을 옅게 처리하고, 글자와 윤곽은 더 또렷하게 남깁니다. 색은 일정의 구분에 사용됩니다.'],['아스가르드에','청색·보라색 계열만 골라 선택된 행, 일정, 필터에 적용할 수 있습니다. 화면 전체에 여러 파스텔을 동시에 펼치는 방식은 줄입니다.'],['참고 범위','밝은 선택 상태와 색 면·글자의 대비. 페이지에 있는 노랑·주황·청록까지 전체 팔레트로 추천하지는 않습니다.']],
    url:'https://www.notion.com/product/calendar',scope:'공개 소개 페이지 기준입니다. 앱의 실제 사용자 데이터나 로그인 화면은 열지 않았습니다.'
  },
  framer:{
    name:'Framer',lead:'검정·회색의 단정한 화면 안에서 콘텐츠만 색을 갖는다.',
    captures:[{file:'framer-site.png',caption:'Framer 공식 홈페이지 · 제품 영상의 한 장면',alt:'검정 바탕, 백색 제목과 버튼, 별도 프레임 안의 청색 제품 영상을 사용하는 Framer'}],
    details:[['관찰','상단 내비게이션과 주요 버튼은 흑백입니다. 영상과 제품 예시는 별도의 큰 프레임 안에 놓여 페이지의 기본색과 구분됩니다.'],['아스가르드에','우주 비주얼을 한 영역에 집중하고, 탐색 메뉴와 작업 화면은 조용하게 유지하는 구성을 참고합니다.'],['참고 범위','배경과 콘텐츠의 분리, 넓은 여백, 버튼의 강조 차이. 캡처 속 영상의 색과 장면은 재생 시점에 따라 달라집니다.']],
    url:'https://www.framer.com',scope:'현재 공개 홈페이지의 시각적 관찰입니다. 사이트 전체를 같은 분위기라고 일반화하지 않았습니다.'
  },
  spline:{
    name:'Spline',lead:'입체 콘텐츠를 다루는 도구의 UI는 중성 회색으로 물러난다.',
    captures:[{file:'spline-site.png',caption:'Spline 공식 홈페이지의 편집기 소개',alt:'검정 배경과 여러 단계의 회색 패널을 사용하는 Spline 편집기 소개'}],
    details:[['관찰','공개된 편집기 예시는 검정·차콜 패널과 백색 글자가 중심입니다. 탭·레이어·속성처럼 서로 다른 역할을 회색 면과 간격으로 구분합니다.'],['아스가르드에','우주 지도와 오른쪽 속성 패널을 함께 보여줄 때 참고합니다. 지도 안의 빛이 강조되고, 조작 UI가 별도 색으로 경쟁하지 않게 합니다.'],['참고 범위','3D 캔버스 주변의 패널 구성과 명도 단계. 홈페이지의 프롬프트 입력 구조를 그대로 복제할 필요는 없습니다.']],
    url:'https://spline.design',scope:'공식 홈페이지에 표시된 편집기 데모 기준입니다. 페이지는 Spline Sans·Geist 계열을 선언합니다.'
  },
  liveblocks:{
    name:'Liveblocks',lead:'색을 더하지 않고도 선명한 전경과 부드러운 배경을 나눈다.',
    captures:[{file:'liveblocks-site.png',caption:'Liveblocks 공식 홈페이지 첫 화면',alt:'검정 바탕과 백색 전경, 흐리게 표현된 배경 요소를 사용하는 Liveblocks'}],
    details:[['관찰','첫 화면은 검정·백색 중심입니다. 제목과 버튼은 선명하고, 그 아래 배경 요소에는 흐림을 주어 깊이 차이를 만듭니다.'],['아스가르드에','별빛이 멀어지는 느낌이나 뒤쪽 공간의 깊이를 만들 때 참고합니다. 본문이나 조작 요소의 글자에는 흐림을 적용하지 않습니다.'],['참고 범위','흑백 명도와 초점 차이. 하위 페이지의 녹색 장식은 이번 배색 참고 대상에 포함하지 않습니다.']],
    url:'https://liveblocks.io',scope:'현재 홈페이지 첫 화면에 한정한 시각적 관찰입니다. 다른 페이지에 같은 배색이 유지된다는 뜻은 아닙니다.'
  },
  lusion:{
    name:'Lusion',lead:'차가운 백색과 은색의 재질로 공간감을 만든다.',
    captures:[{file:'lusion-site.png',caption:'Lusion 공식 홈페이지 · 인트로 이후의 3D 장면',alt:'옅은 회보라색 UI와 백색·검정·청색의 입체 오브젝트를 사용하는 Lusion'}],
    details:[['관찰','옅은 회보라색 바탕 안에 흑백과 청색의 3D 오브젝트를 보여줍니다. 반사·그림자·가림 관계가 입체감을 만듭니다.'],['아스가르드에','은빛 구조물, 궤도, 비프로스트의 재질 표현에 참고하기 좋습니다. 색이 여러 겹 번지는 효과보다 빛이 표면에 닿는 방식을 살펴봅니다.'],['참고 범위','재질과 공간 표현의 우선 추천입니다. 실제 사이트의 청색은 강하므로 아스가르드에서는 더 좁은 면적에 사용합니다.']],
    url:'https://lusion.co',scope:'현재 공개된 3D 장면을 직접 확인했습니다. 홈페이지는 Aeonik을 선언합니다. 모션은 정지 캡처에 모두 담기지 않습니다.'
  },
  'apple-vision':{
    name:'Apple Vision Pro',lead:'차가운 백색과 은색이 만드는 맑은 소재감.',
    captures:[{file:'apple-vision-site.png',caption:'Apple Vision Pro 공식 제품 페이지',alt:'회백색 배경, 은색 소재와 유리의 반사를 보여주는 Apple Vision Pro 페이지'}],
    details:[['관찰','첫 화면은 회백색 배경에 제품 사진을 크게 놓습니다. 은색 프레임과 유리의 반사가 색과 입체감을 담당하고, 주변 UI는 얇고 단정합니다.'],['아스가르드에','밝은 테마의 차가운 백색, 은빛 표면, 아주 제한적인 유리 표현에 참고합니다. 모든 패널을 반투명하게 만드는 방식은 피합니다.'],['참고 범위','제품 페이지의 여백과 재질 표현. 실제 visionOS 전체 UI를 조사한 것은 아닙니다.']],
    url:'https://www.apple.com/apple-vision-pro/',scope:'공식 제품 페이지의 시각적 관찰입니다. 페이지는 SF Pro Text·SF Pro Display를 선언합니다.'
  },
  'nasa-solar':{
    name:'NASA Eyes',lead:'우주를 배경 장식에서 탐색 가능한 공간으로 바꾸는 방법.',
    captures:[{file:'nasa-solar-site.png',caption:'NASA/JPL Eyes on the Solar System · 공개 웹 앱',alt:'검정 우주 공간에 행성·궤도·이름과 탐색 도구를 표시하는 NASA Eyes'}],
    details:[['관찰','별과 행성뿐 아니라 궤도·이름·시간 조절·탐색 도구를 함께 표시합니다. 우주 장면과 조작할 대상의 관계가 명확합니다.'],['아스가르드에','환경을 별로, 서비스 연결을 궤도로 다루는 지도에 참고합니다. 한 대상을 선택하면 관련 정보가 나타나는 탐색 구조가 유용합니다.'],['참고 범위','공간 탐색과 대상의 관계를 보는 자료입니다. 실제 앱의 노랑·녹색 궤도나 상태 표시를 아스가르드의 브랜드색으로 추천하는 것은 아닙니다.']],
    url:'https://eyes.nasa.gov/apps/solar-system/',scope:'공개 웹 앱을 실행해 직접 확인했습니다. 천문 데이터의 정확성이나 최신 수치를 검증하는 조사는 아닙니다.'
  }
};

const palettes = {
  silver:{name:'그라파이트 + 아이스블루',description:'추천 방향. 거의 중성인 검정과 회색 위에 아이스블루를 작은 면적으로 씁니다. 황동색 별과 남색 패널을 줄여 차갑고 맑게 정리했습니다.',scheme:'dark',colors:{canvas:'#101114',surface:'#17181D','surface-raised':'#202127',border:'#30323B','border-control':'#696D7B',text:'#EFF0F4','text-muted':'#A7AAB5',accent:'#B7C9EB','accent-hover':'#C8D8F3','accent-soft':'#252D3C','on-accent':'#182237'}},
  light:{name:'백색 + 옅은 청색',description:'밝은 화면을 선호할 때. 백색에 아주 작은 청색 차이를 두고, 선택 영역과 버튼에만 청색을 씁니다. 크림색과 회갈색은 섞지 않았습니다.',scheme:'light',colors:{canvas:'#F7F8FC',surface:'#FFFFFF','surface-raised':'#F0F2F8',border:'#E0E3ED','border-control':'#84899B',text:'#222633','text-muted':'#626A7D',accent:'#526BA2','accent-hover':'#455E94','accent-soft':'#EAF0FC','on-accent':'#FFFFFF'}},
  lilac:{name:'차콜 + 연보라',description:'우주의 여운을 조금 더 남기는 방향. 넓은 바탕은 차콜로 두고 작은 버튼·상태·별에만 연보라를 씁니다. 자주색 안개나 넓은 그라디언트는 사용하지 않았습니다.',scheme:'dark',colors:{canvas:'#141319',surface:'#1B1A22','surface-raised':'#24232E',border:'#353440','border-control':'#747080',text:'#F1EFF6','text-muted':'#B2ADBF',accent:'#C7C0EC','accent-hover':'#D7D0F5','accent-soft':'#302B43','on-accent':'#252034'}}
};

const byId=id=>document.getElementById(id);
const requestedReference=new URLSearchParams(location.search).get('reference');
let selectedReference=Object.hasOwn(references,requestedReference)?requestedReference:'railway',captureIndex=0,selectedPalette='silver';
function renderReference(){
  const reference=references[selectedReference],capture=reference.captures[captureIndex];
  document.querySelectorAll('[data-reference]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.reference===selectedReference)));
  byId('reference-name').textContent=reference.name;
  byId('reference-lead').textContent=reference.lead;
  byId('reference-details').replaceChildren(...reference.details.flatMap(([label,value])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;return[dt,dd];}));
  byId('reference-image').src='research/'+capture.file;
  byId('reference-image').alt=capture.alt;
  byId('capture-link').href='research/'+capture.file;
  byId('capture-link').setAttribute('aria-label',reference.name+' 캡처 크게 보기');
  byId('capture-caption').textContent=capture.caption;
  byId('source-link').href=reference.url;
  byId('source-scope').textContent=reference.scope;
  byId('alternate-capture').hidden=reference.captures.length===1;
  byId('alternate-capture').textContent=reference.alternate?.[captureIndex]||'';
}
document.querySelectorAll('[data-reference]').forEach(button=>button.addEventListener('click',()=>{selectedReference=button.dataset.reference;captureIndex=0;renderReference();}));
byId('alternate-capture').addEventListener('click',()=>{captureIndex=(captureIndex+1)%references[selectedReference].captures.length;renderReference();});

function luminance(hex){const rgb=hex.match(/[a-f\d]{2}/gi).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
function contrast(a,b){const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);return((values[0]+.05)/(values[1]+.05));}
function renderPalette(){
  const palette=palettes[selectedPalette],specimen=byId('specimen');
  specimen.dataset.palette=selectedPalette;
  Object.entries(palette.colors).forEach(([name,value])=>specimen.style.setProperty('--'+name,value));
  document.querySelectorAll('[data-palette]').forEach(button=>{if(button.tagName==='BUTTON')button.setAttribute('aria-pressed',String(button.dataset.palette===selectedPalette));});
  byId('palette-description').textContent=palette.description;
  byId('swatches').replaceChildren(...[['canvas','전체 배경'],['surface','패널'],['border','구분선'],['text','본문'],['text-muted','보조 글자'],['accent','작은 강조']].map(([key,label])=>{const wrap=document.createElement('div'),sample=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');sample.className='color-sample';sample.style.background=palette.colors[key];sample.setAttribute('aria-hidden','true');dt.textContent=label;dd.textContent=palette.colors[key];wrap.append(sample,dt,dd);return wrap;}));
  const colors=palette.colors;const muted=Math.min(...['canvas','surface','surface-raised'].map(background=>contrast(colors['text-muted'],colors[background])));
  byId('contrast-note').textContent=`표시한 배색의 명암비 · 본문 ${contrast(colors.text,colors.canvas).toFixed(1)}:1 · 보조 글자 최소 ${muted.toFixed(1)}:1 · 강조 버튼 ${contrast(colors['on-accent'],colors.accent).toFixed(1)}:1. 구분선은 장식용이며 입력 경계에는 별도 border-control을 사용합니다.`;
}
document.querySelectorAll('button[data-palette]').forEach(button=>button.addEventListener('click',()=>{selectedPalette=button.dataset.palette;renderPalette();}));
const fontFamilies={pretendard:'"Pretendard Variable", sans-serif',suit:'SUIT, sans-serif',system:'-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'};
byId('font-choice').addEventListener('change',event=>{byId('specimen').style.fontFamily=fontFamilies[event.target.value];});
byId('star-toggle').addEventListener('change',event=>{byId('starfield').hidden=!event.target.checked;});
let seed=47;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<42;i++){const star=document.createElement('i'),size=i%9===0?2:1;star.style.cssText=`left:${random()*98}%;top:${random()*93}%;width:${size}px;height:${size}px;opacity:${.2+random()*.55}`;byId('starfield').append(star);}
function tokenCSS(){const palette=palettes[selectedPalette];return `/* Asgard research proposal · ${palette.name}\n   Color proposal, not another site's official tokens.\n   Font: https://github.com/orioncactus/pretendard (SIL OFL 1.1). */\n:root {\n  color-scheme: ${palette.scheme};\n${Object.entries(palette.colors).map(([key,value])=>`  --${key}: ${value};`).join('\n')}\n  --font-ui: ${fontFamilies[byId('font-choice').value]};\n  --font-size-body: 15px;\n  --font-size-secondary: 13px;\n  --font-size-heading: 24px;\n  --font-weight-regular: 400;\n  --font-weight-medium: 500;\n  --font-weight-semibold: 600;\n  --line-height-body: 1.6;\n  --radius-control: 6px;\n  --radius-panel: 10px;\n  --space-1: 4px;\n  --space-2: 8px;\n  --space-3: 12px;\n  --space-4: 16px;\n  --space-6: 24px;\n  --space-8: 32px;\n  --duration-fast: 140ms;\n}\n`;}
byId('download-tokens').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([tokenCSS()],{type:'text/css;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=`asgard-${selectedPalette}-proposal.css`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
renderReference();renderPalette();
