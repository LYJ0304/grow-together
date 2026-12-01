import type { AgeBand } from './store';

export const categories = {
  EMOTIONAL: '정서 교감',
  DAILY_HABIT: '생활 습관',
  DEVELOPMENTAL: '발달 놀이',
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
    ]) => ({
      id,
      title,
      summary,
      minAgeMonths,
      maxAgeMonths,
      category,
      durationMinutes,
      materials: material ? [material] : [],
      steps: [summary],
      purpose: categories[category],
      safetyNotes: [safety],
      sourceReferences: [],
    }),
  ),
];

export function featuredActivity(age: AgeBand | null): Activity {
  if (!age) return generalActivity;
  return (
    activityCatalog.find(
      (activity) =>
        activity.id !== generalActivity.id &&
        activity.minAgeMonths <= age.min &&
        activity.maxAgeMonths >= age.max,
    ) ?? generalActivity
  );
}
