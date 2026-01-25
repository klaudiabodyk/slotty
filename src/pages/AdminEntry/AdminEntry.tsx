/**
 * Admin Entry Page
 * Landing page for admin login flow
 */

import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageLayout, Button } from '../../components/ui'

export default function AdminEntry() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <PageLayout
      title={t('home.adminFlowTitle')}
      headerActions={<Button onClick={() => navigate('/client')}>{t('home.back')}</Button>}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-4">
        <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
          {t('home.adminFlowDescription')}
        </p>
        <Button
          variant="secondary"
          fullWidth
          size="lg"
          onClick={() => navigate('/admin/login')}
          title={t('onboarding.home.adminTooltip')}
        >
          {t('home.adminLogin')}
        </Button>
      </div>
    </PageLayout>
  )
}
