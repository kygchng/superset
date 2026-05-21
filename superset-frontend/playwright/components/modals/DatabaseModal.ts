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

import { Locator, Page } from '@playwright/test';
import { Modal } from '../core';

/**
 * Database creation/edit modal.
 */
export class DatabaseModal extends Modal {
  constructor(page: Page) {
    super(page, '[data-test="database-modal"]');
  }

  /**
   * Clicks the first preferred database option in the modal.
   */
  async selectPreferredDatabase(): Promise<void> {
    await this.element.locator('.preferred > :nth-child(1)').click();
  }

  /**
   * Fills the dynamic connection form fields.
   */
  async fillDynamicForm(params: {
    host?: string;
    port?: string;
    database?: string;
    username?: string;
    password?: string;
  }): Promise<void> {
    if (params.host !== undefined) {
      await this.element.locator('input[name="host"]').fill(params.host);
    }
    if (params.port !== undefined) {
      await this.element.locator('input[name="port"]').fill(params.port);
    }
    if (params.database !== undefined) {
      await this.element
        .locator('input[name="database"]')
        .fill(params.database);
    }
    if (params.username !== undefined) {
      await this.element
        .locator('input[name="username"]')
        .fill(params.username);
    }
    if (params.password !== undefined) {
      await this.element
        .locator('input[name="password"]')
        .fill(params.password);
    }
  }

  /**
   * Clicks the SQLAlchemy connection button to switch to URI form.
   */
  async clickSqlaConnectBtn(): Promise<void> {
    await this.element.locator('[data-test="sqla-connect-btn"]').click();
  }

  /**
   * Gets the database name input locator (SQLAlchemy form).
   */
  getDatabaseNameInput(): Locator {
    return this.element.locator('[data-test="database-name-input"]');
  }

  /**
   * Gets the SQLAlchemy URI input locator.
   */
  getSqlalchemyUriInput(): Locator {
    return this.element.locator('[data-test="sqlalchemy-uri-input"]');
  }

  /**
   * Gets the host input locator (dynamic form).
   */
  getHostInput(): Locator {
    return this.element.locator('input[name="host"]');
  }

  /**
   * Gets the port input locator (dynamic form).
   */
  getPortInput(): Locator {
    return this.element.locator('input[name="port"]');
  }

  /**
   * Gets the database input locator (dynamic form).
   */
  getDatabaseInput(): Locator {
    return this.element.locator('input[name="database"]');
  }

  /**
   * Gets the username input locator (dynamic form).
   */
  getUsernameInput(): Locator {
    return this.element.locator('input[name="username"]');
  }

  /**
   * Gets the password input locator (dynamic form).
   */
  getPasswordInput(): Locator {
    return this.element.locator('input[name="password"]');
  }

  /**
   * Gets the database_name input locator (dynamic form).
   */
  getDatabaseNameField(): Locator {
    return this.element.locator('input[name="database_name"]');
  }

  /**
   * Clicks the submit connection button.
   */
  async clickSubmitConnection(): Promise<void> {
    await this.element
      .locator('[data-test="btn-submit-connection"]')
      .click({ force: true });
  }

  /**
   * Gets the form error message locator.
   */
  getFormError(): Locator {
    return this.element.locator('.ant-form-item-explain-error');
  }

  /**
   * Closes the database modal if it is open.
   */
  async closeIfOpen(): Promise<void> {
    const modal = this.element;
    if (await modal.isVisible()) {
      await this.page.locator('[aria-label="Close"]').nth(1).click();
      await this.waitForHidden();
    }
  }
}
