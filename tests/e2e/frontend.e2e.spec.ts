import { test, expect } from '@playwright/test'

test.describe('Landing page', () => {
  test('offers credential lookup and Authentik sign-in only', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle('Alacrity OpenBadges')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('View a credential')
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/api/auth/authentik/login?next=/dashboard',
    )
  })

  test('reports an unknown credential ID', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await page.getByLabel('Credential ID').fill('00000000-0000-0000-0000-000000000000')
    await page.getByRole('button', { name: 'View' }).click()

    await expect(page.locator('#id-error')).toContainText('No credential has this ID')
    await expect(page.getByLabel('Credential ID')).toHaveValue('00000000-0000-0000-0000-000000000000')
  })
})
