import {
  BookOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import {
  Button,
  Drawer,
  Layout,
  List,
  Space,
  Typography,
} from 'antd'
import { useState } from 'react'
import type { ScheduleConfig } from '../../types/schedule'

const { Header, Content, Sider } = Layout

interface AppLayoutProps {
  schedules: ScheduleConfig[]
  selectedId?: string
  onSelect: (id: string) => void
  onCreate: () => void
  children: React.ReactNode
}

const ScheduleNavigation = ({
  schedules,
  selectedId,
  onSelect,
}: Omit<AppLayoutProps, 'onCreate' | 'children'>) => (
  <List
    dataSource={schedules}
    locale={{ emptyText: 'Nenhum cronograma salvo' }}
    renderItem={(schedule) => (
      <List.Item
        className={schedule.id === selectedId ? 'navigation-item active' : 'navigation-item'}
        onClick={() => onSelect(schedule.id)}
      >
        <Space>
          <BookOutlined />
          <span>{schedule.name}</span>
        </Space>
      </List.Item>
    )}
  />
)

export const AppLayout = ({
  schedules,
  selectedId,
  onSelect,
  onCreate,
  children,
}: AppLayoutProps) => {
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const selectSchedule = (id: string) => {
    onSelect(id)
    setDrawerOpen(false)
  }

  const MenuItems = () => (
    <div style={{display: 'flex', flexDirection: 'column', gap: 20}}>
        <Button block icon={<PlusOutlined />} type="primary" onClick={onCreate}>
            Novo cronograma
        </Button>
        <ScheduleNavigation
            schedules={schedules}
            selectedId={selectedId}
            onSelect={selectSchedule}
        />
    </div>
  )

  return (
    <Layout className="app-layout">
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        trigger={null}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={280}
        className="desktop-sider"
      >
        <div className="brand">
          <BookOutlined />
          {!collapsed && <Typography.Title level={4}>Cronograma</Typography.Title>}
        </div>
        <MenuItems />
      </Sider>
      <Layout>
        <Header className="app-header">
          <Space>
            <Button
              className="mobile-menu"
              icon={<MenuOutlined />}
              onClick={() => setDrawerOpen(true)}
            />
            <Button
              className="desktop-collapse"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed((value) => !value)}
            />
            <Typography.Text strong>Meus estudos</Typography.Text>
          </Space>
        </Header>
        <Content>{children}</Content>
      </Layout>
      <Drawer
        title="Cronogramas"
        placement="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={280}
      >
        <MenuItems />
      </Drawer>
    </Layout>
  )
}

