// ==========================================
// 집피지기 App JavaScript
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons();

  // DEFAULT CHECKLIST TEMPLATE
  const DEFAULT_CHECKLIST = [
    { id: 'water', title: '수압 및 배수 상태', desc: '세면대, 주방 수도, 변기를 동시 작동 시 수압 체크', script: '💬 "중개사님, 세면대 물을 틀어놓은 상태에서 변기를 내렸을 때 수압 감소가 심한지 확인해 봐도 될까요?"', checked: false, memo: '' },
    { id: 'mold', title: '곰팡이 & 누수 (창틀/벽지)', desc: '외벽과 접한 구석 벽지 및 장판 실리콘 결로 상태', script: '💬 "중개사님, 창틀 실리콘이나 벽지 구석에 결로 곰팡이 흔적이 없는지 랜턴으로 봐도 괜찮죠?"', checked: false, memo: '' },
    { id: 'sound', title: '채광 및 방음 점검', desc: '창문 방향 및 외부 소음 차단 여부', script: '💬 "낮시간 채광이 어느 정도 들어오는지와 이중창 방음 상태를 창문을 닫고 확인해 보겠습니다."', checked: false, memo: '' },
    { id: 'mortgage_chk', title: '근저당권 확인', desc: '등기부등본 을구 채권최고액과 대출 잔액 확인', script: '💬 "사장님! 등기부 을구 근저당 00만원은 잔금 때 상환/말소하는 조건이 맞나요?"', checked: false, memo: '' },
    { id: 'appliance', title: '렌지 / 수도 / 옵션 상태', desc: '기본 옵션 작동 파손 여부 및 수리 책임', script: '💬 "기존 옵션 고장이나 하자는 입주 전 수리해 주시는 것으로 특약에 명시하고 싶습니다."', checked: false, memo: '' },
    { id: 'fee', title: '관리비 포함 내역', desc: '수도, 인터넷, 난방비 등 포함 항목 명확화', script: '💬 "월 관리비에 청소비, 수도료, 인터넷이 어디까지 포함되는지 청구서 내역 확인이 가능한가요?"', checked: false, memo: '' }
  ];

  // --- LOCALSTORAGE USER ACCOUNTS ENGINE ---
  function getUsersDB() {
    try {
      const data = localStorage.getItem('zipgigi_users_db');
      return data ? JSON.parse(data) : [
        {
          email: 'user@zipgigi.com',
          password: '123456',
          name: '홍길동',
          age: 26,
          isHead: true,
          income: 3200,
          job: 'employee_sme',
          jobText: '직장인 (중소기업)',
          marriage: 'single',
          children: false
        }
      ];
    } catch (e) {
      return [];
    }
  }

  function saveUsersDB(users) {
    localStorage.setItem('zipgigi_users_db', JSON.stringify(users));
  }

  // --- INTERNATIONAL AGE CALCULATOR ENGINE ---
  function calculateInternationalAge(birthdateStr) {
    if (!birthdateStr) return 26;
    const birthDate = new Date(birthdateStr);
    if (isNaN(birthDate.getTime())) return 26;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return Math.max(0, age);
  }
  window.calculateInternationalAge = calculateInternationalAge;

  const nowInit = new Date();
  const initialTodayStr = `${nowInit.getFullYear()}-${String(nowInit.getMonth() + 1).padStart(2, '0')}-${String(nowInit.getDate()).padStart(2, '0')}`;

  // --- STATE ---
  const state = {
    user: {
      name: '홍길동',
      birthdate: '1999-01-15',
      age: calculateInternationalAge('1999-01-15'),
      isHead: true,
      income: 3200,
      jobText: '직장인 (중소기업)',
      marriage: 'single',
      children: false
    },
    activeTab: 'tab-guide',
    contractType: 'monthly',
    calendarYear: nowInit.getFullYear(),
    calendarMonth: nowInit.getMonth(),
    selectedDate: initialTodayStr,
    calendarEvents: {},
    activePropId: 1,
    properties: [
      {
        id: 1,
        name: '매물 1',
        address: '',
        features: '',
        photos: [],
        checklist: DEFAULT_CHECKLIST.map(item => ({ ...item }))
      }
    ]
  };

  // --- ACCOUNT-SCOPED DATA PERSISTENCE ENGINE ---
  function getAccountKey(user) {
    if (!user) return 'guest_user';
    const identifier = user.email || user.id || user.name || 'guest_user';
    return identifier.toLowerCase().replace(/[^a-z0-9_]/g, '_');
  }

  function saveAccountData() {
    const u = state.user || JSON.parse(localStorage.getItem('zipgigi_active_user') || '{}');
    const key = getAccountKey(u);
    const payload = {
      user: u,
      properties: state.properties,
      calendarEvents: state.calendarEvents,
      activePropId: state.activePropId
    };
    localStorage.setItem(`zipgigi_user_data_${key}`, JSON.stringify(payload));
    localStorage.setItem('zipgigi_active_user', JSON.stringify(u));
  }

  function loadAccountData(user) {
    if (!user) return;
    const key = getAccountKey(user);
    const raw = localStorage.getItem(`zipgigi_user_data_${key}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.user) state.user = { ...state.user, ...parsed.user };
        if (parsed.properties && Array.isArray(parsed.properties) && parsed.properties.length > 0) {
          state.properties = parsed.properties;
        }
        if (parsed.calendarEvents) state.calendarEvents = parsed.calendarEvents;
        if (parsed.activePropId) state.activePropId = parsed.activePropId;
      } catch (e) {
        console.warn('Load user data error:', e);
      }
    } else {
      state.user = user;
    }
  }

  // --- ROADMAP DATA ---
  const ROADMAP_DATA = {
    monthly: [
      {
        step: 1, title: '1단계: 방 찾기 및 조건 확인',
        items: [
          { title: '예산 정하기', desc: '보증금과 월세, 관리비 범위를 먼저 정합니다.' },
          { title: '집 방문하기', desc: '공인중개사와 함께 직접 방문해 물건 상태, 채광, 수압, 곰팡이 등을 확인합니다.' }
        ]
      },
      {
        step: 2, title: '2단계: 서류 확인 및 계약 체결',
        items: [
          { title: '등기부등본 확인', desc: '집주인이 진짜 주인인지, 빚(근저당)이 얼마나 있는지 인터넷등기소에서 확인합니다.' },
          { title: '계약서 작성', desc: '보증금의 10% 정도를 계약금으로 내고 계약서를 씁니다. 특약사항(수리 조건 등)을 넣습니다.' }
        ]
      },
      {
        step: 3, title: '3단계: 잔금 지급 및 입주',
        items: [
          { title: '잔금 치르기', desc: '이사 당일에 남은 돈(잔금)을 집주인에게 보냅니다.' },
          { title: '집 상태 점검', desc: '열쇠(비밀번호)를 받고 집의 고장 난 곳이 없는지 사진으로 남깁니다.' }
        ]
      },
      {
        step: 4, title: '4단계: 전입신고 및 확정일자',
        items: [
          { title: '전입신고 하기', desc: '이사한 날 가까운 주민센터나 정부24에서 새 주소를 등록합니다.' },
          { title: '확정일자 받기', desc: '계약서를 들고 주민센터에 가서 확정일자 도장을 받습니다 (보증금을 지키기 위해 매우 중요합니다).' }
        ]
      }
    ],
    jeonse: [
      {
        step: 1, title: '1단계: 집 찾기 및 계약 전 확인',
        items: [
          { title: '예산 설정', desc: '내 돈과 주택도시기금 등 전세자금대출 가능 금액을 더해 총 예산을 정합니다.' },
          { title: '매물 방문', desc: '네이버 부동산 등에서 집을 고르고 직접 방문해 집 상태와 하자를 꼼꼼히 살핍니다.' },
          { title: '등기부등본 확인', desc: '집 주인이 맞는지, 빚(근저당)이 얼마나 있는지 확인합니다.' }
        ]
      },
      {
        step: 2, title: '2단계: 계약 체결',
        items: [
          { title: '가계약 및 본계약', desc: '마음에 드는 집에 계약금(보증금의 5%)을 걸고, 공인중개사와 함께 정식 계약서를 씁니다.' },
          { title: '특약 작성', desc: "'대출 거절 시 계약금 반환', '전입일까지 등기부 변동 금지' 같은 안전 문구를 넣습니다." },
          { title: '대출 신청', desc: '계약서와 영수증을 가지고 은행에 전세자금대출을 신청합니다.' }
        ]
      },
      {
        step: 3, title: '3단계: 잔금 및 이사 완료',
        items: [
          { title: '잔금 송금', desc: '이사 당일 남은 잔금을 집주인 통장으로 보냅니다.' },
          { title: '전입신고와 확정일자', desc: '주민센터나 정부24에서 전입신고를 하고 확정일자를 받아 대항력을 얻습니다.' },
          { title: '전세보증보험 가입', desc: 'HUG 주택도시보증공사 등에서 보증보험에 가입해 보증금을 안전하게 지킵니다.' }
        ]
      }
    ],
    buying: [
      {
        step: 1, title: '1단계: 매물 확인 및 가계약',
        items: [
          { title: '임장 및 서류 확인', desc: '마음에 드는 집을 직접 보고, 등기부등본과 건축물대장으로 소유자와 권리 관계를 확인합니다.' },
          { title: '가계약금 송금', desc: '매물을 먼저 잡기 위해 집주인 계좌로 가계약금을 보냅니다. 이때 금액과 잔금일 등 핵심 조건을 문자로 합의해야 안전합니다.' }
        ]
      },
      {
        step: 2, title: '2단계: 본계약 (계약금 지급)',
        items: [
          { title: '계약서 작성', desc: '공인중개사와 함께 매매계약서를 작성하고 특약 사항을 검토합니다.' },
          { title: '계약금 지급', desc: '보통 집값의 10%를 집주인 명의 계좌로 입금합니다. 신분증과 도장을 준비해야 합니다.' }
        ]
      },
      {
        step: 3, title: '3단계: 중도금 및 잔금 지급',
        items: [
          { title: '중도금 지급', desc: '계약과 잔금 사이에 집값의 일부를 중간에 치르는 단계입니다. 중도금을 내면 일방적인 계약 취소가 불가능해집니다.' },
          { title: '잔금 정산', desc: '남은 잔금을 치르고 관리비 및 공과금을 정산합니다. 집 열쇠와 시설물 관리 도구를 받습니다.' }
        ]
      },
      {
        step: 4, title: '4단계: 소유권 이전 등기 및 신고',
        items: [
          { title: '등기 신청', desc: '잔금과 동시에 법무사의 도움을 받아 소유권 이전 등기를 신청합니다.' },
          { title: '세금 납부 및 신고', desc: '잔금일 또는 등기 후 60일 이내에 취득세를 내고, 30일 이내에 실거래가 신고를 마무리합니다.' }
        ]
      }
    ]
  };

  const GLOSSARY_DB = [
    { term: '임대인', desc: '집을 빌려주는 사람. 즉, 집주인을 말합니다.' },
    { term: '임차인', desc: '돈을 내고 집을 빌려서 사는 사람. 즉, 세입자(나)를 말합니다.' },
    { term: '공인중개사', desc: '집주인과 세입자 사이에서 집을 소개해주고 안전하게 계약하도록 도와주는 사람입니다. (우리가 흔히 말하는 부동산 사장님)' },
    { term: '중개수수료 (복비)', desc: '공인중개사가 계약을 도와준 대가로 우리가 내는 수수료입니다. 법으로 정해진 한도가 있습니다.' },
    { term: '가계약(금)', desc: '마음에 드는 집을 다른 사람이 먼저 계약하지 못하도록 찜해두기 위해 먼저 거는 돈입니다. 보통 계약금의 일부를 냅니다. (주의: 단순 변심으로 취소하면 돌려받기 어려울 수 있습니다.)' },
    { term: '계약금 / 중도금 / 잔금', desc: '• 계약금: "이 집 계약할게요" 하고 처음 내는 돈 (보통 전체 금액의 10%)\n• 중도금: 계약금과 잔금 사이에 중간에 나누어 내는 돈 (주로 매매나 새 아파트 분양 시에 있고, 일반 전월세는 생략하는 경우가 많음)\n• 잔금: 이사하는 날(열쇠를 받는 날) 마지막으로 치르는 나머지 돈입니다.' },
    { term: '등기부등본 (등기사항전부증명서)', desc: '집의 신분증입니다. 이 집의 진짜 주인이 누구인지, 이 집을 담보로 은행에서 빌린 빚은 없는지 모든 역사가 적혀있습니다. 계약 전, 잔금 치르기 전 반드시 확인해야 합니다.' },
    { term: '건축물대장', desc: '건물의 건강검진표입니다. 이 건물이 불법으로 개조된 곳은 없는지(위반건축물), 건물의 진짜 용도가 무엇인지(주택인지 상가인지) 건물의 스펙이 적혀있습니다.' },
    { term: '표제부 / 갑구 / 을구 (등기부 목차)', desc: '• 표제부: 집의 주소, 면적, 층수 등 겉모습 정보\n• 갑구: 집주인이 누구인지, 압류당한 건 없는지 등 \'주인(소유권)\'에 대한 정보\n• 을구: 집주인이 이 집을 담보로 은행에 빚을 얼마나 졌는지 등 \'돈(빚)\'에 대한 정보. (을구가 깨끗할수록 안전한 집입니다.)' },
    { term: '전입신고', desc: '내가 이 집으로 이사 왔다고 동사무소(주민센터)나 인터넷(정부24)을 통해 국가에 알리는 것입니다.' },
    { term: '확정일자', desc: '"내가 이 날짜에 이 계약서로 계약을 했습니다"라고 동사무소나 법원에서 계약서에 도장을 찍어 증명해 주는 것입니다.' },
    { term: '대항력', desc: '계약 기간 동안 집주인이 바뀌어도 "나 여기서 계속 살 거야!"라고 당당하게 주장할 수 있는 권리입니다. (집 열쇠를 받고 + 전입신고를 마치면 다음 날 0시부터 생깁니다.)' },
    { term: '우선변제권', desc: '만약 집이 잘못되어 경매로 넘어가더라도, 내 보증금을 다른 사람들보다 먼저 돌려받을 수 있는 강력한 권리입니다. (대항력 + 확정일자를 받으면 생깁니다. 이사 가는 날 무조건 전입신고와 확정일자를 받아야 하는 이유입니다.)' },
    { term: '근저당(권)', desc: '쉽게 말해 집주인의 빚(대출)입니다. 집주인이 이 집을 담보로 은행에서 돈을 빌렸다는 뜻입니다. 내 보증금과 근저당을 합친 금액이 집값과 비슷하거나 높으면 내 보증금을 돌려받지 못할 위험이 큽니다.' },
    { term: '깡통전세', desc: '집주인의 빚과 내 전세보증금을 합친 돈이 실제 집값과 거의 비슷하거나 더 높아서, 깡통처럼 속이 텅 비어 보증금을 떼일 위험이 있는 집을 말합니다.' },
    { term: '임차권등기명령', desc: '이사를 나가야 하는데 집주인이 보증금을 안 돌려줄 때 사용하는 최후의 수단입니다. 등기부등본에 "나 아직 이 집에서 돈 못 받았다!"라고 빨간 줄을 그어놓고 마음 편히 이사 갈 수 있게 해주는 법적 조치입니다.' },
    { term: '전용면적', desc: '현관문을 열고 들어가서 내가 실제로 사용하는 진짜 우리 집의 크기 (방, 거실, 화장실, 주방). 보통 아파트 평수를 말할 때 \'실평수\'에 가깝습니다. (베란다는 서비스 면적이라 포함되지 않습니다.)' },
    { term: '공급면적 (분양면적)', desc: '전용면적에다가 복도, 계단, 엘리베이터 등 이웃과 같이 쓰는 공간을 합친 크기입니다. 부동산에서 "여기 24평이에요~" 할 때 보통 이 크기를 말합니다.' },
    { term: '다가구 주택', desc: '건물 전체의 주인이 딱 1명인 건물입니다. (예: 주인이 꼭대기 층에 살고 아래층 원룸들에 세입자들이 사는 원룸 건물)' },
    { term: '다세대 주택 (빌라)', desc: '건물은 하나지만, 101호, 102호 등 호수마다 주인이 각각 다른 건물입니다.' },
    { term: '전세', desc: '집주인에게 목돈(보증금)을 크게 맡기고 계약 기간 동안 살다가, 이사 나갈 때 그 목돈을 그대로 100% 돌려받는 방식입니다. 매달 내는 월세가 없습니다.' },
    { term: '월세', desc: '보증금을 조금 걸어두고, 매달 집주인에게 집을 빌린 값(월세)을 내는 방식입니다.' },
    { term: '반전세', desc: '전세와 월세가 섞인 형태입니다. 월세보다는 보증금을 훨씬 많이 내고, 대신 매달 내는 월세를 확 줄인 형태를 말합니다.' },
    { term: '신탁등기', desc: '소유권이 신탁회사로 넘어가 있는 매물로, 신탁회사 서면 동의 없는 계약은 무효가 됩니다.' }
  ];
  window.GLOSSARY_DB = GLOSSARY_DB;

  // --- TAB NAVIGATION ---
  const navTabs = document.querySelectorAll('.bottom-nav .nav-tab');
  const tabPanels = document.querySelectorAll('.tab-panel');

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      navTabs.forEach(t => t.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPanel = document.getElementById(target);
      if (targetPanel) targetPanel.classList.add('active');
      state.activeTab = target;
    });
  });


  // --- TAB 1: GUIDE ---
  const typeBtns = document.querySelectorAll('.contract-type-bar .type-btn');
  const stepsContainer = document.getElementById('guide-steps-container');

  function renderRoadmapSteps(type) {
    const steps = ROADMAP_DATA[type];
    if (!steps || !stepsContainer) return;

    stepsContainer.innerHTML = '';
    steps.forEach(s => {
      const card = document.createElement('div');
      card.className = 'step-card';
      card.innerHTML = `
        <div class="step-header">
          <span class="step-badge">${s.step}단계</span>
          <h4>${s.title}</h4>
        </div>
        ${s.items.map(item => `
          <div class="step-item-sub">
            <h5>📌 ${item.title}</h5>
            <p>${item.desc}</p>
          </div>
        `).join('')}
      `;
      stepsContainer.appendChild(card);
    });
  }

  typeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      typeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.getAttribute('data-type');
      state.contractType = type;
      renderRoadmapSteps(type);
      renderProfileView();
    });
  });

  renderRoadmapSteps('monthly');


  // --- TAB 2: SAFETY & AI DECODER ---
  const btnCalcSafety = document.getElementById('btn-calc-safety');
  const resDebtRatio = document.getElementById('res-debt-ratio');
  const resStatusBadge = document.getElementById('res-status-badge');
  const resRatioBar = document.getElementById('res-ratio-bar');
  const resAnalysisText = document.getElementById('res-analysis-text');
  const safetyResultCard = document.getElementById('safety-result-card');
  const debtFormulaBox = document.getElementById('debt-formula-box');

  const lightGreen = document.getElementById('light-green');
  const lightYellow = document.getElementById('light-yellow');
  const lightRed = document.getElementById('light-red');

  if (safetyResultCard && debtFormulaBox) {
    safetyResultCard.addEventListener('click', () => {
      debtFormulaBox.classList.toggle('hidden');
    });
  }

  function calcSafety() {
    if (!resDebtRatio || !resRatioBar) return;

    const deposit = Number(document.getElementById('input-my-deposit')?.value) || 0;
    const market = Number(document.getElementById('input-market-price')?.value) || 1;
    const mortgage = Number(document.getElementById('input-mortgage')?.value) || 0;
    const prior = Number(document.getElementById('input-prior-deposit')?.value) || 0;

    const totalDebt = deposit + mortgage + prior;
    const ratio = Math.round((totalDebt / market) * 100);

    resDebtRatio.textContent = `${ratio}%`;
    resRatioBar.style.width = `${Math.min(ratio, 100)}%`;

    const detailEl = document.getElementById('formula-calc-detail');
    if (detailEl) {
      detailEl.textContent = `계산식: (${mortgage}만 + ${prior}만 + ${deposit}만) / ${market}만 * 100 = ${ratio}%`;
    }

    if (lightGreen) lightGreen.classList.remove('active');
    if (lightYellow) lightYellow.classList.remove('active');
    if (lightRed) lightRed.classList.remove('active');

    if (resStatusBadge) {
      resStatusBadge.className = 'score-status-badge';
      if (ratio <= 60) {
        if (lightGreen) lightGreen.classList.add('active');
        resStatusBadge.classList.add('green');
        resStatusBadge.textContent = '🟢 안전 (60% 이하)';
        if (resAnalysisText) resAnalysisText.innerHTML = `<p style="font-size:0.78rem; color:var(--safe-green);">✅ <strong>안전 매물:</strong> 부채비율 ${ratio}%로 양호합니다. 전세보증보험 가입이 수월합니다.</p>`;
      } else if (ratio <= 80) {
        if (lightYellow) lightYellow.classList.add('active');
        resStatusBadge.classList.add('yellow');
        resStatusBadge.textContent = '🟡 주의 (60% ~ 80%)';
        if (resAnalysisText) resAnalysisText.innerHTML = `<p style="font-size:0.78rem; color:var(--warn-yellow);">⚠️ <strong>주의 매물:</strong> 부채비율 ${ratio}%입니다. 근저당 말소 특약 및 사전 보증보험 조회를 진행하세요.</p>`;
      } else {
        if (lightRed) lightRed.classList.add('active');
        resStatusBadge.classList.add('red');
        resStatusBadge.textContent = '🔴 위험 (80% 초과)';
        if (resAnalysisText) resAnalysisText.innerHTML = `<p style="font-size:0.78rem; color:var(--danger-red);">🚨 <strong>깡통전세 고위험!</strong> 부채비율 ${ratio}%입니다. 보증금을 낮추거나 계약을 재고하세요.</p>`;
      }
    }
  }

  if (btnCalcSafety) btnCalcSafety.addEventListener('click', calcSafety);
  calcSafety();

  // Photo File Upload
  const fileUploadDropzone = document.getElementById('file-upload-dropzone');
  const inputRegistryPhoto = document.getElementById('input-registry-photo');
  const imagePreviewThumb = document.getElementById('image-preview-thumb');
  const uploadLabelContent = document.getElementById('upload-label-content');

  let selectedRegistryText = '';

  if (fileUploadDropzone && inputRegistryPhoto) {
    fileUploadDropzone.addEventListener('click', () => inputRegistryPhoto.click());
    inputRegistryPhoto.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (imagePreviewThumb) {
            imagePreviewThumb.src = event.target.result;
            imagePreviewThumb.classList.remove('hidden');
          }
          if (uploadLabelContent) uploadLabelContent.querySelector('span').textContent = `업로드됨: ${file.name}`;
          selectedRegistryText = `[등기부 사진 OCR 업로드] 파일명: ${file.name}. 갑구/을구 권리관계 분석 요청`;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  const sampleSafe = document.getElementById('sample-safe');
  const sampleMortgage = document.getElementById('sample-mortgage');
  const sampleTrust = document.getElementById('sample-trust');

  if (sampleSafe) {
    sampleSafe.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedRegistryText = `[갑구] 소유자: 홍길동 단독소유 (가압류 없음)\n[을구] 근저당권 없음`;
      if (uploadLabelContent) uploadLabelContent.querySelector('span').textContent = `선택됨: 안전 매물 예시`;
      if (imagePreviewThumb) imagePreviewThumb.classList.add('hidden');
    });
  }

  if (sampleMortgage) {
    sampleMortgage.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedRegistryText = `[갑구] 소유자: 김임대\n[을구] 1번 근저당권 채권최고액 1억 2,000만원 (00은행)`;
      if (uploadLabelContent) uploadLabelContent.querySelector('span').textContent = `선택됨: 근저당 과다 예시`;
      if (imagePreviewThumb) imagePreviewThumb.classList.add('hidden');
    });
  }

  if (sampleTrust) {
    sampleTrust.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedRegistryText = `[갑구] 소유자: 00자산신탁 (신탁등기재산)\n[을구] 근저당권 없음`;
      if (uploadLabelContent) uploadLabelContent.querySelector('span').textContent = `선택됨: 신탁 등기 예시`;
      if (imagePreviewThumb) imagePreviewThumb.classList.add('hidden');
    });
  }

  const btnRunGemini = document.getElementById('btn-run-gemini-analysis');
  if (btnRunGemini) {
    btnRunGemini.addEventListener('click', async () => {
      const outputBox = document.getElementById('gemini-output-box');
      const loading = document.getElementById('gemini-loading');
      const content = document.getElementById('gemini-result-content');

      if (outputBox) outputBox.classList.remove('hidden');
      if (loading) loading.classList.remove('hidden');
      if (content) content.innerHTML = '';

      try {
        const res = await fetch('/api/analyze-registry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            address: document.getElementById('input-address')?.value,
            registryText: selectedRegistryText || '등기부 사진 업로드 분석 요청',
            deposit: document.getElementById('input-my-deposit')?.value,
            marketPrice: document.getElementById('input-market-price')?.value,
            mortgage: document.getElementById('input-mortgage')?.value,
            priorDeposit: document.getElementById('input-prior-deposit')?.value
          })
        });
        const data = await res.json();
        if (loading) loading.classList.add('hidden');

        if (data.success && data.analysis && content) {
          const a = data.analysis;
          content.innerHTML = `
            <div style="font-size:0.82rem; font-weight:700; margin-bottom:6px; color:#0f172a;"><strong>위험도 분석 결과:</strong> ${a.riskLevel} (${a.debtRatio})</div>
            <div style="font-size:0.75rem; color:var(--text-sub); margin-bottom:4px;"><strong>소유권 (갑구):</strong> ${a.ownershipAnalysis}</div>
            <div style="font-size:0.75rem; color:var(--text-sub); margin-bottom:6px;"><strong>권리관계 (을구):</strong> ${a.mortgageAnalysis}</div>
            <div style="font-size:0.75rem; color:var(--primary); font-weight:600;">💡 <strong>분석 조언:</strong> ${a.expertAdvice}</div>
          `;
        }
      } catch (e) {
        if (loading) loading.classList.add('hidden');
        if (content) content.innerHTML = `<p style="color:var(--danger-red); font-size:0.75rem;">위험도 분석 서버 연동 오류가 발생했습니다.</p>`;
      }
    });
  }


  // --- TAB 3: CALENDAR & PROPERTY LOGS ---
  const PRESET_COLORS = ['pink', 'blue', 'green', 'orange', 'purple', 'red'];

  function getColorClass(evt, idx) {
    if (typeof evt === 'object' && evt && evt.color) return evt.color;
    return PRESET_COLORS[idx % PRESET_COLORS.length];
  }

  function getEventTitle(evt) {
    if (typeof evt === 'object' && evt && evt.text) return evt.text;
    return String(evt || '');
  }

  const calMonthTitle = document.getElementById('cal-month-title');
  const calGridDays = document.getElementById('calendar-grid-days');
  const selectedDateText = document.getElementById('selected-date-text');
  const eventsListContainer = document.getElementById('events-list-container');

  function renderCalendar() {
    if (!calMonthTitle || !calGridDays) return;

    const year = state.calendarYear;
    const month = state.calendarMonth;
    calMonthTitle.textContent = `${year}년 ${month + 1}월`;

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    calGridDays.innerHTML = '';

    // Empty lead cells
    for (let i = 0; i < firstDayIndex; i++) {
      const blank = document.createElement('div');
      blank.className = 'cal-day empty';
      calGridDays.appendChild(blank);
    }

    const todayDateStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

    for (let day = 1; day <= totalDays; day++) {
      const cell = document.createElement('div');
      const dateObj = new Date(year, month, day);
      const dayOfWeek = dateObj.getDay(); // 0: Sun, 6: Sat
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      cell.className = 'cal-day';
      if (dayOfWeek === 0) cell.classList.add('sun');
      if (dayOfWeek === 6) cell.classList.add('sat');
      if (dateStr === todayDateStr) cell.classList.add('today');
      if (dateStr === state.selectedDate) cell.classList.add('selected');

      // Date Header (Number)
      const dayHeader = document.createElement('div');
      dayHeader.className = 'cal-day-header';
      dayHeader.innerHTML = `<span class="day-num">${day}</span>`;
      cell.appendChild(dayHeader);

      // Render Event Pills Container (Matching User Reference Image)
      const eventsContainer = document.createElement('div');
      eventsContainer.className = 'cal-event-pills-container';

      const events = state.calendarEvents[dateStr] || [];
      const maxDisplayPills = 2;

      events.slice(0, maxDisplayPills).forEach((evt, idx) => {
        const title = getEventTitle(evt);
        const colorClass = getColorClass(evt, idx);

        const pill = document.createElement('span');
        pill.className = `cal-event-pill ${colorClass}`;
        pill.textContent = title;
        pill.title = title;
        eventsContainer.appendChild(pill);
      });

      if (events.length > maxDisplayPills) {
        const moreTag = document.createElement('div');
        moreTag.className = 'cal-event-more';
        moreTag.textContent = `+${events.length - maxDisplayPills}개`;
        eventsContainer.appendChild(moreTag);
      }

      cell.appendChild(eventsContainer);

      cell.addEventListener('click', () => {
        state.selectedDate = dateStr;
        renderCalendar();
        renderEvents();
      });

      calGridDays.appendChild(cell);
    }
  }

  function renderEvents() {
    if (!selectedDateText || !eventsListContainer) return;

    selectedDateText.textContent = state.selectedDate;
    const events = state.calendarEvents[state.selectedDate] || [];
    eventsListContainer.innerHTML = '';

    if (events.length === 0) {
      eventsListContainer.innerHTML = `<p class="no-events" style="color:var(--text-sub); font-size:0.78rem; text-align:center; padding:12px 0;">등록된 일정이 없습니다.</p>`;
      return;
    }

    events.forEach((evt, idx) => {
      const title = getEventTitle(evt);
      const colorClass = getColorClass(evt, idx);

      const item = document.createElement('div');
      item.className = 'event-item-card';
      item.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="cal-event-pill ${colorClass}" style="padding:3px 8px; font-size:0.72rem; display:inline-block;">📌 일정</span>
          <span style="font-size:0.8rem; font-weight:700; color:#0f172a;">${title.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</span>
        </div>
        <button type="button" class="btn-sm-danger btn-del-event-item" data-idx="${idx}" style="padding:4px 8px; font-size:0.7rem; border-radius:6px;">삭제</button>
      `;

      item.querySelector('.btn-del-event-item').addEventListener('click', () => {
        state.calendarEvents[state.selectedDate].splice(idx, 1);
        saveAccountData();
        renderCalendar();
        renderEvents();
        showToast('일정이 삭제되었습니다.');
      });

      eventsListContainer.appendChild(item);
    });
  }

  const btnCalPrev = document.getElementById('btn-cal-prev');
  const btnCalNext = document.getElementById('btn-cal-next');
  const btnAddEvent = document.getElementById('btn-add-event');

  if (btnCalPrev) {
    btnCalPrev.addEventListener('click', () => {
      state.calendarMonth--;
      if (state.calendarMonth < 0) { state.calendarMonth = 11; state.calendarYear--; }
      renderCalendar();
    });
  }

  if (btnCalNext) {
    btnCalNext.addEventListener('click', () => {
      state.calendarMonth++;
      if (state.calendarMonth > 11) { state.calendarMonth = 0; state.calendarYear++; }
      renderCalendar();
    });
  }

  window.goToToday = function() {
    const now = new Date();
    state.calendarYear = now.getFullYear();
    state.calendarMonth = now.getMonth();
    state.selectedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    renderCalendar();
    renderEvents();
    showToast('📅 오늘 날짜로 이동했습니다.');
  };

  if (btnAddEvent) {
    btnAddEvent.addEventListener('click', () => {
      const text = prompt(`${state.selectedDate} 날짜에 추가할 일정을 입력하세요:\n(예: 매물 방문, 계약금 입금, 전입신고)`, '');
      if (text && text.trim()) {
        if (!state.calendarEvents[state.selectedDate]) {
          state.calendarEvents[state.selectedDate] = [];
        }
        const color = PRESET_COLORS[state.calendarEvents[state.selectedDate].length % PRESET_COLORS.length];
        state.calendarEvents[state.selectedDate].push({ text: text.trim(), color });
        saveAccountData();
        renderCalendar();
        renderEvents();
        showToast('🎉 새로운 일정이 등록되었습니다!');
      }
    });
  }

  renderCalendar();
  renderEvents();


  // --- PROPERTY LOGS & CHECKLIST & DELETION ---
  const propertyTabBar = document.getElementById('property-tab-bar');
  const propNameInput = document.getElementById('prop-name');
  const propAddressInput = document.getElementById('prop-address');
  const propFeaturesInput = document.getElementById('prop-features');
  const propPhotoUploadBox = document.getElementById('prop-photo-upload-box');
  const inputPropPhotos = document.getElementById('input-prop-photos');
  const propPhotoGallery = document.getElementById('prop-photo-gallery');
  const checklistContainer = document.getElementById('checklist-container');
  const btnAddCustomChk = document.getElementById('btn-add-custom-chk');
  const btnDeleteProperty = document.getElementById('btn-delete-property');

  function getActiveProperty() {
    return state.properties.find(p => p.id === state.activePropId) || state.properties[0];
  }

  function addNewPropertyCard() {
    const newId = Date.now();
    const newNum = state.properties.length + 1;
    const newProp = {
      id: newId,
      name: `매물 ${newNum}`,
      address: '',
      features: '',
      photos: [],
      checklist: DEFAULT_CHECKLIST.map(item => ({ ...item, checked: false, memo: '' }))
    };
    state.properties.push(newProp);
    state.activePropId = newId;
    state.expandedPropId = newId;
    saveAccountData();
    renderPropertyCardsSection();
    showToast(`✨ 새 매물 (매물 ${newNum})이 추가되었습니다.`);
  }
  window.addNewPropertyCard = addNewPropertyCard;

  function renderPropertyCardsSection() {
    const container = document.getElementById('property-cards-container');
    if (!container) return;
    container.innerHTML = '';

    if (!state.properties || state.properties.length === 0) {
      state.properties = [
        {
          id: 1,
          name: '매물 1',
          address: '',
          features: '',
          photos: [],
          checklist: DEFAULT_CHECKLIST.map(item => ({ ...item, checked: false, memo: '' }))
        }
      ];
    }

    state.properties.forEach((prop, propIndex) => {
      const checkedCount = prop.checklist ? prop.checklist.filter(item => item.checked).length : 0;
      const totalCount = prop.checklist ? prop.checklist.length : 0;
      const photoCount = prop.photos ? prop.photos.length : 0;
      const isExpanded = state.expandedPropId === prop.id;

      const card = document.createElement('div');
      card.className = `collapsible-card prop-record-card ${isExpanded ? 'open' : ''}`;
      card.innerHTML = `
        <div class="collapsible-card-header prop-card-header" data-prop-id="${prop.id}">
          <div class="prop-title-group">
            <h4 class="prop-title-text">🏢 ${prop.name || `매물 ${propIndex + 1}`}</h4>
            <p class="prop-sub-text">${prop.address ? prop.address : '주소 미입력 (탭하여 작성)'}</p>
          </div>
          <div class="prop-status-group">
            <span class="score-status-badge ${checkedCount === totalCount && totalCount > 0 ? 'green' : 'yellow'}">
              🟢 점검 ${checkedCount}/${totalCount}
            </span>
            ${photoCount > 0 ? `<span class="score-status-badge blue" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe;">📷 사진 ${photoCount}장</span>` : ''}
            <i data-lucide="${isExpanded ? 'chevron-up' : 'chevron-down'}" style="width:16px; height:16px; color:var(--text-sub);"></i>
          </div>
        </div>
        <div class="collapsible-card-body prop-card-body">
          <div class="form-group">
            <label>매물 이름</label>
            <input type="text" class="custom-input-prop-name" value="${prop.name || ''}" placeholder="예: 신수동 채광 원룸 302호">
          </div>

          <div class="form-group">
            <label>매물 주소</label>
            <div style="display:flex; gap:6px;">
              <input type="text" class="custom-input-prop-address" value="${prop.address || ''}" placeholder="예: 서울시 마포구 신수동 100-1" style="flex:1;">
              <button type="button" class="btn-sm-outline btn-search-map-single" style="white-space:nowrap; background:#f0fdf4; border-color:#bbf7d0; color:#15803d; font-size:0.75rem; padding:0 10px;">
                🗺️ 카카오맵 지도 보기
              </button>
            </div>
            <div class="map-preview-box hidden map-container-single" style="width:100%; height:180px; border-radius:12px; margin-top:8px; border:1px solid #cbd5e1; overflow:hidden;"></div>
          </div>

          <div class="form-group">
            <label>매물 특징 & 메모</label>
            <textarea class="custom-input-prop-features" rows="2" placeholder="예: 채광 우수, 보증금 8천/월세 45, 관리비 5만원">${prop.features || ''}</textarea>
          </div>

          <!-- Photos Upload Section -->
          <div class="form-group">
            <label>매물 사진 첨부 (개별 삭제 가능)</label>
            <div class="file-upload-box upload-box-single" style="cursor:pointer;">
              <input type="file" class="input-photos-single" accept="image/*" multiple style="display:none;">
              <div class="upload-icon-label">
                <i data-lucide="image" style="width:24px; height:24px; color:var(--primary);"></i>
                <span>사진 추가하기 (여러 장 선택 가능)</span>
              </div>
            </div>
            <div class="prop-photo-preview-grid photo-gallery-single"></div>
          </div>

          <hr style="margin:14px 0; border:none; border-top:1px solid var(--border-light);">

          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h4 style="font-size:0.85rem; font-weight:700; color:#0f172a;">체크리스트</h4>
            <button type="button" class="btn-sm-outline btn-add-custom-single"><i data-lucide="plus" style="width:12px;"></i> 항목 추가</button>
          </div>

          <div class="checklist-container checklist-single"></div>

          <div style="margin-top:16px; display:flex; justify-content:flex-end;">
            <button type="button" class="btn-sm-danger btn-delete-prop-single"><i data-lucide="trash-2" style="width:12px;"></i> 매물 삭제</button>
          </div>
        </div>
      `;

      // 1. Header click to toggle preview/expanded
      const header = card.querySelector('.prop-card-header');
      header.addEventListener('click', () => {
        if (state.expandedPropId === prop.id) {
          state.expandedPropId = null;
        } else {
          state.expandedPropId = prop.id;
          state.activePropId = prop.id;
        }
        renderPropertyCardsSection();
      });

      // 2. Bind inputs if expanded
      if (isExpanded) {
        const inputName = card.querySelector('.custom-input-prop-name');
        if (inputName) {
          inputName.addEventListener('input', (e) => {
            prop.name = e.target.value;
            const titleEl = card.querySelector('.prop-title-text');
            if (titleEl) titleEl.textContent = `🏢 ${prop.name || '매물'}`;
            saveAccountData();
          });
        }

        const inputAddress = card.querySelector('.custom-input-prop-address');
        if (inputAddress) {
          inputAddress.addEventListener('input', (e) => {
            prop.address = e.target.value;
            const subEl = card.querySelector('.prop-sub-text');
            if (subEl) subEl.textContent = prop.address || '주소 미입력 (탭하여 작성)';
            saveAccountData();
          });
        }

        const inputFeatures = card.querySelector('.custom-input-prop-features');
        if (inputFeatures) {
          inputFeatures.addEventListener('input', (e) => {
            prop.features = e.target.value;
            saveAccountData();
          });
        }

        // 3. Map search
        const btnMap = card.querySelector('.btn-search-map-single');
        const mapBox = card.querySelector('.map-container-single');
        if (btnMap && mapBox) {
          btnMap.addEventListener('click', (e) => {
            e.stopPropagation();
            const addr = prop.address || inputAddress?.value;
            if (!addr) {
              showToast('매물 주소를 입력해주세요.');
              return;
            }
            mapBox.classList.remove('hidden');
            mapBox.innerHTML = `<iframe width="100%" height="100%" frameborder="0" src="https://m.map.kakao.com/actions/searchView?q=${encodeURIComponent(addr)}" style="border:0;"></iframe>`;
            showToast('🗺️ 카카오맵 지도를 불러왔습니다.');
          });
        }

        // 4. Photos upload & per-photo delete
        const uploadBox = card.querySelector('.upload-box-single');
        const fileInput = card.querySelector('.input-photos-single');
        const gallery = card.querySelector('.photo-gallery-single');

        if (uploadBox && fileInput) {
          uploadBox.addEventListener('click', (e) => {
            e.stopPropagation();
            fileInput.click();
          });
          fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            files.forEach(file => {
              const reader = new FileReader();
              reader.onload = (evt) => {
                prop.photos.push(evt.target.result);
                saveAccountData();
                renderPropertyCardsSection();
              };
              reader.readAsDataURL(file);
            });
            showToast(`${files.length}장의 매물 사진이 추가되었습니다.`);
          });
        }

        // Render photo gallery with PER-PHOTO DELETE BUTTON
        if (gallery) {
          gallery.innerHTML = '';
          prop.photos.forEach((src, photoIdx) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'photo-thumb-wrapper';
            wrapper.innerHTML = `
              <img src="${src}" alt="매물 사진 ${photoIdx+1}">
              <button type="button" class="btn-del-photo" data-idx="${photoIdx}" title="사진 삭제">
                <i data-lucide="x" style="width:12px; height:12px;"></i>
              </button>
            `;
            const delBtn = wrapper.querySelector('.btn-del-photo');
            if (delBtn) {
              delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                prop.photos.splice(photoIdx, 1);
                saveAccountData();
                renderPropertyCardsSection();
                showToast('📷 사진이 삭제되었습니다.');
              });
            }
            gallery.appendChild(wrapper);
          });
        }

        // 5. Checklist single render
        const chkContainer = card.querySelector('.checklist-single');
        if (chkContainer && prop.checklist) {
          chkContainer.innerHTML = '';
          prop.checklist.forEach(item => {
            const row = document.createElement('div');
            row.className = `chk-row ${item.checked ? 'completed' : ''}`;
            row.innerHTML = `
              <div class="chk-header-row">
                <label class="chk-checkbox-label">
                  <input type="checkbox" ${item.checked ? 'checked' : ''} class="chk-custom-checkbox">
                  <span class="chk-title">${item.title}</span>
                </label>
                <span class="chk-badge ${item.checked ? 'checked' : ''}">${item.checked ? '✅ 점검완료' : '🟢 점검필수'}</span>
              </div>
              <p class="chk-desc">${item.desc}</p>

              ${item.script ? `
                <button type="button" class="btn-toggle-script">💬 중개사 현장 대화 꿀팁 스크립트 보기 <i data-lucide="chevron-down" style="width:12px;"></i></button>
                <div class="script-box">${item.script}</div>
              ` : ''}

              <div class="chk-memo-box">
                <label><i data-lucide="edit-2" style="width:12px;"></i> 현장 점검 메모</label>
                <input type="text" class="custom-input-chk-memo" value="${item.memo || ''}" placeholder="예: 수압 양호함, 창틀 결로 약간 있음">
              </div>
            `;

            const cb = row.querySelector('.chk-custom-checkbox');
            if (cb) {
              cb.addEventListener('change', (e) => {
                item.checked = e.target.checked;
                row.classList.toggle('completed', item.checked);
                saveAccountData();
                const statusBadge = card.querySelector('.prop-status-group .score-status-badge');
                const checkedCountNow = prop.checklist.filter(c => c.checked).length;
                if (statusBadge) {
                  statusBadge.textContent = `🟢 점검 ${checkedCountNow}/${prop.checklist.length}`;
                  statusBadge.className = `score-status-badge ${checkedCountNow === prop.checklist.length ? 'green' : 'yellow'}`;
                }
              });
            }

            const memoInput = row.querySelector('.custom-input-chk-memo');
            if (memoInput) {
              memoInput.addEventListener('input', (e) => {
                item.memo = e.target.value;
                saveAccountData();
              });
            }

            const toggleBtn = row.querySelector('.btn-toggle-script');
            if (toggleBtn) {
              toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                row.classList.toggle('open');
              });
            }

            chkContainer.appendChild(row);
          });
        }

        // Add custom item
        const btnAddCustom = card.querySelector('.btn-add-custom-single');
        if (btnAddCustom) {
          btnAddCustom.addEventListener('click', (e) => {
            e.stopPropagation();
            const title = prompt('추가할 체크리스트 항목명을 입력하세요:', '관리사무소 확인 및 가스관 점검');
            if (title) {
              prop.checklist.push({
                id: `custom_${Date.now()}`,
                title,
                desc: '사용자 추가 체크 항목',
                script: `💬 "중개사님, ${title} 관련해서 확인 부탁드립니다."`,
                checked: false,
                memo: ''
              });
              saveAccountData();
              renderPropertyCardsSection();
              showToast('새 체크 항목이 추가되었습니다.');
            }
          });
        }

        // Delete property card
        const btnDelProp = card.querySelector('.btn-delete-prop-single');
        if (btnDelProp) {
          btnDelProp.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm(`'${prop.name || '현재 매물'}' 기록을 정말로 삭제하시겠습니까?`)) {
              state.properties = state.properties.filter(p => p.id !== prop.id);
              if (state.properties.length === 0) {
                state.properties = [
                  {
                    id: 1,
                    name: '매물 1',
                    address: '',
                    features: '',
                    photos: [],
                    checklist: DEFAULT_CHECKLIST.map(item => ({ ...item, checked: false, memo: '' }))
                  }
                ];
              }
              state.expandedPropId = state.properties[0].id;
              saveAccountData();
              renderPropertyCardsSection();
              showToast('매물 기록이 삭제되었습니다.');
            }
          });
        }
      }

      container.appendChild(card);
    });

    if (window.lucide) lucide.createIcons();
  }

  function renderPropertyTabs() {
    renderPropertyCardsSection();
  }

  function renderActivePropertyDetails() {
    renderPropertyCardsSection();
  }

  function renderChecklist(prop) {
    if (!checklistContainer) return;
    checklistContainer.innerHTML = '';
    prop.checklist.forEach(item => {
      const row = document.createElement('div');
      row.className = `chk-row ${item.checked ? 'completed' : ''}`;
      row.innerHTML = `
        <div class="chk-header-row">
          <label class="chk-checkbox-label">
            <input type="checkbox" ${item.checked ? 'checked' : ''} id="chk-cb-${item.id}" class="chk-custom-checkbox">
            <span class="chk-title">${item.title}</span>
          </label>
          <span class="chk-badge ${item.checked ? 'checked' : ''}">${item.checked ? '✅ 점검완료' : '🟢 점검필수'}</span>
        </div>
        <p class="chk-desc">${item.desc}</p>

        ${item.script ? `
          <button type="button" class="btn-toggle-script">💬 중개사 현장 대화 꿀팁 스크립트 보기 <i data-lucide="chevron-down" style="width:12px;"></i></button>
          <div class="script-box">${item.script}</div>
        ` : ''}

        <div class="chk-memo-box">
          <label><i data-lucide="edit-2" style="width:12px;"></i> 현장 점검 메모</label>
          <input type="text" id="chk-memo-${item.id}" value="${item.memo || ''}" placeholder="예: 수압 양호함, 창틀 결로 약간 있음">
        </div>
      `;

      const cb = row.querySelector(`#chk-cb-${item.id}`);
      if (cb) {
        cb.addEventListener('change', (e) => {
          item.checked = e.target.checked;
          row.classList.toggle('completed', item.checked);
          const badge = row.querySelector('.chk-badge');
          if (badge) {
            badge.className = `chk-badge ${item.checked ? 'checked' : ''}`;
            badge.textContent = item.checked ? '✅ 점검완료' : '🟢 점검필수';
          }
          saveAccountData();
        });
      }

      const memoInput = row.querySelector(`#chk-memo-${item.id}`);
      if (memoInput) {
        memoInput.addEventListener('input', (e) => {
          item.memo = e.target.value;
          saveAccountData();
        });
      }

      const toggleBtn = row.querySelector('.btn-toggle-script');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => row.classList.toggle('open'));
      }

      checklistContainer.appendChild(row);
    });
    if (window.lucide) lucide.createIcons();
  }

  if (btnAddCustomChk) {
    btnAddCustomChk.addEventListener('click', () => {
      const title = prompt('추가할 체크리스트 항목명을 입력하세요:', '관리사무소 확인 및 가스관 점검');
      if (title) {
        const prop = getActiveProperty();
        if (prop) {
          const newItem = {
            id: `custom_${Date.now()}`,
            title,
            desc: '사용자 추가 체크 항목',
            script: `💬 "중개사님, ${title} 관련해서 확인 부탁드립니다."`,
            checked: false,
            memo: ''
          };
          prop.checklist.push(newItem);
          renderChecklist(prop);
          showToast('새 체크 항목이 추가되었습니다.');
        }
      }
    });
  }

  renderPropertyTabs();
  renderActivePropertyDetails();

  // --- KAKAO MAPS INTEGRATION ENGINE ---
  function openOrRenderMap(address, containerId) {
    if (!address || !address.trim()) {
      showToast('매물 주소를 먼저 입력해주세요.');
      return;
    }

    const container = document.getElementById(containerId);

    if (window.kakao && window.kakao.maps && window.kakao.maps.services) {
      if (container) container.classList.remove('hidden');
      const geocoder = new kakao.maps.services.Geocoder();

      geocoder.addressSearch(address, function(result, status) {
        if (status === kakao.maps.services.Status.OK) {
          const coords = new kakao.maps.LatLng(result[0].y, result[0].x);
          const mapOptions = {
            center: coords,
            level: 3
          };
          const map = new kakao.maps.Map(container, mapOptions);

          const marker = new kakao.maps.Marker({
            position: coords,
            map: map
          });

          const infowindow = new kakao.maps.InfoWindow({
            content: `<div style="padding:6px 10px; font-size:12px; font-weight:bold; color:#15803d;">📍 ${result[0].address_name || address}</div>`
          });
          infowindow.open(map, marker);
          showToast('🗺️ 카카오 지도에서 위치가 확인되었습니다.');
        } else {
          openExternalKakaoMap(address);
        }
      });
    } else {
      openExternalKakaoMap(address);
    }
  }

  function openExternalKakaoMap(address) {
    const kakaoMapUrl = `https://map.kakao.com/link/search/${encodeURIComponent(address)}`;
    window.open(kakaoMapUrl, '_blank');
    showToast('🗺️ 카카오맵 지도로 이동합니다.');
  }

  const btnSearchMapSafety = document.getElementById('btn-search-map-safety');
  const btnSearchMapProperty = document.getElementById('btn-search-map-property');

  if (btnSearchMapSafety && inputAddress) {
    btnSearchMapSafety.addEventListener('click', () => {
      openOrRenderMap(inputAddress.value, 'safety-map-container');
    });
  }

  if (btnSearchMapProperty && propAddressInput) {
    btnSearchMapProperty.addEventListener('click', () => {
      openOrRenderMap(propAddressInput.value, 'property-map-container');
    });
  }


  // --- TAB 4: AI CHATBOT (WITH NEW BOT AVATAR PNG) ---
  const chatMessagesBox = document.getElementById('chat-messages-box');
  const chatInput = document.getElementById('chat-input');
  const btnSendChat = document.getElementById('btn-send-chat');

  function formatChatMessageHtml(text) {
    if (!text) return '';
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Convert **bold** to <strong>
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert line breaks to <br>
    html = html.replace(/\n/g, '<br>');

    return html;
  }

  function getLocalSmartAIReply(text) {
    const msg = (text || '').toLowerCase();

    const realEstateKeywords = [
      '부동산', '전세', '월세', '매매', '보증금', '대출', '버팀목', '디딤돌', '주담대', '주택담보',
      '등기부', '근저당', '융자', '특약', '가계약', '계약', '확정일자', '전입신고', '대항력',
      '복비', '중개', '수수료', '원상복구', '수리', '벽지', '관리비', '공과금', '재계약', '갱신',
      '묵시적', '중도해지', '파기', '집주인', '임대인', '임차인', '세입자', '오피스텔', '원룸', '아파트',
      '청약', '청년', '이사', '집', '주택', '건물', '을구', '갑구', '보증보험', 'hug', '계약금', '잔금'
    ];

    const isRealEstateRelated = realEstateKeywords.some(kw => msg.includes(kw));

    if (!isRealEstateRelated) {
      return `😊 **안녕하세요! 저는 2030 부동산 안심 계약 수호 AI '집킴이'예요.**\n\n질문하신 내용은 **부동산 / 주거 / 계약 / 대출 범위를 벗어난 질문**이라 자세히 안내해 드리기 어려워요.\n\n🏡 **부동산과 관련된 질문을 주시면 대화하듯 친절하게 안내해 드려요!**\n• 등기부등본 확인법, 전입신고/확정일자/대항력 수칙\n• 전세와 월세/반전세의 차이점 및 나에게 유리한 계약 방식\n• 청년 버팀목/디딤돌 대출 자격 및 주택담보대출 비교\n• 집주인 특약 작성법, 복비(중개수수료), 관리비, 원상복구 수리기준 등`;
    }

    if (msg.includes('등기부') || msg.includes('갑구') || msg.includes('을구')) {
      return `📄 **등기부등본은 쉽게 말해 '집의 신분증'이자 '건강검진표'예요!**\n\n이 집의 진짜 주인이 누구인지, 집주인이 집을 담보로 은행에서 빚(근저당)을 얼마나 졌는지가 전부 기록되어 있는 아주 중요한 공식 문서랍니다.\n\n💡 **등기부등본 세 가지 핵심 보는 법:**\n• **표제부**: 집의 주소, 면적, 층수 등 건물의 기본 정보\n• **갑구**: 집의 진짜 소유자(집주인) 이름과 압류 여부\n• **을구**: 집주인이 진 대출 빚(근저당)과 채권최고액\n\n계약하기 전과 잔금 치르는 이사 당일, 총 2번 이상 직접 새로 조회해 보시는 것이 안전해요!`;
    }

    if (msg.includes('전입신고')) {
      return `🏠 **전입신고는 "내가 이 집으로 이사왔다"라고 국가에 등록하는 절차예요!**\n\n• **왜 해야 하나요?**: 전입신고를 마치면 다음 날 0시부터 세입자로서 '대항력'(집주인이 바뀌어도 계속 살고 보증금을 전액 돌려받을 권리)이 생성돼요.\n• **신청 방법**: 이사 당일 관할 주민센터(행정복지센터)에 신분증과 계약서 원본을 가져가시거나, 인터넷 '정부24'에서 간편하게 신청하실 수 있답니다!`;
    }

    if (msg.includes('특약')) {
      return `📜 **특약사항은 계약서 하단에 집주인과 별도로 합의하여 기재하는 약속 조항이에요!**\n\n사회초년생 필수 추천 특약 3가지:\n1. **대출 안심 특약**: "임차인의 전세/주택대출 불승인 시 본 계약은 무효로 하며, 임대인은 계약금 전액을 즉시 반환한다."\n2. **권리 유지 특약**: "임대인은 잔금일 이튿날까지 등기부등본상 새로운 근저당 및 가압류를 설정하지 않는다."\n3. **시설 수리 특약**: "입주 전 보일러 및 창틀 수리를 완료하기로 한다."`;
    }

    if (msg.includes('보증보험') || msg.includes('hug')) {
      return `🛡️ **전세보증보험은 집주인이 보증금을 안 돌려줄 때 보증기관이 대신 돌려주는 안전 장치예요!**\n\n• **가입 조건**: (집주인 빚 + 내 보증금) ÷ 집 시세 ≦ 90% 이하여야 하고, 등기부등본이 깨끗해야 해요.\n• **꿀팁**: 지자체별로 청년 및 신혼부부에게 전세보증금 반환보증료를 최대 30만 원까지 현금으로 환급해 주는 제도가 있으니 꼭 신청해 보세요!`;
    }

    if ((msg.includes('주택담보') || msg.includes('주담대')) && (msg.includes('전세') || msg.includes('버팀목'))) {
      return `😊 **아니요, 두 대출은 목적이 완전히 다른 상품이에요!**\n\n쉽게 차이점을 비교해 드릴게요:\n\n• **주택담보대출 (매매용)**: 내 집을 아예 **'집을 살 때(매매)'** 집을 담보로 큰 돈을 빌리는 대출이에요.\n• **청년 버팀목 전세대출 (전세용)**: 빌려 사는 집의 **'전세 보증금'**을 마련하기 위해 정부에서 낮은 금리로 지원해 주는 전세 전용 대출이랍니다!\n\n💡 **한 줄 정리**: 집을 사실 예정이라면 **'주택담보대출'**, 전세로 들어가실 예정이라면 **'버팀목 전세대출'**을 선택하셔야 해요!`;
    }

    if (msg.includes('전세') && msg.includes('월세') && (msg.includes('차이') || msg.includes('비교') || msg.includes('알려줘') || msg.includes('뭐가'))) {
      return `😊 **전세와 월세는 매달 내는 고정 주거비 유무가 가장 큰 차이예요!**\n\n두 계약의 특징을 비교해 드릴게요:\n\n• **전세**: 집주인에게 목돈 보증금만 맡겼다가 계약 만료 시 전액 돌려받는 방식이에요. 매달 내는 월세가 없어서 고정 지출을 아낄 수 있어요.\n• **월세**: 보증금을 적게 넣는 대신, 매달 정해진 집세를 집주인에게 내는 방식이에요.\n\n💡 **어떤 게 나에게 유리할까?**\n- 목돈 보증금을 마련할 수 있다면 **'전세'**가 월 고정 비용을 줄이기에 유리하고,\n- 보증금 목돈 마련이 부담스럽다면 **'월세'**가 적합하답니다!`;
    }

    if (msg.includes('복비') || msg.includes('중개수수료') || msg.includes('중개 수수료')) {
      return `💰 **부동산 중개수수료(복비)는 법정 상한 요율이 정해져 있어요!**\n\n관련 정보를 안내해 드릴게요:\n\n• **지급 시기**: 보통 계약서를 쓸 때가 아니라 **잔금을 치르고 입주하는 날** 중개사에게 입금하시면 돼요.\n• **요율 기준**: 전월세 보증금 및 월세액 환산 금액에 따라 상한 요율(0.3%~0.4% 등)이 정해져 있답니다.\n• **꿀팁**: 현금영수증 발행을 요청하시면 연말정산 때 세액공제/소득공제 혜택을 받으실 수 있어요!`;
    }

    if (msg.includes('확정일자') || msg.includes('대항력')) {
      return `⏰ **확정일자는 이사 후 보증금을 지키는 가장 중요한 절차예요!**\n\n받는 방법을 친절히 알려드릴게요:\n\n1. **주민센터 방문**: 이사한 동네 **주민센터(행정복지센터)**에 계약서 원본과 신분증을 갖고 가시면 즉시 도장을 찍어 줘요.\n2. **인터넷 신청**: **인터넷등기소(iros.go.kr)**나 **정부24**에서 계약서 사진을 올려 온라인으로도 신청할 수 있답니다!\n\n💡 이사 당일 전입신고와 확정일자를 함께 받아두셔야 집이 경매로 넘어가도 보증금을 안전하게 지킬 수 있어요!`;
    }

    if (msg.includes('묵시적') || msg.includes('재계약') || msg.includes('연장')) {
      return `🔄 **계약 만료 전 아무 말이 없었다면 '묵시적 갱신'이 적용돼요!**\n\n• **규정**: 계약 만료 2~6개월 전까지 집주인이나 세입자 모두 연장이나 해지에 대해 말이 없었다면, 이전과 동일한 조건으로 2년 자동 연장돼요.\n• **세입자의 권리**: 묵시적 갱신 중 세입자는 언제든 해지를 통보할 수 있고, 통보 후 3개월이 지나면 효력이 발생해 보증금을 돌려받을 수 있어요!`;
    }

    if (msg.includes('원상복구') || msg.includes('수리') || msg.includes('벽지') || msg.includes('파손') || msg.includes('곰팡이')) {
      return `🛠️ **집 수리비와 원상복구 책임 기준을 알려드릴게요!**\n\n• **집주인 부담**: 보일러 고장, 수전 낡음, 세월에 따른 자연스러운 벽지 변색 등 집의 주요 설비 노후화는 임대인이 수리해 줘야 해요.\n• **세입자 부담**: 세입자 과실로 문이나 타일이 깨지거나, 반려동물 손상 등 세입자 부주의로 발생한 파손은 세입자가 원상복구해야 한답니다.`;
    }

    if (msg.includes('관리비') || msg.includes('공과금')) {
      return `📋 **원룸/오피스텔 관리비는 계약 전에 포함 항목을 꼭 확인하셔야 해요!**\n\n• **확인 사항**: 인터넷, TV, 수도세, 건물 청소비, 엘리베이터 유지비 등이 관리비 합계에 포함되어 있는지 체크하세요.\n• **꿀팁**: 계약서 작성 시 "관리비 00만 원(인터넷, 수도 포함)"처럼 명확히 기재해 두시는 것이 좋아요!`;
    }

    if (msg.includes('근저당') || msg.includes('융자') || msg.includes('빚')) {
      return `🛡️ **근저당은 집주인이 집을 담보로 은행에서 받은 대출을 말해요!**\n\n계약 전 꼭 확인하셔야 해요:\n\n• 등기부등본 **'을구'**에서 집주인의 빚(근저당)을 확인하세요.\n• **(집주인 빚 + 내 보증금)**이 **집 시세의 70% 이하**여야 안전한 매물이에요!`;
    }

    if (msg.includes('집주인') || msg.includes('임대인') || msg.includes('임차인') || msg.includes('세입자')) {
      return `👤 **부동산 용어 중 집주인과 세입자 구분법이에요!**\n\n• **임대인 (집주인)**: 돈을 받고 집을 빌려주는 사람이에요.\n• **임차인 (세입자)**: 보증금/월세를 내고 집을 빌려 거주하는 세입자(나)를 말해요.\n\n💡 계약서 작성 시 등기부등본의 소유자(임대인) 신분증과 실제 계약자의 신분증이 일치하는지 반드시 직접 확인하셔야 안전해요!`;
    }

    if (msg.includes('가계약금') || msg.includes('가계약')) {
      return `😮 **가계약금은 미리 약속을 해두지 않으면 돌려받기 어려울 수 있어요!**\n\n• **원칙**: 민법상 가계약도 계약의 일부라서 마음대로 파기하면 돌려받지 못하는 경우가 많아요.\n• **해결 팁**: 송금하기 전에 중개사나 집주인에게 *"대출이 안 나오면 가계약금 전액을 돌려준다"*는 조항을 **문자나 카톡으로 꼭 약속**받고 돈을 보내셔야 해요!`;
    }

    return `🤖 **안녕하세요! 2030 부동산 안심 수호 AI '집킴이'예요.**\n\n질문하신 **'${text}'**에 대해 대화하듯 안내해 드릴게요!\n\n부동산 계약 시에는 등기부등본 확인, 전입신고와 확정일자 부여, 대출 미승인 시 반환 특약 기재가 가장 중요해요. 더 알고 싶으신 구체적인 내용(예: 등기부등본 확인법, 특약 작성법, 보증보험 등)이 있으시다면 편하게 질문해 주세요!`;
  }

  async function sendChatMessage(customText) {
    if (!chatMessagesBox) return;
    const text = (typeof customText === 'string' ? customText : (chatInput ? chatInput.value : '')).trim();
    if (!text) return;

    if (chatInput) chatInput.value = '';

    // 1. User message bubble
    const userMsg = document.createElement('div');
    userMsg.className = 'message user';
    userMsg.innerHTML = `<div class="message-bubble">${formatChatMessageHtml(text)}</div>`;
    chatMessagesBox.appendChild(userMsg);
    chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;

    // 2. Bot typing placeholder
    const botTyping = document.createElement('div');
    botTyping.className = 'message bot';
    botTyping.innerHTML = `
      <img src="assets/bot_character.png" onerror="this.onerror=null; this.src='assets/bot_avatar.svg';" class="bot-avatar-img" alt="AI">
      <div class="message-bubble" style="color:var(--text-sub);">답변을 작성하고 있어요... 🤖</div>
    `;
    chatMessagesBox.appendChild(botTyping);
    chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;

    // 3. Get AI Reply (Gemini API or Smart Local Fallback)
    let replyText = '';
    try {
      const res = await fetch('/api/chat-gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.reply) replyText = data.reply;
      }
    } catch (e) {
      console.warn('Gemini Chat API fallback:', e);
    }

    if (!replyText) {
      replyText = getLocalSmartAIReply(text);
    }

    // 4. Update Bot Bubble with final reply
    botTyping.innerHTML = `
      <img src="assets/bot_character.png" onerror="this.onerror=null; this.src='assets/bot_avatar.svg';" class="bot-avatar-img" alt="AI">
      <div class="message-bubble">${formatChatMessageHtml(replyText)}</div>
    `;
    chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;
  }

  if (btnSendChat) {
    btnSendChat.addEventListener('click', (e) => {
      e.preventDefault();
      sendChatMessage();
    });
  }

  if (chatInput) {
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendChatMessage();
      }
    });
  }

  window.sendChatMessage = sendChatMessage;
  window.sendChatPrompt = function(promptText) {
    sendChatMessage(promptText);
  };
  const LOANS_DB = [
    {
      id: 'didimdol',
      cat: 'buying',
      catTitle: '주택 구입자금 대출 (매매 계약 시)',
      name: '내집마련 디딤돌대출',
      desc: '무주택 세대주가 주택 매매 계약을 체결했을 때 이용 가능한 대표적 저금리 상품',
      specs: [
        { label: '지원 대상', val: '부부합산 연소득 6천만 원 이하 (신혼부부 7천만 원 이하), 순자산 5.11억 원 이하인 무주택 세대주' },
        { label: '대출 한도', val: '일반 가구 최대 2억 원 / 신혼부부·2자녀 가구 최대 3.2억 원 (생애최초 2.4억 원)' },
        { label: '대출 금리', val: '소득 및 만기에 따라 연 2.35%~3.95% (신혼부부는 연 1.85%~3.0%)' }
      ]
    },
    {
      id: 'newborn_buy',
      cat: 'buying',
      catTitle: '주택 구입자금 대출 (매매 계약 시)',
      name: '신생아 특례 구입자금',
      desc: '출산 가구를 대상으로 주택 구입 자금을 완화된 금리로 지원하는 상품 (디딤돌 기반)',
      specs: [
        { label: '지원 대상', val: '대출 신청일 기준 2년 이내 출산/입양 가구, 부부합산 연소득 2억 원 이하 (단, 부부 중 1인 소득이 1.3억 원을 초과하면 안 됨), 순자산 5.11억 원 이하인 무주택 세대주' },
        { label: '대출 한도', val: '최대 4억 원 이내 (LTV 기본 70%, 생애최초 최대 80% 내에서 한도 제한 적용)' },
        { label: '대출 금리', val: '소득 구간에 따라 연 1.6%~3.3% (특례 금리 5년 적용 후 자녀 추가 출산 시 기간 연장 가능)' }
      ]
    },
    {
      id: 'bogumzari',
      cat: 'buying',
      catTitle: '주택 구입자금 대출 (매매 계약 시)',
      name: '보금자리론',
      desc: '한국주택금융공사에서 제공하는 고정금리 주택담보대출 상품',
      specs: [
        { label: '지원 대상', val: '부부합산 연소득 7천만 원 이하, 무주택자 또는 대환 목적의 1주택자 (대상 주택 가격 6억 원 이하)' },
        { label: '대출 한도', val: '최대 3.6억 원 (다자녀 4억 원, 생애최초 4.2억 원)' },
        { label: '대출 금리', val: '연 4% 중후반대 수준 (아낌e-보금자리론 기준 기본 약 4.60% ~ 4.90%이며 우대금리 조건에 따라 최저 연 3.6%대까지 가능)' }
      ]
    },
    {
      id: 'butimmok',
      cat: 'jeonse',
      catTitle: '전세자금 대출 (임대차 계약 시)',
      name: '버팀목 전세자금대출',
      desc: '무주택 서민과 근로자의 전월세 보증금을 지원하는 기금 대출',
      specs: [
        { label: '지원 대상', val: '부부합산 연소득 5천만 원 이하, 순자산 3.45억 원 이하인 무주택 세대주' },
        { label: '대출 한도', val: '수도권 최대 1.2억 원, 지방 최대 8천만 원 이내 (임차보증금의 70% 이내)' },
        { label: '대출 금리', val: '임차보증금과 소득 구간에 따라 연 2.1%~2.9%' }
      ]
    },
    {
      id: 'youth_butimmok',
      cat: 'jeonse',
      catTitle: '전세자금 대출 (임대차 계약 시)',
      name: '청년전용 버팀목',
      desc: '만 19세~34세 이하 청년층의 전세 보증금을 낮은 금리로 지원',
      specs: [
        { label: '지원 대상', val: '만 19세 이상~만 34세 이하, 부부합산 연소득 5천만 원 이하, 순자산 3.45억 원 이하 무주택 세대주' },
        { label: '대출 한도', val: '최대 1.5억 원 이내 (임차보증금의 80% 이내)' },
        { label: '대출 금리', val: '소득 구간에 따라 연 1.8%~2.7%' }
      ]
    },
    {
      id: 'newborn_jeonse',
      cat: 'jeonse',
      catTitle: '전세자금 대출 (임대차 계약 시)',
      name: '신생아 특례 전세자금 (버팀목 기반)',
      desc: '출산 가구의 전세보증금 안정을 위해 우대금리로 대출',
      specs: [
        { label: '지원 대상', val: '대출 신청일 기준 2년 이내 출산/입양 가구, 부부합산 연소득 2억 원 이하 (단, 부부 중 1인 소득이 1.3억 원을 초과하면 안 됨), 순자산 3.45억 원 이하 무주택 세대주' },
        { label: '대출 한도', val: '최대 2.4억 원 이내 (임차보증금의 80% 이내)' },
        { label: '대출 금리', val: '소득 구간에 따라 연 1.1%~3.0% (특례 금리 4년 적용 후 자녀 추가 출산 시 기간 연장 가능)' }
      ]
    },
    {
      id: 'youth_rent_loan',
      cat: 'monthly',
      catTitle: '월세 대출 (임대차 계약 시)',
      name: '청년전용 보증부월세 대출',
      desc: '보증금과 월세를 동시에 지원하는 만 34세 이하 청년 전용 상품',
      specs: [
        { label: '지원 대상', val: '부부합산 연소득 5천만 원 이하, 자산 3.45억 원 이하 무주택 청년' },
        { label: '대출 한도', val: '보증금 최대 4,500만 원, 월세 최대 월 50만 원 (2년간 총 1,200만 원)' },
        { label: '대출 금리', val: '보증금 연 1.3%, 월세 연 0% (20만 원 이하) ~ 1.0% (20만 원 초과)' }
      ]
    },
    {
      id: 'housing_stability_rent',
      cat: 'monthly',
      catTitle: '월세 대출 (임대차 계약 시)',
      name: '주거안정 월세대출',
      desc: '우대형 및 일반형 서민/청년층 월세자금 대출',
      specs: [
        { label: '지원 대상', val: '우대형(취업준비생, 사회초년생 등), 일반형 (부부합산 연소득 5천만 원 이하)' },
        { label: '대출 한도', val: '최대 총 960만 원 (월 최대 40만 원 이내로 24개월간 지급)' },
        { label: '대출 금리', val: '우대형 연 1.3%, 일반형 연 1.8%' }
      ]
    }
  ];

  function renderLoans(catFilter) {
    const container = document.getElementById('loan-cards-container');
    if (!container) return;
    container.innerHTML = '';

    const targetCat = (typeof catFilter === 'string' && catFilter) ? catFilter : 'all';

    const categories = [
      { key: 'monthly', title: '🏢 월세 대출 (임대차 계약 시)' },
      { key: 'jeonse', title: '🔑 전세자금 대출 (임대차 계약 시)' },
      { key: 'buying', title: '🏠 주택 구입자금 대출 (매매 계약 시)' }
    ];

    categories.forEach(category => {
      if (targetCat !== 'all' && targetCat !== category.key) return;

      const items = LOANS_DB.filter(item => item.cat === category.key);
      if (items.length === 0) return;

      const groupHeader = document.createElement('div');
      groupHeader.className = 'prof-cat-group-header';
      groupHeader.innerHTML = `<h3>${category.title}</h3>`;
      container.appendChild(groupHeader);

      items.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = `collapsible-card ${idx === 0 ? 'open' : ''}`;
        card.setAttribute('data-cat', item.cat);
        card.innerHTML = `
          <div class="collapsible-card-header" onclick="this.parentElement.classList.toggle('open')">
            <div>
              <h4>${item.name}</h4>
              <p style="font-size:0.72rem; color:var(--text-sub); margin-top:2px;">${item.desc}</p>
            </div>
            <span class="score-status-badge green">🟢 안내</span>
          </div>
          <div class="collapsible-card-body">
            <div class="item-details-box">
              ${item.specs.map(s => `<div><label>${s.label}:</label><span>${s.val}</span></div>`).join('')}
            </div>
          </div>
        `;
        container.appendChild(card);
      });
    });
  }

  // BENEFIT DATABASE
  const BENEFITS_DB = [
    {
      id: 'rent_tax_deduct',
      cat: 'monthly',
      name: '월세 세액공제 (연말정산 환급)',
      desc: '매달 지출되는 고정 주거비 세액공제 혜택',
      specs: [
        { label: '혜택 내용', val: '1년간 낸 월세액(한도 1,000만 원)의 15%~17%를 연말정산 때 세금에서 직접 깎아 돌려받는다' },
        { label: '지원 대상', val: '총급여 8,000만 원 이하 무주택 세대주 (주말부부의 경우 부부가 각각 무주택 근로자라면 합산 공제 가능)' }
      ]
    },
    {
      id: 'youth_rent_cash',
      cat: 'monthly',
      name: '청년월세 특별지원 (현금 지급)',
      desc: '청년 무주택 세대 현금 지원 혜택',
      specs: [
        { label: '혜택 내용', val: '대출이 아니라 국가에서 매달 20만 원씩 최대 24개월 (총 480만 원) 동안 통장으로 월세를 입금한다.' },
        { label: '지원 대상', val: '만 19세~34세 이하, 부모와 따로 사는 무주택 청년 (소득, 재산 기준 충족 시)' }
      ]
    },
    {
      id: 'housing_benefit',
      cat: 'monthly',
      name: '주거급여 취약계층 지원',
      desc: '취약계층 및 청년 분리지급 월세지원 혜택',
      specs: [
        { label: '혜택 내용', val: '소득인정액이 기준 중위소득 48% 이하인 가구에게 매달 가구원수 및 지역별 기준에 따라 월세를 현금 지원한다.' },
        { label: '특징', val: '부모와 떨어져 사는 만 19세~29세 청년은 ‘청년 주거급여 분리지급’을 통해 부모와 별도로 주거비를 지원받을 수 있다.' }
      ]
    },
    {
      id: 'jeonse_tax_deduct',
      cat: 'jeonse',
      name: '전세자금대출 원리금 상환액 소득공제',
      desc: '전세 대출 원리금 상환액 세금 감면',
      specs: [
        { label: '혜택 내용', val: '시중은행이나 국가 버팀목 대출을 통해 전세 자금을 빌린 경우, 1년간 갚은 대출 원리금 상환액의 40%를 소득공제 받는다. (연간 한도 400만 원)' },
        { label: '지원 대상', val: '총급여 제한 없음, 무주택 세대주인 근로자' }
      ]
    },
    {
      id: 'jeonse_guarantee_fee',
      cat: 'jeonse',
      name: '지자체 전세보증금 반환보증료 지원',
      desc: '전세사기 예방 보증료 환급 지원',
      specs: [
        { label: '혜택 내용', val: '전세사기 예방을 위해 가입하는 ‘전세보증금 반환보증(HUG 등)’의 보증료를 국가나 지자체가 최대 30만 원까지 전액 또는 일부 환급해준다.' },
        { label: '지원 대상', val: '청년 및 신혼부부, 저소득층 등 지자체별 조건 상이' }
      ]
    },
    {
      id: 'first_buyer_tax',
      cat: 'buying',
      name: '생애최초 주택 구입 취득세 감면',
      desc: '처음 주택 구입 시 취득세 감면',
      specs: [
        { label: '혜택 내용', val: '태어나서 처음으로 집을 살 때, 취득가액 12억 원 이하 주택이라면 취득세를 최대 200만 원까지 감면해준다.' },
        { label: '지원 대상', val: '소득 제한 없이 생애 최초 주택을 구입하는 세대주 및 세대원' }
      ]
    },
    {
      id: 'long_mortgage_tax',
      cat: 'buying',
      name: '장기주택저당차입금 이자상환액 소득공제',
      desc: '주택담보대출 이자 지불액 연말정산 소득공제',
      specs: [
        { label: '혜택 내용', val: '주택담보대출을 받아 집을 샀을 때, 대출금에 대해 매년 지불한 이자 금액을 소득 공제하여 연말정산 때 세금을 돌려받습니다. (대출 만기 및 고정금리 여부에 따라 공제 한도 차등)' },
        { label: '지원 대상', val: '무주택 또는 1주택 세대주, 취득 당시 주택 기준시가 6억 원 이하' }
      ]
    },
    {
      id: 'house_1_tax_free',
      cat: 'buying',
      name: '1세대 1주택 양도소득세 비과세',
      desc: '주택 양도차익 비과세 혜택',
      specs: [
        { label: '혜택 내용', val: '향후 집을 팔 때 양도차익(이익)이 발생하더라도, 12억 원 이하까지는 세금을 내지 않는 가장 큰 혜택' },
        { label: '지원 대상', val: '1세대가 1주택을 보유하고 2년 이상 보유(일부 규제지역은 2년 거주 포함) 요건을 채웠을 때' }
      ]
    }
  ];

  function renderBenefits(catFilter) {
    const container = document.getElementById('benefit-cards-container');
    if (!container) return;
    container.innerHTML = '';

    const targetCat = (typeof catFilter === 'string' && catFilter) ? catFilter : 'all';

    const categories = [
      { key: 'monthly', title: '💵 1. 월세 혜택' },
      { key: 'jeonse', title: '🔑 2. 전세 혜택' },
      { key: 'buying', title: '🏠 3. 매매 혜택' }
    ];

    categories.forEach(category => {
      if (targetCat !== 'all' && targetCat !== category.key) return;

      const items = BENEFITS_DB.filter(item => item.cat === category.key);
      if (items.length === 0) return;

      const groupHeader = document.createElement('div');
      groupHeader.className = 'prof-cat-group-header';
      groupHeader.innerHTML = `<h3>${category.title}</h3>`;
      container.appendChild(groupHeader);

      items.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = `collapsible-card ${idx === 0 ? 'open' : ''}`;
        card.setAttribute('data-cat', item.cat);
        card.innerHTML = `
          <div class="collapsible-card-header" onclick="this.parentElement.classList.toggle('open')">
            <div>
              <h4>${item.name}</h4>
              <p style="font-size:0.72rem; color:var(--text-sub); margin-top:2px;">${item.desc}</p>
            </div>
            <span class="score-status-badge green">🟢 혜택 대상</span>
          </div>
          <div class="collapsible-card-body">
            <div class="item-details-box">
              ${item.specs.map(s => `<div><label>${s.label}:</label><span>${s.val}</span></div>`).join('')}
            </div>
          </div>
        `;
        container.appendChild(card);
      });
    });
  }

  function updateEditAgeCalc() {
    const birthVal = document.getElementById('edit-prof-birth')?.value;
    const age = calculateInternationalAge(birthVal);
    const tag = document.getElementById('edit-calc-age-tag');
    if (tag) tag.textContent = `만 ${age}세`;
  }
  function updateOnboardAgeCalc() {
    const birthVal = document.getElementById('onboard-prof-birth')?.value;
    const age = calculateInternationalAge(birthVal);
    const tag = document.getElementById('onboard-calc-age-tag');
    if (tag) tag.textContent = `만 ${age}세`;
  }
  window.updateEditAgeCalc = updateEditAgeCalc;
  window.updateOnboardAgeCalc = updateOnboardAgeCalc;

  function renderProfileView() {
    const activeSession = JSON.parse(localStorage.getItem('zipgigi_active_user') || 'null');
    const u = activeSession || state.user || { name: '홍길동', birthdate: '1999-01-15', age: 27, isHead: true, income: 3200, jobText: '직장인 (중소기업)', marriage: 'single' };
    state.user = u;

    const calcAge = calculateInternationalAge(u.birthdate || u.birth || '1999-01-15');
    u.age = calcAge;

    const nameEl = document.getElementById('prof-disp-name');
    const detailsEl = document.getElementById('prof-disp-details');

    if (nameEl) nameEl.textContent = `${u.name} 님`;
    if (detailsEl) detailsEl.textContent = `만 ${calcAge}세 · ${u.isHead ? '세대주' : '세대원'} · 소득 ${u.income || 3200}만원 · ${u.jobText || '직장인'}`;

    renderLoans('all');
    renderBenefits('all');
  }

  window.renderProfileView = renderProfileView;
  window.renderLoans = renderLoans;
  window.renderBenefits = renderBenefits;

  window.filterLoans = function(cat) {
    document.querySelectorAll('#prof-sub-loans [data-loan-cat]').forEach(c => {
      if (c.getAttribute('data-loan-cat') === cat) c.classList.add('active');
      else c.classList.remove('active');
    });
    renderLoans(cat);
  };

  window.filterBenefits = function(cat) {
    document.querySelectorAll('#prof-sub-benefits [data-benefit-cat]').forEach(c => {
      if (c.getAttribute('data-benefit-cat') === cat) c.classList.add('active');
      else c.classList.remove('active');
    });
    renderBenefits(cat);
  };

  // --- EDIT PROFILE MODAL ENGINE ---
  const modalEditProfile = document.getElementById('modal-edit-profile');
  const btnEditProfileModal = document.getElementById('btn-edit-profile-modal');
  const btnCloseEditProfile = document.getElementById('btn-close-edit-profile');
  const formEditProfile = document.getElementById('form-edit-profile');

  const editProfName = document.getElementById('edit-prof-name');
  const editProfBirth = document.getElementById('edit-prof-birth');
  const editProfHead = document.getElementById('edit-prof-head');
  const editProfIncome = document.getElementById('edit-prof-income');
  const editProfJob = document.getElementById('edit-prof-job');

  if (editProfBirth) {
    editProfBirth.addEventListener('input', updateEditAgeCalc);
    editProfBirth.addEventListener('change', updateEditAgeCalc);
  }

  window.openEditProfileModal = function() {
    const modal = document.getElementById('modal-edit-profile');
    const u = state.user || JSON.parse(localStorage.getItem('zipgigi_active_user') || '{}') || { name: '홍길동', birthdate: '1999-01-15', age: 27, isHead: true, income: 3200, jobText: '직장인' };
    
    const editProfName = document.getElementById('edit-prof-name');
    const editProfBirth = document.getElementById('edit-prof-birth');
    const editProfHead = document.getElementById('edit-prof-head');
    const editProfIncome = document.getElementById('edit-prof-income');
    const editProfJob = document.getElementById('edit-prof-job');

    if (editProfName) editProfName.value = u.name || '';
    if (editProfBirth) editProfBirth.value = u.birthdate || u.birth || '1999-01-15';
    if (editProfHead) editProfHead.value = u.isHead !== false ? 'true' : 'false';
    if (editProfIncome) editProfIncome.value = u.income || 3200;
    if (editProfJob) editProfJob.value = u.jobText || '직장인 (중소기업)';

    if (window.updateEditAgeCalc) window.updateEditAgeCalc();

    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      modal.style.pointerEvents = 'auto';
    }
  };

  if (btnEditProfileModal) {
    btnEditProfileModal.addEventListener('click', () => window.openEditProfileModal());
  }

  window.handleEditProfileSubmit = function(e) {
    if (e) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
    }
    try {
      const nameEl = document.getElementById('edit-prof-name');
      const birthEl = document.getElementById('edit-prof-birth');
      const headEl = document.getElementById('edit-prof-head');
      const incomeEl = document.getElementById('edit-prof-income');
      const jobEl = document.getElementById('edit-prof-job');

      const updatedName = nameEl ? (nameEl.value.trim() || '사용자') : '사용자';
      const updatedBirth = birthEl ? (birthEl.value || '1999-01-15') : '1999-01-15';
      const updatedAge = calculateInternationalAge(updatedBirth);
      const updatedIsHead = headEl ? (headEl.value === 'true') : true;
      const updatedIncome = incomeEl ? (parseInt(incomeEl.value, 10) || 3200) : 3200;
      const updatedJob = jobEl ? (jobEl.value.trim() || '직장인') : '직장인';

      const currentUser = JSON.parse(localStorage.getItem('zipgigi_active_user') || '{}');
      const newUserData = {
        ...currentUser,
        name: updatedName,
        birthdate: updatedBirth,
        age: updatedAge,
        isHead: updatedIsHead,
        income: updatedIncome,
        jobText: updatedJob
      };

      localStorage.setItem('zipgigi_active_user', JSON.stringify(newUserData));
      if (typeof state !== 'undefined') state.user = newUserData;
      if (typeof saveAccountData === 'function') saveAccountData();

      // Immediately hide modal
      const modal = document.getElementById('modal-edit-profile');
      if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
        modal.style.pointerEvents = 'none';
      }

      // Directly update profile card UI text
      const nameDisplay = document.getElementById('prof-disp-name');
      const detailsDisplay = document.getElementById('prof-disp-details');
      if (nameDisplay) nameDisplay.textContent = `${updatedName} 님`;
      if (detailsDisplay) detailsDisplay.textContent = `만 ${updatedAge}세 · ${updatedIsHead ? '세대주' : '세대원'} · 소득 ${updatedIncome}만원 · ${updatedJob}`;

      if (typeof renderProfileView === 'function') renderProfileView();
      if (typeof updateAuthHeaderUI === 'function') updateAuthHeaderUI();
      if (typeof showToast === 'function') showToast('✨ 회원정보가 성공적으로 수정되었습니다!');
    } catch (err) {
      console.error('handleEditProfileSubmit exception:', err);
      const modal = document.getElementById('modal-edit-profile');
      if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
      }
    }
  };

  if (formEditProfile) {
    formEditProfile.addEventListener('submit', (e) => window.handleEditProfileSubmit(e));
  }

  // Filter chips listeners
  document.querySelectorAll('[data-loan-cat]').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-loan-cat]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      renderLoans(chip.getAttribute('data-loan-cat'));
    });
  });

  document.querySelectorAll('[data-benefit-cat]').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-benefit-cat]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      renderBenefits(chip.getAttribute('data-benefit-cat'));
    });
  });


  // --- MODAL GLOSSARY ---
  const modalGlossary = document.getElementById('modal-glossary');
  const btnGlossary = document.getElementById('btn-glossary-modal');
  const btnCloseGlossary = document.getElementById('btn-close-glossary');

  if (btnGlossary && modalGlossary) {
    btnGlossary.addEventListener('click', () => {
      modalGlossary.classList.remove('hidden');
      renderGlossaryList();
    });
  }
  if (btnCloseGlossary && modalGlossary) {
    btnCloseGlossary.addEventListener('click', () => {
      modalGlossary.classList.add('hidden');
    });
  }

  const glossarySearch = document.getElementById('glossary-search');
  function renderGlossaryList(filter = '') {
    const listContainer = document.getElementById('glossary-list');
    if (!listContainer) return;
    listContainer.innerHTML = '';
    const searchKey = (filter || '').trim().toLowerCase();
    const db = window.GLOSSARY_DB || GLOSSARY_DB || [];
    const filtered = db.filter(g => 
      !searchKey || g.term.toLowerCase().includes(searchKey) || g.desc.toLowerCase().includes(searchKey)
    );

    if (filtered.length === 0) {
      listContainer.innerHTML = '<div style="padding:24px 10px; text-align:center; color:var(--text-sub); font-size:0.8rem;">🔍 검색어와 일치하는 부동산 용어가 없습니다.</div>';
      return;
    }

    filtered.forEach(g => {
      const item = document.createElement('div');
      item.style.padding = '10px 0';
      item.style.borderBottom = '1px solid var(--border-color)';
      item.innerHTML = `<h5 style="color:var(--primary); font-size:0.85rem; font-weight:700; margin-bottom:4px;">${g.term}</h5><p style="font-size:0.78rem; color:var(--text-sub); line-height:1.45; white-space:pre-line;">${g.desc.replace(/\n/g, '<br>')}</p>`;
      listContainer.appendChild(item);
    });
  }

  if (glossarySearch) {
    glossarySearch.addEventListener('input', (e) => renderGlossaryList(e.target.value.trim()));
  }

  window.renderGlossaryList = renderGlossaryList;

  // --- TOAST ---
  function showToast(msg) {
    const toast = document.getElementById('toast-msg');
    if (!toast) return;
    const textEl = document.getElementById('toast-text');
    if (textEl) textEl.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2200);
  }

  // --- TUTORIAL CAROUSEL CONTROLLER ---
  const modalTutorial = document.getElementById('modal-tutorial');
  const btnTutorialModal = document.getElementById('btn-tutorial-modal');
  const btnCloseTutorial = document.getElementById('btn-close-tutorial');
  const btnTutPrev = document.getElementById('btn-tut-prev');
  const btnTutNext = document.getElementById('btn-tut-next');
  const btnTutStart = document.getElementById('btn-tut-start');
  const tutStepBadge = document.getElementById('tut-step-badge');

  let currentTutSlide = 1;
  const totalTutSlides = 3;

  function updateTutorialSlide(slideNum) {
    currentTutSlide = slideNum;
    if (tutStepBadge) tutStepBadge.textContent = `${currentTutSlide} / ${totalTutSlides}`;

    document.querySelectorAll('.tut-slide').forEach(s => {
      s.classList.toggle('active', Number(s.getAttribute('data-tut-slide')) === currentTutSlide);
    });

    document.querySelectorAll('.tut-dots .dot').forEach(d => {
      d.classList.toggle('active', Number(d.getAttribute('data-dot')) === currentTutSlide);
    });

    if (btnTutPrev) {
      if (currentTutSlide === 1) btnTutPrev.classList.add('hidden');
      else btnTutPrev.classList.remove('hidden');
    }

    if (btnTutNext && btnTutStart) {
      if (currentTutSlide === totalTutSlides) {
        btnTutNext.classList.add('hidden');
        btnTutStart.classList.remove('hidden');
      } else {
        btnTutNext.classList.remove('hidden');
        btnTutStart.classList.add('hidden');
      }
    }
  }

  if (btnTutorialModal && modalTutorial) {
    btnTutorialModal.addEventListener('click', () => {
      updateTutorialSlide(1);
      modalTutorial.classList.remove('hidden');
    });
  }

  if (btnCloseTutorial && modalTutorial) {
    btnCloseTutorial.addEventListener('click', () => {
      modalTutorial.classList.add('hidden');
    });
  }

  if (btnTutNext) {
    btnTutNext.addEventListener('click', () => {
      if (currentTutSlide < totalTutSlides) {
        updateTutorialSlide(currentTutSlide + 1);
      }
    });
  }

  if (btnTutPrev) {
    btnTutPrev.addEventListener('click', () => {
      if (currentTutSlide > 1) {
        updateTutorialSlide(currentTutSlide - 1);
      }
    });
  }

  if (btnTutStart && modalTutorial) {
    btnTutStart.addEventListener('click', () => {
      modalTutorial.classList.add('hidden');
      localStorage.setItem('zipgigi_tutorial_seen', 'true');
      showToast('🛡️ 집피지기 부동산 안심 계약 서비스 시작!');
    });
  }

  // --- SUPABASE CLOUD DATABASE CONFIGURATION ---
  const SUPABASE_URL = 'https://jterkfiskoevvlvpavjc.supabase.co';
  let SUPABASE_KEY = 'sb_publishable_Tsvkt8K4L4v-qOKNk2-fNQ_3EdYM';
  let supabaseClient = null;

  if (window.supabase && SUPABASE_URL) {
    try {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      console.log('Supabase Cloud Database Client Initialized:', SUPABASE_URL);
    } catch (e) {
      console.warn('Supabase init warning:', e);
    }
  }

  // --- AUTH & SOCIAL LOGIN ENGINE ---
  const modalAuth = document.getElementById('modal-auth');
  const btnLoginModal = document.getElementById('btn-login-modal');
  const btnCloseAuth = document.getElementById('btn-close-auth');
  const userHeaderName = document.getElementById('user-header-name');

  const tabAuthLogin = document.getElementById('tab-auth-login');
  const tabAuthSignup = document.getElementById('tab-auth-signup');
  const formAuth = document.getElementById('form-auth');
  const authEmail = document.getElementById('auth-email');
  const authPassword = document.getElementById('auth-password');
  const authName = document.getElementById('auth-name');
  const groupAuthName = document.getElementById('group-auth-name');
  const btnSubmitAuth = document.getElementById('btn-submit-auth');
  const authModalTitle = document.getElementById('auth-modal-title');

  const btnKakaoLogin = document.getElementById('btn-kakao-login');
  const btnNaverLogin = document.getElementById('btn-naver-login');
  const btnProfLogout = document.getElementById('btn-prof-logout');

  let authMode = 'login'; // 'login' | 'signup'

  function updateAuthHeaderUI() {
    const currentUser = JSON.parse(localStorage.getItem('zipgigi_active_user') || 'null');
    if (currentUser) {
      state.user.name = currentUser.name || '사용자';
      state.user.email = currentUser.email;
      if (userHeaderName) userHeaderName.textContent = currentUser.name || '내 계정';
    } else {
      if (userHeaderName) userHeaderName.textContent = '로그인';
    }
  }

  if (btnLoginModal && modalAuth) {
    btnLoginModal.addEventListener('click', () => {
      const currentUser = JSON.parse(localStorage.getItem('zipgigi_active_user') || 'null');
      if (currentUser) {
        if (confirm(`'${currentUser.name || currentUser.email}' 님으로 로그인되어 있습니다. 로그아웃하시겠습니까?`)) {
          localStorage.removeItem('zipgigi_active_user');
          updateAuthHeaderUI();
          renderProfileView();
          showToast('로그아웃되었습니다.');
        }
      } else {
        modalAuth.classList.remove('hidden');
      }
    });
  }

  if (btnCloseAuth && modalAuth) {
    btnCloseAuth.addEventListener('click', () => modalAuth.classList.add('hidden'));
  }

  if (tabAuthLogin && tabAuthSignup) {
    tabAuthLogin.addEventListener('click', () => {
      authMode = 'login';
      tabAuthLogin.classList.add('active');
      tabAuthSignup.classList.remove('active');
      if (groupAuthName) groupAuthName.classList.add('hidden');
      if (btnSubmitAuth) btnSubmitAuth.textContent = '로그인하기';
      if (authModalTitle) authModalTitle.textContent = '🔐 개인 주거 아카이브 로그인';
    });

    tabAuthSignup.addEventListener('click', () => {
      authMode = 'signup';
      tabAuthSignup.classList.add('active');
      tabAuthLogin.classList.remove('active');
      if (groupAuthName) groupAuthName.classList.remove('hidden');
      if (btnSubmitAuth) btnSubmitAuth.textContent = '회원가입 완료하기';
      if (authModalTitle) authModalTitle.textContent = '📝 개인 주거 아카이브 회원가입';
    });
  }

  if (formAuth) {
    formAuth.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = authEmail?.value.trim();
      const password = authPassword?.value.trim();
      const name = authName?.value.trim() || email.split('@')[0];

      if (!email || !password) {
        showToast('이메일과 비밀번호를 입력해주세요.');
        return;
      }

      const usersDB = getUsersDB();

      if (authMode === 'signup') {
        const exist = usersDB.find(u => u.email === email);
        if (exist) {
          showToast('이미 가입된 이메일 주소입니다.');
          return;
        }
        const newUser = { email, password, name, age: 26, isHead: true, income: 3200, jobText: '직장인' };
        usersDB.push(newUser);
        saveUsersDB(usersDB);
        localStorage.setItem('zipgigi_active_user', JSON.stringify(newUser));
        showToast(`🎉 ${name} 님 회원가입이 완료되었습니다!`);
      } else {
        const user = usersDB.find(u => u.email === email && u.password === password);
        if (!user) {
          showToast('이메일 또는 비밀번호가 일치하지 않습니다.');
          return;
        }
        localStorage.setItem('zipgigi_active_user', JSON.stringify(user));
        showToast(`✨ ${user.name || name} 님 환영합니다!`);
      }

      if (modalAuth) modalAuth.classList.add('hidden');
      updateAuthHeaderUI();
      renderProfileView();
    });
  }

  if (btnKakaoLogin) {
    btnKakaoLogin.addEventListener('click', (e) => window.handleKakaoOAuth(e));
  }

  if (btnNaverLogin) {
    btnNaverLogin.addEventListener('click', (e) => window.handleNaverOAuth(e));
  }

  // --- ONBOARDING AUTH LANDING SCREEN ENGINE ---
  const authLandingScreen = document.getElementById('auth-landing-screen');
  const mainAppShell = document.getElementById('main-app-shell');

  const landingTabLogin = document.getElementById('landing-tab-login');
  const landingTabSignup = document.getElementById('landing-tab-signup');
  const landingFormAuth = document.getElementById('landing-form-auth');
  const landingAuthEmail = document.getElementById('landing-auth-email');
  const landingAuthPassword = document.getElementById('landing-auth-password');
  const landingAuthName = document.getElementById('landing-auth-name');
  const landingGroupName = document.getElementById('landing-group-name');
  const landingBtnSubmit = document.getElementById('landing-btn-submit');
  const landingBtnKakao = document.getElementById('landing-btn-kakao');
  const landingBtnNaver = document.getElementById('landing-btn-naver');
  const btnGuestBypass = document.getElementById('btn-guest-bypass');

  // --- RANDOM HOUSING NICKNAME GENERATOR ---
  function generateUniqueHousingNickname() {
    const prefixes = [
      '행복한', '안심하는', '슬기로운', '당당한', '따뜻한',
      '보호하는', '똑똑한', '든든한', '자유로운', '희망찬',
      '지혜로운', '소중한', '밝은', '쾌적한', '포근한'
    ];
    const nouns = [
      '자취러', '세입자', '집킴이', '내집마련가', '임차인',
      '하우스키퍼', '주거탐험가', '보증금수호자', '안심가이더', '아카이버'
    ];

    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
    const randomNumber = Math.floor(100 + Math.random() * 900);

    return `${randomPrefix}${randomNoun}${randomNumber}`;
  }

  function enterMainAppShell(user) {
    if (!user) {
      user = { email: 'guest@zipgigi.com', name: generateUniqueHousingNickname(), isSocial: false };
    }

    loadAccountData(user);

    if (!state.user.name || state.user.name.includes('회원') || state.user.name === '사용자') {
      state.user.name = generateUniqueHousingNickname();
    }

    state.user.hasConfiguredProfile = true;
    saveAccountData();

    // 1. Force hide landing screen
    const landing = document.getElementById('auth-landing-screen');
    if (landing) {
      landing.classList.add('hidden');
      landing.style.display = 'none';
      landing.style.pointerEvents = 'none';
    }

    // 2. Force show main app shell
    const appShell = document.getElementById('main-app-shell');
    if (appShell) {
      appShell.classList.remove('hidden');
      appShell.style.display = 'flex';
      appShell.style.pointerEvents = 'auto';
    }

    // 3. Force hide all modal overlays on initial shell enter so no overlay blocks clicks
    document.querySelectorAll('.modal-overlay').forEach(m => {
      m.classList.add('hidden');
      m.style.display = 'none';
      m.style.pointerEvents = 'none';
    });

    updateAuthHeaderUI();
    renderProfileView();
    renderPropertyTabs();
    renderActivePropertyDetails();
    renderRoadmapSteps(state.contractType || 'monthly');
  }

  window.enterMainAppShell = enterMainAppShell;

  // --- ONBOARDING INITIAL PROFILE SETUP ENGINE ---
  const modalOnboardingProfile = document.getElementById('modal-onboarding-profile');
  const formOnboardingProfile = document.getElementById('form-onboarding-profile');
  const onboardProfName = document.getElementById('onboard-prof-name');
  const onboardProfAge = document.getElementById('onboard-prof-age');
  const onboardProfHead = document.getElementById('onboard-prof-head');
  const onboardProfIncome = document.getElementById('onboard-prof-income');
  const onboardProfJob = document.getElementById('onboard-prof-job');

  window.generateUniqueHousingNickname = generateUniqueHousingNickname;

  function generateRandomNameEdit() {
    const editInput = document.getElementById('edit-prof-name');
    if (editInput) {
      editInput.value = generateUniqueHousingNickname();
      showToast('🎲 랜덤 주거 닉네임이 생성되었습니다!');
    }
  }

  function generateRandomNameOnboard() {
    const onboardInput = document.getElementById('onboard-prof-name');
    if (onboardInput) {
      onboardInput.value = generateUniqueHousingNickname();
      showToast('🎲 랜덤 주거 닉네임이 생성되었습니다!');
    }
  }

  window.generateRandomNameEdit = generateRandomNameEdit;
  window.generateRandomNameOnboard = generateRandomNameOnboard;

  if (btnGenRandomNameOnboard) {
    btnGenRandomNameOnboard.addEventListener('click', generateRandomNameOnboard);
  }

  if (btnGenRandomNameEdit) {
    btnGenRandomNameEdit.addEventListener('click', generateRandomNameEdit);
  }

  const onboardProfBirth = document.getElementById('onboard-prof-birth');

  if (onboardProfBirth) {
    onboardProfBirth.addEventListener('input', updateOnboardAgeCalc);
    onboardProfBirth.addEventListener('change', updateOnboardAgeCalc);
  }

  function checkAndTriggerOnboardingProfile(user) {
    if (!user) return;
    if (!user.hasConfiguredProfile && modalOnboardingProfile) {
      const initialNickname = (!user.name || user.name.includes('회원')) ? generateUniqueHousingNickname() : user.name;
      user.name = initialNickname;
      localStorage.setItem('zipgigi_active_user', JSON.stringify(user));

      if (onboardProfName) onboardProfName.value = initialNickname;
      if (onboardProfBirth) onboardProfBirth.value = user.birthdate || user.birth || '1999-01-15';
      if (onboardProfHead) onboardProfHead.value = user.isHead !== false ? 'true' : 'false';
      if (onboardProfIncome) onboardProfIncome.value = user.income || 3200;
      if (onboardProfJob) onboardProfJob.value = user.jobText || '직장인';

      updateOnboardAgeCalc();
      modalOnboardingProfile.classList.remove('hidden');
    }
  }

  if (formOnboardingProfile) {
    formOnboardingProfile.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = onboardProfName?.value.trim() || generateUniqueHousingNickname();
      const birthdate = onboardProfBirth?.value || '1999-01-15';
      const age = calculateInternationalAge(birthdate);
      const isHead = onboardProfHead?.value === 'true';
      const income = parseInt(onboardProfIncome?.value, 10) || 3200;
      const jobText = onboardProfJob?.value.trim() || '직장인';

      const currentUser = JSON.parse(localStorage.getItem('zipgigi_active_user') || '{}');
      const updatedUser = {
        ...currentUser,
        name,
        birthdate,
        age,
        isHead,
        income,
        jobText,
        hasConfiguredProfile: true
      };

      localStorage.setItem('zipgigi_active_user', JSON.stringify(updatedUser));
      state.user = updatedUser;
      saveAccountData();

      if (modalOnboardingProfile) modalOnboardingProfile.classList.add('hidden');
      renderProfileView();
      updateAuthHeaderUI();
      showToast(`🎉 ${name} 님 맞춤 프로필 설정 완료!`);
    });
  }

  window.switchLandingTab = function(mode) {
    landingAuthMode = mode;
    const tabLogin = document.getElementById('landing-tab-login');
    const tabSignup = document.getElementById('landing-tab-signup');
    const grpName = document.getElementById('landing-group-name');
    const btnSubmit = document.getElementById('landing-btn-submit');

    if (mode === 'login') {
      if (tabLogin) tabLogin.classList.add('active');
      if (tabSignup) tabSignup.classList.remove('active');
      if (grpName) grpName.classList.add('hidden');
      if (btnSubmit) btnSubmit.textContent = '로그인하고 시작하기 🚀';
    } else {
      if (tabSignup) tabSignup.classList.add('active');
      if (tabLogin) tabLogin.classList.remove('active');
      if (grpName) grpName.classList.remove('hidden');
      if (btnSubmit) btnSubmit.textContent = '회원가입 완료하고 시작하기 🚀';
    }
  };

  window.handleKakaoOAuth = function(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const targetRedirect = window.location.origin;
    const kakaoAuthUrl = `https://kauth.kakao.com/oauth/authorize?client_id=76e99ac4ae1e3065e089dc77f3a84494&redirect_uri=${encodeURIComponent(targetRedirect)}&response_type=code`;

    showToast('💬 카카오 로그인 화면으로 이동합니다...');
    window.location.href = kakaoAuthUrl;
  };

  window.handleLogout = function() {
    localStorage.removeItem('zipgigi_active_user');
    state.user = { name: '', age: 26, isHead: true, income: 3200, jobText: '직장인', hasConfiguredProfile: false };
    
    const landing = document.getElementById('auth-landing-screen');
    const appShell = document.getElementById('main-app-shell');
    
    if (appShell) {
      appShell.classList.add('hidden');
      appShell.style.display = 'none';
    }
    if (landing) {
      landing.classList.remove('hidden');
      landing.style.display = 'flex';
      landing.style.pointerEvents = 'auto';
    }
    updateAuthHeaderUI();
    showToast('👋 성공적으로 로그아웃되었습니다.');
  };

  window.handleNaverOAuth = function(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const naverUser = { email: 'naver_user@zipgigi.com', name: '네이버 회원', isSocial: true };
    localStorage.setItem('zipgigi_active_user', JSON.stringify(naverUser));
    showToast('🎉 로그인 성공!');
    enterMainAppShell(naverUser);
  };

  window.handleGuestBypass = function(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    showToast('🚀 게스트 모드로 서비스를 둘러봅니다.');
    enterMainAppShell(null);
  };

  window.handleEmailAuth = function(e) {
    if (e) e.preventDefault();
    const email = landingAuthEmail?.value.trim();
    const password = landingAuthPassword?.value.trim();
    const name = landingAuthName?.value.trim() || (email ? email.split('@')[0] : '사용자');

    if (!email || !password) {
      showToast('이메일과 비밀번호를 입력해주세요.');
      return;
    }

    const usersDB = getUsersDB();

    if (landingAuthMode === 'signup') {
      const exist = usersDB.find(u => u.email === email);
      if (exist) {
        showToast('이미 가입된 이메일 주소입니다.');
        return;
      }
      const newUser = { email, password, name, age: 26, isHead: true, income: 3200, jobText: '직장인' };
      usersDB.push(newUser);
      saveUsersDB(usersDB);
      showToast(`🎉 ${name} 님 회원가입 완료!`);
      enterMainAppShell(newUser);
    } else {
      const user = usersDB.find(u => u.email === email && u.password === password);
      if (!user) {
        showToast('이메일 또는 비밀번호가 일치하지 않습니다.');
        return;
      }
      showToast('🎉 로그인 성공!');
      enterMainAppShell(user);
    }
  };

  if (landingTabLogin && landingTabSignup) {
    landingTabLogin.addEventListener('click', () => window.switchLandingTab('login'));
    landingTabSignup.addEventListener('click', () => window.switchLandingTab('signup'));
  }

  if (landingBtnKakao) {
    landingBtnKakao.addEventListener('click', (e) => window.handleKakaoOAuth(e));
  }

  if (landingBtnNaver) {
    landingBtnNaver.addEventListener('click', (e) => window.handleNaverOAuth(e));
  }

  if (landingFormAuth) {
    landingFormAuth.addEventListener('submit', (e) => window.handleEmailAuth(e));
  }

  const KAKAO_REST_API_KEY = '76e99ac4ae1e3065e089dc77f3a84494';

  function handleKakaoOAuth(e) {
    window.handleKakaoOAuth(e);
  }

  // --- INSTANT KAKAO OAUTH CALLBACK ENGINE ---
  async function checkKakaoOAuthCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    if (!code) return;

    let savedUser = null;
    try {
      savedUser = JSON.parse(localStorage.getItem('zipgigi_active_user') || 'null');
    } catch(e) {}

    const defaultName = (savedUser && savedUser.name && !savedUser.name.includes('회원') && savedUser.name !== '사용자') ? savedUser.name : generateUniqueHousingNickname();
    const kakaoUser = savedUser || { email: 'kakao_user@zipgigi.com', name: defaultName, isSocial: true };
    localStorage.setItem('zipgigi_active_user', JSON.stringify(kakaoUser));

    window.history.replaceState({}, document.title, window.location.pathname);
    enterMainAppShell(kakaoUser);
    showToast('🎉 카카오 로그인 성공!');

    try {
      const redirectUri = window.location.origin;
      const res = await fetch('/api/kakao-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, redirectUri })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.name) {
          const updatedKakaoUser = {
            ...kakaoUser,
            email: data.email || kakaoUser.email,
            name: data.name,
            profileImage: data.profileImage
          };
          localStorage.setItem('zipgigi_active_user', JSON.stringify(updatedKakaoUser));
          state.user.name = data.name;
          saveAccountData();
          renderProfileView();
          updateAuthHeaderUI();
        }
      }
    } catch (err) {
      console.warn('Background Kakao profile sync notice:', err);
    }
  }

  checkKakaoOAuthCallback();

  function handleNaverOAuth() {
    const naverUser = { email: 'naver_user@zipgigi.com', name: '네이버 회원', isSocial: true };
    localStorage.setItem('zipgigi_active_user', JSON.stringify(naverUser));
    showToast('🎉 로그인 성공!');
    enterMainAppShell(naverUser);
  }

  if (btnKakaoLogin) btnKakaoLogin.addEventListener('click', handleKakaoOAuth);
  if (landingBtnKakao) landingBtnKakao.addEventListener('click', handleKakaoOAuth);

  if (btnNaverLogin) btnNaverLogin.addEventListener('click', handleNaverOAuth);
  if (landingBtnNaver) landingBtnNaver.addEventListener('click', handleNaverOAuth);

  if (btnGuestBypass) {
    btnGuestBypass.addEventListener('click', () => {
      showToast('🚀 게스트 모드로 서비스를 둘러봅니다.');
      enterMainAppShell(null);
    });
  }

  if (btnProfLogout) {
    btnProfLogout.addEventListener('click', () => {
      localStorage.removeItem('zipgigi_active_user');
      if (mainAppShell) mainAppShell.classList.add('hidden');
      if (authLandingScreen) authLandingScreen.classList.remove('hidden');
      showToast('로그아웃되어 인트로 로그인 화면으로 이동합니다.');
    });
  }

  if (btnLoginModal) {
    btnLoginModal.addEventListener('click', () => {
      localStorage.removeItem('zipgigi_active_user');
      if (mainAppShell) mainAppShell.classList.add('hidden');
      if (authLandingScreen) authLandingScreen.classList.remove('hidden');
      showToast('로그아웃되었습니다.');
    });
  }

  window.openModal = function(modalId) {
    const m = document.getElementById(modalId);
    if (m) {
      m.classList.remove('hidden');
      m.style.display = 'flex';
      m.style.pointerEvents = 'auto';
    }
  };

  window.closeModal = function(modalId) {
    const m = document.getElementById(modalId);
    if (m) {
      m.classList.add('hidden');
      m.style.display = 'none';
      m.style.pointerEvents = 'none';
    }
  };

  // --- DELETE ACCOUNT ENGINE ---
  const modalDeleteAccount = document.getElementById('modal-delete-account');
  const btnDeleteAccountModal = document.getElementById('btn-delete-account-modal');
  const btnCloseDeleteAccount = document.getElementById('btn-close-delete-account');
  const btnCancelDeleteAccount = document.getElementById('btn-cancel-delete-account');
  const btnConfirmDeleteAccount = document.getElementById('btn-confirm-delete-account');

  if (btnDeleteAccountModal) {
    btnDeleteAccountModal.addEventListener('click', (e) => {
      e.preventDefault();
      window.openModal('modal-delete-account');
    });
  }

  function closeDeleteAccountModal() {
    window.closeModal('modal-delete-account');
  }

  if (btnCloseDeleteAccount) btnCloseDeleteAccount.addEventListener('click', closeDeleteAccountModal);
  if (btnCancelDeleteAccount) btnCancelDeleteAccount.addEventListener('click', closeDeleteAccountModal);

  function handleConfirmDeleteAccount() {
    const activeUser = state.user || JSON.parse(localStorage.getItem('zipgigi_active_user') || '{}');
    const accountKey = getAccountKey(activeUser);

    // 1. Delete account-scoped data completely
    localStorage.removeItem(`zipgigi_user_data_${accountKey}`);

    // 2. Clear active user session
    localStorage.removeItem('zipgigi_active_user');

    // 3. Reset internal app state
    state.user = { name: '', age: 26, isHead: true, income: 3200, jobText: '직장인', hasConfiguredProfile: false };
    state.properties = [
      {
        id: 1,
        name: '매물 1',
        address: '',
        features: '',
        photos: [],
        checklist: DEFAULT_CHECKLIST.map(item => ({ ...item, checked: false, memo: '' }))
      }
    ];
    state.calendarEvents = {};

    // 4. Hide delete modal and main app shell, show landing screen
    closeDeleteAccountModal();
    if (mainAppShell) {
      mainAppShell.classList.add('hidden');
      mainAppShell.style.display = 'none';
    }
    if (authLandingScreen) {
      authLandingScreen.classList.remove('hidden');
      authLandingScreen.style.display = 'flex';
      authLandingScreen.style.pointerEvents = 'auto';
    }

    showToast('👋 회원 탈퇴가 완료되었습니다. 모든 데이터가 영구 삭제되었습니다.');
  }

  if (btnConfirmDeleteAccount) {
    btnConfirmDeleteAccount.addEventListener('click', handleConfirmDeleteAccount);
  }

  window.handleConfirmDeleteAccount = handleConfirmDeleteAccount;

  // --- BETA NOTICE ENGINE ---
  function handleBetaConfirm() {
    window.closeModal('modal-beta-notice');
    const guestUser = { email: 'guest@zipgigi.com', name: '행복한자취러102', isSocial: false };
    localStorage.setItem('zipgigi_active_user', JSON.stringify(guestUser));
    enterMainAppShell(guestUser);
  }
  window.handleBetaConfirm = handleBetaConfirm;
  window.handleGuestBypass = handleBetaConfirm;

  // Check Kakao OAuth callback code or default landing display
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');

  if (code) {
    const u = { email: 'kakao_user@zipgigi.com', name: '홍길동 님', isSocial: true };
    localStorage.setItem('zipgigi_active_user', JSON.stringify(u));
    window.history.replaceState({}, document.title, window.location.pathname);
    enterMainAppShell(u);
  } else {
    // Always start at auth landing screen and show beta notice modal
    const landing = document.getElementById('auth-landing-screen');
    const appShell = document.getElementById('main-app-shell');
    if (appShell) {
      appShell.classList.add('hidden');
      appShell.style.display = 'none';
    }
    if (landing) {
      landing.classList.remove('hidden');
      landing.style.display = 'flex';
      landing.style.pointerEvents = 'auto';
    }
    setTimeout(() => {
      window.openModal('modal-beta-notice');
    }, 150);
  }

  // Initial renders
  renderRoadmapSteps('monthly');
  renderProfileView();
});
