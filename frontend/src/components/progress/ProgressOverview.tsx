import { Card, Col, Progress, Row, Typography } from 'antd'
import { progressColor } from '../../theme/theme'
import type { ScheduleConfig } from '../../types/schedule'

interface ProgressOverviewProps {
  schedule: ScheduleConfig
}

export const ProgressOverview = ({ schedule }: ProgressOverviewProps) => {
  const completed = schedule.sessions.filter((session) => session.completed).length
  const total = schedule.sessions.length
  const overall = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <Card title="Progresso">
      <Row gutter={[16, 16]} align="middle">
        <Col xs={24} sm={8} style={{ textAlign: 'center' }}>
          <Progress
            type="dashboard"
            percent={overall}
            strokeColor={progressColor(overall)}
            format={(value) => `${value}%`}
          />
          <Typography.Text>Concluído no geral</Typography.Text>
        </Col>
        {schedule.subjects.map((subject) => {
          const subjectSessions = schedule.sessions.filter(
            (session) => session.subjectId === subject.id,
          )
          const subjectCompleted = subjectSessions.filter(
            (session) => session.completed,
          ).length
          const percentage =
            subjectSessions.length === 0
              ? 0
              : Math.round((subjectCompleted / subjectSessions.length) * 100)

          return (
            <Col xs={12} sm={8} md={4} key={subject.id} style={{ textAlign: 'center' }}>
              <Progress
                type="circle"
                percent={percentage}
                size={96}
                strokeColor={progressColor(percentage)}
              />
              <Typography.Text ellipsis>{subject.name}</Typography.Text>
            </Col>
          )
        })}
      </Row>
    </Card>
  )
}

