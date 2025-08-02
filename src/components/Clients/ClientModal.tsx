import { useState, useEffect } from 'react';
import { Button } from '../UI/Button';
import { DEFAULT_LESSON_DURATION } from '../../utils/constants';
import { X } from 'lucide-react';
import type { Client, ClientFormData } from '../../types';
import styles from './ClientModal.module.css';

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (client: ClientFormData) => void;
  onDelete?: (id: string) => void;
  editingClient: Client | null;
  isNameTaken: (name: string, excludeId?: string) => boolean;
}

export function ClientModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingClient,
  isNameTaken
}: ClientModalProps) {
  const [formData, setFormData] = useState<ClientFormData>({
    name: '',
    hourlyRate: 120,
    instructor: 'me',
    defaultLessonType: 'private',
    defaultDuration: DEFAULT_LESSON_DURATION,
    email: '',
    phone: '',
    notes: '',
    isActive: true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (editingClient) {
      setFormData({
        name: editingClient.name,
        hourlyRate: editingClient.hourlyRate,
        instructor: editingClient.instructor,
        defaultLessonType: editingClient.defaultLessonType,
        defaultDuration: editingClient.defaultDuration,
        email: editingClient.email || '',
        phone: editingClient.phone || '',
        notes: editingClient.notes || '',
        isActive: editingClient.isActive
      });
    } else {
      // Reset form for new client
      setFormData({
        name: '',
        hourlyRate: 120,
        instructor: 'me',
        defaultLessonType: 'private',
        defaultDuration: DEFAULT_LESSON_DURATION,
        email: '',
        phone: '',
        notes: '',
        isActive: true
      });
    }
    setErrors({});
  }, [editingClient, isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Client name is required';
    } else if (isNameTaken(formData.name.trim(), editingClient?.id)) {
      newErrors.name = 'A client with this name already exists';
    }

    // Rate validation
    if (formData.hourlyRate <= 0) {
      newErrors.hourlyRate = 'Hourly rate must be greater than 0';
    } else if (formData.hourlyRate < 80) {
      newErrors.hourlyRate = 'Rate should be at least $80/hour (your base rate)';
    }

    // Duration validation
    if (formData.defaultDuration < 15) {
      newErrors.defaultDuration = 'Duration must be at least 15 minutes';
    }

    // Email validation (optional but format check)
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      onSave({
        ...formData,
        name: formData.name.trim()
      });
    }
  };

  const handleChange = (field: keyof ClientFormData, value: string | number | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h3>{editingClient ? 'Edit Client' : 'Add New Client'}</h3>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label>Client Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Enter client name"
              className={errors.name ? styles.error : ''}
              required
            />
            {errors.name && <span className={styles.errorText}>{errors.name}</span>}
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Hourly Rate *</label>
              <div className={styles.inputWithPrefix}>
                <span className={styles.prefix}>$</span>
                <input
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) => handleChange('hourlyRate', parseFloat(e.target.value) || 0)}
                  min="1"
                  step="1"
                  className={errors.hourlyRate ? styles.error : ''}
                  required
                />
              </div>
              {errors.hourlyRate && <span className={styles.errorText}>{errors.hourlyRate}</span>}
            </div>

            <div className={styles.formGroup}>
              <label>Instructor</label>
              <select
                value={formData.instructor}
                onChange={(e) => handleChange('instructor', e.target.value as 'me' | 'richard')}
              >
                <option value="me">My Client</option>
                <option value="richard">Richard Sipala's Client</option>
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Default Lesson Type</label>
              <select
                value={formData.defaultLessonType}
                onChange={(e) => handleChange('defaultLessonType', e.target.value as 'private' | 'group' | 'clinic')}
              >
                <option value="private">Private</option>
                <option value="group">Group</option>
                <option value="clinic">Clinic</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>Default Duration (minutes)</label>
              <input
                type="number"
                value={formData.defaultDuration}
                onChange={(e) => handleChange('defaultDuration', parseInt(e.target.value) || 60)}
                min="15"
                step="15"
                className={errors.defaultDuration ? styles.error : ''}
              />
              {errors.defaultDuration && <span className={styles.errorText}>{errors.defaultDuration}</span>}
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Email (optional)</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="client@example.com"
                className={errors.email ? styles.error : ''}
              />
              {errors.email && <span className={styles.errorText}>{errors.email}</span>}
            </div>

            <div className={styles.formGroup}>
              <label>Phone (optional)</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Notes (optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Additional notes about the client..."
              rows={3}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => handleChange('isActive', e.target.checked)}
              />
              <span className={styles.checkboxText}>Active Client</span>
            </label>
          </div>

          <div className={styles.actions}>
            {editingClient && onDelete && (
              <Button
                type="button"
                variant="danger"
                onClick={() => onDelete(editingClient.id)}
              >
                Delete Client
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
                {editingClient ? 'Update' : 'Add'} Client
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
} 