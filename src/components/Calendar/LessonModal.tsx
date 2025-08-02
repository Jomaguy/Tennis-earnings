import { useState, useEffect } from 'react';
import { Button } from '../UI/Button';
import { formatDateForInput } from '../../utils/dateUtils';
import { DEFAULT_LESSON_DURATION, DEFAULT_HOURLY_RATE } from '../../utils/constants';
import { formatCurrency } from '../../utils/earningsCalculator';
import { X, User, DollarSign } from 'lucide-react';
import type { Lesson, LessonFormData, Client } from '../../types';
import styles from './LessonModal.module.css';

interface LessonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (lesson: LessonFormData) => void;
  onDelete?: (id: string) => void;
  initialDate: Date | null;
  editingLesson: Lesson | null;
  clients: Client[];
}

export function LessonModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialDate,
  editingLesson,
  clients
}: LessonModalProps) {
  const [formData, setFormData] = useState<LessonFormData>({
    clientId: '',
    date: initialDate ? formatDateForInput(initialDate) : formatDateForInput(new Date()),
    startTime: '09:00',
    duration: DEFAULT_LESSON_DURATION,
    rate: DEFAULT_HOURLY_RATE,
    rateType: 'hourly',
    actualEarnings: undefined,
    studentName: '',
    lessonType: 'private',
    status: 'scheduled',
    instructor: 'me',
    notes: ''
  });

  const [useClientProfile, setUseClientProfile] = useState(true);
  const [isInitialSetup, setIsInitialSetup] = useState(true);

  // Get selected client
  const selectedClient = formData.clientId ? clients.find(c => c.id === formData.clientId) : null;

  // Reset initial setup when modal opens
  useEffect(() => {
    if (isOpen) {
      setIsInitialSetup(true);
    }
  }, [isOpen]);

  useEffect(() => {
    if (editingLesson) {
      setFormData({
        clientId: editingLesson.clientId || '',
        date: formatDateForInput(editingLesson.date),
        startTime: editingLesson.startTime,
        duration: editingLesson.duration,
        rate: editingLesson.rate,
        rateType: editingLesson.rateType,
        actualEarnings: editingLesson.actualEarnings,
        studentName: editingLesson.studentName || '',
        lessonType: editingLesson.lessonType,
        status: editingLesson.status,
        instructor: editingLesson.instructor,
        notes: editingLesson.notes || ''
      });
      setUseClientProfile(!!editingLesson.clientId);
      setIsInitialSetup(false); // Editing existing lesson - don't override manual changes
    } else {
      // Reset form for new lesson
      setFormData({
        clientId: '',
        date: initialDate ? formatDateForInput(new Date(initialDate.getFullYear(), initialDate.getMonth(), initialDate.getDate())) : formatDateForInput(new Date()),
        startTime: '09:00',
        duration: DEFAULT_LESSON_DURATION,
        rate: DEFAULT_HOURLY_RATE,
        rateType: 'hourly',
        actualEarnings: undefined,
        studentName: '',
        lessonType: 'private',
        status: 'scheduled',
        instructor: 'me',
        notes: ''
      });
      setUseClientProfile(true);
      setIsInitialSetup(true); // New lesson - allow client defaults to apply
    }
  }, [editingLesson, initialDate]);

  // Update form when client is selected (only during initial setup, not when editing)
  useEffect(() => {
    if (selectedClient && useClientProfile && isInitialSetup) {
      setFormData(prev => ({
        ...prev,
        duration: selectedClient.defaultDuration,
        rate: selectedClient.hourlyRate,
        studentName: selectedClient.name,
        lessonType: selectedClient.defaultLessonType,
        instructor: selectedClient.instructor
      }));
      // After applying defaults, switch back to editing mode to preserve manual changes
      setIsInitialSetup(false);
    }
  }, [selectedClient, useClientProfile, isInitialSetup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleClientChange = (clientId: string) => {
    setFormData(prev => ({
      ...prev,
      clientId
    }));
    // When user explicitly changes client, allow defaults to apply
    if (clientId && useClientProfile) {
      setIsInitialSetup(true);
    }
  };

  const toggleClientProfile = () => {
    setUseClientProfile(!useClientProfile);
    if (useClientProfile) {
      // Switching to manual mode - clear client selection
      setFormData(prev => ({
        ...prev,
        clientId: '',
        studentName: '',
        rate: DEFAULT_HOURLY_RATE,
        actualEarnings: undefined,
        duration: DEFAULT_LESSON_DURATION,
        lessonType: 'private',
        instructor: 'me'
      }));
      setIsInitialSetup(false);
    } else {
      // Switching to client profile mode - allow defaults to apply if client is selected
      if (formData.clientId) {
        setIsInitialSetup(true);
      }
    }
  };

  const getInstructorLabel = (instructor: 'me' | 'richard') => {
    return instructor === 'me' ? 'My Client' : 'Richard\'s Client';
  };

  // Calculate earnings preview
  const calculateEarningsPreview = () => {
    if (!formData.rate || !formData.duration) return null;
    
    // If using actual earnings (manual entry), use that directly
    if (!useClientProfile && formData.actualEarnings !== undefined) {
      return { 
        myEarnings: formData.actualEarnings, 
        richardEarnings: 0, 
        totalPaid: formData.actualEarnings,
        isManualEntry: true
      };
    }
    
    const hours = formData.duration / 60;
    const totalPaid = formData.rate * hours;
    
    if (formData.instructor === 'richard') {
      const myEarnings = 80 * hours;
      const richardEarnings = Math.max(0, totalPaid - myEarnings);
      return { myEarnings, richardEarnings, totalPaid, isManualEntry: false };
    } else {
      const baseEarnings = 80 * hours;
      const remaining = Math.max(0, totalPaid - baseEarnings);
      const splitAmount = remaining * 0.5;
      const myEarnings = baseEarnings + splitAmount;
      const richardEarnings = splitAmount;
      return { myEarnings, richardEarnings, totalPaid, isManualEntry: false };
    }
  };

  const earningsPreview = calculateEarningsPreview();

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h3>{editingLesson ? 'Edit Lesson' : 'Add New Lesson'}</h3>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Client Selection Toggle */}
          <div className={styles.formGroup}>
            <div className={styles.toggleSection}>
              <label className={styles.toggleLabel}>
                <input
                  type="checkbox"
                  checked={useClientProfile}
                  onChange={toggleClientProfile}
                />
                <span>Use Client Profile</span>
              </label>
              <p className={styles.toggleHint}>
                {useClientProfile 
                  ? 'Select a client to auto-fill lesson details' 
                  : 'Manually enter lesson details'}
                {formData.lessonType === 'clinic' && (
                  <>
                    <br />
                    <small>💡 Client selection is optional for clinic lessons</small>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Client Selection */}
          {useClientProfile && (
            <div className={styles.formGroup}>
              <label>Select Client *</label>
              <div className={styles.clientSelect}>
                <User size={16} className={styles.selectIcon} />
                <select
                  value={formData.clientId}
                  onChange={(e) => handleClientChange(e.target.value)}
                  required={useClientProfile && formData.lessonType !== 'clinic'}
                  className={styles.selectWithIcon}
                >
                  <option value="">Choose a client...</option>
                  {clients.filter(c => c.isActive).map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name} - {formatCurrency(client.hourlyRate)}/hr ({getInstructorLabel(client.instructor)})
                    </option>
                  ))}
                </select>
              </div>
              
              {selectedClient && (
                <div className={styles.clientPreview}>
                  <div className={styles.clientInfo}>
                    <strong>{selectedClient.name}</strong>
                    <span className={styles.clientDetails}>
                      {formatCurrency(selectedClient.hourlyRate)}/hour • {selectedClient.defaultDuration}min • {selectedClient.defaultLessonType}
                    </span>
                    <span className={`styles.clientBadge ${selectedClient.instructor === 'me' ? styles.myClient : styles.richardClient}`}>
                      {getInstructorLabel(selectedClient.instructor)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Manual Entry Fields (when not using client profile) */}
          {!useClientProfile && (
            <>
              <div className={styles.formGroup}>
                <label>Student Name *</label>
                <input
                  type="text"
                  value={formData.studentName}
                  onChange={(e) => setFormData(prev => ({ ...prev, studentName: e.target.value }))}
                  required
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Hourly Rate *</label>
                  <div className={styles.inputWithPrefix}>
                    <DollarSign size={16} className={styles.inputIcon} />
                    <input
                      type="number"
                      value={formData.rate}
                      onChange={(e) => setFormData(prev => ({ ...prev, rate: parseFloat(e.target.value) || 0 }))}
                      min="1"
                      step="1"
                      required
                      className={styles.inputWithIcon}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Instructor</label>
                  <select
                    value={formData.instructor}
                    onChange={(e) => setFormData(prev => ({ ...prev, instructor: e.target.value as 'me' | 'richard' }))}
                  >
                    <option value="me">My Client</option>
                    <option value="richard">Richard's Client</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Your Actual Earnings (optional)</label>
                <div className={styles.inputWithPrefix}>
                  <DollarSign size={16} className={styles.inputIcon} />
                  <input
                    type="number"
                    value={formData.actualEarnings || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      actualEarnings: e.target.value ? parseFloat(e.target.value) : undefined 
                    }))}
                    min="0"
                    step="5"
                    placeholder="Leave blank to auto-calculate"
                    className={styles.inputWithIcon}
                  />
                </div>
                <small className={styles.fieldHint}>
                  Enter your actual earnings for split lessons, clinics with helpers, or other special cases. 
                  Leave blank to auto-calculate based on hourly rate.
                </small>
              </div>
            </>
          )}

          {/* Common Fields */}
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => {
                  // Parse YYYY-MM-DD as local date to avoid timezone shifts
                  const dateString = e.target.value;
                  setFormData(prev => ({ ...prev, date: dateString }));
                }}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label>Start Time *</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Duration (minutes) *</label>
              <input
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) || 0 }))}
                min="15"
                step="15"
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label>Lesson Type</label>
              <select
                value={formData.lessonType}
                onChange={(e) => setFormData(prev => ({ ...prev, lessonType: e.target.value as 'private' | 'group' | 'clinic' }))}
              >
                <option value="private">Private</option>
                <option value="group">Group</option>
                <option value="clinic">Clinic</option>
              </select>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'scheduled' | 'completed' | 'cancelled' }))}
            >
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label>Notes (optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Any additional notes about the lesson..."
              rows={3}
            />
          </div>

          {/* Earnings Preview */}
          {earningsPreview && (
            <div className={styles.earningsPreview}>
              <h4>
                Earnings Breakdown
                {earningsPreview.isManualEntry && (
                  <span className={styles.manualBadge}>Manual Entry</span>
                )}
              </h4>
              <div className={styles.earningsGrid}>
                <div className={styles.earningsItem}>
                  <span className={styles.earningsLabel}>
                    {earningsPreview.isManualEntry ? 'Your Earnings:' : 'Client Pays:'}
                  </span>
                  <span className={styles.earningsValue}>{formatCurrency(earningsPreview.totalPaid)}</span>
                </div>
                <div className={styles.earningsItem}>
                  <span className={styles.earningsLabel}>You Earn:</span>
                  <span className={styles.earningsValue}>{formatCurrency(earningsPreview.myEarnings)}</span>
                </div>
                {!earningsPreview.isManualEntry && (
                  <div className={styles.earningsItem}>
                    <span className={styles.earningsLabel}>Richard Earns:</span>
                    <span className={styles.earningsValue}>{formatCurrency(earningsPreview.richardEarnings)}</span>
                  </div>
                )}
              </div>
              {earningsPreview.isManualEntry && (
                <p className={styles.manualNote}>
                  Using your manually entered earnings amount
                </p>
              )}
            </div>
          )}

          <div className={styles.actions}>
            {editingLesson && onDelete && (
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  if (onDelete && editingLesson) {
                    const confirmDelete = window.confirm(
                      `Are you sure you want to delete this lesson with ${editingLesson.studentName || 'this student'}?`
                    );
                    if (confirmDelete) {
                      onDelete(editingLesson.id);
                    }
                  }
                }}
              >
                Delete Lesson
              </Button>
            )}
            <div className={styles.rightActions}>
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editingLesson ? 'Update' : 'Add'} Lesson
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
} 