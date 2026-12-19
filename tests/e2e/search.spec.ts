// The two-input search: keyboard use, autocomplete, ambiguous titles,
// misspellings, nonsense and country aliases.
import { expect, test, type Page } from '@playwright/test'

const title = (page: Page) => page.getByRole('combobox', { name: 'Job title' })
const country = (page: Page) => page.getByRole('combobox', { name: 'Country where you work' })
const titleList = (page: Page) => page.getByRole('listbox', { name: 'Matching job titles' })
const countryList = (page: Page) => page.getByRole('listbox', { name: 'Countries' })

async function chooseCountry(page: Page, typed: string, expected: string) {
  await country(page).fill('')
  await country(page).pressSequentially(typed, { delay: 20 })
  await expect(countryList(page).getByRole('option').first()).toContainText(expected)
  await country(page).press('ArrowDown')
  await country(page).press('Enter')
  await expect(country(page)).toHaveValue(expected)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('keyboard only: choose a suggestion, choose a country, submit', async ({ page }) => {
  await title(page).focus()
  await title(page).pressSequentially('Registered Nur', { delay: 25 })
  await expect(titleList(page)).toBeVisible()
  await expect(title(page)).toHaveAttribute('aria-expanded', 'true')
  await title(page).press('ArrowDown')
  await expect(title(page)).toHaveAttribute('aria-activedescendant', /opt-0$/)
  await title(page).press('Enter')
  await expect(title(page)).toHaveValue(/Registered Nurse/i)
  await page.keyboard.press('Tab')
  await expect(country(page)).toBeFocused()
  await country(page).pressSequentially('Cana', { delay: 25 })
  await country(page).press('ArrowDown')
  await country(page).press('Enter')
  await expect(country(page)).toHaveValue('Canada')
  await country(page).press('Enter')
  await expect(page).toHaveURL(/\/o\/registered-nurses\/ca$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registered Nurses')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('a fully typed country name followed by Enter submits', async ({ page }) => {
  await title(page).fill('Electrician')
  await country(page).focus()
  await country(page).pressSequentially('Australia', { delay: 15 })
  await country(page).press('Enter')
  await expect(page).toHaveURL(/\/o\/electricians\/au$/)
})

test('Escape closes the suggestion list without clearing the text', async ({ page }) => {
  await title(page).pressSequentially('Accountant', { delay: 20 })
  await expect(titleList(page)).toBeVisible()
  await title(page).press('Escape')
  await expect(titleList(page)).toBeHidden()
  await expect(title(page)).toHaveValue('Accountant')
})

test('submitting empty fields explains what is missing', async ({ page }) => {
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page.getByText('Enter a job title.')).toBeVisible()
  await expect(page.getByText('Choose the country where you work from the list.')).toBeVisible()
  await expect(title(page)).toHaveAttribute('aria-invalid', 'true')
  await expect(page).toHaveURL(/\/$/)
})

test('an exact title goes straight to its occupation', async ({ page }) => {
  await title(page).fill('Marketing Manager')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page).toHaveURL(/\/o\/marketing-managers\/ca$/)
})

test('Senior Project Manager: seniority is set aside and the user chooses the occupation', async ({ page }) => {
  await title(page).fill('Senior Project Manager')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  const picker = page.getByRole('group', { name: /used in more than one occupation/ })
  await expect(picker).toBeVisible()
  await expect(page.locator('#picker-heading')).toBeFocused()
  await expect(picker).toContainText('We set aside “Senior”')
  const options = picker.getByRole('button')
  await expect(options.first()).toContainText('Project Management Specialists')
  expect(await options.count()).toBeGreaterThan(1)
  await options.first().click()
  await expect(page).toHaveURL(/\/o\/project-management-specialists\/ca$/)
  await expect(page.getByText('Showing the closest O*NET occupation for “Senior Project Manager”.')).toBeVisible()
  await expect(page.getByText('Seniority words were set aside', { exact: false })).toBeVisible()
})

test('Teacher asks which teaching occupation fits', async ({ page }) => {
  await title(page).fill('Teacher')
  await chooseCountry(page, 'United States', 'United States')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  const picker = page.getByRole('group', { name: /“Teacher” is used in more than one occupation/ })
  await expect(picker).toBeVisible()
  await expect(picker.getByRole('button').first()).toContainText('Elementary School Teachers')
})

test('a misspelling offers the closest occupations instead of guessing', async ({ page }) => {
  await title(page).fill('Project Manger')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  const picker = page.getByRole('group', { name: /No exact match for “Project Manger”/ })
  await expect(picker).toBeVisible()
  await expect(picker.getByRole('button').first()).toContainText('Project Management Specialists')
})

test('nonsense gets a clear message, not a guess', async ({ page }) => {
  await title(page).fill('zzzqqq')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page.getByText('No match for “zzzqqq”', { exact: false })).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})

test('a level on its own asks for the field instead of guessing', async ({ page }) => {
  await title(page).fill('Manager')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page.getByText('“Manager” is used in many different occupations. Add the field you work in, for example “Marketing Manager”.')).toBeVisible()
  await expect(title(page)).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#picker-heading')).toHaveCount(0)
  await expect(page).toHaveURL(/\/$/)
})

test('titles from professional profiles reach the common meaning', async ({ page }) => {
  await title(page).fill('Head of Marketing')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page).toHaveURL(/\/o\/marketing-managers\/ca$/)

  await page.goto('/')
  await title(page).fill('Business Development Manager')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  const picker = page.getByRole('group', { name: /“Business Development Manager” is used in more than one occupation/ })
  // The common meanings come first; O*NET's own, narrower link stays as a later choice.
  await expect(picker.getByRole('button').nth(0)).toContainText('Sales Managers')
  await expect(picker.getByRole('button').nth(1)).toContainText('Marketing Managers')
})

test('a job title O*NET files under an unrelated field is not offered there', async ({ page }) => {
  await title(page).fill('Full Stack Developer')
  await chooseCountry(page, 'Canada', 'Canada')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  const picker = page.getByRole('group', { name: /“Full Stack Developer” is used in more than one occupation/ })
  await expect(picker.getByRole('button').first()).toContainText('Software Developers')
  await expect(picker).not.toContainText('Photographic')
})

test('abbreviations and synonyms resolve: RN, Physio, Solicitor', async ({ page }) => {
  for (const [typed, slug] of [
    ['RN', 'registered-nurses'],
    ['Physio', 'physical-therapists'],
    ['Solicitor', 'lawyers'],
  ]) {
    await page.goto('/')
    await title(page).fill(typed)
    await chooseCountry(page, 'Canada', 'Canada')
    await page.getByRole('button', { name: 'See the outlook' }).click()
    await expect(page).toHaveURL(new RegExp(`/o/${slug}/ca$`))
  }
})

test('country aliases: UK finds the United Kingdom', async ({ page }) => {
  await title(page).fill('Graphic Designer')
  await chooseCountry(page, 'UK', 'United Kingdom')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page).toHaveURL(/\/o\/graphic-designers\/gb$/)
})

test('a country typed and left by Tab is accepted', async ({ page }) => {
  await title(page).fill('Software Engineer')
  await country(page).focus()
  await country(page).pressSequentially('India', { delay: 15 })
  await page.keyboard.press('Tab')
  await expect(country(page)).toHaveValue('India')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page).toHaveURL(/\/o\/software-developers\/in$/)
})

test('the search asks for nothing beyond a job title and a country', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Find your occupation' })
  const fields = form.locator('input, select, textarea')
  await expect(fields).toHaveCount(2)
})
