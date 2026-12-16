import {
  CalendarOutlined,
  CheckCircleFilled,
  EditOutlined,
  LeftOutlined,
} from '@ant-design/icons'
import {
  Button,
  Calendar,
  Card,
  Checkbox,
  Col,
  List,
  Row,
  Space,
  Tag,
  Typography,
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useMemo, useState } from 'react'
import { formatDate, formatDisplayDate } from '../lib/dates'
import { calendarStatusColors } from '../theme/theme'
import type { ScheduleConfig, StudySession } from '../types/schedule'
import { ProgressOverview } from '../components/progress/ProgressOverview'

interface ScheduleDetailPageProps {
  schedule: ScheduleConfig
  onBack: () => void
  onEdit: () => void
  onToggleSession: (sessionId: string, completed: boolean) => void
}

type DayStatus = 'completed' | 'overdue' | 'current' | 'future'

const getDayStatus = (
  sessions: StudySession[],
  date: string,
  today: string,
): DayStatus => {
  if (sessions.length > 0 && sessions.every((session) => session.completed)) {
    return 'completed'
  }
  if (date < today) return 'overdue'
  if (date === today) return 'current'
  return 'future'
}

const statusLabels: Record<DayStatus, string> = {
  completed: 'Concluído',
  overdue: 'Atrasado',
  current: 'Hoje',
  future: 'Futuro',
}

export const ScheduleDetailPage = ({
  schedule,
  onBack,
  onEdit,
  onToggleSession,
}: ScheduleDetailPageProps) => {
  const today = formatDate(new Date())
  const [selectedDate, setSelectedDate] = useState(today)
  const sessionsByDate = useMemo(
    () =>
      schedule.sessions.reduce<Record<string, StudySession[]>>((result, session) => {
        result[session.date] = [...(result[session.date] ?? []), session]
        return result
      }, {}),
    [schedule.sessions],
  )
  const selectedSessions = sessionsByDate[selectedDate] ?? []
  const selectedStatus = getDayStatus(selectedSessions, selectedDate, today)

  return (
    <div className="page">
      <Space>
        <Button icon={<LeftOutlined />} onClick={onBack}>
          Voltar
        </Button>
        <Button icon={<EditOutlined />} onClick={onEdit}>
          Editar
        </Button>
      </Space>
      <div className="page-heading detail-heading">
        <div>
          <Typography.Title level={2}>{schedule.name}</Typography.Title>
          <Typography.Text type="secondary">
            <CalendarOutlined /> {formatDisplayDate(schedule.startDate)} até{' '}
            {formatDisplayDate(schedule.endDate)}
          </Typography.Text>
        </div>
      </div>

      <ProgressOverview schedule={schedule} />

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={15}>
          <Card title="Calendário">
            <Calendar
              value={dayjs(selectedDate)}
              onSelect={(value: Dayjs) => setSelectedDate(formatDate(value.toDate()))}
              fullscreen={false}
              fullCellRender={(date) => {
                const dateKey = formatDate(date.toDate())
                const sessions = sessionsByDate[dateKey] ?? []
                if (sessions.length === 0) return <div className="calendar-cell empty" />
                const status = getDayStatus(sessions, dateKey, today)
                const names = sessions.map((session) => session.subjectName).join(', ')
                return (
                  <div
                    className="calendar-cell"
                    style={{ backgroundColor: calendarStatusColors[status] }}
                    title={names}
                  >
                    <span className="calendar-day">{date.date()}</span>
                    <span className="calendar-subjects">{names}</span>
                  </div>
                )
              }}
            />
          </Card>
        </Col>
        <Col xs={24} xl={9}>
          <Card title={formatDisplayDate(selectedDate)}>
            {selectedSessions.length === 0 ? (
              <Typography.Text type="secondary">
                Nenhuma sessão programada para este dia.
              </Typography.Text>
            ) : (
              <>
                <Tag
                  color={
                    selectedStatus === 'future'
                      ? undefined
                      : calendarStatusColors[selectedStatus]
                  }
                >
                  {statusLabels[selectedStatus]}
                </Tag>
                <List
                  dataSource={selectedSessions}
                  renderItem={(session) => (
                    <List.Item>
                      <Checkbox
                        checked={session.completed}
                        onChange={(event) =>
                          onToggleSession(session.id, event.target.checked)
                        }
                      >
                        <Space direction="vertical" size={0}>
                          <Typography.Text strong>{session.subjectName}</Typography.Text>
                          <Typography.Text type="secondary">
                            {session.start}–{session.end} ({session.minutes} min)
                          </Typography.Text>
                        </Space>
                      </Checkbox>
                      {session.completed && (
                        <CheckCircleFilled style={{ color: calendarStatusColors.completed }} />
                      )}
                    </List.Item>
                  )}
                />
              </>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

