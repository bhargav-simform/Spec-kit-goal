import type { ThemeConfig } from 'antd';

/** Ant Design design tokens aligned with the project design system */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#1677ff',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    borderRadius: 8,
    borderRadiusLG: 12,
    fontSize: 14,
    fontSizeLG: 16,
    colorBgContainer: '#ffffff',
    colorBorder: '#e6efff',
    colorBgLayout: '#f0f4ff',
    boxShadow:
      '0 1px 2px 0 rgba(0,0,0,0.03), 0 1px 6px -1px rgba(0,0,0,0.02), 0 2px 4px 0 rgba(0,0,0,0.02)',
    boxShadowSecondary:
      '0 6px 16px 0 rgba(0,0,0,0.08), 0 3px 6px -4px rgba(0,0,0,0.12), 0 9px 28px 8px rgba(0,0,0,0.05)',
  },
  components: {
    Button: {
      borderRadius: 8,
      controlHeight: 38,
      paddingContentHorizontal: 20,
    },
    Form: {
      labelFontSize: 14,
    },
    Steps: {
      fontSize: 13,
    },
    Card: {
      borderRadiusLG: 16,
    },
  },
};

export default antdTheme;
