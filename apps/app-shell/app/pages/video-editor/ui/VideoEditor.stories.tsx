import type { Meta, StoryObj } from '@storybook/react-vite'
import { VideoEditor } from './VideoEditor'

const meta = {
  title: 'VideoEditor',
  component: VideoEditor,
} satisfies Meta<typeof VideoEditor>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
