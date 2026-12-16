import {
  CopyOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Space,
  TimePicker,
  Typography,
  message,
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import { formatDate, parseLocalDate } from '../../lib/dates'
import {
  splitIntervalWithBreaks,
  type BreakSettings,
} from '../../lib/intervalBreaks'
import { generateScheduleSessions, preserveCompletion } from '../../lib/scheduler'
import { DEFAULT_BLOCK_DURATION_MINUTES } from '../../lib/storage'
import type {
  ScheduleConfig,
  StudyInterval,
  StudySubject,
  Weekday,
} from '../../types/schedule'

const weekdays: { value: Weekday; label: string }[] = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
  { value: 6, label: 'Sábado' },
]

interface ScheduleFormProps {
  schedule?: ScheduleConfig
  onSave: (schedule: ScheduleConfig) => boolean
  onCancel: () => void
}

const createId = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`

const blankInterval = (): StudyInterval => ({
  id: createId(),
  start: '08:00',
  end: '09:00',
})

const defaultIntervals = (): ScheduleConfig['intervals'] =>
  Object.fromEntries(
    weekdays.map(({ value }) => [value, []]),
  ) as ScheduleConfig['intervals']

const defaultBreakSettings = (): Record<Weekday, BreakSettings> =>
  Object.fromEntries(
    weekdays.map(({ value }) => [
      value,
      { maxSessionMinutes: 50, breakMinutes: 10 },
    ]),
  ) as Record<Weekday, BreakSettings>

const getIntervalMinutes = (intervals: StudyInterval[]) =>
  intervals.reduce((total, interval) => {
    const [startHour, startMinute] = interval.start.split(':').map(Number)
    const [endHour, endMinute] = interval.end.split(':').map(Number)
    const duration =
      endHour * 60 + endMinute - (startHour * 60 + startMinute)

    return duration > 0 ? total + duration : total
  }, 0)

const formatDuration = (totalMinutes: number) => {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}min`
}

const formatIntervalTotal = (intervals: StudyInterval[]) =>
  formatDuration(getIntervalMinutes(intervals))

const getScheduleMinutes = (
  startDate: Dayjs,
  endDate: Dayjs,
  intervals: ScheduleConfig['intervals'],
) => {
  if (endDate.isBefore(startDate, 'day')) return 0

  let totalMinutes = 0
  let currentDate = startDate.startOf('day')
  const lastDate = endDate.startOf('day')

  while (!currentDate.isAfter(lastDate, 'day')) {
    totalMinutes += getIntervalMinutes(intervals[currentDate.day()] ?? [])
    currentDate = currentDate.add(1, 'day')
  }

  return totalMinutes
}

export const ScheduleForm = ({
  schedule,
  onSave,
  onCancel,
}: ScheduleFormProps) => {
  const [name, setName] = useState(schedule?.name ?? '')
  const [startDate, setStartDate] = useState<Dayjs>(
    dayjs(schedule?.startDate ?? formatDate(new Date())),
  )
  const [endDate, setEndDate] = useState<Dayjs>(
    dayjs(schedule?.endDate ?? formatDate(new Date())),
  )
  const [blockDurationMinutes, setBlockDurationMinutes] = useState(
    schedule?.blockDurationMinutes ?? DEFAULT_BLOCK_DURATION_MINUTES,
  )
  const [subjects, setSubjects] = useState<StudySubject[]>(
    schedule?.subjects ?? [{ id: createId(), name: '', weight: 1 }],
  )
  const [intervals, setIntervals] = useState<ScheduleConfig['intervals']>(
    schedule?.intervals ?? defaultIntervals(),
  )
  const [breakSettings, setBreakSettings] = useState<
    Record<Weekday, BreakSettings>
  >(defaultBreakSettings)
  const [breakSettingsWeekday, setBreakSettingsWeekday] =
    useState<Weekday | null>(null)
  const [breakSettingsDraft, setBreakSettingsDraft] = useState<BreakSettings>({
    maxSessionMinutes: 50,
    breakMinutes: 10,
  })
  const [replicationSource, setReplicationSource] = useState<Weekday | null>(null)
  const [replicationTargets, setReplicationTargets] = useState<Weekday[]>([])

  const openReplicationModal = (weekday: Weekday) => {
    setReplicationSource(weekday)
    setReplicationTargets([])
  }

  const closeReplicationModal = () => {
    setReplicationSource(null)
    setReplicationTargets([])
  }

  const replicateIntervals = () => {
    if (replicationSource === null || replicationTargets.length === 0) return

    setIntervals((current) => {
      const sourceIntervals = current[replicationSource] ?? []
      const replicatedIntervals = Object.fromEntries(
        replicationTargets.map((weekday) => [
          weekday,
          sourceIntervals.map((interval) => ({
            ...interval,
            id: createId(),
          })),
        ]),
      )

      return {
        ...current,
        ...replicatedIntervals,
      }
    })
    closeReplicationModal()
  }

  const openBreakSettingsModal = (weekday: Weekday) => {
    setBreakSettingsWeekday(weekday)
    setBreakSettingsDraft(breakSettings[weekday])
  }

  const closeBreakSettingsModal = () => {
    setBreakSettingsWeekday(null)
  }

  const saveBreakSettings = () => {
    if (breakSettingsWeekday === null) return
    if (
      !Number.isInteger(breakSettingsDraft.maxSessionMinutes) ||
      breakSettingsDraft.maxSessionMinutes <= 0 ||
      !Number.isInteger(breakSettingsDraft.breakMinutes) ||
      breakSettingsDraft.breakMinutes < 0
    ) {
      message.error('Informe uma duração máxima positiva e uma pausa válida.')
      return
    }

    setBreakSettings((current) => ({
      ...current,
      [breakSettingsWeekday]: breakSettingsDraft,
    }))
    closeBreakSettingsModal()
  }

  const addBreaks = (weekday: Weekday) => {
    try {
      setIntervals((current) => ({
        ...current,
        [weekday]: (current[weekday] ?? []).flatMap((interval) =>
          splitIntervalWithBreaks(interval, breakSettings[weekday], createId),
        ),
      }))
    } catch (caught) {
      message.error(
        caught instanceof Error
          ? caught.message
          : 'Não foi possível adicionar os descansos.',
      )
    }
  }

  const updateSubject = (
    id: string,
    field: keyof Omit<StudySubject, 'id'>,
    value: string | number,
  ) => {
    setSubjects((items) =>
      items.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    )
  }

  const updateInterval = (
    weekday: Weekday,
    id: string,
    field: keyof Omit<StudyInterval, 'id'>,
    value: string,
  ) => {
    setIntervals((current) => ({
      ...current,
      [weekday]: (current[weekday] ?? []).map((interval) =>
        interval.id === id ? { ...interval, [field]: value } : interval,
      ),
    }))
  }

  const validate = (): string | null => {
    if (!name.trim()) return 'Informe o nome do cronograma.'
    if (endDate.isBefore(startDate, 'day')) {
      return 'A data final deve ser igual ou posterior à inicial.'
    }
    if (subjects.some((subject) => !subject.name.trim() || subject.weight <= 0)) {
      return 'Todas as matérias precisam de nome e peso maior que zero.'
    }
    if (
      !Number.isInteger(blockDurationMinutes) ||
      blockDurationMinutes <= 0
    ) {
      return 'A duração do bloco deve ser um número inteiro maior que zero.'
    }
    const names = subjects.map((subject) => subject.name.trim().toLowerCase())
    if (new Set(names).size !== names.length) {
      return 'Não é permitido cadastrar matérias com nomes repetidos.'
    }
    for (const weekday of weekdays) {
      for (const interval of intervals[weekday.value] ?? []) {
        if (interval.end <= interval.start) {
          return `O horário final deve ser posterior ao inicial em ${weekday.label}.`
        }
      }
    }
    return null
  }

  const handleSubmit = () => {
    const validationError = validate()
    if (validationError) {
      message.error(validationError)
      return
    }

    const normalizedSubjects = subjects.map((subject) => ({
      ...subject,
      name: subject.name.trim(),
    }))
    const normalizedIntervals = Object.fromEntries(
      Object.entries(intervals).map(([weekday, items]) => [
        weekday,
        (items ?? []).filter(
          (interval) => interval.start && interval.end && interval.end > interval.start,
        ),
      ]),
    ) as ScheduleConfig['intervals']
    const start = formatDate(parseLocalDate(startDate.format('YYYY-MM-DD')))
    const end = formatDate(parseLocalDate(endDate.format('YYYY-MM-DD')))
    const generated = generateScheduleSessions({
      startDate: start,
      endDate: end,
      blockDurationMinutes,
      intervals: normalizedIntervals,
      subjects: normalizedSubjects,
    })
    const now = new Date().toISOString()
    const result: ScheduleConfig = {
      id: schedule?.id ?? createId(),
      name: name.trim(),
      startDate: start,
      endDate: end,
      blockDurationMinutes,
      intervals: normalizedIntervals,
      subjects: normalizedSubjects,
      sessions: preserveCompletion(generated, schedule?.sessions ?? []),
      createdAt: schedule?.createdAt ?? now,
      updatedAt: now,
    }

    if (!onSave(result)) {
      message.error('Não foi possível salvar o cronograma.')
    }
  }

  return (
    <Card title={schedule ? 'Editar cronograma' : 'Novo cronograma'}>
      <Form layout="vertical" onFinish={handleSubmit}>
        <Form.Item label="Nome" required>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Vestibular 2027"
          />
        </Form.Item>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item label="Início">
              <DatePicker
                style={{ width: '100%' }}
                value={startDate}
                onChange={(value) => value && setStartDate(value)}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label="Fim">
              <DatePicker
                style={{ width: '100%' }}
                value={endDate}
                onChange={(value) => value && setEndDate(value)}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item label="Duração do bloco (minutos)">
          <InputNumber
            aria-label="Duração do bloco"
            min={1}
            precision={0}
            style={{ width: '100%' }}
            value={blockDurationMinutes}
            onChange={(value) =>
              setBlockDurationMinutes(value ?? 0)
            }
          />
        </Form.Item>

        <Typography.Title level={5}>Matérias</Typography.Title>
        <Space orientation="vertical" style={{ width: '100%' }}>
          {subjects.map((subject, index) => (
            <div key={subject.id} className="subject-row">
              <Input
                aria-label={`Nome da matéria ${index + 1}`}
                placeholder="Nome da matéria"
                className="subject-name-input"
                value={subject.name}
                onChange={(event) =>
                  updateSubject(subject.id, 'name', event.target.value)
                }
              />
              <InputNumber
                aria-label={`Peso da matéria ${index + 1}`}
                min={1}
                precision={0}
                value={subject.weight}
                onChange={(value) =>
                  updateSubject(subject.id, 'weight', value ?? 1)
                }
              />
              <Button
                aria-label="Remover matéria"
                danger
                icon={<MinusCircleOutlined />}
                disabled={subjects.length === 1}
                onClick={() =>
                  setSubjects((items) => items.filter((item) => item.id !== subject.id))
                }
              />
            </div>
          ))}
          <Button
            icon={<PlusOutlined />}
            onClick={() =>
              setSubjects((items) => [
                ...items,
                { id: createId(), name: '', weight: 1 },
              ])
            }
          >
            Adicionar matéria
          </Button>
        </Space>

        <Typography.Title level={5} style={{ marginTop: 24 }}>
          Horários disponíveis
        </Typography.Title>
        {weekdays.map((weekday) => (
          <Card
            size="small"
            title={weekday.label}
            key={weekday.value}
            className="weekday-card"
            extra={
              <Button
                size="small"
                type="text"
                icon={<CopyOutlined />}
                aria-label={`Replicar horários de ${weekday.label}`}
                onClick={() => openReplicationModal(weekday.value)}
              />
            }
          >
            {(intervals[weekday.value] ?? []).map((interval) => (
              <Space key={interval.id} wrap>
                <TimePicker
                  format="HH:mm"
                  minuteStep={5}
                  allowClear={false}
                  needConfirm={false}
                  value={dayjs(interval.start, 'HH:mm')}
                  onChange={(value) =>
                    updateInterval(
                      weekday.value,
                      interval.id,
                      'start',
                      value?.format('HH:mm') ?? '',
                    )
                  }
                />
                <span>até</span>
                <TimePicker
                  format="HH:mm"
                  minuteStep={5}
                  allowClear={false}
                  needConfirm={false}
                  value={dayjs(interval.end, 'HH:mm')}
                  onChange={(value) =>
                    updateInterval(
                      weekday.value,
                      interval.id,
                      'end',
                      value?.format('HH:mm') ?? '',
                    )
                  }
                />
                <Button
                  danger
                  icon={<MinusCircleOutlined />}
                  onClick={() =>
                    setIntervals((current) => ({
                      ...current,
                      [weekday.value]: (current[weekday.value] ?? []).filter(
                        (item) => item.id !== interval.id,
                      ),
                    }))
                  }
                />
              </Space>
            ))}
            <Typography.Text type="secondary">
              Total: {formatIntervalTotal(intervals[weekday.value] ?? [])}
            </Typography.Text>
            <Space>
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                aria-label="Adicionar horário"
                onClick={() =>
                  setIntervals((current) => ({
                    ...current,
                    [weekday.value]: [
                      ...(current[weekday.value] ?? []),
                      blankInterval(),
                    ],
                  }))
                }
              >
                Adicionar horário
              </Button>
              <Space.Compact>
                <Button onClick={() => addBreaks(weekday.value)}>
                  Adicionar descansos
                </Button>
                <Button
                  icon={<SettingOutlined />}
                  aria-label={`Configurar descansos de ${weekday.label}`}
                  onClick={() => openBreakSettingsModal(weekday.value)}
                />
              </Space.Compact>
            </Space>
          </Card>
        ))}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 24,
            marginTop: 16,
          }}
        >
          <Typography.Text strong>
            Total da semana:{' '}
            {formatDuration(
              weekdays.reduce(
                (total, weekday) =>
                  total + getIntervalMinutes(intervals[weekday.value] ?? []),
                0,
              ),
            )}
          </Typography.Text>
          <Typography.Text strong>
            Total do cronograma:{' '}
            {formatDuration(getScheduleMinutes(startDate, endDate, intervals))}
          </Typography.Text>
        </div>

        <div style={{ marginTop: 24 }}>
          <Space>
            <Button type="primary" htmlType="submit">
              Gerar cronograma
            </Button>
            <Button onClick={onCancel}>Cancelar</Button>
          </Space>
        </div>
      </Form>
      <Modal
        title={`Configurar descansos de ${
          weekdays.find(({ value }) => value === breakSettingsWeekday)?.label ?? ''
        }`}
        open={breakSettingsWeekday !== null}
        okText="Salvar configuração"
        cancelText="Cancelar"
        onOk={saveBreakSettings}
        onCancel={closeBreakSettingsModal}
      >
        <Space orientation="vertical" style={{ width: '100%' }}>
          <Typography.Text>
            Defina o tempo máximo de estudo contínuo e a duração de cada pausa.
          </Typography.Text>
          <Form.Item label="Duração máxima da seção (minutos)">
            <InputNumber
              aria-label="Duração máxima da seção"
              min={1}
              precision={0}
              style={{ width: '100%' }}
              value={breakSettingsDraft.maxSessionMinutes}
              onChange={(value) =>
                setBreakSettingsDraft((current) => ({
                  ...current,
                  maxSessionMinutes: value ?? 0,
                }))
              }
            />
          </Form.Item>
          <Form.Item label="Duração do descanso (minutos)">
            <InputNumber
              aria-label="Duração do descanso"
              min={0}
              precision={0}
              style={{ width: '100%' }}
              value={breakSettingsDraft.breakMinutes}
              onChange={(value) =>
                setBreakSettingsDraft((current) => ({
                  ...current,
                  breakMinutes: value ?? 0,
                }))
              }
            />
          </Form.Item>
        </Space>
      </Modal>
      <Modal
        title="Replicar horários"
        open={replicationSource !== null}
        okText="Replicar"
        cancelText="Cancelar"
        okButtonProps={{ disabled: replicationTargets.length === 0 }}
        onOk={replicateIntervals}
        onCancel={closeReplicationModal}
      >
        <Typography.Text>
          Selecione os dias que receberão os horários de{' '}
          {weekdays.find(({ value }) => value === replicationSource)?.label}.
        </Typography.Text>
        <Checkbox.Group
          style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}
          options={weekdays
            .filter(({ value }) => value !== replicationSource)
            .map(({ value, label }) => ({ label, value }))}
          value={replicationTargets}
          onChange={(values) =>
            setReplicationTargets(
              values.filter(
                (value): value is Weekday =>
                  typeof value === 'number' &&
                  weekdays.some((weekday) => weekday.value === value),
              ),
            )
          }
        />
      </Modal>
    </Card>
  )
}
