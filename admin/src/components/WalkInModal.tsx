import { useState } from 'react';
import type { WalkInFormData, PartySize } from '../types/waiting';

interface WalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: WalkInFormData) => void;
}

const WalkInModal = ({ isOpen, onClose, onSubmit }: WalkInModalProps) => {
  const [formData, setFormData] = useState<WalkInFormData>({
    phoneNumber: '',
    email: '',
    partySize: { adult: 1, child: 0, infant: 0 },
    notificationChannel: 'phone',
    highChairCount: 0,
    requests: '',
  });

  if (!isOpen) return null;

  const handlePartySizeChange = (key: keyof PartySize, value: number) => {
    if (value < 0) return;
    setFormData({
      ...formData,
      partySize: { ...formData.partySize, [key]: value },
    });
  };

  const handleSubmit = () => {
    onSubmit(formData);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      phoneNumber: '',
      email: '',
      partySize: { adult: 1, child: 0, infant: 0 },
      notificationChannel: 'phone',
      highChairCount: 0,
      requests: '',
    });
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal walkin-modal">
        <div className="modal-header">
          <h2 className="modal-title">현장 대기 추가</h2>
          <button className="modal-close" onClick={handleClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {/* 발송 방식 */}
          <div className="form-row">
            <label className="form-label">발송 방식</label>
            <div className="radio-group">
              <label className="radio-label">
                <input
                  type="radio"
                  name="notificationChannel"
                  checked={formData.notificationChannel === 'phone'}
                  onChange={() => setFormData({ ...formData, notificationChannel: 'phone' })}
                />
                <span className="radio-custom"></span>
                <span>휴대폰</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="notificationChannel"
                  checked={formData.notificationChannel === 'email'}
                  onChange={() => setFormData({ ...formData, notificationChannel: 'email' })}
                />
                <span className="radio-custom"></span>
                <span>이메일</span>
              </label>
            </div>
          </div>

          {/* 전화번호 - 휴대폰 선택 시 표시 */}
          {formData.notificationChannel === 'phone' && (
            <div className="form-row">
              <label className="form-label">전화번호</label>
              <input
                type="tel"
                className="form-input"
                placeholder="전화번호 입력"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              />
            </div>
          )}

          {/* 이메일 - 이메일 선택 시 표시 */}
          {formData.notificationChannel === 'email' && (
            <div className="form-row">
              <label className="form-label">이메일</label>
              <input
                type="email"
                className="form-input"
                placeholder="이메일 입력"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          )}

          {/* 인원수 */}
          <div className="form-row">
            <label className="form-label">인원수</label>
            <div className="party-inputs-inline">
              <div className="party-input-item">
                <span className="party-label-sm">성인</span>
                <input
                  type="number"
                  className="form-input-sm"
                  value={formData.partySize.adult || ''}
                  min={0}
                  onChange={(e) => handlePartySizeChange('adult', parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="party-input-item">
                <span className="party-label-sm">어린이</span>
                <input
                  type="number"
                  className="form-input-sm"
                  value={formData.partySize.child || ''}
                  min={0}
                  onChange={(e) => handlePartySizeChange('child', parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="party-input-item">
                <span className="party-label-sm">유아</span>
                <input
                  type="number"
                  className="form-input-sm"
                  value={formData.partySize.infant || ''}
                  min={0}
                  onChange={(e) => handlePartySizeChange('infant', parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="party-input-item">
                <span className="party-label-sm">유아의자</span>
                <input
                  type="number"
                  className="form-input-sm"
                  value={formData.highChairCount || ''}
                  min={0}
                  onChange={(e) => setFormData({ ...formData, highChairCount: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>

        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={handleClose}>닫기</button>
          <button className="btn-save" onClick={handleSubmit}>저장</button>
        </div>
      </div>
    </div>
  );
};

export default WalkInModal;
