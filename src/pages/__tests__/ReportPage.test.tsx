import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../../hooks/AuthProvider'
import { api } from '../../lib/api'
import { ReportPage } from '../ReportPage'

function renderReportPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/report']}>
          <Routes>
            <Route path="/report" element={<ReportPage />} />
            <Route path="/items/:id" element={<div>Item Detail View</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('ReportPage Lost/Found & Camera/Gallery fixes', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await api.signInDemo('aarav')
  })

  it('shows clear Lost & Found cards, clears old draft on switch, adapts labels, and separates Gallery & Camera inputs', async () => {
    // Seed a stale 'found' draft to prove switching clears it
    window.localStorage.setItem(
      'campusfind_report_draft_v1',
      JSON.stringify({ type: 'found', title: 'Stale Found Draft' }),
    )

    renderReportPage()

    const foundBtn = await screen.findByRole('radio', {
      name: /I Found Something/i,
    })
    const lostBtn = screen.getByRole('radio', {
      name: /I Lost Something/i,
    })

    expect(foundBtn).toHaveAttribute('aria-checked', 'true')
    expect(lostBtn).toHaveAttribute('aria-checked', 'false')

    // Switch to Lost
    fireEvent.click(lostBtn)
    expect(lostBtn).toHaveAttribute('aria-checked', 'true')
    expect(foundBtn).toHaveAttribute('aria-checked', 'false')

    // Continue to Step 2 and verify Lost labels and cleared stale title
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))

    const titleInput = (await screen.findByLabelText(
      /What did you lose\?/i,
    )) as HTMLInputElement
    expect(titleInput.value).toBe('')
    expect(screen.getByLabelText(/Date Lost/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Where did you lose it\?/i)).toBeInTheDocument()

    // Fill Step 2
    fireEvent.change(titleInput, {
      target: { value: 'Blue Hydro Water Bottle' },
    })
    fireEvent.change(screen.getByLabelText(/Public Description/i), {
      target: { value: 'Left near basketball court benches after practice.' },
    })

    // Continue to Step 3 (Photos)
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))

    const galleryInput = (await screen.findByLabelText(
      /Upload photos from gallery/i,
    )) as HTMLInputElement

    expect(galleryInput).toHaveAttribute('accept', 'image/*')
    expect(galleryInput).toHaveAttribute('multiple')
    expect(galleryInput).not.toHaveAttribute('capture')

    expect(
      screen.getByRole('button', { name: /Choose from Gallery/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Take Photo/i }),
    ).not.toBeInTheDocument()

    // Continue to Step 4 & publish Lost report
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))

    fireEvent.change(
      await screen.findByLabelText(/Private Identifying Marks/i),
      { target: { value: 'Dented cap and Robotics sticker' } },
    )
    fireEvent.change(screen.getByLabelText(/Verification Question/i), {
      target: { value: 'What club sticker is near the bottom?' },
    })
    fireEvent.change(screen.getByLabelText(/Expected Answer/i), {
      target: { value: 'Robotics Club' },
    })

    fireEvent.click(
      screen.getByRole('button', { name: /Publish Lost Report/i }),
    )

    await waitFor(() => {
      expect(screen.getByText('Item Detail View')).toBeInTheDocument()
    })

    const items = await api.listItems({ q: 'Blue Hydro Water Bottle' })
    expect(items[0]?.type).toBe('lost')
    expect(items[0]?.status).toBe('lost')
  })
})
