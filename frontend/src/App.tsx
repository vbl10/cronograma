
import { Alert, ConfigProvider, Spin } from 'antd'
import ptBR from 'antd/locale/pt_BR'
import { useState } from 'react'
import { AppLayout } from './components/layout/AppLayout'
import { ScheduleForm } from './components/schedules/ScheduleForm'
import { useSchedules } from './hooks/useSchedules'
import { HomePage } from './pages/HomePage'
import { ScheduleDetailPage } from './pages/ScheduleDetailPage'
import { appTheme } from './theme/theme'
import type { ScheduleConfig } from './types/schedule'

type Screen =
  | { type: 'home' }
  | { type: 'detail'; scheduleId: string }
  | { type: 'form'; schedule?: ScheduleConfig }

function App() {
  const {
    schedules,
    error,
    saveSchedule,
    deleteSchedule,
    updateSession,
    clearError,
  } = useSchedules()
  const [screen, setScreen] = useState<Screen>({ type: 'home' })
  const selectedSchedule =
    screen.type === 'detail'
      ? schedules.find((schedule) => schedule.id === screen.scheduleId)
      : undefined

  const openSchedule = (schedule: ScheduleConfig) =>
    setScreen({ type: 'detail', scheduleId: schedule.id })

  const handleSave = (schedule: ScheduleConfig) => {
    if (!saveSchedule(schedule)) return false
    setScreen({ type: 'detail', scheduleId: schedule.id })
    return true
  }

  return (
    <ConfigProvider locale={ptBR} theme={appTheme}>
      <AppLayout
        schedules={schedules}
        selectedId={selectedSchedule?.id}
        onSelect={(id) => setScreen({ type: 'detail', scheduleId: id })}
        onCreate={() => setScreen({ type: 'form' })}
      >
        {error && (
          <Alert
            banner
            closable
            message={error}
            type="error"
            onClose={clearError}
          />
        )}
        {screen.type === 'home' && (
          <HomePage
            schedules={schedules}
            onCreate={() => setScreen({ type: 'form' })}
            onOpen={openSchedule}
            onEdit={(schedule) => setScreen({ type: 'form', schedule })}
            onDelete={(schedule) => {
              if (deleteSchedule(schedule.id)) {
                setScreen({ type: 'home' })
              }
            }}
          />
        )}
        {screen.type === 'form' && (
          <div className="page">
            <ScheduleForm
              schedule={screen.schedule}
              onSave={handleSave}
              onCancel={() => setScreen({ type: 'home' })}
            />
          </div>
        )}
        {screen.type === 'detail' &&
          (selectedSchedule ? (
            <ScheduleDetailPage
              schedule={selectedSchedule}
              onBack={() => setScreen({ type: 'home' })}
              onEdit={() => setScreen({ type: 'form', schedule: selectedSchedule })}
              onToggleSession={(sessionId, completed) =>
                updateSession(selectedSchedule.id, sessionId, completed)
              }
            />
          ) : (
            <Spin tip="Carregando cronograma..." />
          ))}
      </AppLayout>
    </ConfigProvider>
  )
}

export default App
