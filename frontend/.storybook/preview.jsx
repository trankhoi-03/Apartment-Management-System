import '../src/index.css'
import { definePreview } from '@storybook/react-vite'
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  initialGlobals: {
    backgrounds: { grid: false },
  },
  parameters: {
    // Keep every Docs/Canvas review clean even for old URLs or sessions
    // where Storybook's built-in grid is still switched on.
    backgrounds: { grid: { opacity: 0 } },
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
});