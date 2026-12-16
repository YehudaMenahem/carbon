/**
 * Copyright IBM Corp. 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @jest-environment node
 */

import React from 'react';
import { renderToString } from 'react-dom/server';
import { Menu, MenuItem } from './';
import { ComboButton } from '../ComboButton';
import { MenuButton } from '../MenuButton';
import { OverflowMenu } from '../OverflowMenu/next';

describe('Menu SSR', () => {
  it('should not render a closed root menu into the server HTML', () => {
    const html = renderToString(
      <Menu label="Actions">
        <MenuItem label="Item" />
      </Menu>
    );

    expect(html).not.toContain('role="menu"');
    expect(html).not.toContain('--menu');
  });

  it('should not render a closed ComboButton menu into the server HTML', () => {
    const html = renderToString(
      <ComboButton label="Primary">
        <MenuItem label="Item" />
      </ComboButton>
    );

    expect(html).not.toContain('role="menu"');
  });

  it('should not render a closed MenuButton menu into the server HTML', () => {
    const html = renderToString(
      <MenuButton label="Actions">
        <MenuItem label="Item" />
      </MenuButton>
    );

    expect(html).not.toContain('role="menu"');
  });

  it('should not render a closed OverflowMenu menu into the server HTML', () => {
    const html = renderToString(
      <OverflowMenu aria-label="Overflow" label="Overflow">
        <MenuItem label="Item" />
      </OverflowMenu>
    );

    expect(html).not.toContain('role="menu"');
  });
});
