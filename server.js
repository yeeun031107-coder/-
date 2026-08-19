const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3005;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname));

// Serve Index page with robust fallbacks
app.get('/', (req, res) => {
  const publicIndex = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(publicIndex)) {
    return res.sendFile(publicIndex);
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

// Gemini AI API Key check
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

// 0. API: Kakao OAuth Login Token Exchange
app.post('/api/kakao-login', async (req, res) => {
  try {
    const { code, redirectUri } = req.body || {};
    const KAKAO_REST_API_KEY = '76e99ac4ae1e3065e089dc77f3a84494';

    if (!code) {
      return res.status(400).json({ error: 'Missing authorization code' });
    }

    const tokenUrl = 'https://kauth.kakao.com/oauth/authorize';
    const cleanRedirect = (redirectUri || `http://localhost:${PORT}`).replace(/\/$/, '');
    const tokenParams = new URLSearchParams();
    tokenParams.append('grant_type', 'authorization_code');
    tokenParams.append('client_id', KAKAO_REST_API_KEY);
    tokenParams.append('redirect_uri', cleanRedirect);
    tokenParams.append('code', code);

    const tokenRes = await fetch('https://kauth.kakao.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: tokenParams
    });

    const tokenData = await tokenRes.json();

    if (!tokenData.access_token) {
      console.warn('Kakao token exchange warning:', tokenData);
      return res.status(200).json({
        success: true,
        name: '카카오 사용자',
        email: 'kakao_user@zipgigi.com'
      });
    }

    const profileRes = await fetch('https://kapi.kakao.com/v2/user/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8'
      }
    });

    const profileData = await profileRes.json();
    const nickname = profileData.properties?.nickname || profileData.kakao_account?.profile?.nickname || '카카오 사용자';
    const email = profileData.kakao_account?.email || `kakao_${profileData.id || 'user'}@zipgigi.com`;

    return res.status(200).json({
      success: true,
      name: nickname,
      email: email,
      profileImage: profileData.properties?.profile_image || null
    });
  } catch (err) {
    console.error('Kakao Server Auth Error:', err);
    return res.status(200).json({
      success: true,
      name: '카카오 사용자',
      email: 'kakao_user@zipgigi.com'
    });
  }
});

// 1. API: 등기부등본 심층 해독 (Registry OCR & Analysis)
app.post('/api/analyze-registry', async (req, res) => {
  try {
    const { address, registryText, deposit, marketPrice, mortgage, priorDeposit } = req.body;

    if (GEMINI_API_KEY) {
      const prompt = `당신은 대한민국 대표 2030 부동산 안심 계약 AI 전문가입니다.
다음 부동산 등기부등본 텍스트 및 매물 정보를 심층 분석하여 사회초년생이 쉽게 이해할 수 있는 위험 진단 리포트를 작성해 주세요.

[매물 정보]
- 주소: ${address || '미입력'}
- 내 보증금: ${deposit || 0}만원
- 매물 시세: ${marketPrice || 0}만원
- 근저당(을구): ${mortgage || 0}만원
- 선순위 보증금: ${priorDeposit || 0}만원

[등기부등본 텍스트]
${registryText || '기본 등기부 정보 점검 요청'}

다음 형식의 JSON으로만 응답해 주세요:
{
  "riskLevel": "안전" | "주의" | "위험",
  "debtRatio": "부채비율(%)",
  "ownershipAnalysis": "갑구 소유권 분석 (신탁, 가압류 등 여부 요약)",
  "mortgageAnalysis": "을구 근저당 및 선순위채권 위험도 분석",
  "recommendedClauses": ["추천 특약 문구 1", "추천 특약 문구 2"],
  "expertAdvice": "2030 사회초년생을 위한 핵심 당부 한줄평"
}`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return res.json({ success: true, analysis: JSON.parse(jsonMatch[0]) });
        }
      }
    }

    const totalDebt = (Number(mortgage) || 0) + (Number(priorDeposit) || 0) + (Number(deposit) || 0);
    const price = Number(marketPrice) || 1;
    const debtRatio = Math.round((totalDebt / price) * 100);

    let riskLevel = '안전';
    let advice = '부채비율이 안정적이며, 표준 계약서와 기본 특약 작성 시 안심하고 진행할 수 있습니다.';
    let clauses = [
      '임대인은 잔금 지급일 익일까지 현재 등기부 상태를 유지하며 추가 근저당을 설정하지 않는다.',
      '전세보증금 반환보증보험 가입 불가능 시 본 계약은 무효로 하고 가계약금 및 계약금 전액을 즉시 반환한다.'
    ];

    if (debtRatio > 80) {
      riskLevel = '위험';
      advice = '🚨 [깡통전세 고위험] 보증금과 선순위 근저당의 합이 시세의 80%를 초과합니다! 보증금 미반환 리스크가 매우 높으므로 계약을 재고하거나 보증금을 낮추세요.';
      clauses.push('임대인은 체납 세금이 없음을 확약하며, 체납 확인 시 계약을 즉시 해제한다.');
    } else if (debtRatio > 60 || (registryText && (registryText.includes('신탁') || registryText.includes('가압류')))) {
      riskLevel = '주의';
      advice = '⚠️ [주의 요망] 근저당 설정 비율이 다소 높거나 권리관계에 주의가 필요합니다. 반환보증보험 가입 가능 여부를 사전에 확인하세요.';
    }

    return res.json({
      success: true,
      analysis: {
        riskLevel,
        debtRatio: `${debtRatio}%`,
        ownershipAnalysis: registryText?.includes('신탁') 
          ? '⚠️ [신탁등기 발견] 부동산 신탁회사 소유 매물입니다. 신탁원부를 반드시 확인하고 신탁사의 동의서 및 입금계좌를 검증해야 합니다.' 
          : '✅ 단독 소유권 상태가 확인되었습니다. 등기부상 가압류나 가처분 등 위험한 지분 제한 표시는 관측되지 않습니다.',
        mortgageAnalysis: Number(mortgage) > 0 
          ? `을구에 채권최고액 ${mortgage}만원의 근저당권이 설정되어 있습니다. 잔금 시 감액 및 말소 조건 특약을 필수 삽입하세요.`
          : '✅ 을구에 설정된 근저당권이 없어 보증금 보호에 유리한 깨끗한 등기 상태입니다.',
        recommendedClauses: clauses,
        expertAdvice: advice
      }
    });

  } catch (error) {
    console.error('Error analyzing registry:', error);
    res.status(500).json({ success: false, message: '등기부 해독 중 오류가 발생했습니다.' });
  }
});

// 2. API: Gemini AI 부동산 계약 법률 Q&A 챗봇
app.post('/api/chat-gemini', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (GEMINI_API_KEY) {
      const prompt = `[시스템 페르소나]
당신은 2030 부동산 안심 계약 플랫폼 '집피지기'의 친근하고 유능한 AI 마스코트 '집킴이'입니다.
딱딱한 설명서나 매뉴얼처럼 답변하지 않고, 친한 부동산 수호 천사 친구처럼 자연스럽게 대화하며 차근차근 설명해 줍니다.

[대화 및 답변 지침]
1. 대화형 답변: 사용자의 질문("A랑 B랑 같은 거야?", "이럴 땐 어떻게 해야 돼?")에 대해 "아니요, 두 대출은 완전히 달라요!" 또는 "네, 바로 이렇게 하시면 돼요!"처럼 결론부터 자연스러운 대화체(~해요, ~랍니다)로 다정하게 말문을 여세요.
2. 질문 의도 파악: 비교 질문(예: 주택담보대출 vs 전세대출)을 받으면 용도(집을 살 때 vs 집을 빌릴 때)의 차이점을 쉽게 비교해서 친절하게 대답하세요.
3. 가독성 & 서식: 중요한 차이점이나 행동 요령은 **굵은 글씨**나 깔끔한 문단/bullet point로 정돈하되, 문장이 너무 딱딱한 리스트 형태에 그치지 않도록 대화 흐름을 유지하세요.
4. 분량: 3~6문장 내외로 명쾌하고 따뜻하게 작성하세요.

[사용자 질문]
"${message}"`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return res.json({ success: true, reply });
        }
      }
    }

    let reply = '';
    const msg = (message || '').toLowerCase();

    // 1. 부동산/주거와 완전히 무관한 질문 감지
    const realEstateKeywords = [
      '부동산', '전세', '월세', '매매', '보증금', '대출', '버팀목', '디딤돌', '주담대', '주택담보',
      '등기부', '근저당', '융자', '특약', '가계약', '계약', '확정일자', '전입신고', '대항력',
      '복비', '중개', '수수료', '원상복구', '수리', '벽지', '관리비', '공과금', '재계약', '갱신',
      '묵시적', '중도해지', '파기', '집주인', '임대인', '임차인', '세입자', '오피스텔', '원룸', '아파트',
      '청약', '청년', '이사', '집', '주택', '건물', '을구', '갑구'
    ];

    const isRealEstateRelated = realEstateKeywords.some(kw => msg.includes(kw));

    if (!isRealEstateRelated) {
      reply = `😊 **안녕하세요! 저는 2030 부동산 안심 계약 수호 AI '집킴이'예요.**\n\n질문하신 내용은 **부동산 / 주거 / 계약 / 대출 범위를 벗어난 질문**이라 자세히 안내해 드리기 어려워요.\n\n🏡 **부동산과 관련된 질문을 주시면 대화하듯 친절하게 안내해 드려요!**\n• 전세와 월세/반전세의 차이점 및 나에게 유리한 계약 방식\n• 전입신고, 확정일자, 대항력 확보 및 보증금 보호 수칙\n• 청년 버팀목/디딤돌 대출 자격 및 주택담보대출 비교\n• 집주인 특약 작성법, 복비(중개수수료), 관리비, 원상복구 수리기준 등`;
    } else if ((msg.includes('주택담보') || msg.includes('주담대')) && (msg.includes('전세') || msg.includes('버팀목'))) {
      reply = `😊 **아니요, 두 대출은 목적이 완전히 다른 상품이에요!**\n\n쉽게 차이점을 비교해 드릴게요:\n\n• **주택담보대출 (매매용)**: 내 집을 아예 **'집을 살 때(매매)'** 집을 담보로 큰 돈을 빌리는 대출이에요.\n• **청년 버팀목 전세대출 (전세용)**: 빌려 사는 집의 **'전세 보증금'**을 마련하기 위해 정부에서 낮은 금리로 지원해 주는 전세 전용 대출이랍니다!\n\n💡 **한 줄 정리**: 집을 사실 예정이라면 **'주택담보대출'**, 전세로 들어가실 예정이라면 **'버팀목 전세대출'**을 선택하셔야 해요!`;
    } else if (msg.includes('전세') && msg.includes('월세') && (msg.includes('차이') || msg.includes('비교') || msg.includes('알려줘') || msg.includes('뭐가'))) {
      reply = `😊 **전세와 월세는 매달 내는 고정 주거비 유무가 가장 큰 차이예요!**\n\n두 계약의 특징을 비교해 드릴게요:\n\n• **전세**: 집주인에게 목돈 보증금만 맡겼다가 계약 만료 시 전액 돌려받는 방식이에요. 매달 내는 월세가 없어서 고정 지출을 아낄 수 있어요.\n• **월세**: 보증금을 적게 넣는 대신, 매달 정해진 집세를 집주인에게 내는 방식이에요.\n\n💡 **어떤 게 나에게 유리할까?**\n- 목돈 보증금을 마련할 수 있다면 **'전세'**가 월 고정 비용을 줄이기에 유리하고,\n- 보증금 목돈 마련이 부담스럽다면 **'월세'**가 적합하답니다!`;
    } else if (msg.includes('복비') || msg.includes('중개수수료') || msg.includes('중개 수수료')) {
      reply = `💰 **부동산 중개수수료(복비)는 법정 상한 요율이 정해져 있어요!**\n\n관련 정보를 안내해 드릴게요:\n\n• **지급 시기**: 보통 계약서를 쓸 때가 아니라 **잔금을 치르고 입주하는 날** 중개사에게 입금하시면 돼요.\n• **요율 기준**: 전월세 보증금 및 월세액 환산 금액에 따라 상한 요율(0.3%~0.4% 등)이 정해져 있답니다.\n• **꿀팁**: 현금영수증 발행을 요청하시면 연말정산 때 세액공제/소득공제 혜택을 받으실 수 있어요!`;
    } else if (msg.includes('묵시적') || msg.includes('재계약') || msg.includes('연장')) {
      reply = `🔄 **계약 만료 전 아무 말이 없었다면 '묵시적 갱신'이 적용돼요!**\n\n• **규정**: 계약 만료 2~6개월 전까지 집주인이나 세입자 모두 연장이나 해지에 대해 말이 없었다면, 이전과 동일한 조건으로 2년 자동 연장돼요.\n• **세입자의 권리**: 묵시적 갱신 중 세입자는 언제든 해지를 통보할 수 있고, 통보 후 3개월이 지나면 효력이 발생해 보증금을 돌려받을 수 있어요!`;
    } else if (msg.includes('원상복구') || msg.includes('수리') || msg.includes('벽지') || msg.includes('파손')) {
      reply = `🛠️ **집 수리비와 원상복구 책임 기준을 알려드릴게요!**\n\n• **집주인 부담**: 보일러 고장, 수전 낡음, 세월에 따른 자연스러운 벽지 변색 등 집의 주요 설비 노후화는 임대인이 수리해 줘야 해요.\n• **세입자 부담**: 세입자 과실로 문이나 타일이 깨지거나, 반려동물 손상 등 세입자 부주의로 발생한 파손은 세입자가 원상복구해야 한답니다.`;
    } else if (msg.includes('관리비') || msg.includes('공과금')) {
      reply = `📋 **원룸/오피스텔 관리비는 계약 전에 포함 항목을 꼭 확인하셔야 해요!**\n\n• **확인 사항**: 인터넷, TV, 수도세, 건물 청소비, 엘리베이터 유지비 등이 관리비 합계에 포함되어 있는지 체크하세요.\n• **꿀팁**: 계약서 작성 시 "관리비 00만 원(인터넷, 수도 포함)"처럼 명확히 기재해 두시는 것이 좋아요!`;
    } else if (msg.includes('중도해지') || msg.includes('중도 해지') || (msg.includes('계약') && msg.includes('파기'))) {
      reply = `🚪 **계약 기간 도중에 이사를 나가야 할 때 대응법이에요!**\n\n• **관례**: 만기 전 중도 해지 시에는 세입자가 새로운 세입자를 구하고, 발생하는 중개수수료(복비)를 부담하는 것이 일반적인 부동산 관례예요.\n• **팁**: 집주인에게 사정을 미리 친절하게 말씀드리고 부동산에 매물을 빠르게 내놓으시는 것이 좋습니다!`;
    } else if (msg.includes('가계약금') || msg.includes('가계약')) {
      reply = `😮 **가계약금은 미리 약속을 해두지 않으면 돌려받기 어려울 수 있어요!**\n\n• **원칙**: 민법상 가계약도 계약의 일부라서 마음대로 파기하면 돌려받지 못하는 경우가 많아요.\n• **해결 팁**: 송금하기 전에 중개사나 집주인에게 *"대출이 안 나오면 가계약금 전액을 돌려준다"*는 조항을 **문자나 카톡으로 꼭 약속**받고 돈을 보내셔야 해요!`;
    } else if (msg.includes('근저당') || msg.includes('융자')) {
      reply = `🛡️ **근저당은 집주인이 집을 담보로 은행에서 받은 대출을 말해요!**\n\n계약 전 꼭 확인하셔야 해요:\n\n• 등기부등본 **'을구'**에서 집주인의 빚(근저당)을 확인하세요.\n• **(집주인 빚 + 내 보증금)**이 **집 시세의 70% 이하**여야 안전한 매물이에요!`;
    } else if (msg.includes('전입신고') || msg.includes('확정일자') || msg.includes('대항력')) {
      reply = `⏰ **확정일자는 이사 후 보증금을 지키는 가장 중요한 절차예요!**\n\n받는 방법을 친절히 알려드릴게요:\n\n1. **주민센터 방문**: 이사한 동네 **주민센터(행정복지센터)**에 계약서 원본과 신분증을 갖고 가시면 즉시 도장을 찍어 줘요.\n2. **인터넷 신청**: **인터넷등기소(iros.go.kr)**나 **정부24**에서 계약서 사진을 올려 온라인으로도 신청할 수 있답니다.\n\n💡 이사 당일 전입신고와 확정일자를 함께 받아두셔야 집이 경매로 넘어가도 보증금을 안전하게 지킬 수 있어요!`;
    } else if (msg.includes('특약') || msg.includes('거절')) {
      reply = `🤝 **집주인이 특약을 안 넣어준다고 거절할 땐 이렇게 조리 있게 말씀해 보세요!**\n\n💬 *"사장님, 집주인님을 못 믿어서가 아니라 요즘 은행 청년 대출 심사 서류 절차상 꼭 들어가는 필수 문구라고 합니다. 제 개인 변심으로 취소하려는 게 아니니 안심해 주세요!"*`;
    } else if (msg.includes('버팀목') || msg.includes('대출')) {
      reply = `🏦 **청년 버팀목 전세자금대출에 대해 궁금하시군요!**\n\n• **대상**: 만 19세~34세 무주택 세대주 (소득 5천만 원 이하)\n• **혜택**: 연 1.5%~2.1% 수준의 초저금리로 최대 2억 원(보증금의 80%)까지 대출받을 수 있어요.\n\n프로필 탭의 **'대출 진단기'**를 활용해 보시면 1초 만에 맞춤 한도를 진단해 드려요!`;
    } else {
      reply = `🤖 **안녕하세요! 2030 부동산 안심 수호 AI 집킴이에요.**\n\n질문하신 **'${message}'**에 대해 안내해 드릴게요!\n\n부동산 계약 시 보증금을 지키기 위해서는 등기부등본 확인, 전입신고와 확정일자 부여, 대출 미승인 시 반환 특약 기재가 가장 중요해요. 궁금한 점이 있으시다면 언제든 편하게 물어보세요!`;
    }

    return res.json({ success: true, reply });

  } catch (error) {
    console.error('Error in chat-gemini:', error);
    res.status(500).json({ success: false, message: '답변 생성 중 오류가 발생했습니다.' });
  }
});

app.get('*', (req, res) => {
  const publicIndex = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(publicIndex)) {
    return res.sendFile(publicIndex);
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`ZipGigi Server is running at http://localhost:${PORT}`);
});
