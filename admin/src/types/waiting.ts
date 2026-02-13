export interface WaitingItem {
  id: number;
  no: number;
  status: '대기' | '착석' | '취소';
  registeredAt: string;
  phoneNumber: string;
  email: string | null;
  waitingTime: string;
  overtimeMinutes: number;
  seatedAt: string | null;
  cancelledAt: string | null;
  cancelledBy?: string;
}

export interface WaitingPolicy {
  // 기존 설정
  waitingTimeEnabled: boolean;
  averageWaitingTime: number;
  maxWaitingTime: number;
  autoCancelEnabled: boolean;
  autoCancelMinutes: number;
  // PRD C-1 추가
  showEstimatedTime: boolean;    // 예상 대기시간 고객 화면 표시
  preCallTeams: number;          // 사전 알림 N팀 전 (기본값: 3)
}

// PRD C-2: 요일별 운영 시간
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface DaySchedule {
  enabled: boolean;    // 운영 여부
  openTime: string;    // "11:30" 형식
}

export interface OperatingSchedule {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

// PRD C-3: 공지사항
export type NoticeLocale = 'ko' | 'en' | 'zh' | 'ja';

export interface NoticeContent {
  ko: string;
  en: string;
  zh: string;
  ja: string;
}

export interface Notice {
  id: string;
  isVisible: boolean;
  isAlways: boolean;             // 상시 노출 여부
  isPopup: boolean;              // 팝업으로 표시 여부
  isFeatured: boolean;           // 대표 공지사항 여부 (1개만 가능)
  content: NoticeContent;
  startDate: string;             // 노출 시작일 (YYYY-MM-DD)
  endDate: string;               // 노출 종료일 (YYYY-MM-DD)
  createdAt: string | null;
  createdBy: string | null;      // 등록자
  updatedAt: string | null;
  updatedBy: string | null;      // 수정자
}

export type StatusFilter = '전체' | '대기' | '착석' | '취소';

export interface WaitingSummary {
  waiting: number;
  seated: number;
  cancelled: number;
  total: number;
}

// PRD 기반 확장 타입
export type WaitingStatus = 'WAITING' | 'CALLED' | 'ENTERED' | 'CANCELLED' | 'NO_SHOW';
export type RegistrationChannel = 'APP' | 'WALK_IN' | 'KIOSK';
export type MemberGrade = 'VIP' | 'GOLD' | 'SILVER' | 'BASIC' | null;

export interface PartySize {
  adult: number;
  child: number;
  infant: number;
}

export interface WaitingCard {
  id: number;
  number: number;
  customerName: string;
  contact: string;           // 전화번호 또는 이메일
  phoneNumber?: string;
  email?: string;
  partySize: PartySize;
  highChairCount?: number;   // 유아의자 수
  registeredAt: string;
  waitingMinutes: number;
  overtimeMinutes: number;
  callCount: number;
  lastCalledAt?: string;
  status: WaitingStatus;
  channel: RegistrationChannel;
  roomNumber?: string;       // 객실번호 (투숙객)
  requests?: string[];       // 고객 요청사항 (유아의자, 창가 등)
  staffMemo?: string;        // 직원 메모
  memberGrade?: MemberGrade; // VIP/멤버십 등급
  statusHistory?: StatusHistoryItem[];
}

export interface StatusHistoryItem {
  status: WaitingStatus;
  changedAt: string;
  changedBy: string;
}

// 워크인 등록 폼 데이터
export interface WalkInFormData {
  phoneNumber: string;
  email: string;
  partySize: PartySize;
  notificationChannel: 'phone' | 'email';
  highChairCount: number;
  requests?: string;
}

// 다국어 문자열 타입
export interface LocalizedString {
  ko: string;
  en: string;
  zh: string;
  ja: string;
}

// 다국어 이미지 URL 타입
export interface LocalizedImage {
  ko: string;
  en: string;
  zh: string;
  ja: string;
}

// 웨이팅 인원 필드 설정
export interface PartyFieldSetting {
  enabled: boolean;
  description: string;
  maxCount: number;    // 최대 입력 가능 수
}

export interface PartyFieldSettings {
  adult: PartyFieldSetting;
  child: PartyFieldSetting;
  infant: PartyFieldSetting;
  highChair: PartyFieldSetting;
}

// PRD: 업장 정보
export interface OutletInfo {
  remoteWaitingEnabled: boolean;      // 원격 웨이팅 사용 여부
  specialCodes: string[];             // 스페셜 코드 (태그 형식)
  name: LocalizedString;              // 업장명 (다국어)
  location: LocalizedString;          // 위치 (다국어)
  contact: string;                    // 연락처
  description: LocalizedString;       // 소개 (다국어)
  waitingGuide: LocalizedString;      // 웨이팅 안내 (다국어)
  mainImage: LocalizedImage;          // 대표이미지 URL (다국어)
  additionalImages: LocalizedImage[]; // 부가이미지 URLs (다국어, 여러 장)
}
