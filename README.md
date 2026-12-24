# Date & Time Format

A GNOME Shell extension for customizing the panel clock using `GLib.DateTime` format strings, with `strftime`-style `%n` line breaks, Dash to Panel awareness, and an Adwaita preferences window with a live preview.

## Features

- Custom `GLib.DateTime` formatting via GSettings (`org.gnome.shell.extensions.date-and-time-format`).
- Stacked multi-line clock display using `%n` (expanded to a newline before formatting; literal newlines also work).
- Dash to Panel multi-monitor support and panel-rebuild re-syncing.
- Tabbed `prefs.js` interface (`Configuration` with live preview and `Formats` quick-insert reference).
- Clean teardown on lock, disable, and session changes without mutating schema defaults in `enable()`.

## Requirements

- GNOME Shell `45`–`51`
- `glib-compile-schemas` and `gnome-extensions` (for building/installing from source)

## Installation

```bash
git clone [https://github.com/FSSocrates/date-and-time-format.git](https://github.com/FSSocrates/date-and-time-format.git)
cd date-and-time-format
make install
gnome-extensions enable date-and-time-format@fssocrates.github.io
```

## Usage

Open the preferences window:

```bash
gnome-extensions prefs date-and-time-format@fssocrates.github.io
```

Or set the format directly via `gsettings`:

```bash
gsettings --schemadir schemas set org.gnome.shell.extensions.date-and-time-format format '%H:%M%n%b %-e'
```

### Common Format Tokens

| Token | Meaning |
| --- | --- |
| `%H:%M` | 24-hour clock (`00–23:00–59`) |
| `%I:%M %p` | 12-hour clock with AM/PM |
| `%l:%M %p` | 12-hour clock, unpadded hour |
| `%S` | Seconds (requires GNOME clock seconds enabled) |
| `%a` | Abbreviated weekday name |
| `%b %-e` | Abbreviated month name and unpadded day |
| `%F` | ISO date (`YYYY-MM-DD`) |
| `%n` | Line break for stacked display (`GLib.DateTime.format()` does not support `%n` natively, so the extension expands it) |

## Project Structure

```text
date-and-time-format/
├── extension.js
├── Makefile
├── metadata.json
├── prefs.js
├── README.md
├── schemas/
│   └── org.gnome.shell.extensions.date-and-time-format.gschema.xml
└── stylesheet.css
```

## Build & Cleanup

```bash
make pack    # Compile schemas and build .shell-extension.zip
make clean   # Remove compiled schema and zip artifact
```
