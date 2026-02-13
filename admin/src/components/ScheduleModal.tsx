import { useState, useEffect } from 'react';
import type { OperatingSchedule, DayOfWeek } from '../types/waiting';

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (schedule: OperatingSchedule) => void;
  initialSchedule: OperatingSchedule;
}

const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: '월요일',
  tuesday: '화요일',
  wednesday: '수요일',
  thursday: '목요일',
  friday: '금요일',
  saturday: '토요일',
  sunday: '일요일',
};

const DAYS: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// JS getDay()는 일요일=0, 월요일=1 ... 토요일=6
const DAY_INDEX_MAP: DayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const minute = i % 2 === 0 ? '00' : '30';
  return `${String(hour).padStart(2, '0')}:${minute}`;
});

const ScheduleModal = ({ isOpen, onClose, onSave, initialSchedule }: ScheduleModalProps) => {
  const [schedule, setSchedule] = useState<OperatingSchedule>(initialSchedule);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState<string>('');

  // 오늘 요일 구하기
  const today = DAY_INDEX_MAP[new Date().getDay()];

  useEffect(() => {
    setSchedule(initialSchedule);
    setShowConfirmModal(false);
    setConfirmMessage('');
  }, [initialSchedule, isOpen]);

  if (!isOpen) return null;

  // 오늘 스케줄 변경 시 확인이 필요한지 체크
  const checkTodayScheduleConfirm = (): string | null => {
    const todaySchedule = schedule[today];
    const initialTodaySchedule = initialSchedule[today];

    // 오늘 스케줄이 변경되지 않았으면 확인 불필요
    if (todaySchedule.openTime === initialTodaySchedule.openTime &&
        todaySchedule.enabled === initialTodaySchedule.enabled) {
      return null;
    }

    // 오늘을 미운영으로 변경하는 경우
    if (!todaySchedule.enabled && initialTodaySchedule.enabled) {
      return '오늘 설정을 미운영으로 변경했습니다.\n이 설정은 다음 주부터 적용됩니다.';
    }

    // 오늘 운영이 활성화되어 있고 시간이 변경된 경우
    if (todaySchedule.enabled) {
      const now = new Date();
      const [hour, minute] = todaySchedule.openTime.split(':').map(Number);
      const openTime = new Date();
      openTime.setHours(hour, minute, 0, 0);

      const diffMinutes = (openTime.getTime() - now.getTime()) / (1000 * 60);

      if (diffMinutes < 0) {
        // 이미 지난 시간
        return '오늘 설정 시간이 이미 지났습니다.\n이 설정은 다음 주부터 적용됩니다.';
      } else if (diffMinutes <= 30) {
        // 30분 이내
        return `오늘 ${Math.round(diffMinutes)}분 후 자동 오픈됩니다.\n계속 진행하시겠습니까?`;
      }
    }

    return null;
  };

  const handleSave = () => {
    const confirmMsg = checkTodayScheduleConfirm();
    if (confirmMsg) {
      setConfirmMessage(confirmMsg);
      setShowConfirmModal(true);
      return;
    }
    // 확인 불필요: 바로 저장
    onSave(schedule);
    onClose();
  };

  const handleConfirmSave = () => {
    setShowConfirmModal(false);
    onSave(schedule);
    onClose();
  };

  const handleScheduleChange = (day: DayOfWeek, field: 'enabled' | 'openTime', value: boolean | string) => {
    setSchedule(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  return (
    <>
      <div className="modal-overlay">
        <div className="modal schedule-modal">
          <div className="modal-header">
            <h2 className="modal-title">운영 시간 설정</h2>
            <button className="modal-close" onClick={onClose}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="modal-body">
            <p className="setting-description">설정된 시간에 원격 웨이팅이 자동으로 오픈됩니다. 마감은 수동으로 처리합니다.</p>

            <div className="schedule-list">
              {DAYS.map((day) => (
                <div key={day} className={`schedule-item ${!schedule[day].enabled ? 'disabled' : ''} ${day === today ? 'today' : ''}`}>
                  <div className="schedule-day">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={schedule[day].enabled}
                        onChange={(e) => handleScheduleChange(day, 'enabled', e.target.checked)}
                      />
                      <span className="checkmark"></span>
                      <span className="day-name">{DAY_LABELS[day]}</span>
                    </label>
                    {day === today && <span className="today-badge">오늘</span>}
                  </div>
                  <div className="schedule-time">
                    {schedule[day].enabled ? (
                      <>
                        <span className="time-label">오픈 시간</span>
                        <select
                          value={schedule[day].openTime}
                          onChange={(e) => handleScheduleChange(day, 'openTime', e.target.value)}
                        >
                          {TIME_OPTIONS.map((time) => (
                            <option key={time} value={time}>{time}</option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <span className="status-label closed">미운영</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button className="btn-cancel" onClick={onClose}>닫기</button>
            <button className="btn-save" onClick={handleSave}>저장</button>
          </div>
        </div>
      </div>

      {/* 컨펌 모달 */}
      {showConfirmModal && (
        <div className="modal-overlay confirm-overlay">
          <div className="modal confirm-modal">
            <div className="confirm-modal-body">
              <div className="confirm-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
              </div>
              <p className="confirm-message">{confirmMessage}</p>
            </div>
            <div className="confirm-modal-footer">
              <button className="btn-cancel" onClick={() => setShowConfirmModal(false)}>취소</button>
              <button className="btn-save" onClick={handleConfirmSave}>확인</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ScheduleModal;
