import { render, screen } from '@testing-library/react'
import { App } from './App'

// Harness self-test: proves React, jsdom and Testing Library are wired.
// Generated applications may replace this file together with App.tsx.
test('the starter renders a heading', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
})
