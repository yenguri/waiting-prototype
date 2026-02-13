import { useState, useEffect } from 'react';
import type { WaitingPolicy } from '../types/waiting';

interface WaitingPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (policy: WaitingPolicy) => void;
  initialPolicy: WaitingPolicy;
}

const WaitingPolicyModal = ({ isOpen, onClose, onSave, initialPolicy }: WaitingPolicyModalProps) => {
  const [policy, setPolicy] = useState<WaitingPolicy>(initialPolicy);

  useEffect(() => {
    setPolicy(initialPolicy);
  }, [initialPolicy, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(policy);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal policy-modal">
        <div className="modal-header">
          <h2 className="modal-title">웨이팅 정책 관리</h2>
          <button className="modal-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {/* 대기 시간 설정 */}
          <div className="setting-section">
            <div className="setting-header">
              <span className="setting-label">대기 시간 설정</span>
              <div className="toggle-wrapper">
                <div
                  className={`toggle ${policy.waitingTimeEnabled ? 'active' : ''}`}
                  onClick={() => setPolicy({ ...policy, waitingTimeEnabled: !policy.waitingTimeEnabled })}
                >
                  <div className="toggle-knob" />
                </div>
              </div>
            </div>

            {policy.waitingTimeEnabled && (
              <div className="setting-content">
                <div className="setting-row">
                  <div className="setting-field">
                    <label>평균 대기 시간</label>
                    <input
                      type="number"
                      value={policy.averageWaitingTime}
                      onChange={(e) => setPolicy({ ...policy, averageWaitingTime: parseInt(e.target.value) || 0 })}
                      min={1}
                    />
                    <span>분</span>
                  </div>
                  <div className="setting-field">
                    <label>최대 대기 시간</label>
                    <input
                      type="number"
                      value={policy.maxWaitingTime}
                      onChange={(e) => setPolicy({ ...policy, maxWaitingTime: parseInt(e.target.value) || 0 })}
                      min={1}
                    />
                    <span>분</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 자동 취소 설정 */}
          <div className="setting-section">
            <div className="setting-header">
              <span className="setting-label">대기 자동 취소</span>
              <div className="toggle-wrapper">
                <div
                  className={`toggle ${policy.autoCancelEnabled ? 'active' : ''}`}
                  onClick={() => setPolicy({ ...policy, autoCancelEnabled: !policy.autoCancelEnabled })}
                >
                  <div className="toggle-knob" />
                </div>
              </div>
            </div>

            {policy.autoCancelEnabled && (
              <div className="setting-content">
                <div className="setting-field">
                  <label>호출 후</label>
                  <input
                    type="number"
                    value={policy.autoCancelMinutes}
                    onChange={(e) => setPolicy({ ...policy, autoCancelMinutes: parseInt(e.target.value) || 0 })}
                    min={1}
                  />
                  <span>분 후 자동 취소</span>
                </div>
              </div>
            )}
          </div>

        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>닫기</button>
          <button className="btn-save" onClick={handleSave}>저장</button>
        </div>
      </div>
    </div>
  );
};

export default WaitingPolicyModal;
