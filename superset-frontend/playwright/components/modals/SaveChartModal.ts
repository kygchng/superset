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

import { Page } from '@playwright/test';
import { Modal } from '../core';

/**
 * Save Chart modal in Explore view.
 * Appears when clicking the "Save" button to save a chart to a dashboard.
 */
export class SaveChartModal extends Modal {
  constructor(page: Page) {
    super(page, '[data-test="save-modal-body"]');
  }

  /**
   * Types a dashboard name into the dashboard select input and selects it.
   * @param dashboardName - The name of the dashboard to select
   */
  async selectDashboard(dashboardName: string): Promise<void> {
    const searchInput = this.element.locator(
      '.ant-select-selection-search-input[aria-label*="Select a dashboard"]',
    );
    await searchInput.fill(dashboardName);
    await this.page
      .locator(`.ant-select-item-option[title="${dashboardName}"]`)
      .click();
  }

  /**
   * Clicks the save button in the modal.
   */
  async clickSave(): Promise<void> {
    await this.page.locator('[data-test="btn-modal-save"]').click();
  }
}
