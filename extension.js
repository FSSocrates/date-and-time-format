import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

function expandFormatString(rawFormat) {
    if (!rawFormat)
        return '';

    if (rawFormat.includes('\n'))
        return rawFormat;

    return rawFormat.replace(/%n/g, '\n');
}

export default class DateAndTimeFormatExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._clock = Main.panel.statusArea.dateMenu._clock;
        this._entries = new Map();
        this._dtpSignals = [];

        this._clockSignalId = this._clock.connect('notify::clock', () => this._update());
        this._settingsSignalId = this._settings.connect('changed::format', () => this._update());

        this._syncPanels();
        this._hookDashToPanel();
        this._update();
    }

    _hookDashToPanel() {
        const dtp = global.dashToPanel;
        if (!dtp)
            return;

        for (const signalName of ['panels-created', 'panel-recreated']) {
            if (typeof dtp.connect === 'function') {
                try {
                    const id = dtp.connect(signalName, () => {
                        this._teardownLabels();
                        this._syncPanels();
                        this._update();
                    });
                    this._dtpSignals.push({target: dtp, id});
                } catch {
                    // Signal not exposed on this Dash to Panel version.
                }
            }
        }
    }

    _syncPanels() {
        const panels = [
            Main.panel,
            ...(global.dashToPanel?.panels?.map((pw) => pw.panel) ?? []),
        ];

        const seen = new Set();
        for (const panel of panels) {
            const clockDisplay = panel?.statusArea?.dateMenu?._clockDisplay;
            if (!clockDisplay || seen.has(clockDisplay) || this._entries.has(clockDisplay))
                continue;
            seen.add(clockDisplay);

            const label = new St.Label({
                style_class: 'clock dtf-clock-label',
                x_expand: true,
                y_expand: true,
            });
            label.set_x_align(Clutter.ActorAlign.CENTER);
            label.set_y_align(Clutter.ActorAlign.CENTER);
            label.clutter_text.set_line_alignment(Pango.Alignment.CENTER);
            label.clutter_text.set_ellipsize(Pango.EllipsizeMode.NONE);

            const parent = clockDisplay.get_parent();
            clockDisplay.hide();
            parent?.insert_child_below(label, clockDisplay);

            this._entries.set(clockDisplay, label);
        }
    }

    _update() {
        const rawFormat = this._settings?.get_string('format') ?? '';
        const format = expandFormatString(rawFormat);

        const now = GLib.DateTime.new_now_local();
        let text = '';

        if (!format) {
            text = this._clock?.clock ?? '';
        } else {
            try {
                text = now.format(format) ?? '';
            } catch {
                text = now.format('%R') ?? '';
            }
        }

        for (const label of this._entries.values())
            label.set_text(text);
    }

    _teardownLabels() {
        if (!this._entries)
            return;

        for (const [clockDisplay, label] of this._entries.entries()) {
            label.get_parent()?.remove_child(label);
            label.destroy();
            clockDisplay?.show();
        }
        this._entries.clear();
    }

    disable() {
        for (const {target, id} of this._dtpSignals ?? []) {
            try {
                target.disconnect(id);
            } catch {
                // Ignore if already disconnected.
            }
        }
        this._dtpSignals = [];

        if (this._clock && this._clockSignalId) {
            this._clock.disconnect(this._clockSignalId);
            this._clockSignalId = null;
        }
        if (this._settings && this._settingsSignalId) {
            this._settings.disconnect(this._settingsSignalId);
            this._settingsSignalId = null;
        }

        this._teardownLabels();
        this._entries = null;
        this._clock = null;
        this._settings = null;
    }
}
