export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const transportMessages = {
  API_NOT_CONFIGURED:
    '서버 연결이 설정되지 않았어요. 잠시 후 다시 시도해주세요.',
  HTTP_ERROR: '요청을 처리하지 못했어요. 다시 시도해주세요.',
  NETWORK_ERROR:
    '서버에 연결하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.',
} as const;

export const offlineLogoutNotice =
  '기기에서 로그아웃했어요. 서버 연결 실패로 서버 세션은 만료 전까지 남아 있을 수 있어요.';

export const messages: Record<string, string> = {
  LEGAL_DOCUMENTS_UNAVAILABLE:
    '회원가입 문서를 준비 중이에요. 잠시 후 다시 시도해 주세요.',
  CONSENT_VERSION_MISMATCH:
    '동의 문서가 변경되었어요. 앱 업데이트 또는 웹 새로고침 후 다시 확인해 주세요.',
  CONSENT_REQUIRED: '필수 항목에 동의해 주세요.',
  EMAIL_ALREADY_EXISTS: '이미 가입된 이메일이에요.',
  INVALID_PASSWORD: '현재 비밀번호를 확인해주세요.',
  INVALID_CREDENTIALS: '이메일 또는 비밀번호를 확인해 주세요.',
  INVALID_REQUEST: '입력 내용을 확인해 주세요.',
  UNAUTHORIZED: '다시 로그인해 주세요.',
  INVALID_REFRESH_TOKEN: '로그인이 만료되었어요. 다시 로그인해 주세요.',
  FORBIDDEN: '접근 권한이 없어요.',
  NOT_FOUND: '요청한 정보를 찾지 못했어요.',
  CONFLICT: '이미 처리되었거나 다른 기록에 연결된 정보예요.',
};
