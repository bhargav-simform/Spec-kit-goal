import { Component, type ReactNode, type ErrorInfo } from 'react';
import { Alert, Card, Divider, Typography } from 'antd';
import { WorkflowSchemaError } from '@workflow/errors';
import { WorkflowProvider } from '@workflow/context/WorkflowProvider';
import { WorkflowStepper } from '@components/WorkflowStepper';
import { WorkflowRenderer } from '@components/WorkflowRenderer';
import { WorkflowNav } from '@components/WorkflowNav';
import { createDefaultRegistry } from '@workflow/registry/defaultRegistry';
import { sampleWorkflow } from '../../examples/sampleWorkflow';

const { Title, Text } = Typography;

// Error boundary for schema validation errors
interface ErrorBoundaryState {
  error: Error | null;
}

class WorkflowErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[WorkflowErrorBoundary]', error, info);
  }

  render() {
    const { error } = this.state;
    if (error) {
      const schemaError = error instanceof WorkflowSchemaError ? error : null;
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: 'linear-gradient(135deg, #e8f4ff 0%, #f0f2f5 100%)',
          }}
        >
          <Alert
            type="error"
            message="Invalid Workflow Schema"
            description={
              schemaError ? (
                <>
                  <Title level={5} style={{ marginTop: 8 }}>
                    Error Code: {schemaError.code}
                  </Title>
                  <Text>{schemaError.detail}</Text>
                </>
              ) : (
                <Text>{error.message}</Text>
              )
            }
            showIcon
            style={{ maxWidth: 560 }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

// Shared registry instance
const defaultRegistry = createDefaultRegistry();

// WorkflowPage
export default function WorkflowPage() {
  return (
    <WorkflowErrorBoundary>
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #e8f4ff 0%, #f0f2f5 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '48px 16px 64px',
        }}
      >
        {/* Brand header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: '#1677ff', letterSpacing: -0.5 }}>
            Workflow Builder
          </Title>
          <Text type="secondary" style={{ fontSize: 15 }}>
            Complete each step to finish the onboarding process
          </Text>
        </div>

        <WorkflowProvider
          schema={sampleWorkflow}
          registry={defaultRegistry}
          persistenceKey="demo-v1"
          onComplete={(finalState) => {
            console.log('[WorkflowPage] Workflow completed:', finalState);
          }}
        >
          <Card
            style={{
              width: '100%',
              maxWidth: 760,
              borderRadius: 16,
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07), 0 10px 40px -4px rgba(22,119,255,0.12)',
              border: '1px solid #e6efff',
              overflow: 'hidden',
            }}
            styles={{ body: { padding: 0 } }}
          >
            {/* Stepper header */}
            <div
              style={{
                padding: '28px 32px 20px',
                background: '#fafcff',
                borderBottom: '1px solid #e6efff',
              }}
            >
              <WorkflowStepper />
            </div>

            {/* Step content area */}
            <div style={{ padding: '32px 32px 24px', minHeight: 340 }}>
              <WorkflowRenderer />
            </div>

            <Divider style={{ margin: 0 }} />

            {/* Navigation footer */}
            <div
              style={{
                padding: '16px 32px',
                background: '#fafcff',
              }}
            >
              <WorkflowNav />
            </div>
          </Card>
        </WorkflowProvider>
      </div>
    </WorkflowErrorBoundary>
  );
}
