import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../../hooks/AuthProvider'
import { api } from '../../lib/api'
import { HomePage } from '../HomePage'

function renderHomePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('HomePage role-based ImpactStrip visibility', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('hides Campus Impact stats from regular students', async () => {
    await api.signInDemo('aarav')
    renderHomePage()

    await screen.findByText(/Lost it\? Found it\?/i)
    expect(screen.queryByText(/Campus Impact/i)).not.toBeInTheDocument()
  })

  it('shows Campus Impact stats to Security Desk / admin users', async () => {
    await api.signInDemo('security')
    renderHomePage()

    await waitFor(() => {
      expect(screen.getByText(/Campus Impact/i)).toBeInTheDocument()
    })
  })
})
