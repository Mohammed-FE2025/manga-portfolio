import { test, expect, type Page } from '@playwright/test';
// Provide predictable responses from the MangaDex API
async function mockMangaApi(page: Page) {
  await page.route('**/api/mangadex**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.searchParams.get('path');

    // Return an empty genre list
  const actionGenre = {
  id: 'test-action-genre',
  type: 'tag',
  attributes: {
    name: { en: 'Action' },
    group: 'genre',
  },
};

if (path === 'manga/tag') {
  await route.fulfill({
    json: { data: [actionGenre] },
  });
  return;
}

    const searchTerm = url.searchParams.get('title');

    // Sample manga returned when searching for Berserk
    const berserk = {
      id: 'test-berserk',
      type: 'manga',
      attributes: {
        title: { en: 'Berserk' },
        description: { en: 'A dark fantasy manga.' },
        status: 'completed',
        year: 1989,
        contentRating: 'safe',
        lastChapter: '364',
        lastVolume: '41',
        tags: [actionGenre],
      },
      relationships: [],
    };
if (path === 'manga/test-berserk') {
  await route.fulfill({
    json: { data: berserk },
  });
  return;
}
  const selectedGenre = url.searchParams.get('includedTags[]');

const results =
  searchTerm?.toLowerCase() === 'berserk' ||
  selectedGenre === actionGenre.id
    ? [berserk]
    : [];

    await route.fulfill({
      json: {
        data: results,
        total: results.length,
        limit: 20,
        offset: 0,
      },
    });
  });
}

test('homepage displays the manga search', async ({ page }) => {
  await mockMangaApi(page);
  await page.goto('/');

  await expect(
    page.getByRole('searchbox', { name: 'Search manga' })
  ).toBeVisible();

  await expect(
    page.getByRole('button', { name: 'Search', exact: true })
  ).toBeVisible();
});

test('user can search for a manga', async ({ page }) => {
  await mockMangaApi(page);
  await page.goto('/');

  await page.getByRole('searchbox', {
    name: 'Search manga',
  }).fill('Berserk');

  await page.getByRole('button', {
    name: 'Search',
    exact: true,
  }).click();

  await expect(
    page.getByRole('link', {
      name: 'View details for Berserk',
    })
  ).toBeVisible();
});

test('shows an empty state when no manga are found', async ({ page }) => {
  await mockMangaApi(page);

  await page.goto('/');

  const searchInput = page.getByRole('searchbox', {
    name: 'Search manga',
  });

  await searchInput.fill('ThisMangaDoesNotExist123');

  const responsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      url.pathname === '/api/mangadex' &&
      url.searchParams.get('title') === 'ThisMangaDoesNotExist123' &&
      response.ok()
    );
  });

  await page.getByRole('button', {
    name: 'Search',
    exact: true,
  }).click();

  await responsePromise;

  await expect(
    page.getByRole('heading', {
      name: 'Nothing found in this chapter.',
    })
  ).toBeVisible();
});

test('user can filter manga by genre', async ({ page }) => {
  await mockMangaApi(page);

  await page.goto('/');

  const genreFilter = page.getByRole('combobox', {
    name: 'Genre',
  });

  await genreFilter.selectOption('test-action-genre');

  await expect(
    page.getByRole('link', {
      name: 'View details for Berserk',
    })
  ).toBeVisible();
});

test('user can open manga details', async ({ page }) => {
  await mockMangaApi(page);

  await page.goto('/');

  await page.getByRole('searchbox', {
    name: 'Search manga',
  }).fill('Berserk');

  await page.getByRole('button', {
    name: 'Search',
    exact: true,
  }).click();

  await page.getByRole('link', {
    name: 'View details for Berserk',
  }).click();

  await expect(
    page.getByRole('heading', {
      name: 'Berserk',
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText('A dark fantasy manga.')
  ).toBeVisible();
});

test('clearing search removes previous search results', async ({ page }) => {
  await mockMangaApi(page);

  await page.goto('/');

  const searchInput = page.getByRole('searchbox', {
    name: 'Search manga',
  });

  // Search for Berserk
  await searchInput.fill('Berserk');

  await page.getByRole('button', {
    name: 'Search',
    exact: true,
  }).click();

  // Confirm Berserk appears
  const berserkLink = page.getByRole('link', {
    name: 'View details for Berserk',
  });

  await expect(berserkLink).toBeVisible();

  // Clear the search
  await page.getByRole('button', {
    name: 'Clear search',
  }).click();

  // Confirm the search field is empty
  await expect(searchInput).toHaveValue('');

  // We expect the old results to disappear
  await expect(berserkLink).toBeHidden();
});