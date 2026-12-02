/* exported setup update has hasOnly hasInTotal startService
   stopService getValueFromService waitForService partialService
   getPermissionsFromService setPermissionsInService
   getServiceCalls resetServiceCalls */
/* eslint no-extend-native: */

/* utils.js
 *
 * Copyright 2020 Martin Abente Lahaye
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

imports.gi.versions.Gtk = '4.0';

const {gettext} = imports;

const {Gio, GLib, Gtk} = imports.gi;


const TestPermissionStoreIface = `
<node xmlns:doc="http://www.freedesktop.org/dbus/1.0/doc.dtd">
    <interface name="org.freedesktop.impl.portal.PermissionStore">
        <method name="testPartialTable">
        </method>
        <method name="testGetCalls">
            <arg type="a(ssssas)" name="calls" direction="out"/>
        </method>
        <method name="testResetCalls">
        </method>
    </interface>
</node>
`;


function setup() {
    Gtk.init();

    /* XXX this shouldn't be needed */
    const {format} = imports;
    String.prototype.format = format.format;

    window._ = gettext.gettext;

    const src = GLib.build_filenamev([
        GLib.get_current_dir(),
        'src',
        'com.github.tchx84.Flatseal.src.gresource',
    ]);

    const data = GLib.build_filenamev([
        GLib.get_current_dir(),
        'src',
        'com.github.tchx84.Flatseal.data.gresource',
    ]);

    Gio.Resource.load(src)._register();
    Gio.Resource.load(data)._register();

    imports.searchPath.unshift('resource:///com/github/tchx84/Flatseal/js');
}


function update() {
    const context = GLib.MainContext.default();
    while (context.pending())
        context.iteration(true);
}


function has(path, group, key, value) {
    const keyFile = new GLib.KeyFile();
    keyFile.load_from_file(path, 0);

    const [keys] = keyFile.get_keys(group);
    if (!keys.includes(key))
        return false;

    const values = keyFile.get_value(group, key);
    return values.split(';').indexOf(value) !== -1;
}


function hasOnly(path, group, key, value) {
    const keyFile = new GLib.KeyFile();
    keyFile.load_from_file(path, 0);

    const [keys] = keyFile.get_keys(group);
    const values = keyFile.get_value(group, key);
    const list = values.split(';');

    return keys.length === 1 && list.length === 1 && list.indexOf(value) !== -1;
}


function hasInTotal(path) {
    let count = 0;

    const keyFile = new GLib.KeyFile();
    keyFile.load_from_file(path, 0);

    const [groups] = keyFile.get_groups();

    groups.forEach(group => {
        const [keys] = keyFile.get_keys(group);

        keys.forEach(key => {
            const values = keyFile.get_value(group, key);
            count += values.split(';').length;
        });
    });

    return count;
}


function startService() {
    GLib.setenv(
        'FLATSEAL_PORTAL_BUS_NAME',
        'com.github.tchx84.Flatseal.PermissionStore',
        true);
    const service = GLib.build_filenamev([
        '..',
        'tests',
        'service.js',
    ]);
    window.service = Gio.Subprocess.new(['gjs', service], null);
}


function stopService() {
    window.service.force_exit();
}


function _getServiceProxy(iface) {
    const Proxy = Gio.DBusProxy.makeProxyWrapper(iface);
    return new Proxy(
        Gio.DBus.session,
        GLib.getenv('FLATSEAL_PORTAL_BUS_NAME'),
        '/org/freedesktop/impl/portal/PermissionStore');
}


function getPermissionsFromService(table, id, appId) {
    const {PermissionsIface} = imports.models.portals;
    const proxy = _getServiceProxy(PermissionsIface);

    try {
        const [appIds] = proxy.LookupSync(table, id);
        return appId in appIds ? appIds[appId] : null;
    } catch (err) {
        return null;
    }
}


function getValueFromService(table, id, expected, appId) {
    const permissions = getPermissionsFromService(table, id, appId);
    if (permissions === null || expected === null)
        return permissions === expected;

    return permissions.length === expected.length && permissions.every((value, index) => value === expected[index]);
}


function setPermissionsInService(table, id, appId, permissions) {
    const {PermissionsIface} = imports.models.portals;
    _getServiceProxy(PermissionsIface).SetPermissionSync(table, false, id, appId, permissions);
}


function getServiceCalls() {
    const [calls] = _getServiceProxy(TestPermissionStoreIface).testGetCallsSync();
    return calls;
}


function resetServiceCalls() {
    _getServiceProxy(TestPermissionStoreIface).testResetCallsSync();
}

function waitForService() {
    const {PermissionsIface} = imports.models.portals;
    var version = null;

    do {
        GLib.usleep(1000000);

        const Proxy = Gio.DBusProxy.makeProxyWrapper(PermissionsIface);
        const proxy = new Proxy(
            Gio.DBus.session,
            GLib.getenv('FLATSEAL_PORTAL_BUS_NAME'),
            '/org/freedesktop/impl/portal/PermissionStore');
        version = proxy.version; // eslint-disable-line prefer-destructuring
    } while (version === null);
}

function partialService() {
    const Proxy = Gio.DBusProxy.makeProxyWrapper(TestPermissionStoreIface);

    const proxy = new Proxy(
        Gio.DBus.session,
        GLib.getenv('FLATSEAL_PORTAL_BUS_NAME'),
        '/org/freedesktop/impl/portal/PermissionStore');

    proxy.testPartialTableSync();
}
