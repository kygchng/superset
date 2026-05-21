/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import { testWithAssets, expect } from '../../helpers/fixtures';
import { ExplorePage } from '../../pages/ExplorePage';
import { SaveChartModal } from '../../components/modals';
import { URL } from '../../utils/urls';
import { TIMEOUT } from '../../utils/constants';
import { waitForGet, waitForPost } from '../../helpers/api/intercepts';
import { ENDPOINTS as CHART_ENDPOINTS } from '../../helpers/api/chart';
import {
  createSampleDashboards,
  createSampleChart,
  visitSampleChartFromList,
} from './explore-test-helpers';

const SAMPLE_DASHBOARDS_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * Extend testWithAssets with ExplorePage and SaveChartModal instances.
 */
const test = testWithAssets.extend<{
  explorePage: ExplorePage;
  saveChartModal: SaveChartModal;
}>({
  explorePage: async ({ page }, use) => {
    await use(new ExplorePage(page));
  },
  saveChartModal: async ({ page }, use) => {
    await use(new SaveChartModal(page));
  },
});

/**
 * Opens the "On dashboards" submenu from the actions dropdown.
 */
async function openDashboardsAddedTo(explorePage: ExplorePage) {
  await explorePage.getActionsTrigger().click();
  const submenuTitle = explorePage
    .getActionsTrigger()
    .page()
    .locator('.ant-dropdown-menu-submenu-title')
    .filter({ hasText: 'On dashboards' });
  await submenuTitle.hover({ force: true });
}

/**
 * Closes the "On dashboards" submenu.
 */
async function closeDashboardsAddedTo(explorePage: ExplorePage) {
  const page = explorePage.getActionsTrigger().page();
  const submenuTitle = page
    .locator('.ant-dropdown-menu-submenu-title')
    .filter({ hasText: 'On dashboards' });
  await submenuTitle.dispatchEvent('mouseout');
  await explorePage.clickActionsTrigger();
}

/**
 * Saves a chart to a dashboard and verifies the metabar updates.
 */
async function saveChartToDashboard(
  page: import('@playwright/test').Page,
  explorePage: ExplorePage,
  saveChartModal: SaveChartModal,
  chartName: string,
  dashboardName: string,
) {
  const dashboardGetPromise = waitForGet(page, 'api/v1/dashboard/', {
    timeout: 30_000,
  });
  const chartUpdatePromise = waitForPost(
    page,
    /\/api\/v1\/explore\/\?(form_data_key|dashboard_page_id|slice_id)=/,
    { timeout: 30_000 },
  ).catch(() => {
    // The explore GET may not always fire; swallow timeout
  });

  await explorePage.clickSaveButton();
  await saveChartModal.waitForVisible();

  await page.waitForTimeout(500);
  await saveChartModal.selectDashboard(dashboardName);
  await saveChartModal.clickSave();

  // Wait for chart update
  await page.waitForResponse(
    response =>
      response.url().includes(CHART_ENDPOINTS.CHART) &&
      response.request().method() === 'PUT',
    { timeout: 30_000 },
  );

  // Wait for modal to close
  await saveChartModal.waitForHidden({ timeout: TIMEOUT.UI_TRANSITION });

  // Wait for save button to become disabled (saving) then re-enabled
  await explorePage.getSaveButton().waitFor({ state: 'visible' });
  await dashboardGetPromise.catch(() => {});
  await chartUpdatePromise;

  // Verify success toasts
  await expect(
    page.locator('.ant-message').filter({ hasText: dashboardName }),
  ).toBeVisible({ timeout: TIMEOUT.API_RESPONSE });
}

test('should show cross-referenced dashboards', async ({
  page,
  testAssets,
  explorePage,
  saveChartModal,
}) => {
  // This test chains many save operations; give it extra time
  test.setTimeout(180_000);

  // Create sample dashboards and chart via API
  await createSampleDashboards(page, testAssets, SAMPLE_DASHBOARDS_INDEXES);
  await createSampleChart(page, testAssets, 0);

  // Navigate to chart list and open the sample chart
  await page.goto(`${URL.CHART_LIST}?viewMode=table`);
  await page
    .locator('[data-test="listview-table"]')
    .waitFor({ state: 'visible' });
  await visitSampleChartFromList(page, '1 - Sample chart');
  await explorePage.waitForPageLoad({ timeout: TIMEOUT.PAGE_LOAD });

  // Verify initial state
  await expect(explorePage.getMetadataBar()).toContainText(
    'Not added to any dashboard',
  );
  await openDashboardsAddedTo(explorePage);
  await expect(page.locator('.ant-dropdown-menu-submenu-popup')).toContainText(
    'None',
  );
  await closeDashboardsAddedTo(explorePage);

  // Save chart to each dashboard sequentially and verify metabar
  for (let i = 0; i < SAMPLE_DASHBOARDS_INDEXES.length; i += 1) {
    const dashboardNumber = i + 1;
    const dashboardName = `${dashboardNumber} - Sample dashboard`;
    await saveChartToDashboard(
      page,
      explorePage,
      saveChartModal,
      '1 - Sample chart',
      dashboardName,
    );

    const expectedText =
      dashboardNumber > 1
        ? `Added to ${dashboardNumber} dashboards`
        : 'Added to 1 dashboard';
    await expect(explorePage.getMetadataBar()).toContainText(expectedText);

    // Verify submenu shows the dashboard
    await openDashboardsAddedTo(explorePage);
    await expect(
      page.locator('.ant-dropdown-menu-submenu-popup'),
    ).toContainText(dashboardName);
    await closeDashboardsAddedTo(explorePage);
  }

  // Verify dashboard search in submenu
  await openDashboardsAddedTo(explorePage);
  await page.locator('.ant-dropdown-menu-submenu-popup').hover();

  const searchInput = page
    .locator('.ant-dropdown-menu-submenu-popup')
    .locator('input[placeholder="Search"]');
  await searchInput.fill('1');
  await expect(page.locator('.ant-dropdown-menu-submenu-popup')).toContainText(
    '1 - Sample dashboard',
  );

  await searchInput.fill('Blahblah');
  await expect(page.locator('.ant-dropdown-menu-submenu-popup')).toContainText(
    'No results found',
  );

  await page
    .locator('.ant-dropdown-menu-submenu-popup')
    .locator('[aria-label="close-circle"]')
    .click();
  await closeDashboardsAddedTo(explorePage);

  // Verify dashboard link navigation
  const dashboardResponsePromise = waitForGet(page, 'api/v1/dashboard/', {
    timeout: 30_000,
  });
  await openDashboardsAddedTo(explorePage);
  await page.locator('.ant-dropdown-menu-submenu-popup').hover({ force: true });

  // Remove target="_blank" to navigate in same tab, then click
  const firstLink = page.locator('.ant-dropdown-menu-submenu-popup a').first();
  await firstLink.evaluate(el => el.removeAttribute('target'));
  await firstLink.click({ force: true });
  await dashboardResponsePromise;
});

// The Cypress version uses describe.skip, so this is also skipped
test.skip('No results message shows up', async ({ page, explorePage }) => {
  const formData = {
    datasource: '3__table',
    time_grain_sqla: null,
    x_axis: 'ds',
    adhoc_filters: [
      {
        clause: 'WHERE',
        subject: 'ds',
        operator: 'TEMPORAL_RANGE',
        comparator: '100 years ago : now',
        expressionType: 'SIMPLE',
      },
      {
        expressionType: 'SIMPLE',
        subject: 'state',
        operator: 'IN',
        comparator: ['Fake State'],
        clause: 'WHERE',
        sqlExpression: null,
      },
    ],
    metrics: [
      {
        expressionType: 'SIMPLE',
        column: { column_name: 'num', type: 'BIGINT' },
        aggregate: 'SUM',
        label: 'SUM(num)',
      },
    ],
    viz_type: 'echarts_timeseries_line',
    groupby: [],
  };

  const encodedFormData = encodeURIComponent(JSON.stringify(formData));
  await page.goto(`explore/?form_data=${encodedFormData}`);

  const chartDataPromise = page.waitForResponse(
    response =>
      response.url().includes('api/v1/chart/data') && response.status() === 200,
    { timeout: 30_000 },
  );
  await chartDataPromise;

  await expect(explorePage.getChartContainer()).toContainText(
    'No results were returned for this query',
  );
});
