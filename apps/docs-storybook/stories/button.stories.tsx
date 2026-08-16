import { Button } from '@repo/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: {
    children: 'Hello',
    htmlType: 'button',
    variant: 'primary',
    onClick: fn(),
  },
  argTypes: {
    htmlType: {
      control: { type: 'radio' },
      options: ['button', 'submit', 'reset'],
    },
    variant: {
      control: { type: 'radio' },
      options: ['primary', 'secondary'],
    },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

export const Primary: Story = {}

export const Secondary: Story = {
  args: { variant: 'secondary', children: 'Cancel' },
}

export const Disabled: Story = {
  args: { disabled: true },
}
