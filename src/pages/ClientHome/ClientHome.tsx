/**
 * Client Home Page
 * Landing page for customers to book appointments
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageLayout, Card } from '../../components/ui'
import { useToast } from '../../hooks'
import BookingForm from '../../components/BookingForm/BookingForm'
import OnboardingCallout from '../../components/OnboardingCallout/OnboardingCallout'
import Toast from '../../components/Toast/Toast'

export default function ClientHome() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [showForm, setShowForm] = useState(false)
  const { toast, showToast, hideToast } = useToast()

  return (
    <PageLayout title="Slotty" subtitle="powered by FrontRear">
      <Card>
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Slotty
          </h2>
          <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            powered by FrontRear
          </div>
          <div className="text-sm md:text-base text-gray-800 dark:text-gray-200 mt-4">
            {t('onboarding.home.description')}
          </div>
        </div>

        <OnboardingCallout
          storageKey="onboarding.home"
          title={t('onboarding.home.title')}
          description={t('onboarding.home.body')}
          ctaLabel={t('onboarding.gotIt')}
        />

        {toast && <Toast message={toast.message} variant={toast.variant} onClose={hideToast} />}

        {showForm ? (
          <div className="max-w-2xl mx-auto">
            <BookingForm
              onSuccess={() => setShowForm(false)}
              onCancel={() => setShowForm(false)}
              onToast={showToast}
              requireSmsConfirmation
            />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <CustomerFlowCard
              title={t('home.customerFlowTitle')}
              description={t('home.customerFlowDescription')}
              buttonLabel={t('home.newAppointment')}
              buttonTooltip={t('onboarding.home.newAppointmentTooltip')}
              onClick={() => setShowForm(true)}
            />
            <button
              onClick={() => navigate('/admin-entry')}
              className="w-full text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
            >
              {t('home.adminLogin')}
            </button>
          </div>
        )}
      </Card>
    </PageLayout>
  )
}

interface CustomerFlowCardProps {
  title: string
  description: string
  buttonLabel: string
  buttonTooltip: string
  onClick: () => void
}

function CustomerFlowCard({
  title,
  description,
  buttonLabel,
  buttonTooltip,
  onClick,
}: CustomerFlowCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{description}</p>
      <button
        onClick={onClick}
        title={buttonTooltip}
        className="mt-4 w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors text-base min-h-[44px]"
      >
        {buttonLabel}
      </button>
    </div>
  )
}
