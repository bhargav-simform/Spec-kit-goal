import type { WorkflowSchema } from '@workflow/types';

/**
 * Full onboarding demo schema — 5-step branching workflow.
 * Demonstrates all 4 built-in step types and conditional branching.
 */
export const sampleWorkflow: WorkflowSchema = {
  id: 'onboarding-v1',
  initialStep: 'welcome',
  steps: [
    {
      id: 'welcome',
      type: 'info',
      label: 'Welcome',
      description: 'Introduction screen',
      metadata: {
        content:
          'Welcome to the Config-Driven Workflow Builder. This demo shows schema-driven step rendering, conditional branching, and all 4 built-in step types.',
      },
      transitions: [{ target: 'account-type' }],
    },
    {
      id: 'account-type',
      type: 'form',
      label: 'Account Type',
      description: 'Choose your account role',
      metadata: {
        fields: [
          {
            name: 'role',
            label: 'Role',
            fieldType: 'select',
            required: true,
            options: [
              { label: 'Admin', value: 'admin' },
              { label: 'User', value: 'user' },
            ],
          },
        ],
      },
      transitions: [
        {
          target: 'admin-setup',
          condition: (state) => state['account-type']?.['role'] === 'admin',
        },
        {
          target: 'user-setup',
          condition: (state) => state['account-type']?.['role'] === 'user',
        },
      ],
    },
    {
      id: 'admin-setup',
      type: 'form',
      label: 'Admin Setup',
      description: 'Configure admin permissions',
      metadata: {
        fields: [
          {
            name: 'department',
            label: 'Department',
            fieldType: 'text',
            required: true,
            placeholder: 'e.g. Engineering',
          },
          {
            name: 'permissions',
            label: 'Permissions',
            fieldType: 'checkbox',
            options: [
              { label: 'Read', value: 'read' },
              { label: 'Write', value: 'write' },
              { label: 'Admin', value: 'admin' },
            ],
          },
        ],
      },
      transitions: [{ target: 'review' }],
    },
    {
      id: 'user-setup',
      type: 'form',
      label: 'User Setup',
      description: 'Set your preferences',
      metadata: {
        fields: [
          {
            name: 'displayName',
            label: 'Display Name',
            fieldType: 'text',
            required: true,
            placeholder: 'Your name',
          },
          {
            name: 'newsletter',
            label: 'Subscribe to Newsletter',
            fieldType: 'radio',
            options: [
              { label: 'Yes', value: 'yes' },
              { label: 'No', value: 'no' },
            ],
          },
        ],
      },
      transitions: [{ target: 'review' }],
    },
    {
      id: 'review',
      type: 'confirmation',
      label: 'Review',
      description: 'Please review your information before completing',
      terminal: true,
      metadata: {
        sections: [
          {
            title: 'Account Type',
            fields: [{ label: 'Role', stepId: 'account-type', fieldKey: 'role' }],
          },
          {
            title: 'Setup Details',
            fields: [
              { label: 'Department', stepId: 'admin-setup', fieldKey: 'department' },
              { label: 'Display Name', stepId: 'user-setup', fieldKey: 'displayName' },
            ],
          },
        ],
        confirmLabel: 'Complete Setup',
      },
      transitions: [],
    },
  ],
};
