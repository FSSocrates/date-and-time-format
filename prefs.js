import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const DOCS_URI = 'https://docs.gtk.org/glib/method.DateTime.format.html';

function expandFormatString(rawFormat) {
    if (!rawFormat)
        return '';

    return rawFormat.replace(/%n/g, '\n');
}

export default class DateAndTimeFormatPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'Date & Time Format',
            icon_name: 'preferences-system-symbolic',
        });

        const previewGroup = new Adw.PreferencesGroup({title: 'Live Preview'});
        const previewLabel = new Gtk.Label({
            halign: Gtk.Align.CENTER,
            justify: Gtk.Justification.CENTER,
            wrap: true,
            selectable: true,
            margin_top: 14,
            margin_bottom: 14,
            margin_start: 14,
            margin_end: 14,
        });
        previewGroup.add(new Gtk.Frame({child: previewLabel}));
        page.add(previewGroup);

        const formatGroup = new Adw.PreferencesGroup({title: 'Format'});
        const entryRow = new Adw.EntryRow({title: 'Format String'});
        settings.bind('format', entryRow, 'text', Gio.SettingsBindFlags.DEFAULT);

        const stackBtn = new Gtk.Button({
            label: 'Stack (%n)',
            valign: Gtk.Align.CENTER,
            tooltip_text: 'Append %n to stack lines',
        });
        stackBtn.connect('clicked', () => {
            const current = settings.get_string('format');
            if (current.endsWith('%n'))
                return;

            settings.set_string('format', `${current}%n`);
        });
        entryRow.add_suffix(stackBtn);
        formatGroup.add(entryRow);

        const docsRow = new Adw.ActionRow({
            title: 'Format Reference',
            subtitle: 'GLib.DateTime.format() docs — %n is expanded to a newline.',
            activatable: true,
        });
        docsRow.add_suffix(new Gtk.Image({icon_name: 'adw-external-link-symbolic'}));
        docsRow.connect('activated', () => {
            if (typeof Gtk.UriLauncher === 'function') {
                new Gtk.UriLauncher({uri: DOCS_URI}).launch(window, null, null);
            } else {
                Gio.AppInfo.launch_default_for_uri(DOCS_URI, null);
            }
        });
        formatGroup.add(docsRow);

        page.add(formatGroup);

        const refreshPreview = () => {
            const rawFormat = settings.get_string('format');
            const format = expandFormatString(rawFormat);

            if (!format) {
                previewLabel.set_text('(empty — falls back to default clock)');
                return GLib.SOURCE_CONTINUE;
            }

            try {
                const out = GLib.DateTime.new_now_local().format(format) ?? '';
                previewLabel.set_text(out);
            } catch (err) {
                previewLabel.set_text(`Invalid format: ${err.message}`);
            }
            return GLib.SOURCE_CONTINUE;
        };

        const settingsId = settings.connect('changed::format', refreshPreview);
        const timerId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, refreshPreview);

        window.connect('close-request', () => {
            settings.disconnect(settingsId);
            GLib.Source.remove(timerId);
            return false;
        });

        refreshPreview();
        window.add(page);
    }
}
