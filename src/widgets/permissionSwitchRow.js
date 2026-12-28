/* exported FlatsealPermissionSwitchRow */

/* permissionSwitchRow.js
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

const {GObject, Gtk, Adw} = imports.gi;
const {FlatsealOverrideStatus} = imports.models.overrideStatus;
const {FlatsealOverrideStatusIcon} = imports.widgets.overrideStatusIcon;


var FlatsealPermissionSwitchRow = GObject.registerClass({
    GTypeName: 'FlatsealPermissionSwitchRow',
    Template: 'resource:///com/github/tchx84/Flatseal/widgets/permissionSwitchRow.ui',
    InternalChildren: ['statusBox', 'inheritedIcon', 'stateGroup', 'clearButton'],
    Properties: {
        active: GObject.ParamSpec.boolean(
            'active', 'active', 'active', GObject.ParamFlags.READWRITE, false),
    },
    Signals: {
        'state-changed': {
            param_types: [GObject.TYPE_STRING],
        },
    },
}, class FlatsealPermissionSwitchRow extends Adw.ActionRow {
    _init(description, permission, content) {
        super._init({});
        this.set_title(description);
        this.set_subtitle(permission);
        this._active = content;
        this.connect('notify::sensitive', this._update.bind(this));

        this._statusIcon = new FlatsealOverrideStatusIcon();
        this._statusBox.append(this._statusIcon);

        this._statusIcon.connect('notify::status', this._updateState.bind(this));
        this._stateHandlerId = this._stateGroup.connect(
            'notify::active-name', this._stateChanged.bind(this));
        this._clearButton.connect('clicked', this._clearClicked.bind(this));
        this._updateState();
    }

    /* The selected state is what the override says, e.g. socket=!x11 means denied */
    _updateState() {
        const status = this._statusIcon.status;
        let state = 'default';

        if (status === FlatsealOverrideStatus.USER)
            state = this._active ? 'allowed' : 'denied';

        /* Default means no toggle selected */
        GObject.signal_handler_block(this._stateGroup, this._stateHandlerId);
        if (state === 'default')
            this._stateGroup.active = Gtk.INVALID_LIST_POSITION;
        else
            this._stateGroup.active_name = state;
        GObject.signal_handler_unblock(this._stateGroup, this._stateHandlerId);

        /* Hide the clear button but keep its space, so the selector doesn't move */
        const overridden = state !== 'default';
        this._clearButton.opacity = overridden ? 1 : 0;
        this._clearButton.sensitive = overridden;

        /* Without override, show the value inherited from the application or globally */
        const fromGlobals = status === FlatsealOverrideStatus.GLOBAL;
        this._inheritedIcon.visible = state === 'default' && (this._active || fromGlobals);

        if (this._active)
            this._inheritedIcon.icon_name = 'object-select-symbolic';
        else
            this._inheritedIcon.icon_name = 'dialog-error-symbolic';

        if (fromGlobals && this._active)
            this._inheritedIcon.tooltip_text = _('Allowed globally');
        else if (fromGlobals)
            this._inheritedIcon.tooltip_text = _('Denied globally');
        else
            this._inheritedIcon.tooltip_text = _('Allowed by the application');
    }

    _stateChanged() {
        this.emit('state-changed', this._stateGroup.active_name);
    }

    _clearClicked() {
        this.emit('state-changed', 'default');
    }

    _update() {
        if (this.sensitive === false)
            this.set_tooltip_text(_('Not supported by the installed version of Flatpak'));
        else
            this.set_tooltip_text('');
    }

    get content() {
        return this;
    }

    get active() {
        return this._active;
    }

    set active(active) {
        this._active = active;
        this._updateState();
    }

    get status() {
        return this._statusIcon;
    }

    get supported() {
        return this.sensitive;
    }

    set supported(supported) {
        this.sensitive = supported;
        this._update();
    }
});
