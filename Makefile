UUID := date-and-time-format@fssocrates.github.io
ZIP := $(UUID).shell-extension.zip

.PHONY: schemas pack install clean

schemas:
	glib-compile-schemas schemas/

pack: schemas
	gnome-extensions pack --force \
		--schema=schemas/org.gnome.shell.extensions.date-and-time-format.gschema.xml \
		--extra-source=stylesheet.css \
		--extra-source=README.md \
		.

install: pack
	gnome-extensions install --force $(ZIP)

clean:
	rm -f schemas/gschemas.compiled $(ZIP)
