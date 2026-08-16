import { Button, Card } from '@repo/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'UI/Card',
  component: Card,
  args: {
    title: 'Shared library',
    children: 'Cards group related content behind a single border.',
  },
} satisfies Meta<typeof Card>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithoutTitle: Story = {
  args: { title: undefined },
}

export const WithActions: Story = {
  args: {
    children: (
      <>
        <p>Cards compose with the rest of the library.</p>
        <Button>Confirm</Button>
      </>
    ),
  },
}
