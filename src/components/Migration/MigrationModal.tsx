import { useState } from 'react'
import { Button } from '../UI/Button'
import { Card } from '../UI/Card'
import { 
  hasLocalStorageData, 
  getLocalStorageData, 
  migrateToSupabase, 
  clearLocalStorageData,
  createLocalStorageBackup,
  checkSupabaseConnection 
} from '../../lib/supabaseMigration'
import { Cloud, Download, Upload, AlertTriangle, CheckCircle, X } from 'lucide-react'
import styles from './MigrationModal.module.css'

interface MigrationModalProps {
  isOpen: boolean
  onClose: () => void
  onMigrationComplete: () => void
}

type MigrationStep = 'check' | 'backup' | 'migrate' | 'complete' | 'error'

export function MigrationModal({ isOpen, onClose, onMigrationComplete }: MigrationModalProps) {
  const [currentStep, setCurrentStep] = useState<MigrationStep>('check')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [migrationResult, setMigrationResult] = useState<any>(null)
  const [localData, setLocalData] = useState<{ clients: any[], lessons: any[] }>({ clients: [], lessons: [] })

  if (!isOpen) return null

  const handleCheckData = () => {
    const data = getLocalStorageData()
    setLocalData(data)
    setCurrentStep('backup')
  }

  const handleCreateBackup = () => {
    try {
      const backup = createLocalStorageBackup()
      const blob = new Blob([backup], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `tennis-tracker-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      setCurrentStep('migrate')
    } catch (err) {
      setError('Failed to create backup')
    }
  }

  const handleMigrate = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      // First check connection
      const connectionCheck = await checkSupabaseConnection()
      if (!connectionCheck.connected) {
        throw new Error(connectionCheck.error || 'Cannot connect to Supabase')
      }

      // Perform migration
      const result = await migrateToSupabase()
      setMigrationResult(result)
      
      if (result.success) {
        clearLocalStorageData()
        setCurrentStep('complete')
      } else {
        setError(result.errors.join(', '))
        setCurrentStep('error')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Migration failed')
      setCurrentStep('error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleComplete = () => {
    onMigrationComplete()
    onClose()
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 'check':
        return (
          <div className={styles.stepContent}>
            <div className={styles.stepIcon}>
              <Cloud size={48} />
            </div>
            <h3>Migrate to Cloud Storage</h3>
            <p>
              Upgrade your tennis tracker to use Supabase cloud storage for better data security,
              cross-device sync, and backup protection.
            </p>
            <div className={styles.benefits}>
              <div className={styles.benefit}>
                <CheckCircle size={16} />
                <span>Access from any device</span>
              </div>
              <div className={styles.benefit}>
                <CheckCircle size={16} />
                <span>Automatic cloud backup</span>
              </div>
              <div className={styles.benefit}>
                <CheckCircle size={16} />
                <span>Real-time sync</span>
              </div>
              <div className={styles.benefit}>
                <CheckCircle size={16} />
                <span>Professional data security</span>
              </div>
            </div>
            <div className={styles.stepActions}>
              <Button onClick={onClose} variant="secondary">
                Maybe Later
              </Button>
              <Button onClick={handleCheckData} variant="primary">
                Start Migration
              </Button>
            </div>
          </div>
        )

      case 'backup':
        return (
          <div className={styles.stepContent}>
            <div className={styles.stepIcon}>
              <Download size={48} />
            </div>
            <h3>Create Data Backup</h3>
            <p>
              Before migrating, let's create a backup of your current data. This ensures you never lose your information.
            </p>
            <div className={styles.dataPreview}>
              <div className={styles.dataItem}>
                <strong>{localData.clients.length}</strong> clients
              </div>
              <div className={styles.dataItem}>
                <strong>{localData.lessons.length}</strong> lessons
              </div>
            </div>
            <div className={styles.stepActions}>
              <Button onClick={() => setCurrentStep('check')} variant="secondary">
                Back
              </Button>
              <Button onClick={handleCreateBackup} variant="primary">
                Download Backup
              </Button>
            </div>
          </div>
        )

      case 'migrate':
        return (
          <div className={styles.stepContent}>
            <div className={styles.stepIcon}>
              <Upload size={48} />
            </div>
            <h3>Ready to Migrate</h3>
            <p>
              Your data backup has been downloaded. Now we'll migrate your data to Supabase cloud storage.
            </p>
            <div className={styles.warning}>
              <AlertTriangle size={16} />
              <span>Make sure you've set up your Supabase project and added the credentials to your environment.</span>
            </div>
            <div className={styles.stepActions}>
              <Button onClick={() => setCurrentStep('backup')} variant="secondary" disabled={isLoading}>
                Back
              </Button>
              <Button onClick={handleMigrate} variant="primary" disabled={isLoading}>
                {isLoading ? 'Migrating...' : 'Start Migration'}
              </Button>
            </div>
          </div>
        )

      case 'complete':
        return (
          <div className={styles.stepContent}>
            <div className={styles.stepIcon}>
              <CheckCircle size={48} className={styles.successIcon} />
            </div>
            <h3>Migration Complete!</h3>
            <p>
              Your data has been successfully migrated to Supabase. You can now enjoy cloud storage benefits!
            </p>
            {migrationResult && (
              <div className={styles.migrationSummary}>
                <div className={styles.summaryItem}>
                  <strong>{migrationResult.clientsMigrated}</strong> clients migrated
                </div>
                <div className={styles.summaryItem}>
                  <strong>{migrationResult.lessonsMigrated}</strong> lessons migrated
                </div>
              </div>
            )}
            <div className={styles.stepActions}>
              <Button onClick={handleComplete} variant="primary">
                Continue to App
              </Button>
            </div>
          </div>
        )

      case 'error':
        return (
          <div className={styles.stepContent}>
            <div className={styles.stepIcon}>
              <AlertTriangle size={48} className={styles.errorIcon} />
            </div>
            <h3>Migration Failed</h3>
            <p>There was an issue migrating your data. Don't worry - your local data is still safe.</p>
            {error && (
              <div className={styles.errorDetails}>
                <strong>Error:</strong> {error}
              </div>
            )}
            <div className={styles.stepActions}>
              <Button onClick={() => setCurrentStep('migrate')} variant="secondary">
                Try Again
              </Button>
              <Button onClick={onClose} variant="primary">
                Close
              </Button>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>Cloud Migration</h2>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <div className={styles.content}>
          {renderStepContent()}
        </div>
      </div>
    </div>
  )
} 