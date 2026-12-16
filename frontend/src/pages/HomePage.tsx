import {
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  Empty,
  Modal,
  Progress,
  Space,
  Typography,
} from 'antd'
import { formatDisplayDate } from '../lib/dates'
import type { ScheduleConfig } from '../types/schedule'

interface HomePageProps {
  schedules: ScheduleConfig[]
  onCreate: () => void
  onOpen: (schedule: ScheduleConfig) => void
  onEdit: (schedule: ScheduleConfig) => void
  onDelete: (schedule: ScheduleConfig) => void
}

export const HomePage = ({
  schedules,
  onCreate,
  onOpen,
  onEdit,
  onDelete,
}: HomePageProps) => {
  if (schedules.length === 0) {
    return (
      <Empty
        description="Você ainda não possui cronogramas"
        image={Empty.PRESENTED_IMAGE_SIMPLE}
      >
        <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>
          Criar primeiro cronograma
        </Button>
      </Empty>
    )
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Meus cronogramas</Typography.Title>
          <Typography.Text type="secondary">
            Organize horários, matérias e progresso.
          </Typography.Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>
          Novo cronograma
        </Button>
      </div>
      <div className="schedule-grid">
        {schedules.map((schedule) => {
          const completed = schedule.sessions.filter((session) => session.completed).length
          const percent =
            schedule.sessions.length === 0
              ? 0
              : Math.round((completed / schedule.sessions.length) * 100)
          return (
            <Card
              key={schedule.id}
              title={schedule.name}
              actions={[
                <Button
                  key="open"
                  type="text"
                  icon={<EyeOutlined />}
                  onClick={() => onOpen(schedule)}
                >
                  Abrir
                </Button>,
                <Button
                  key="edit"
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => onEdit(schedule)}
                >
                  Editar
                </Button>,
                <Button
                  key="delete"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() =>
                    Modal.confirm({
                      title: 'Excluir cronograma?',
                      content: `O cronograma "${schedule.name}" será removido permanentemente.`,
                      okText: 'Excluir',
                      cancelText: 'Cancelar',
                      okButtonProps: { danger: true },
                      onOk: () => onDelete(schedule),
                    })
                  }
                >
                  Excluir
                </Button>,
              ]}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <Typography.Text>
                  <CalendarOutlined /> {formatDisplayDate(schedule.startDate)} até{' '}
                  {formatDisplayDate(schedule.endDate)}
                </Typography.Text>
                <Typography.Text type="secondary">
                  {schedule.subjects.length} matérias · {schedule.sessions.length} sessões
                </Typography.Text>
                <Progress percent={percent} />
              </Space>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

