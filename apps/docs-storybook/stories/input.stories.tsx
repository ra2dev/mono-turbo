import { Input } from '@repo/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'UI/Input',
  component: Input,
  args: {
    label: 'Your name',
    placeholder: 'Ada Lovelace',
  },
} satisfies Meta<typeof Input>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithError: Story = {
  args: { error: 'This field is required' },
}

export const Disabled: Story = {
  args: { disabled: true, value: 'Ada Lovelace' },
}
