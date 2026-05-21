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

import type { Page } from '@playwright/test';
import type { TestAssets } from '../../helpers/fixtures';
import { apiPostDashboard } from '../../helpers/api/dashboard';
import { apiPostChart } from '../../helpers/api/chart';
import { getDatasetByName } from '../../helpers/api/dataset';

interface CreatedResource {
  id: number;
  name: string;
}

/**
 * Creates multiple sample dashboards via the API.
 * @param page - Playwright page instance
 * @param testAssets - Test asset tracker for cleanup
 * @param indexes - Array of indexes for naming (e.g. [0,1,2,...,10])
 * @returns Array of created dashboard info
 */
export async function createSampleDashboards(
  page: Page,
  testAssets: TestAssets,
  indexes: number[],
): Promise<CreatedResource[]> {
  const results: CreatedResource[] = [];
  for (const index of indexes) {
    const name = `${index + 1} - Sample dashboard`;
    const response = await apiPostDashboard(page, {
      dashboard_title: name,
    });

    if (!response.ok()) {
      throw new Error(
        `Failed to create sample dashboard "${name}": ${response.status()}`,
      );
    }

    const body = await response.json();
    const id = body.result?.id ?? body.id;
    if (!id) {
      throw new Error(
        `Dashboard creation returned no id. Response: ${JSON.stringify(body)}`,
      );
    }

    testAssets.trackDashboard(id);
    results.push({ id, name });
  }
  return results;
}

/**
 * Creates a sample chart via the API using the members_channels_2 dataset.
 * @param page - Playwright page instance
 * @param testAssets - Test asset tracker for cleanup
 * @param index - Index for naming (produces "1 - Sample chart" for index 0)
 * @returns Created chart info
 */
export async function createSampleChart(
  page: Page,
  testAssets: TestAssets,
  index: number,
): Promise<CreatedResource> {
  const dataset = await getDatasetByName(page, 'members_channels_2');
  if (!dataset) {
    throw new Error(
      'members_channels_2 dataset not found — run Superset with --load-examples',
    );
  }

  const name = `${index + 1} - Sample chart`;
  const response = await apiPostChart(page, {
    slice_name: name,
    datasource_id: dataset.id,
    datasource_type: 'table',
    viz_type: 'table',
    params: '{}',
  });

  if (!response.ok()) {
    throw new Error(
      `Failed to create sample chart "${name}": ${response.status()}`,
    );
  }

  const body = await response.json();
  const id = body.result?.id ?? body.id;
  if (!id) {
    throw new Error(
      `Chart creation returned no id. Response: ${JSON.stringify(body)}`,
    );
  }

  testAssets.trackChart(id);
  return { id, name };
}

/**
 * Navigates to a chart from the chart list page by clicking its row.
 * @param page - Playwright page instance
 * @param chartName - The name of the chart to navigate to
 */
export async function visitSampleChartFromList(
  page: Page,
  chartName: string,
): Promise<void> {
  await page
    .locator('[data-test="table-row"]')
    .filter({ hasText: chartName })
    .click();
}
