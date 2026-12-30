import { expect, test } from '@playwright/test'

test.describe('Magnus Platform E2E', () => {
  test('auth, dashboard, employees NLP filter, More menu, and admin console', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/login/)

    await page.getByLabel('Work email').fill('admin@magnusportal.com')
    await page.getByLabel('Password').fill('Admin@12345')
    await page.getByRole('button', { name: /sign in/i }).click()

    await expect(page.getByText('Workforce Intelligence')).toBeVisible()
    await expect(page.getByText('Top Skill Distribution')).toBeVisible()

    // Employees directory + NLP filter
    await page.getByRole('link', { name: 'Employees' }).click()
    await expect(page.getByRole('heading', { name: 'Employees Directory' })).toBeVisible()
    await page
      .getByPlaceholder(/active engineers in Hyderabad/i)
      .fill('active engineers in Hyderabad with Python')
    await page.getByRole('button', { name: /parse & filter/i }).click()
    await expect(page.getByText('skill = Python')).toBeVisible()

    // More Menu showcase
    await page.getByRole('button', { name: 'More Menu' }).click()
    await page.getByRole('link', { name: 'Multiple Tabs' }).click()
    await page.getByRole('tab', { name: 'Unlearning' }).click()
    await expect(page.getByRole('tabpanel')).toContainText('Replace outdated manual workflows')

    // Admin console
    await page.getByRole('link', { name: 'Admin Console' }).click()
    await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible()
    await page.getByRole('button', { name: 'Audit Logs' }).click()
    await expect(page.getByText('Audit Log Explorer')).toBeVisible()
  })
})
