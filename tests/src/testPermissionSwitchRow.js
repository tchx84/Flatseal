/* testPermissionSwitchRow.js
 *
 * Copyright 2026 Flatseal
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

const {setup} = imports.utils;
setup();

const {Gtk, Adw} = imports.gi;
Adw.init();

const {FlatsealPermissionSwitchRow} = imports.widgets.permissionSwitchRow;
const {FlatsealOverrideStatus} = imports.models.overrideStatus;

describe('FlatsealPermissionSwitchRow', function() {
    var row, states;

    /* Like the window bindings do */
    function _set(active, status) {
        row.set_property('active', active);
        row.status.set_property('status', status);
    }

    beforeEach(function() {
        row = new FlatsealPermissionSwitchRow('X11 windowing system', 'socket=x11', false);
        states = [];
        row.connect('state-changed', (_row, state) => states.push(state));
    });

    it('starts without override', function() {
        expect(row._stateGroup.active).toEqual(Gtk.INVALID_LIST_POSITION);
        expect(row._clearButton.opacity).toEqual(0);
        expect(row._clearButton.sensitive).toBe(false);
        expect(row._inheritedIcon.visible).toBe(false);
    });

    it('shows allowed override', function() {
        _set(true, FlatsealOverrideStatus.USER);

        expect(row._stateGroup.active_name).toEqual('allowed');
        expect(row._clearButton.opacity).toEqual(1);
        expect(row._clearButton.sensitive).toBe(true);
        expect(row._inheritedIcon.visible).toBe(false);
    });

    it('shows denied override', function() {
        _set(false, FlatsealOverrideStatus.USER);

        expect(row._stateGroup.active_name).toEqual('denied');
        expect(row._clearButton.opacity).toEqual(1);
        expect(row._inheritedIcon.visible).toBe(false);
    });

    it('shows value allowed by the application', function() {
        _set(true, FlatsealOverrideStatus.ORIGINAL);

        expect(row._stateGroup.active).toEqual(Gtk.INVALID_LIST_POSITION);
        expect(row._inheritedIcon.visible).toBe(true);
        expect(row._inheritedIcon.icon_name).toEqual('object-select-symbolic');
        expect(row._inheritedIcon.tooltip_text).toEqual('Allowed by the application');
    });

    it('shows value allowed globally', function() {
        _set(true, FlatsealOverrideStatus.GLOBAL);

        expect(row._inheritedIcon.visible).toBe(true);
        expect(row._inheritedIcon.icon_name).toEqual('object-select-symbolic');
        expect(row._inheritedIcon.tooltip_text).toEqual('Allowed globally');
    });

    it('shows value denied globally', function() {
        _set(false, FlatsealOverrideStatus.GLOBAL);

        expect(row._inheritedIcon.visible).toBe(true);
        expect(row._inheritedIcon.icon_name).toEqual('dialog-error-symbolic');
        expect(row._inheritedIcon.tooltip_text).toEqual('Denied globally');
    });

    it('requests states selected by the user', function() {
        row._stateGroup.active_name = 'allowed';
        row._stateGroup.active_name = 'denied';
        row._clearButton.emit('clicked');

        expect(states).toEqual(['allowed', 'denied', 'default']);
    });

    it('does not request states updated from the model', function() {
        _set(true, FlatsealOverrideStatus.USER);
        _set(false, FlatsealOverrideStatus.USER);
        _set(false, FlatsealOverrideStatus.ORIGINAL);

        expect(states).toEqual([]);
    });
});
