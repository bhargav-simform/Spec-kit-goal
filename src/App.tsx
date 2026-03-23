import { StyleProvider } from '@ant-design/cssinjs';
import { ConfigProvider, Tabs } from 'antd';
import { Suspense, lazy } from 'react';
import antdTheme from './styles/tokens';
import './styles/global.css';

const WorkflowPage = lazy(() => import('./pages/WorkflowPage'));
const CanvasPage = lazy(() =>
  import('./pages/CanvasPage').then((m) => ({ default: m.CanvasPage })),
);

const TAB_ITEMS = [
  {
    key: 'player',
    label: 'Workflow Player',
    children: (
      <Suspense
        fallback={<div className="flex h-screen items-center justify-center">Loading…</div>}
      >
        <WorkflowPage />
      </Suspense>
    ),
  },
  {
    key: 'canvas',
    label: 'Canvas Editor',
    children: (
      <Suspense
        fallback={<div className="flex h-screen items-center justify-center">Loading…</div>}
      >
        <div style={{ height: 'calc(100vh - 56px)' }}>
          <CanvasPage />
        </div>
      </Suspense>
    ),
  },
];

export default function App() {
  return (
    <StyleProvider hashPriority="high">
      <ConfigProvider theme={antdTheme}>
        <Tabs
          defaultActiveKey="player"
          items={TAB_ITEMS}
          style={{ height: '100vh' }}
          tabBarStyle={{ margin: 0, paddingLeft: 16 }}
        />
      </ConfigProvider>
    </StyleProvider>
  );
}
