import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const FORMAT_GROUPS = [
    {
        title: 'Time',
        items: [
            ['%H:%M', '24-hour clock (00-23:00-59)'],
            ['%I:%M %p', '12-hour clock with AM/PM'],
            ['%l:%M %p', '12-hour clock, unpadded hour'],
            ['%S', 'Seconds (requires GNOME clock seconds enabled)'],
        ],
    },
    {
        title: 'Date & Layout',
        items: [
            ['%a', 'Abbreviated weekday'],
            ['%b %-e', 'Abbreviated month + day'],
            ['%F', 'ISO date (YYYY-MM-DD)'],
            ['\n', 'Newline (stacks lines)'],
        ],
    },
];

export default class DateAndTimeFormatPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const configPage = new Adw.PreferencesPage({
            title: 'Configuration',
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
        configPage.add(previewGroup);

        const formatGroup = new Adw.PreferencesGroup({title: 'Format String'});
        const entryRow = new Adw.EntryRow({title: 'Format'});
        settings.bind('format', entryRow, 'text', Gio.SettingsBindFlags.DEFAULT);

        const stackBtn = new Gtk.Button({
            label: 'Stack (\\n)',
            valign: Gtk.Align.CENTER,
            tooltip_text: 'Append a newline to stack date and time',
        });
        stackBtn.connect('clicked', () => {
            settings.set_string('format', `${settings.get_string('format')}\n`);
        });
        entryRow.add_suffix(stackBtn);
        formatGroup.add(entryRow);
        configPage.add(formatGroup);

        const helpPage = new Adw.PreferencesPage({
            title: 'Formats',
            icon_name: 'help-about-symbolic',
        });

        for (const groupSpec of FORMAT_GROUPS) {
            const group = new Adw.PreferencesGroup({title: groupSpec.title});
            for (const [token, desc] of groupSpec.items) {
                const row = new Adw.ActionRow({
                    title: token === '\n' ? 'Newline (\\n)' : token,
                    subtitle: desc,
                });
                const insertBtn = new Gtk.Button({
                    label: 'Insert',
                    valign: Gtk.Align.CENTER,
                });
                insertBtn.connect('clicked', () => {
                    const current = settings.get_string('format');
                    settings.set_string('format', current ? `${current} ${token}` : token);
                });
                row.add_suffix(insertBtn);
                group.add(row);
            }
            helpPage.add(group);
        }

        const refreshPreview = () => {
            const rawFormat = settings.get_string('format');
            const format = rawFormat.includes('\\n') && !rawFormat.includes('\n')
                ? rawFormat.replace(/\\n/g, '\n')
                : rawFormat;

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
        window.add(configPage);
        window.add(helpPage);
    }
}
