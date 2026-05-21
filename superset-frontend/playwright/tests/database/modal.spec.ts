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
import { DatabaseListPage } from '../../pages/DatabaseListPage';
import { DatabaseModal } from '../../components/modals';
import { waitForPost } from '../../helpers/api/intercepts';
import { ENDPOINTS } from '../../helpers/api/database';
import { TIMEOUT } from '../../utils/constants';

/**
 * Extend testWithAssets with database list page navigation and modal setup.
 */
const test = testWithAssets.extend<{
  databaseListPage: DatabaseListPage;
  databaseModal: DatabaseModal;
}>({
  databaseListPage: async ({ page }, use) => {
    const databaseListPage = new DatabaseListPage(page);
    await databaseListPage.goto();
    await databaseListPage.waitForTableLoad();
    await use(databaseListPage);
  },
  databaseModal: async ({ page }, use) => {
    await use(new DatabaseModal(page));
  },
});

test.beforeEach(async ({ databaseListPage, databaseModal, page }) => {
  await databaseModal.closeIfOpen();
  await databaseListPage.clickCreateDatabase();
  await databaseModal.waitForVisible();
});

test('should open dynamic form', async ({ databaseModal }) => {
  await databaseModal.selectPreferredDatabase();

  await expect(databaseModal.getHostInput()).toHaveValue('');
  await expect(databaseModal.getPortInput()).toHaveValue('');
  await expect(databaseModal.getDatabaseInput()).toHaveValue('');
  await expect(databaseModal.getUsernameInput()).toHaveValue('');
  await expect(databaseModal.getPasswordInput()).toHaveValue('');
  await expect(databaseModal.getDatabaseNameField()).toHaveValue('');
});

test('should open sqlalchemy form', async ({ databaseModal }) => {
  await databaseModal.selectPreferredDatabase();
  await databaseModal.clickSqlaConnectBtn();

  await expect(databaseModal.getDatabaseNameInput()).toBeVisible();
  await expect(databaseModal.getSqlalchemyUriInput()).toBeVisible();
});

test('show error alerts on dynamic form for bad host', async ({
  page,
  databaseModal,
}) => {
  test.setTimeout(TIMEOUT.SLOW_TEST);

  await databaseModal.selectPreferredDatabase();

  await databaseModal.fillDynamicForm({
    host: 'badhost',
    port: '5432',
    username: 'testusername',
    database: 'testdb',
    password: 'testpass',
  });

  // Blur to trigger validation
  await page.locator('body').click({ position: { x: 0, y: 0 } });

  // Wait for the validate_parameters request
  await waitForPost(page, ENDPOINTS.VALIDATE_PARAMETERS, {
    timeout: 30_000,
  });

  // Submit the connection
  await databaseModal.clickSubmitConnection();

  // Wait for the validate + create requests
  await waitForPost(page, ENDPOINTS.VALIDATE_PARAMETERS, {
    timeout: 30_000,
  });
  await waitForPost(page, ENDPOINTS.DATABASE, { timeout: 60_000 });

  await expect(databaseModal.getFormError()).toContainText(
    "The hostname provided can't be resolved",
  );
});

test('show error alerts on dynamic form for bad port', async ({
  page,
  databaseModal,
}) => {
  test.setTimeout(TIMEOUT.SLOW_TEST);

  await databaseModal.selectPreferredDatabase();

  // Fill host first and blur
  await databaseModal.fillDynamicForm({ host: 'localhost' });
  await page.locator('body').click({ position: { x: 0, y: 0 } });
  await waitForPost(page, ENDPOINTS.VALIDATE_PARAMETERS, {
    timeout: 30_000,
  });

  // Fill remaining fields
  await databaseModal.fillDynamicForm({
    port: '5430',
    database: 'testdb',
    username: 'testusername',
  });

  await waitForPost(page, ENDPOINTS.VALIDATE_PARAMETERS, {
    timeout: 30_000,
  });

  await databaseModal.fillDynamicForm({ password: 'testpass' });
  await waitForPost(page, ENDPOINTS.VALIDATE_PARAMETERS, {
    timeout: 30_000,
  });

  // Submit and verify
  await databaseModal.clickSubmitConnection();
  await waitForPost(page, ENDPOINTS.VALIDATE_PARAMETERS, {
    timeout: 30_000,
  });
  await page.locator('body').click({ position: { x: 0, y: 0 } });
  await databaseModal.clickSubmitConnection();
  await waitForPost(page, ENDPOINTS.DATABASE, { timeout: 60_000 });

  await expect(databaseModal.getFormError()).toContainText(
    'The port is closed',
  );
});
