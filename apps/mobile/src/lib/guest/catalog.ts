import type { AgeBand } from './store';

export const categories = {
  EMOTIONAL: '정서 안정',
  DAILY_HABIT: '생활 습관',
  DEVELOPMENTAL: '발달 자극',
} as const;

export type Activity = {
  id: string;
  title: string;
  summary: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  category: keyof typeof categories;
  durationMinutes: number;
  materials: readonly string[];
  steps: readonly string[];
  purpose: string;
  safetyNotes: readonly string[];
  sourceReferences: readonly string[];
  reviewedAt?: string;
};

// Original development examples. Age ranges, safety and references need review
// before any entry is presented as a reviewed or personalized recommendation.
export const generalActivity: Activity = {
  id: 'picture-book',
  title: '함께 그림책 보기',
  summary: '그림 한 장을 천천히 보며, 눈에 들어오는 것을 짧게 이야기해요.',
  minAgeMonths: 0,
  maxAgeMonths: 47,
  category: 'DEVELOPMENTAL',
  durationMinutes: 5,
  materials: ['월령에 맞는 그림책'],
  steps: [
    '보호자가 책을 잡고 아이와 함께 그림을 바라봐요.',
    '그림 하나를 가리키고 짧게 이야기해요.',
  ],
  purpose: '같은 그림을 함께 보는 경험',
  safetyNotes: ['보호자가 곁에서 책을 잡아 주세요.'],
  sourceReferences: [],
};

type ActivitySeed = [
  id: string,
  min: number,
  max: number,
  title: string,
  category: Activity['category'],
  minutes: number,
  summary: string,
  material: string | null,
  safety: string,
  steps: readonly string[],
  purpose: string,
];

const seeds: ActivitySeed[] = [
  [
    'hello',
    0,
    5,
    '얼굴을 보며 인사하기',
    'EMOTIONAL',
    3,
    '아이가 편안하게 깨어 있을 때 곁에서 눈을 맞추고 부드럽게 인사해요.',
    null,
    '아이가 고개를 돌리거나 불편해하면 쉬어 주세요.',
    [
      '아이가 편안하게 깨어 있을 때 시야에 들어오는 곳에 앉아요.',
      '부드러운 목소리로 인사한 뒤 잠시 기다려요.',
      '아이가 소리를 내거나 표정을 바꾸면 짧게 답해 주세요.',
    ],
    '보호자의 표정과 목소리를 느끼며 짧게 교감하는 시간이에요.',
  ],
  [
    'humming',
    0,
    5,
    '작은 목소리로 흥얼거리기',
    'EMOTIONAL',
    3,
    '편안한 자세의 아이 곁에서 짧은 가락을 낮은 목소리로 불러요.',
    null,
    '귀 가까이에서 크게 소리 내지 않아요.',
    [
      '아이가 편안한 자세일 때 곁에 앉아요.',
      '익숙한 가락을 작은 목소리로 한 소절 흥얼거려요.',
      '잠시 멈춰 아이가 편안한지 살펴봐요.',
    ],
    '가락을 함께 듣는 조용한 시간을 보낼 수 있어요.',
  ],
  [
    'peekaboo',
    6,
    11,
    '손으로 까꿍하기',
    'EMOTIONAL',
    5,
    '보호자의 얼굴을 손으로 가렸다가 다시 보여줘요.',
    null,
    '아이 얼굴을 가리거나 반응을 강요하지 않아요.',
    [
      '아이와 눈을 맞춰 인사해요.',
      '보호자 얼굴을 손으로 잠깐 가린 뒤 손을 내리며 까꿍이라고 말해요.',
      '아이가 즐거워하면 기다렸다가 한 번 더 해요.',
    ],
    '같은 흐름을 반복하며 서로의 표정을 살피는 놀이예요.',
  ],
  [
    'tapping',
    6,
    11,
    '손바닥으로 리듬 듣기',
    'DEVELOPMENTAL',
    4,
    '보호자가 자기 무릎을 천천히 두드리며 아이와 소리를 들어요.',
    null,
    '보호자가 곁에 있고 소리는 작게 유지해요.',
    [
      '아이가 편안하게 앉거나 보호자 곁에 있도록 해요.',
      '보호자가 자기 무릎을 두 번 가볍게 두드려요.',
      '잠깐 멈췄다가 같은 소리를 들려줘요.',
    ],
    '소리가 나고 멈추는 리듬을 함께 들어보는 놀이예요.',
  ],
  [
    'rolling',
    12,
    17,
    '큰 공을 굴려 보기',
    'DEVELOPMENTAL',
    5,
    '바닥에 마주 앉아 부드러운 큰 공을 천천히 굴려요.',
    '부드럽고 입에 들어가지 않는 공',
    '주변 장애물을 치우고 공을 던지지 않아요.',
    [
      '미끄럽지 않고 평평한 바닥에 자리를 만들어요.',
      '아이와 가까이 마주 보고 큰 공을 천천히 굴려요.',
      '아이가 공을 만지거나 되돌려 보내면 다시 기다려요.',
    ],
    '공을 주고받으며 같은 놀이를 함께 이어가는 경험이에요.',
  ],
  [
    'basket',
    12,
    17,
    '큰 장난감 바구니에 담기',
    'DAILY_HABIT',
    5,
    '큰 장난감 하나를 보호자와 함께 제자리에 놓아요.',
    '가벼운 바구니와 큰 장난감',
    '작은 부품과 끈이 없는 장난감을 사용해요.',
    [
      '바구니를 바닥에 놓고 큰 장난감 하나를 준비해요.',
      '보호자가 장난감을 바구니에 넣는 모습을 보여줘요.',
      '아이가 관심을 보이면 함께 하나를 넣어 보세요.',
    ],
    '놀이가 끝난 뒤 물건을 제자리에 두는 과정을 함께 경험해요.',
  ],
  [
    'sounds',
    18,
    23,
    '동물 소리 따라 하기',
    'DEVELOPMENTAL',
    5,
    '그림 속 동물 한 마리를 고르고 소리를 따라 해요.',
    '동물 그림책',
    '아이가 듣기만 해도 괜찮아요.',
    [
      '그림책에서 아이가 쳐다보는 동물을 함께 찾아요.',
      '동물 이름과 소리를 한 번 들려줘요.',
      '아이가 반응할 시간을 주고, 소리를 내면 함께 따라 해요.',
    ],
    '같은 그림을 보며 소리로 대화를 주고받는 놀이예요.',
  ],
  [
    'tidy',
    18,
    23,
    '놀이를 마치는 노래',
    'DAILY_HABIT',
    5,
    '짧은 노래 한 소절을 부르고 함께 큰 장난감을 정리해요.',
    null,
    '무거운 물건은 보호자가 옮겨 주세요.',
    [
      '놀이를 마칠 때 익숙한 가락을 짧게 불러요.',
      '가벼운 장난감 하나를 집어 정리할 곳을 보여줘요.',
      '아이와 장난감 하나를 제자리에 두고 놀이를 마쳐요.',
    ],
    '노래를 신호로 놀이에서 정리로 넘어가는 경험이에요.',
  ],
  [
    'block-house',
    24,
    35,
    '블록으로 작은 집 만들기',
    'DEVELOPMENTAL',
    10,
    '큰 블록을 나란히 놓아 집을 만들고, 누가 살지 이야기해요.',
    '입에 들어가지 않는 큰 블록',
    '작은 부품이나 손상된 블록은 치워 주세요.',
    [
      '바닥에 큼직한 블록을 몇 개 놓아요.',
      '블록을 나란히 놓아 집 모양을 만들고 아이가 블록을 더할 자리를 남겨요.',
      '누가 이 집에 살지 물어보고, 아이가 고른 이야기를 이어가요.',
    ],
    '함께 만든 모양을 두고 아이와 상상한 이야기를 나눌 수 있어요.',
  ],
  [
    'emotion',
    24,
    35,
    '오늘의 기분 말해 보기',
    'EMOTIONAL',
    5,
    '오늘 재미있었던 일을 하나 떠올리고, 어떤 기분이었는지 이야기해요.',
    null,
    '아이의 대답을 재촉하지 않아요.',
    [
      '오늘 함께한 일을 하나 떠올려요.',
      '보호자가 그때 느낀 기분을 짧게 말해요.',
      '아이에게 어떤 기분이었는지 묻고, 말 대신 표정으로 답해도 기다려요.',
    ],
    '기분을 맞히는 과제 없이 서로의 느낌을 나누는 시간이에요.',
  ],
  [
    'story',
    36,
    47,
    '그림책의 다음 장면 상상하기',
    'DEVELOPMENTAL',
    10,
    '그림을 펼치고 등장인물이 다음에 무엇을 할지 함께 이야기해요.',
    '그림책',
    '정해진 답을 요구하지 않아요.',
    [
      '아이와 그림책을 읽다가 한 장면에서 잠깐 멈춰요.',
      '등장인물이 다음에 무엇을 할지 함께 상상해요.',
      '아이의 생각을 들은 뒤 다음 장을 펼쳐요.',
    ],
    '같은 이야기를 보고 서로 다른 생각을 나눠볼 수 있어요.',
  ],
  [
    'ready',
    36,
    47,
    '내일 입을 옷 고르기',
    'DAILY_HABIT',
    5,
    '보호자가 준비한 옷 두 벌을 나란히 두고 하나를 골라요.',
    '편한 옷 두 벌',
    '단추나 장식이 떨어지지 않았는지 확인해 주세요.',
    [
      '내일 날씨와 일정에 맞는 옷 두 벌을 보호자가 준비해요.',
      '두 벌을 아이가 볼 수 있게 펼치고 하나를 골라보자고 말해요.',
      '고른 옷을 함께 접거나 한쪽에 놓아요.',
    ],
    '하루 준비 과정에서 아이가 작은 선택을 해보는 경험이에요.',
  ],
];

export const activityCatalog: readonly Activity[] = [
  generalActivity,
  ...seeds.map(
    ([
      id,
      minAgeMonths,
      maxAgeMonths,
      title,
      category,
      durationMinutes,
      summary,
      material,
      safety,
      steps,
      purpose,
    ]) => ({
      id,
      title,
      summary,
      minAgeMonths,
      maxAgeMonths,
      category,
      durationMinutes,
      materials: material ? [material] : [],
      steps,
      purpose,
      safetyNotes: [safety],
      sourceReferences: [],
    }),
  ),
];

export type ActivityFilters = {
  age?: AgeBand | null;
  category?: Activity['category'] | null;
  duration?: 'up-to-five' | 'six-plus' | null;
};

export function filterActivities(
  { age, category, duration }: ActivityFilters,
  catalog: readonly Activity[] = activityCatalog,
) {
  return catalog.filter(
    (activity) =>
      (!age ||
        (activity.minAgeMonths <= age.min &&
          activity.maxAgeMonths >= age.max)) &&
      (!category || activity.category === category) &&
      (!duration ||
        (duration === 'up-to-five'
          ? activity.durationMinutes <= 5
          : activity.durationMinutes > 5)),
  );
}

export function featuredActivity(age: AgeBand | null): Activity {
  if (!age) return generalActivity;
  return (
    filterActivities({ age }).find(
      (activity) => activity.id !== generalActivity.id,
    ) ?? generalActivity
  );
}

export function activityAgeLabel(activity: Activity) {
  return `${activity.minAgeMonths}~${activity.maxAgeMonths}개월`;
}

export const guideContexts = {
  play: { label: '집에서 할 놀이', when: '놀이할 시간이 생기면' },
  quiet: { label: '잠들기 전 차분한 시간', when: '잠자리 준비를 마친 뒤' },
  routine: { label: '정리·준비 습관', when: '정리하거나 준비할 때' },
} as const;
export type GuideSituation = keyof typeof guideContexts;

// Only pair activities with situations represented in the current catalog.
const quietActivityIds = ['picture-book', 'humming', 'emotion', 'story'];

export function guideActivities(
  age: AgeBand | null,
  situation: GuideSituation | null = null,
  minutes: number | null = null,
) {
  const candidates = age ? filterActivities({ age }) : [generalActivity];
  const matches = candidates.filter((activity) => {
    if (minutes !== null && activity.durationMinutes > minutes) return false;
    switch (situation) {
      case 'quiet':
        return quietActivityIds.includes(activity.id);
      case 'routine':
        return activity.category === 'DAILY_HABIT';
      case 'play':
        return activity.category === 'DEVELOPMENTAL';
      default:
        return true;
    }
  });
  // Preserve catalog order within each group and prefer activities for this age.
  return [
    ...matches.filter(({ id }) => id !== generalActivity.id),
    ...matches.filter(({ id }) => id === generalActivity.id),
  ];
}

export function guideSituations(age: AgeBand | null) {
  return (Object.keys(guideContexts) as GuideSituation[]).filter(
    (situation) => guideActivities(age, situation).length > 0,
  );
}

export function guideTimeLimits(age: AgeBand | null) {
  const candidates = guideActivities(age);
  return candidates.some(({ durationMinutes }) => durationMinutes > 5)
    ? [5, 10]
    : [];
}
