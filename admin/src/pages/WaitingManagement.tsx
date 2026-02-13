import { useState, useRef, useEffect } from 'react';
import type { WaitingPolicy, StatusFilter, WaitingSummary, OperatingSchedule, Notice, WaitingCard, OutletInfo, PartyFieldSettings } from '../types/waiting';
import WaitingPolicyModal from '../components/WaitingPolicyModal';
import OutletModal from '../components/OutletModal';
import NoticeListModal from '../components/NoticeListModal';
import DevGuide from '../components/DevGuide';

// 개발자 가이드 항목
const devGuideItems = [
  {
    id: 'name-change',
    label: '명칭 변경 안내',
    spec: {
      summary: '기존 "현장 웨이팅 관리"에서\n"웨이팅 관리"로 명칭이 변경되었습니다',
      trigger: '-',
      action: '페이지 타이틀 및 메뉴명 변경',
      result: '사이드바, 페이지 헤더에\n"웨이팅 관리"로 표시',
    },
    targetSelector: '.page-title',
  },
  {
    id: 'waiting-toggle',
    label: '원격 웨이팅 운영 토글',
    spec: {
      summary: '원격 웨이팅(스마트버틀러) 접수를\n열거나 닫는다',
      trigger: '버튼 클릭 → 드롭다운 오픈\n→ 토글 ON/OFF 클릭',
      action: 'ON: 스마트버틀러에서 웨이팅 등록 가능\nOFF: 신규 등록 차단, 기존 대기 건 유지',
      result: 'ON → "운영 중" 녹색 표시\nOFF → "마감" 회색 표시',
      exception: '운영 시간 외 수동 ON 시,\n다음 자동 오픈 시간까지 수동 상태 유지',
      note: '자동 오픈 시간 도래 시\n토글 자동 ON',
    },
    targetSelector: '[data-guide="waiting-toggle"]',
  },
  {
    id: 'outlet-manage',
    label: '웨이팅 업장 설정',
    spec: {
      summary: '원격 웨이팅 자동 오픈 시간과\n업장 정보를 관리한다',
      trigger: '드롭다운 → "원격 웨이팅 업장 설정" 클릭',
      action: '[자동 오픈 시간 탭]\n요일별 운영 여부 및 오픈 시간 설정\n\n[업장 정보 탭]\n업장명, 위치, 연락처, 소개,\n대표/부가 이미지 입력 (다국어)',
      result: '저장 시 고객 앱/키오스크\n화면에 즉시 반영',
      exception: '다국어 미입력 시\n한국어 내용이 기본 표시됨',
    },
    targetSelector: '[data-guide="outlet-manage"]',
  },
  {
    id: 'notice-manage',
    label: '공지사항 관리',
    spec: {
      summary: '고객에게 보여줄 공지사항을\n노출 기간별로 관리한다',
      trigger: '드롭다운 → "원격 웨이팅 공지사항" 클릭',
      action: '[목록] 등록된 공지사항 확인\n노출 중인 공지사항은 상단에 표시\n\n[등록/수정] 다국어 내용 입력\n노출 기간(시작일~종료일) 설정',
      result: '현재 날짜가 노출 기간에\n해당하는 공지사항 1개가 고객에게 표시',
      exception: '노출 기간이 겹치는 공지사항은\n등록 불가',
      note: '등록자/수정자 정보 자동 기록',
    },
    targetSelector: '[data-guide="notice-manage"]',
  },
  {
    id: 'channel-column',
    label: '채널 컬럼',
    spec: {
      summary: '웨이팅 등록 경로를 표시한다',
      trigger: '테이블 로드 시 자동 표시',
      action: '현장 = 직원이 직접 등록 (WALK_IN)\n원격 = 고객이 앱/키오스크로 등록',
      result: '배지 색상으로 구분\n현장: 초록 / 원격: 파랑',
      exception: '채널 정보 없을 시\n"현장"으로 기본 처리',
    },
    targetSelector: '[data-guide="channel-column"]',
  },
  {
    id: 'customer-info',
    label: '고객명/객실번호',
    spec: {
      summary: '원격 웨이팅 고객의 정보를 표시한다',
      trigger: '채널이 원격(APP/KIOSK)인\n경우에만 표시',
      action: '앱 로그인 정보에서\n고객명, 객실번호 가져와 표시',
      result: '원격: 고객명, 객실번호 표시\n현장: "-"로 표시',
      exception: '비회원 원격 등록 시\n고객명 대신 "비회원" 표시',
      note: '투숙객 식별용\n(호출 시 객실로 연락 가능)',
    },
    targetSelector: '[data-guide="customer-info"]',
  },
];

interface WaitingManagementProps {
  waitingList: WaitingCard[];
  setWaitingList: React.Dispatch<React.SetStateAction<WaitingCard[]>>;
}

// WaitingCard를 테이블 표시용으로 변환하는 헬퍼 함수
const formatWaitingTime = (minutes: number): string => {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const getStatusLabel = (status: string): '대기' | '착석' | '취소' => {
  switch (status) {
    case 'WAITING':
    case 'CALLED':
      return '대기';
    case 'ENTERED':
      return '착석';
    default:
      return '취소';
  }
};

const defaultSchedule: OperatingSchedule = {
  monday: { enabled: true, openTime: '11:30' },
  tuesday: { enabled: true, openTime: '11:30' },
  wednesday: { enabled: true, openTime: '11:30' },
  thursday: { enabled: true, openTime: '11:30' },
  friday: { enabled: true, openTime: '11:30' },
  saturday: { enabled: true, openTime: '10:00' },
  sunday: { enabled: true, openTime: '10:00' },
};

const defaultNotices: Notice[] = [];

const defaultOutletInfo: OutletInfo = {
  remoteWaitingEnabled: true,
  specialCodes: [],
  name: { ko: '', en: '', zh: '', ja: '' },
  location: { ko: '', en: '', zh: '', ja: '' },
  contact: '',
  description: { ko: '', en: '', zh: '', ja: '' },
  waitingGuide: { ko: '', en: '', zh: '', ja: '' },
  mainImage: { ko: '', en: '', zh: '', ja: '' },
  additionalImages: [],
};

const defaultPartySettings: PartyFieldSettings = {
  adult: { enabled: true, description: '', maxCount: 10 },
  child: { enabled: true, description: '', maxCount: 10 },
  infant: { enabled: true, description: '', maxCount: 10 },
  highChair: { enabled: true, description: '', maxCount: 10 },
};

const WaitingManagement = ({ waitingList }: WaitingManagementProps) => {
  const [selectedDate, setSelectedDate] = useState('2026-02-05');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('전체');
  const [pageSize, setPageSize] = useState(30);
  const [currentPage] = useState(1);

  // 웨이팅 운영 상태 (오픈/클로즈)
  const [isWaitingOpen, setIsWaitingOpen] = useState(true);

  // 모달 상태
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [isOutletModalOpen, setIsOutletModalOpen] = useState(false);
  const [outletModalTab, setOutletModalTab] = useState<'schedule' | 'party' | 'outlet'>('schedule');
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [isToggleConfirmOpen, setIsToggleConfirmOpen] = useState(false);

  // 웨이팅 드롭다운 상태
  const [isWaitingDropdownOpen, setIsWaitingDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 드롭다운 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsWaitingDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 정책 상태
  const [policy, setPolicy] = useState<WaitingPolicy>({
    waitingTimeEnabled: true,
    averageWaitingTime: 10,
    maxWaitingTime: 120,
    autoCancelEnabled: true,
    autoCancelMinutes: 10,
    showEstimatedTime: true,
    preCallTeams: 3,
  });

  // 운영 시간 상태
  const [schedule, setSchedule] = useState<OperatingSchedule>(defaultSchedule);

  // 공지사항 상태
  const [notices, setNotices] = useState<Notice[]>(defaultNotices);

  // 업장 정보 상태
  const [outletInfo, setOutletInfo] = useState<OutletInfo>(defaultOutletInfo);

  // 웨이팅 인원 설정 상태
  const [partySettings, setPartySettings] = useState<PartyFieldSettings>(defaultPartySettings);

  // 토스트 상태
  const [toast, setToast] = useState<string | null>(null);

  // waitingList에서 summary 계산
  const summary: WaitingSummary = {
    waiting: waitingList.filter(w => w.status === 'WAITING' || w.status === 'CALLED').length,
    seated: waitingList.filter(w => w.status === 'ENTERED').length,
    cancelled: waitingList.filter(w => w.status === 'CANCELLED' || w.status === 'NO_SHOW').length,
    total: waitingList.length,
  };

  const getDayOfWeek = (dateStr: string) => {
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const date = new Date(dateStr);
    return days[date.getDay()];
  };

  // waitingList를 필터링하고 테이블 표시용으로 변환
  const filteredData = waitingList
    .filter(item => {
      if (statusFilter === '전체') return true;
      const label = getStatusLabel(item.status);
      return label === statusFilter;
    })
    .map((item, index) => ({
      id: item.id,
      no: index + 1,
      status: getStatusLabel(item.status),
      channel: item.channel,
      customerName: item.customerName || null,
      roomNumber: item.roomNumber || null,
      registeredAt: item.registeredAt.replace(/-/g, '.').substring(0, 16),
      phoneNumber: item.phoneNumber || '-',
      email: item.email || null,
      waitingTime: formatWaitingTime(item.waitingMinutes),
      overtimeMinutes: item.overtimeMinutes,
      seatedAt: item.status === 'ENTERED' ? item.statusHistory?.find(h => h.status === 'ENTERED')?.changedAt || null : null,
      cancelledAt: (item.status === 'CANCELLED' || item.status === 'NO_SHOW')
        ? `${item.statusHistory?.find(h => h.status === 'CANCELLED' || h.status === 'NO_SHOW')?.changedBy || ''} (${item.statusHistory?.find(h => h.status === 'CANCELLED' || h.status === 'NO_SHOW')?.changedAt?.substring(0, 16) || ''})`
        : null,
    }));

  const handleDateChange = (direction: 'prev' | 'next') => {
    const date = new Date(selectedDate);
    if (direction === 'prev') {
      date.setDate(date.getDate() - 1);
    } else {
      date.setDate(date.getDate() + 1);
    }
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case '대기': return 'status-badge waiting';
      case '착석': return 'status-badge seated';
      default: return 'status-badge cancelled';
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const handlePolicySave = (newPolicy: WaitingPolicy) => {
    setPolicy(newPolicy);
    showToast('정책이 저장되었습니다.');
  };

  const handleScheduleSave = (newSchedule: OperatingSchedule) => {
    setSchedule(newSchedule);
    showToast('운영 시간이 저장되었습니다.');
  };

  const handleNoticesSave = (newNotices: Notice[]) => {
    setNotices(newNotices);
    showToast('공지사항이 저장되었습니다.');
  };

  const handleOutletInfoSave = (newOutletInfo: OutletInfo) => {
    setOutletInfo(newOutletInfo);
    showToast('업장 정보가 저장되었습니다.');
  };

  const handleWaitingToggle = () => {
    setIsToggleConfirmOpen(true);
  };

  const confirmWaitingToggle = () => {
    const newState = !isWaitingOpen;
    setIsWaitingOpen(newState);
    setIsWaitingDropdownOpen(false);
    setIsToggleConfirmOpen(false);
    showToast(newState ? '원격 웨이팅이 오픈되었습니다.' : '원격 웨이팅이 미운영 상태로 변경되었습니다.');
  };

  const openOutletSettings = (tab: 'schedule' | 'party' | 'outlet' = 'schedule') => {
    setIsWaitingDropdownOpen(false);
    setOutletModalTab(tab);
    setIsOutletModalOpen(true);
  };

  const handlePartySettingsSave = (newSettings: PartyFieldSettings) => {
    setPartySettings(newSettings);
    showToast('웨이팅 인원 설정이 저장되었습니다.');
  };

  const openNoticeSettings = () => {
    setIsWaitingDropdownOpen(false);
    setIsNoticeModalOpen(true);
  };

  return (
    <div>
      {/* 개발자 가이드 */}
      <DevGuide items={devGuideItems} />

      {/* Content */}
      <div className="content">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">웨이팅 관리</h1>
          <div className="page-header-actions">
            {/* 웨이팅 오픈/클로즈 드롭다운 */}
            <div className="waiting-toggle-dropdown" ref={dropdownRef} data-guide="waiting-toggle">
              <button
                className={`waiting-toggle-btn ${isWaitingOpen ? 'open' : 'closed'}`}
                onClick={() => setIsWaitingDropdownOpen(!isWaitingDropdownOpen)}
              >
                <span className={`status-dot ${isWaitingOpen ? 'open' : 'closed'}`} />
                <span>원격 웨이팅 {isWaitingOpen ? '운영 중' : '미운영'}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {isWaitingDropdownOpen && (
                <div className="waiting-dropdown-menu">
                  <div className="dropdown-section">
                    <div className="dropdown-toggle-row">
                      <span>운영 상태</span>
                      <div
                        className={`toggle ${isWaitingOpen ? 'active' : ''}`}
                        onClick={handleWaitingToggle}
                      >
                        <div className="toggle-knob" />
                      </div>
                    </div>
                  </div>

                  <div className="dropdown-divider" />

                  <button className="dropdown-settings-btn" onClick={() => openOutletSettings('schedule')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 21h18M5 21V7l8-4v18M13 21V3l8 4v14M9 9v.01M9 12v.01M9 15v.01M17 9v.01M17 12v.01M17 15v.01" />
                    </svg>
                    원격 웨이팅 업장 설정
                  </button>
                  <button className="dropdown-settings-btn" onClick={openNoticeSettings}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 8v4M12 16h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    원격 웨이팅 공지사항
                  </button>
                </div>
              )}
            </div>

            <button className="policy-btn" onClick={() => setIsPolicyModalOpen(true)} data-guide="policy-manage">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
              웨이팅 정책 관리
            </button>
          </div>
        </div>

        {/* Date & Summary Row */}
        <div className="date-summary-row">
          <div className="date-selector">
            <button className="date-btn today">T</button>
            <button className="date-btn" onClick={() => handleDateChange('prev')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span className="date-text">{selectedDate} {getDayOfWeek(selectedDate)}</span>
            <button className="date-btn" onClick={() => handleDateChange('next')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
            <button className="date-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
          </div>

          <div className="summary">
            대기 <span>{summary.waiting}</span>
            &nbsp;&nbsp;착석 <span>{summary.seated}</span>
            &nbsp;&nbsp;취소 <span>{summary.cancelled}</span>
            &nbsp;&nbsp;전체 <span>{summary.total}</span>
          </div>
        </div>

        {/* Filter Box */}
        <div className="filter-box">
          <div className="filter-left">
            <span className="filter-label">상태</span>
            <div className="filter-options">
              {(['전체', '대기', '착석', '취소'] as StatusFilter[]).map((filter) => (
                <label key={filter} className="filter-option">
                  <input
                    type="radio"
                    name="statusFilter"
                    checked={statusFilter === filter}
                    onChange={() => setStatusFilter(filter)}
                  />
                  <span>{filter}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-right">
            <button className="btn-reset" onClick={() => setStatusFilter('전체')}>초기화</button>
            <button className="btn-search">검색</button>
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>No</th>
                <th data-guide="channel-column">채널</th>
                <th data-guide="customer-info">고객명</th>
                <th data-guide="customer-info">객실번호</th>
                <th>상태 <span className="sort-icon">↕</span></th>
                <th>접수일시 <span className="sort-icon">↕</span></th>
                <th>고객 전화번호</th>
                <th>고객 이메일</th>
                <th data-guide="waiting-time">대기시간 (초과시간)</th>
                <th>착석일시</th>
                <th>취소일시</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item) => (
                <tr key={item.id}>
                  <td>{item.no}</td>
                  <td>
                    <span className={`channel-badge-sm ${item.channel === 'WALK_IN' ? 'onsite' : 'remote'}`}>
                      {item.channel === 'WALK_IN' ? '현장' : '원격'}
                    </span>
                  </td>
                  <td className="text-muted">{item.channel !== 'WALK_IN' ? (item.customerName || '-') : '-'}</td>
                  <td className="text-muted">{item.channel !== 'WALK_IN' ? (item.roomNumber || '-') : '-'}</td>
                  <td>
                    <span className={getStatusClass(item.status)}>{item.status}</span>
                  </td>
                  <td>{item.registeredAt}</td>
                  <td>{item.phoneNumber}</td>
                  <td className="text-muted">{item.email || '-'}</td>
                  <td>{item.waitingTime} ({item.overtimeMinutes > 0 ? `+${item.overtimeMinutes}:33` : '00:00'})</td>
                  <td className="text-muted">{item.seatedAt || '-'}</td>
                  <td>{item.cancelledAt || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="pagination-row">
          <div className="page-size-selector">
            {[30, 50, 100].map((size) => (
              <button
                key={size}
                className={`page-size-btn ${pageSize === size ? 'active' : ''}`}
                onClick={() => setPageSize(size)}
              >
                {size} units
              </button>
            ))}
          </div>

          <div className="page-navigator">
            <button className="page-nav-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span className="page-num">{currentPage}</span>
            <button className="page-nav-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          <button className="excel-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#22c55e">
              <path d="M14.5 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7.5L14.5 2z" />
              <polyline points="14,2 14,8 20,8" fill="none" stroke="white" strokeWidth="1.5" />
            </svg>
            excel download
          </button>
        </div>
      </div>

      {/* 정책 관리 모달 */}
      <WaitingPolicyModal
        isOpen={isPolicyModalOpen}
        onClose={() => setIsPolicyModalOpen(false)}
        onSave={handlePolicySave}
        initialPolicy={policy}
      />

      {/* 웨이팅 업장 설정 모달 (자동 오픈 설정 + 웨이팅 인원 설정 + 업장 정보) */}
      <OutletModal
        isOpen={isOutletModalOpen}
        onClose={() => setIsOutletModalOpen(false)}
        onSaveSchedule={handleScheduleSave}
        onSaveOutletInfo={handleOutletInfoSave}
        onSavePartySettings={handlePartySettingsSave}
        initialSchedule={schedule}
        initialOutletInfo={outletInfo}
        initialPartySettings={partySettings}
        initialTab={outletModalTab}
      />

      {/* 웨이팅 공지사항 모달 */}
      <NoticeListModal
        isOpen={isNoticeModalOpen}
        onClose={() => setIsNoticeModalOpen(false)}
        notices={notices}
        onSave={handleNoticesSave}
      />

      {/* 원격 웨이팅 토글 컨펌 모달 */}
      {isToggleConfirmOpen && (
        <div className="modal-overlay">
          <div className="modal confirm-modal">
            <div className="modal-header">
              <h2 className="modal-title">원격 웨이팅 {isWaitingOpen ? '미운영' : '오픈'}</h2>
              <button className="modal-close" onClick={() => setIsToggleConfirmOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p className="confirm-message">
                {isWaitingOpen
                  ? '원격 웨이팅을 미운영으로 변경하시겠습니까?\n미운영 시 스마트버틀러에서 신규 웨이팅 등록이 차단됩니다.'
                  : '원격 웨이팅을 오픈하시겠습니까?\n오픈 시 스마트버틀러에서 웨이팅 등록이 가능합니다.'}
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setIsToggleConfirmOpen(false)}>취소</button>
              <button className="btn-save" onClick={confirmWaitingToggle}>확인</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className="toast">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <circle cx="12" cy="12" r="10" fill="#2563eb" />
              <path d="M8 12l3 3 5-6" stroke="white" strokeWidth="2" fill="none" />
            </svg>
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default WaitingManagement;
